// مساران مستقلان لحالة الطلب: التأكيد والتوصيل. الحقل القديم status يبقى
// محسوباً منهما حتى لا تتأثر الشاشات والتقارير القائمة.
export const CONFIRMATION_VALUES = ["pending_confirmation", "confirmed", "rejected", "no_answer"];
export const DELIVERY_VALUES = ["not_shipped", "shipped", "in_transit", "delivered", "returned", "cancelled"];

export const CONFIRMATION_TRANSITIONS = {
  pending_confirmation: ["confirmed", "rejected", "no_answer"],
  no_answer: ["confirmed", "rejected", "pending_confirmation"],
  confirmed: ["no_answer"],
  rejected: ["pending_confirmation"],
};

export const DELIVERY_TRANSITIONS = {
  not_shipped: ["shipped", "cancelled"],
  shipped: ["in_transit", "delivered", "returned", "cancelled"],
  in_transit: ["delivered", "returned", "cancelled"],
  delivered: ["returned"],
  returned: [],
  cancelled: [],
};

const CONFIRMED_LEGACY = ["confirmed", "preparing", "shipped", "in_transit", "delivered", "returned"];

// استنتاج المسارين من الحالة القديمة لطلب سابق لهذه الجولة.
export function tracksFromLegacy(status) {
  const delivery =
    status === "delivered"
      ? "delivered"
      : status === "returned"
        ? "returned"
        : ["cancelled", "refused"].includes(status)
          ? "cancelled"
          : status === "in_transit"
            ? "in_transit"
            : status === "shipped"
              ? "shipped"
              : "not_shipped";
  const confirmation = ["cancelled", "refused"].includes(status)
    ? "rejected"
    : CONFIRMED_LEGACY.includes(status)
      ? "confirmed"
      : "pending_confirmation";
  return { confirmation_status: confirmation, delivery_status: delivery };
}

export function legacyStatusFor(confirmation, delivery) {
  if (delivery === "delivered") return "delivered";
  if (delivery === "returned") return "returned";
  if (delivery === "cancelled") return "cancelled";
  if (delivery === "in_transit") return "in_transit";
  if (delivery === "shipped") return "shipped";
  if (confirmation === "confirmed") return "confirmed";
  if (confirmation === "rejected") return "cancelled";
  if (confirmation === "no_answer") return "pending";
  return "new";
}

export function currentTracks(order) {
  const derived = tracksFromLegacy(order?.status);
  return {
    confirmation_status: order?.confirmation_status || derived.confirmation_status,
    delivery_status: order?.delivery_status || derived.delivery_status,
  };
}

export const isConfirmed = (order) => currentTracks(order).confirmation_status === "confirmed";
export const isClosedWithoutDelivery = (order) =>
  ["cancelled", "refused"].includes(order?.status) && !order?.confirmed_at;