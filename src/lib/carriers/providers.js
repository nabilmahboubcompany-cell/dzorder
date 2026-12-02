/** Catalog of the delivery companies the platform can talk to. Safe for the browser. */
export const CARRIER_PROVIDERS = [
  {
    id: "yalidine",
    name: "Yalidine",
    docs: "api.yalidine.app/v1",
    credentials: [
      { key: "api_id", label: "API ID", secret: false, placeholder: "مثال: 1234" },
      { key: "api_token", label: "API Token", secret: true, placeholder: "التوكن من لوحة Yalidine" },
    ],
  },
  {
    id: "zr_express",
    name: "ZR Express",
    docs: "api.zrexpress.app/api/v1",
    credentials: [
      { key: "api_key", label: "API Key", secret: false, placeholder: "المفتاح من لوحة ZR" },
      { key: "api_token", label: "API Token", secret: true, placeholder: "التوكن السري" },
    ],
  },
  {
    id: "noest",
    name: "NOEST",
    docs: "noest.app/api/v1",
    credentials: [{ key: "api_token", label: "API Token", secret: true, placeholder: "api_token الخاص بحسابك" }],
  },
  {
    id: "maystro",
    name: "Maystro Delivery",
    docs: "api.maystro-delivery.com",
    credentials: [{ key: "api_token", label: "API Token", secret: true, placeholder: "التوكن من لوحة Maystro" }],
  },
  {
    id: "ecotrack",
    name: "Ecotrack (DHD / Anderson / …)",
    docs: "{company}.ecotrack.dz/api/v1",
    requiresCompany: true,
    credentials: [{ key: "api_token", label: "API Token", secret: true, placeholder: "api_token الخاص بحسابك" }],
  },
];

export const ECOTRACK_SUGGESTIONS = ["dhd", "anderson", "ecotrack", "expedia", "speed"];

export const carrierProvider = (id) => CARRIER_PROVIDERS.find((provider) => provider.id === id) || null;
export const carrierProviderName = (id) => carrierProvider(id)?.name || id || "—";

/** Every shipment state the platform understands, in lifecycle order. */
export const SHIPMENT_STATES = [
  { value: "draft", label: "مسودة (لم تُرسل للشركة)", tone: "bg-muted text-muted-foreground" },
  { value: "pending", label: "بانتظار الإرسال", tone: "bg-slate-50 text-slate-600" },
  { value: "shipped", label: "تم الإرسال", tone: "bg-blue-50 text-blue-700" },
  { value: "in_transit", label: "في الطريق", tone: "bg-blue-50 text-blue-700" },
  { value: "out_for_delivery", label: "قيد التوزيع", tone: "bg-amber-50 text-amber-700" },
  { value: "delivered", label: "مسلَّم", tone: "bg-emerald-50 text-emerald-700" },
  { value: "returned", label: "مرتجع", tone: "bg-red-50 text-red-600" },
  { value: "refused", label: "مرفوض", tone: "bg-red-50 text-red-600" },
  { value: "cancelled", label: "ملغى", tone: "bg-muted text-muted-foreground" },
];

export const shipmentStateLabel = (value) =>
  SHIPMENT_STATES.find((state) => state.value === value)?.label || value || "—";

const RULES = [
  ["delivered", /livr[ée]|delivered|تسليم|مسلّم|recu|re[çc]u|توزيع ناجح/i],
  ["refused", /refus|reject|مرفوض|rejet|قوبل بالرفض/i],
  ["returned", /retour|return|مرتجع|راجع|رجوع/i],
  ["cancelled", /annul|cancel|ملغ|إلغاء/i],
  ["out_for_delivery", /cours de livraison|distribution|توزيع|out for delivery|en livraison/i],
  ["in_transit", /transfert|transit|en route|route|expedi|centre|hub|ramass|شحن|في الطريق|قيد النقل/i],
  ["shipped", /pr[ée]par|shipped|expedi|إرسال|تم الشحن/i],
];

/** Maps any courier wording (FR / EN / AR) to one of our canonical states. */
export function normalizeCarrierStatus(raw) {
  const value = String(raw || "").trim();
  if (!value) return null;
  for (const [state, pattern] of RULES) {
    if (pattern.test(value)) return state;
  }
  return null;
}

/** The courier states that mean "the parcel is still moving and should be watched". */
export const ACTIVE_SHIPMENT_STATES = ["shipped", "in_transit", "out_for_delivery"];