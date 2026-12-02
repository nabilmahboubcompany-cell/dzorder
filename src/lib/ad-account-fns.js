import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { convertToDzd, pickRateForDate } from "@/lib/fx";
import {
  fetchPlatformSpend,
  readCredentials,
  testPlatformAccount,
  writeCredentials,
} from "@/lib/ad-platforms.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const day = (value) => String(value || "").slice(0, 10);

async function storeContext(base44, user, permission = "finance.read") {
  const access = await resolveStoreAccess(base44, user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, permission);
  return { store: access.store, db: base44.asServiceRole.entities };
}

const leanAccount = (account) => ({
  id: account.id,
  platform: account.platform || "meta",
  account_id: account.account_id || "",
  account_name: account.account_name || "",
  currency: account.currency || "DZD",
  pixel_id: account.pixel_id || "",
  status: account.status || "disconnected",
  spend_sync_enabled: account.spend_sync_enabled !== false,
  capi_enabled: account.capi_enabled === true,
  last_sync_at: account.last_sync_at || "",
  last_error: account.last_error || "",
});

export const listAdAccounts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user);
    const rows = asArray(await db.AdAccount.filter({ store_id: store.id, is_active: true }, { limit: 20 }));
    const [events] = await Promise.all([
      db.ConversionEvent.filter({ store_id: store.id }, { sort: "-sent_at", limit: 40 }).catch(() => []),
    ]);
    return {
      accounts: rows.map(leanAccount),
      events: asArray(events).map((event) => ({
        id: event.id,
        platform: event.platform || "meta",
        event_name: event.event_name || "",
        order_number: event.order_number || "",
        status: event.status || "sent",
        value: round(event.value),
        sent_at: event.sent_at || "",
        error: event.error || "",
      })),
    };
  });

export const saveAdAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      platform: z.enum(["meta", "tiktok", "google"]),
      account_id: z.string().min(2).max(64),
      account_name: z.string().max(120).optional().nullable(),
      currency: z.string().max(6).optional(),
      access_token: z.string().max(500).optional().nullable(),
      pixel_id: z.string().max(64).optional().nullable(),
      capi_token: z.string().max(500).optional().nullable(),
      capi_enabled: z.boolean().optional(),
      spend_sync_enabled: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");

    let existing = null;
    if (data.id) {
      existing = await db.AdAccount.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("الحساب الإعلاني غير موجود");
    }

    let credentials = {};
    if (existing?.credentials_ciphertext) {
      credentials = await readCredentials(existing).catch(() => ({}));
    }
    if (data.access_token) credentials.access_token = data.access_token;
    if (data.capi_token) credentials.capi_token = data.capi_token;
    if (data.pixel_id) credentials.pixel_id = data.pixel_id;

    const hasToken = Boolean(credentials.access_token);
    const payload = {
      store_id: store.id,
      platform: data.platform,
      account_id: data.account_id,
      account_name: data.account_name || existing?.account_name || "",
      currency: (data.currency || existing?.currency || "DZD").toUpperCase(),
      pixel_id: data.pixel_id || existing?.pixel_id || "",
      capi_enabled: data.capi_enabled === true,
      spend_sync_enabled: data.spend_sync_enabled !== false,
      is_active: true,
      status: hasToken ? "connected" : "disconnected",
    };

    if (hasToken) {
      const box = await writeCredentials(credentials);
      payload.credentials_ciphertext = box.ciphertext;
      payload.credentials_iv = box.iv;
    }

    if (existing) {
      await db.AdAccount.update(existing.id, payload);
      return { id: existing.id };
    }
    const created = await db.AdAccount.create(payload);
    return { id: created.id };
  });

export const deleteAdAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const existing = await db.AdAccount.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) throw new Error("الحساب الإعلاني غير موجود");
    await db.AdAccount.delete(data.id);
    return { ok: true };
  });

export const testAdAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const account = await db.AdAccount.get(data.id).catch(() => null);
    if (!account || account.store_id !== store.id) throw new Error("الحساب الإعلاني غير موجود");

    try {
      const credentials = await readCredentials(account);
      const info = await testPlatformAccount({ account, credentials });
      await db.AdAccount.update(account.id, {
        status: "connected",
        last_error: "",
        account_name: info.name || account.account_name || "",
        currency: info.currency || account.currency || "DZD",
      });
      return { ok: true, name: info.name || "", currency: info.currency || "" };
    } catch (error) {
      await db.AdAccount.update(account.id, { status: "error", last_error: String(error?.message || error).slice(0, 300) });
      throw new Error(String(error?.message || error));
    }
  });

/**
 * Pulls campaign spend from the platform and stores it once per
 * campaign+day. Foreign spend is converted with the rate of the spend day.
 */
export const syncAdAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(64), days: z.number().int().min(1).max(90).optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const account = await db.AdAccount.get(data.id).catch(() => null);
    if (!account || account.store_id !== store.id) throw new Error("الحساب الإعلاني غير موجود");

    const days = data.days || 30;
    const to = day(new Date().toISOString());
    const fromDate = new Date(`${to}T00:00:00Z`);
    fromDate.setUTCDate(fromDate.getUTCDate() - (days - 1));
    const from = fromDate.toISOString().slice(0, 10);

    try {
      const credentials = await readCredentials(account);
      const rows = await fetchPlatformSpend({ account, credentials, from, to });
      const rates = asArray(await db.FxRate.filter({ store_id: store.id }, { limit: 200 }));
      const currency = (account.currency || "DZD").toUpperCase();

      const existing = asArray(
        await db.AdSpend.filter(
          { store_id: store.id, ad_account_id: account.id, spend_date: { $gte: from, $lte: to } },
          { limit: 1000 },
        ),
      );
      const seen = new Set(existing.map((row) => `${row.campaign}|${day(row.spend_date)}`));

      let created = 0;
      let missingRate = 0;
      for (const row of rows) {
        const spendDate = row.date || to;
        const key = `${row.campaign}|${spendDate}`;
        if (seen.has(key) || !(row.spend > 0)) continue;
        const rate = pickRateForDate(rates, currency, spendDate);
        const converted = convertToDzd({ amount: row.spend, currency, date: spendDate, rates });
        // No rate for that day means no honest dinar value: skip and report.
        if (converted.missing) {
          missingRate += 1;
          continue;
        }
        await db.AdSpend.create({
          store_id: store.id,
          platform: account.platform,
          campaign: row.campaign,
          amount: converted.amount_dzd,
          currency,
          amount_dzd: converted.amount_dzd,
          fx_rate: rate ? Number(rate.rate) : 1,
          spend_date: spendDate,
          ad_account_id: account.id,
          source: "sync",
        });
        seen.add(key);
        created += 1;
      }

      await db.AdAccount.update(account.id, {
        status: "connected",
        last_sync_at: new Date().toISOString(),
        last_error: "",
      });
      return { created, fetched: rows.length, missingRate };
    } catch (error) {
      await db.AdAccount.update(account.id, { status: "error", last_error: String(error?.message || error).slice(0, 300) });
      throw new Error(String(error?.message || error));
    }
  });