import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { resolveStoreAccess } from "@/lib/team-access";
import { adAccountSafeRow, carrierSafeRow, channelSafeRow } from "@/lib/connection-view";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

// القراءة الموحّدة لبيانات الربط من الواجهة: حقول غير سرّية فقط، ومحصورة بمتجر المستخدم.
export const getConnectionSafeView = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) return { has_store: false, carriers: [], channels: [], ad_accounts: [] };

    const db = base44.asServiceRole.entities;
    const [carriers, channels, accounts] = await Promise.all([
      db.CarrierIntegration.filter({ store_id: access.store.id }, { limit: 30 }),
      db.ChannelConnection.filter({ store_id: access.store.id }, { sort: "-created_date", limit: 30 }),
      db.AdAccount.filter({ store_id: access.store.id, is_active: true }, { limit: 20 }),
    ]);

    return {
      has_store: true,
      carriers: asArray(carriers).map(carrierSafeRow),
      channels: asArray(channels).map(channelSafeRow),
      ad_accounts: asArray(accounts).map(adAccountSafeRow),
    };
  });