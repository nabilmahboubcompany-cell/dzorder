import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { assertPlanFeature } from "@/lib/plan-entitlements.server";
import { decryptCarrierCredentials, encryptCarrierCredentials } from "@/lib/carrier-security.server";
import { CARRIER_PROVIDERS, carrierProvider } from "@/lib/carriers/providers";
import { carrierAdapter } from "@/lib/carriers/adapters.server";

const asArray = (result) => (Array.isArray(result) ? result : result?.items ?? []);

const carrierView = (row) => {
  const provider = carrierProvider(row.provider);
  return {
    id: row.id,
    provider: row.provider,
    provider_name: provider?.name || row.provider,
    status: row.status,
    is_active: !!row.is_active,
    ecotrack_company: row.ecotrack_company || "",
    origin_wilaya_code: row.origin_wilaya_code || "",
    origin_wilaya_name: row.origin_wilaya_name || "",
    sender_name: row.sender_name || "",
    sender_phone: row.sender_phone || "",
    default_delivery_type: row.default_delivery_type || "home",
    account_label: row.account_label || "",
    last_test_at: row.last_test_at || "",
    last_sync_at: row.last_sync_at || "",
    last_error: row.last_error || "",
    credentials_configured: !!(row.credentials_ciphertext && row.credentials_iv),
  };
};

async function requireStore(base44, user) {
  const access = await resolveStoreAccess(base44, user);
  requirePermission(access, "store.manage");
  if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
  return access.store;
}

export const getCarrierIntegrations = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const store = await requireStore(base44, context.user);
    const rows = asArray(
      await base44.asServiceRole.entities.CarrierIntegration.filter({ store_id: store.id }, { limit: 30 }),
    );
    return {
      providers: CARRIER_PROVIDERS,
      integrations: rows.map(carrierView),
      store: {
        name: store.name || "",
        phone: store.phone || "",
        wilaya_name: store.wilaya_name || "",
        wilaya_code: store.wilaya_code || "",
      },
    };
  });

export const connectCarrier = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      provider: z.enum(["yalidine", "zr_express", "noest", "maystro", "ecotrack"]),
      credentials: z.record(z.string(), z.string().trim().max(500)),
      ecotrack_company: z.string().trim().max(40).optional(),
      origin_wilaya_code: z.string().trim().regex(/^(0?[1-9]|[1-5][0-9]|6[0-9])$/, "أدخل رقم ولاية صحيح"),
      origin_wilaya_name: z.string().trim().min(2).max(80),
      sender_name: z.string().trim().min(2).max(80),
      sender_phone: z.string().trim().min(6).max(30),
      default_delivery_type: z.enum(["home", "office"]).optional(),
      account_label: z.string().trim().max(80).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const store = await requireStore(base44, context.user);
    await assertPlanFeature(db, store.id, "delivery");

    const provider = carrierProvider(data.provider);
    if (!provider) throw new Error("شركة التوصيل غير مدعومة");

    const credentials = {};
    provider.credentials.forEach((field) => {
      const value = String(data.credentials?.[field.key] || "").trim();
      if (!value) throw new Error(`أدخل ${field.label} الخاص بـ${provider.name}`);
      credentials[field.key] = value;
    });

    const integrationDraft = { ecotrack_company: data.ecotrack_company || "" };
    // Test before persisting: a wrong key must never look connected.
    const check = await carrierAdapter(data.provider).test({ credentials, integration: integrationDraft });

    const encrypted = await encryptCarrierCredentials(credentials);
    const existing = asArray(
      await db.CarrierIntegration.filter({ store_id: store.id, provider: data.provider }, { limit: 1 }),
    )[0];

    const payload = {
      store_id: store.id,
      provider: data.provider,
      status: "connected",
      credentials_ciphertext: encrypted.credentials_ciphertext,
      credentials_iv: encrypted.credentials_iv,
      ecotrack_company: data.ecotrack_company || "",
      origin_wilaya_code: String(Number(data.origin_wilaya_code)),
      origin_wilaya_name: data.origin_wilaya_name,
      sender_name: data.sender_name,
      sender_phone: data.sender_phone,
      default_delivery_type: data.default_delivery_type || "home",
      account_label: data.account_label || `حساب ${provider.name}`,
      last_test_at: new Date().toISOString(),
      last_error: "",
      is_active: true,
    };

    const saved = existing
      ? await db.CarrierIntegration.update(existing.id, payload)
      : await db.CarrierIntegration.create(payload);

    return { integration: carrierView(saved), detail: check?.detail || "" };
  });

export const testCarrierConnection = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const store = await requireStore(base44, context.user);
    const row = await db.CarrierIntegration.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("التكامل غير موجود في متجرك");

    try {
      const credentials = await decryptCarrierCredentials(row);
      const check = await carrierAdapter(row.provider).test({ credentials, integration: row });
      const updated = await db.CarrierIntegration.update(row.id, {
        status: "connected",
        last_test_at: new Date().toISOString(),
        last_error: "",
      });
      return { ok: true, detail: check?.detail || "", integration: carrierView(updated) };
    } catch (error) {
      const message = error?.message || "تعذر الاتصال بالشركة";
      const updated = await db.CarrierIntegration.update(row.id, {
        status: "error",
        last_error: message,
        last_test_at: new Date().toISOString(),
      });
      return { ok: false, detail: message, integration: carrierView(updated) };
    }
  });

export const setCarrierActive = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), is_active: z.boolean() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const store = await requireStore(base44, context.user);
    const row = await db.CarrierIntegration.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("التكامل غير موجود في متجرك");
    const updated = await db.CarrierIntegration.update(row.id, { is_active: data.is_active });
    return carrierView(updated);
  });

export const disconnectCarrier = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const store = await requireStore(base44, context.user);
    const row = await db.CarrierIntegration.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("التكامل غير موجود في متجرك");
    await db.CarrierIntegration.update(row.id, {
      status: "disconnected",
      is_active: false,
      credentials_ciphertext: "",
      credentials_iv: "",
      last_error: "",
    });
    return { success: true };
  });