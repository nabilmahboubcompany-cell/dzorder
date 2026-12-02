import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const day = (value) => String(value || "").slice(0, 10);

async function storeContext(base44, user, permission = "finance.read") {
  const access = await resolveStoreAccess(base44, user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, permission);
  return { store: access.store, db: base44.asServiceRole.entities };
}

/** Every store starts with one cash wallet, created on first visit. */
async function ensureDefaultWallet(db, store) {
  const wallets = asArray(await db.Wallet.filter({ store_id: store.id }, { limit: 50 }));
  if (wallets.length) return wallets;
  const created = await db.Wallet.create({
    store_id: store.id,
    name: "Cash",
    type: "cash",
    opening_balance: 0,
    is_default: true,
    is_active: true,
  });
  return [created];
}

const walletBalance = (wallet, transactions) =>
  transactions.reduce((balance, tx) => {
    if (tx.wallet_id === wallet.id) {
      if (tx.direction === "in") return balance + round(tx.amount);
      if (tx.direction === "out") return balance - round(tx.amount);
      if (tx.direction === "transfer") return balance - round(tx.amount);
    }
    if (tx.direction === "transfer" && tx.transfer_wallet_id === wallet.id) return balance + round(tx.amount);
    return balance;
  }, round(wallet.opening_balance));

export const getWalletsWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user);

    await ensureDefaultWallet(db, store);

    const [walletPage, txPage, payeePage, shipmentRows, productPage] = await Promise.all([
      db.Wallet.filter({ store_id: store.id, is_active: true }, { sort: "-is_default", limit: 50 }),
      db.WalletTransaction.filter({ store_id: store.id }, { sort: "-tx_date", limit: 500 }),
      db.Payee.filter({ store_id: store.id, is_active: true }, { limit: 200 }),
      db.Shipment.aggregate({
        query: { store_id: store.id },
        groupBy: "delivery_company_name",
        sum: ["cod_amount", "transferred_amount", "collected_amount"],
      }).catch(() => ({ rows: [] })),
      db.Product.filter({ store_id: store.id, track_inventory: true }, { limit: 500 }),
    ]);

    const wallets = asArray(walletPage);
    const transactions = asArray(txPage).map((tx) => ({
      id: tx.id,
      wallet_id: tx.wallet_id || "",
      wallet_name: tx.wallet_name || "",
      direction: tx.direction || "in",
      category: tx.category || "other",
      amount: round(tx.amount),
      tx_date: day(tx.tx_date || tx.created_date),
      reference: tx.reference || "",
      payee_id: tx.payee_id || "",
      payee_name: tx.payee_name || "",
      transfer_wallet_id: tx.transfer_wallet_id || "",
      transfer_wallet_name: tx.transfer_wallet_name || "",
      note: tx.note || "",
      created_by_name: tx.created_by_name || "",
    }));

    const withBalance = wallets.map((wallet) => ({
      id: wallet.id,
      name: wallet.name || "محفظة",
      type: wallet.type || "cash",
      opening_balance: round(wallet.opening_balance),
      is_default: wallet.is_default === true,
      balance: walletBalance(wallet, transactions),
      note: wallet.note || "",
    }));

    // Courier money still outside the wallets.
    const courierRows = (shipmentRows?.rows ?? []).map((row) => {
      const cod = round(row.sum_cod_amount);
      const transferred = round(row.sum_transferred_amount);
      return {
        company: row.delivery_company_name || "غير محددة",
        cod,
        transferred,
        balance: Math.max(0, cod - transferred),
      };
    });
    const atCourier = courierRows.reduce((sum, row) => sum + row.balance, 0);

    const onRoadRows = asArray(
      await db.Shipment.filter(
        { store_id: store.id, status: { $in: ["shipped", "in_transit", "out_for_delivery"] } },
        { limit: 1000 },
      ),
    );
    const onRoad = onRoadRows.reduce((sum, shipment) => sum + round(shipment.cod_amount), 0);

    const inventoryValue = asArray(productPage).reduce(
      (sum, product) => sum + (Number(product.stock_quantity) || 0) * (Number(product.cost_price) || 0),
      0,
    );

    const cashTotal = withBalance.reduce((sum, wallet) => sum + wallet.balance, 0);

    return {
      wallets: withBalance,
      transactions,
      payees: asArray(payeePage).map((payee) => ({
        id: payee.id,
        name: payee.name || "",
        type: payee.type || "agent",
        phone: payee.phone || "",
        note: payee.note || "",
      })),
      moneyNow: {
        cash: cashTotal,
        atCourier,
        onRoad,
        inventory: Math.round(inventoryValue),
        workingCapital: atCourier + onRoad + Math.round(inventoryValue),
        total: cashTotal + atCourier + onRoad + Math.round(inventoryValue),
      },
      couriers: courierRows.sort((a, b) => b.balance - a.balance),
    };
  });

export const saveWallet = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      name: z.string().min(2).max(80),
      type: z.enum(["cash", "bank", "ccp", "baridimob"]).optional(),
      opening_balance: z.number().min(-100000000).max(100000000).optional(),
      is_default: z.boolean().optional(),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const payload = {
      store_id: store.id,
      name: data.name,
      type: data.type || "cash",
      opening_balance: round(data.opening_balance),
      is_default: data.is_default === true,
      is_active: true,
      note: data.note || "",
    };
    if (data.id) {
      const existing = await db.Wallet.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("المحفظة غير موجودة");
      await db.Wallet.update(data.id, payload);
      if (payload.is_default) {
        const others = asArray(await db.Wallet.filter({ store_id: store.id }, { limit: 50 })).filter(
          (wallet) => wallet.id !== data.id && wallet.is_default,
        );
        for (const wallet of others) await db.Wallet.update(wallet.id, { is_default: false });
      }
      return { id: data.id };
    }
    const created = await db.Wallet.create(payload);
    return { id: created.id };
  });

const transactionInput = z.object({
  wallet_id: z.string().max(64),
  direction: z.enum(["in", "out"]),
  category: z
    .enum([
      "sale_collection",
      "courier_collection",
      "payee_payment",
      "expense",
      "capital_in",
      "adjustment",
      "other",
    ])
    .optional(),
  amount: z.number().min(1).max(100000000),
  tx_date: z.string().max(10),
  reference: z.string().max(80).optional().nullable(),
  payee_id: z.string().max(64).optional().nullable(),
  note: z.string().max(300).optional().nullable(),
});

export const addWalletTransaction = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(transactionInput)
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const wallet = await db.Wallet.get(data.wallet_id).catch(() => null);
    if (!wallet || wallet.store_id !== store.id) throw new Error("المحفظة غير موجودة");

    let payeeName = "";
    if (data.payee_id) {
      const payee = await db.Payee.get(data.payee_id).catch(() => null);
      if (!payee || payee.store_id !== store.id) throw new Error("المستفيد غير موجود");
      payeeName = payee.name || "";
    }

    const created = await db.WalletTransaction.create({
      store_id: store.id,
      wallet_id: wallet.id,
      wallet_name: wallet.name || "",
      direction: data.direction,
      category: data.category || (data.direction === "in" ? "other" : "expense"),
      amount: round(data.amount),
      tx_date: data.tx_date,
      reference: data.reference || "",
      payee_id: data.payee_id || "",
      payee_name: payeeName,
      note: data.note || "",
      created_by_name: context.user.full_name || context.user.email || "",
    });
    return { id: created.id };
  });

export const transferBetweenWallets = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      from_wallet_id: z.string().max(64),
      to_wallet_id: z.string().max(64),
      amount: z.number().min(1).max(100000000),
      tx_date: z.string().max(10),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    if (data.from_wallet_id === data.to_wallet_id) throw new Error("اختر محفظتين مختلفتين");

    const [fromWallet, toWallet] = await Promise.all([
      db.Wallet.get(data.from_wallet_id).catch(() => null),
      db.Wallet.get(data.to_wallet_id).catch(() => null),
    ]);
    if (!fromWallet || fromWallet.store_id !== store.id) throw new Error("المحفظة المصدر غير موجودة");
    if (!toWallet || toWallet.store_id !== store.id) throw new Error("المحفظة الهدف غير موجودة");

    const created = await db.WalletTransaction.create({
      store_id: store.id,
      wallet_id: fromWallet.id,
      wallet_name: fromWallet.name || "",
      direction: "transfer",
      category: "transfer",
      amount: round(data.amount),
      tx_date: data.tx_date,
      transfer_wallet_id: toWallet.id,
      transfer_wallet_name: toWallet.name || "",
      note: data.note || "",
      created_by_name: context.user.full_name || context.user.email || "",
    });
    return { id: created.id };
  });

export const savePayee = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      name: z.string().min(2).max(80),
      type: z.enum(["agent", "marketer", "supplier", "driver", "other"]).optional(),
      phone: z.string().max(20).optional().nullable(),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const payload = {
      store_id: store.id,
      name: data.name,
      type: data.type || "agent",
      phone: data.phone || "",
      note: data.note || "",
      is_active: true,
    };
    if (data.id) {
      const existing = await db.Payee.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("المستفيد غير موجود");
      await db.Payee.update(data.id, payload);
      return { id: data.id };
    }
    const created = await db.Payee.create(payload);
    return { id: created.id };
  });