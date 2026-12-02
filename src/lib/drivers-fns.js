import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { assertPlanCapacity, assertPlanFeature } from "@/lib/plan-entitlements.server";
import { calculateDriverSettlement, shipmentOutstanding } from "@/lib/delivery-domain.js";
import { settleOrderRevenue } from "@/lib/ledger.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

async function requireAccess(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "delivery.write");
  const db = base44.asServiceRole.entities;
  await assertPlanFeature(db, access.store.id, "drivers");
  return { db, store: access.store };
}

const leanDriver = (driver) => ({
  id: driver.id,
  name: driver.name || "",
  phone: driver.phone || "",
  wilaya_code: driver.wilaya_code || "",
  wilaya_name: driver.wilaya_name || "",
  vehicle: driver.vehicle || "",
  commission_per_delivery: round(driver.commission_per_delivery),
  notes: driver.notes || "",
  is_active: driver.is_active !== false,
});

const leanShipment = (shipment) => ({
  id: shipment.id,
  order_number: shipment.order_number || "",
  customer_name: shipment.customer_name || "",
  phone: shipment.phone || "",
  wilaya_name: shipment.wilaya_name || "",
  delivery_fee: round(shipment.delivery_fee),
  cod_amount: round(shipment.cod_amount),
  collected_amount: round(shipment.collected_amount ?? shipment.cod_amount),
  transferred_amount: round(shipment.transferred_amount),
  driver_commission: round(shipment.driver_commission),
  delivered_date: shipment.delivered_date || shipment.updated_date || shipment.created_date,
});

export const getDriversWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireAccess(context);

    const [driverRows, shipmentRows, settlementRows] = await Promise.all([
      db.Driver.filter({ store_id: store.id }, { sort: "-created_date", limit: 200 }),
      db.Shipment.filter({ store_id: store.id, status: "delivered" }, { sort: "-created_date", limit: 400 }),
      db.DriverSettlement.filter({ store_id: store.id }, { sort: "-created_date", limit: 200 }),
    ]);

    const settlementList = asArray(settlementRows);
    const settledShipmentIds = settlementList
      .filter((row) => row.status === "settled")
      .flatMap((row) => Array.isArray(row.shipment_ids) ? row.shipment_ids : []);
    const settledIds = new Set(settledShipmentIds);
    const shipments = asArray(shipmentRows).map((row) => ({
      ...leanShipment(row),
      driver_id: row.driver_id || "",
      driver_name: row.driver_name || "",
      driver_commission: settledIds.has(row.id) ? 0 : round(row.driver_commission),
      outstanding: shipmentOutstanding(row),
    }));

    return {
      drivers: asArray(driverRows).map(leanDriver),
      shipments,
      settlements: settlementList.map((row) => ({
        id: row.id,
        driver_id: row.driver_id || "",
        driver_name: row.driver_name || "",
        shipment_ids: Array.isArray(row.shipment_ids) ? row.shipment_ids : [],
        orders_count: round(row.orders_count),
        cod_collected: round(row.cod_collected),
        delivery_fees: round(row.delivery_fees),
        commission_total: round(row.commission_total),
        net_amount: round(row.net_amount),
        settled_at: row.settled_at || row.created_date,
        note: row.note || "",
      })),
    };
  });

export const saveDriver = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      name: z.string().min(2).max(80),
      phone: z.string().min(8).max(20),
      wilaya_code: z.string().max(8).optional().nullable(),
      vehicle: z.string().max(60).optional().nullable(),
      commission_per_delivery: z.number().min(0).max(100000),
      notes: z.string().max(300).optional().nullable(),
      is_active: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireAccess(context);
    await assertPlanFeature(db, store.id, "drivers");
    const wilayaName = data.wilaya_code
      ? asArray(await db.Wilaya.filter({ code: data.wilaya_code }))[0]?.name_ar || ""
      : "";

    const payload = {
      name: data.name,
      phone: data.phone,
      wilaya_code: data.wilaya_code || "",
      wilaya_name: wilayaName,
      vehicle: data.vehicle || "",
      commission_per_delivery: round(data.commission_per_delivery),
      notes: data.notes || "",
      is_active: data.is_active !== false,
    };

    if (data.id) {
      const existing = await db.Driver.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) {
        throw Object.assign(new Error("السائق غير موجود"), { status: 404 });
      }
      await db.Driver.update(existing.id, payload);
      return { id: existing.id };
    }

    await assertPlanCapacity(db, store.id, {
      featureKey: "drivers", entityName: "Driver", limitKey: "max_drivers", label: "سائق",
    });
    const created = await db.Driver.create({ store_id: store.id, ...payload });
    return { id: created.id };
  });

export const deleteDriver = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireAccess(context);
    const driver = await db.Driver.get(data.id).catch(() => null);
    if (!driver || driver.store_id !== store.id) {
      throw Object.assign(new Error("السائق غير موجود"), { status: 404 });
    }
    await db.Driver.delete(driver.id);
    return { ok: true };
  });

export const assignShipmentDriver = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ shipment_id: z.string().min(1).max(64), driver_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireAccess(context);
    const shipment = await db.Shipment.get(data.shipment_id).catch(() => null);
    if (!shipment || shipment.store_id !== store.id) {
      throw Object.assign(new Error("الشحنة غير موجودة"), { status: 404 });
    }
    const driver = await db.Driver.get(data.driver_id).catch(() => null);
    if (!driver || driver.store_id !== store.id) {
      throw Object.assign(new Error("السائق غير موجود"), { status: 404 });
    }
    await db.Shipment.update(shipment.id, {
      driver_id: driver.id,
      driver_name: driver.name,
      driver_commission: round(driver.commission_per_delivery),
    });
    return { ok: true };
  });

export const createDriverSettlement = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      driver_id: z.string().min(1).max(64),
      shipment_ids: z.array(z.string().min(1).max(64)).min(1).max(200),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireAccess(context);
    const driver = await db.Driver.get(data.driver_id).catch(() => null);
    if (!driver || driver.store_id !== store.id) {
      throw Object.assign(new Error("السائق غير موجود"), { status: 404 });
    }

    const uniqueIds = [...new Set(data.shipment_ids)];
    const shipments = [];
    for (const id of uniqueIds) {
      const shipment = await db.Shipment.get(id).catch(() => null);
      if (!shipment || shipment.store_id !== store.id || shipment.driver_id !== driver.id) continue;
      if (shipment.status !== "delivered") continue;
      shipments.push(shipment);
    }

    const previousSettlements = asArray(
      await db.DriverSettlement.filter({ store_id: store.id, driver_id: driver.id }, { limit: 500 }),
    );
    const previouslySettledIds = previousSettlements
      .filter((row) => row.status === "settled")
      .flatMap((row) => Array.isArray(row.shipment_ids) ? row.shipment_ids : []);
    const totals = calculateDriverSettlement(shipments, previouslySettledIds);

    if (!totals.shipments.length) throw new Error("لا توجد مبالغ مستحقة على هذا السائق");

    const settledAt = new Date().toISOString();
    const settlement = await db.DriverSettlement.create({
      store_id: store.id,
      driver_id: driver.id,
      driver_name: driver.name,
      shipment_ids: totals.shipments.map((shipment) => shipment.id),
      orders_count: totals.ordersCount,
      cod_collected: totals.codCollected,
      delivery_fees: totals.deliveryFees,
      commission_total: totals.commissionTotal,
      net_amount: totals.netAmount,
      status: "settled",
      settled_at: settledAt,
      note: data.note || "",
    });

    for (const shipment of totals.shipments) {
      const collected = round(shipment.collected_amount ?? shipment.cod_amount);
      const transferred = Math.min(collected, round(shipment.transferred_amount) + shipment.outstanding);
      await db.Shipment.update(shipment.id, {
        transferred_amount: transferred,
        transferred_date: settledAt,
      });
      if (transferred >= collected && shipment.order_id) {
        await settleOrderRevenue({
          base44: context.getBase44(),
          order_id: shipment.order_id,
          reference: "تسوية السائق " + driver.name,
          received_amount: transferred,
        });
      }
    }

    return { id: settlement.id, net_amount: totals.netAmount, cod_collected: totals.codCollected, commission_total: totals.commissionTotal };
  });