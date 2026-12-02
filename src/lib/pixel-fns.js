import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { resolveStoreAccess } from "@/lib/team-access";
import { sendTestConversion } from "@/lib/capi.server";

// زر «اختبر الحدث» في لوحة الإعلانات: يرسل حدثاً تجريبياً ويعيد نتيجة كل منصة.
export const testConversionEvent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
    return sendTestConversion({ base44, storeId: access.store.id });
  });