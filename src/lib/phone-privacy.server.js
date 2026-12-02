// تقنيع أرقام الهواتف في طبقة القراءة: الإخفاء ليس مسؤولية الواجهة.
import { maskPhone } from "@/lib/plans";
import { subscriptionBlocked } from "@/lib/subscription";

const asArray = (result) => (Array.isArray(result) ? result : (result?.items ?? []));

/** متجر بلا اشتراك فعّال (أو انتهت تجربته/مدته) لا يرى أرقام هواتف كاملة. */
export async function storeHidesPhones(db, storeId) {
  const subscription = asArray(await db.SellerSubscription.filter({ store_id: storeId }, { limit: 1 }))[0] || null;
  if (!subscription) return true;
  return subscriptionBlocked(subscription);
}

/** يعيد نسخة من الطلب بهاتف مقنّع — تُستعمل قبل إرسال أي قائمة إلى المتصفح. */
export const maskOrderPhones = (order) => ({
  ...order,
  phone: maskPhone(order.phone),
  secondary_phone: order.secondary_phone ? maskPhone(order.secondary_phone) : order.secondary_phone || "",
});