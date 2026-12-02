// D2 — بناء متجر وهمي للمعاينة من توكنات السمة، بدون أي بيانات حقيقية.
import { normalizeTokens, storePatchFromTokens } from "@/lib/theme-tokens";

export const DEMO_PRODUCTS = [
  { id: "demo-1", name: "قميص قطني", price: 2900, images: [], stock_quantity: 14 },
  { id: "demo-2", name: "حقيبة جلدية", price: 5400, images: [], stock_quantity: 6 },
  { id: "demo-3", name: "عطر شرقي", price: 3800, images: [], stock_quantity: 21 },
  { id: "demo-4", name: "ساعة أنيقة", price: 7600, images: [], stock_quantity: 3 },
];

export function previewStoreFromTokens(input, { name = "متجرك", description = "منتجات مختارة تصل إلى بابك." } = {}) {
  const tokens = normalizeTokens(input);
  const patch = storePatchFromTokens(tokens);
  return {
    id: "preview",
    slug: "preview",
    name,
    description,
    banner_url: "",
    wilaya_name: "الجزائر",
    phone: "",
    whatsapp: "",
    payment_methods: ["cod"],
    default_language: "ar",
    currency: "DZD",
    nav_links: [],
    featured_product_ids: [],
    checkout_mode: "cart",
    announcement_enabled: false,
    ...patch,
  };
}