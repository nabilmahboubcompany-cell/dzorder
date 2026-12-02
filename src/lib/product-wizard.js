import { normalizeTiers } from "@/lib/pricing";
import { slugify } from "@/lib/constants";

export const STEPS = [
  { key: "basic", label: "أساسي", short: "الاسم والوصف" },
  { key: "images", label: "الصور", short: "المعرض والفيديو" },
  { key: "variants", label: "المتغيرات", short: "الخيارات والتركيبات" },
  { key: "pricing", label: "السعر والمخزون", short: "التسعير والكمية" },
  { key: "shipping", label: "الشحن", short: "الوزن والولايات" },
  { key: "seo", label: "SEO", short: "البحث والمشاركة" },
  { key: "publish", label: "النشر", short: "الحالة والمجموعات" },
];

const FIELD_STEP = {
  name: 0,
  images: 1,
  variants: 2,
  price: 3,
  compare_at_price: 3,
  sku: 3,
  stock_quantity: 3,
  slug: 5,
  seo_title: 5,
  seo_description: 5,
  publish_status: 6,
  publish_at: 6,
};

export const stepForField = (field) => FIELD_STEP[field] ?? 0;

const dateValue = (value) => (value ? String(value).slice(0, 16) : "");

export const emptyRow = () => ({
  size: "",
  color: "",
  weight: "",
  sku: "",
  barcode: "",
  stock_quantity: 0,
  low_stock_threshold: 0,
  price_override: "",
  compare_at_price: "",
  weight_grams: "",
  image_url: "",
  is_active: true,
});

export const asRows = (variants) =>
  (variants || []).map((variant) => ({
    id: variant.id,
    size: variant.size || "",
    color: variant.color || "",
    weight: variant.weight || "",
    sku: variant.sku || "",
    barcode: variant.barcode || "",
    stock_quantity: variant.stock_quantity ?? 0,
    low_stock_threshold: variant.low_stock_threshold ?? 0,
    price_override: variant.price_override ?? "",
    compare_at_price: variant.compare_at_price ?? "",
    weight_grams: variant.weight_grams ?? "",
    image_url: variant.image_url || "",
    is_active: variant.is_active !== false,
  }));

export const initialForm = (product, canReadFinance) => {
  const images = product?.images || [];
  const alts = product?.image_alts || [];
  const publishStatus = product
    ? product.publish_status || (product.is_active !== false ? "published" : "draft")
    : "published";
  return {
    name: product?.name || "",
    slug: product?.slug || "",
    slug_touched: Boolean(product?.slug),
    short_description: product?.short_description || "",
    description: product?.description || "",
    brand: product?.brand || "",
    features: product?.features || [],
    custom_fields: product?.custom_fields || [],
    free_delivery: product?.free_delivery === true,
    coupon_code: product?.coupon_code || "",
    max_quantity_per_order: product?.max_quantity_per_order ?? 0,
    follow_store_settings: product?.follow_store_settings !== false,
    images,
    image_alts: images.map((_, index) => alts[index] || ""),
    video_url: product?.video_url || "",
    price: product?.price ?? "",
    compare_at_price: product?.compare_at_price ?? "",
    wholesale_price: product?.wholesale_price ?? "",
    cost_price: canReadFinance ? product?.cost_price ?? "" : "",
    sku: product?.sku || "",
    barcode: product?.barcode || "",
    category_id: product?.category_id || "",
    tags: product?.tags || [],
    groups: product?.groups || [],
    is_featured: product?.is_featured === true,
    track_inventory: product?.track_inventory !== false,
    stock_quantity: product?.stock_quantity ?? 0,
    low_stock_threshold: product?.low_stock_threshold ?? 0,
    hide_when_out_of_stock: product?.hide_when_out_of_stock === true,
    has_variants: product?.has_variants === true,
    publish_status: publishStatus,
    publish_at: dateValue(product?.publish_at),
    weight_grams: product?.weight_grams ?? 0,
    dimensions: {
      length_cm: product?.dimensions?.length_cm ?? 0,
      width_cm: product?.dimensions?.width_cm ?? 0,
      height_cm: product?.dimensions?.height_cm ?? 0,
    },
    excluded_wilayas: product?.excluded_wilayas || [],
    custom_delivery_fee: product?.custom_delivery_fee ?? 0,
    seo_title: product?.seo_title || "",
    seo_description: product?.seo_description || "",
    share_image: product?.share_image || "",
  };
};

export const optionsFrom = (product) => ({
  sizes: (product?.sizes || []).join(", "),
  colors: (product?.colors || []).join(", "),
  weights: (product?.weights || []).join(", "),
});

export const splitOptions = (value) =>
  String(value || "")
    .split(/[,،\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

const rowKey = (row) => `${row.size || ""}|${row.color || ""}|${row.weight || ""}`;

export const buildCombinations = (options, current = []) => {
  const sizes = splitOptions(options.sizes);
  const colors = splitOptions(options.colors);
  const weights = splitOptions(options.weights);
  if (!sizes.length && !colors.length && !weights.length) return current;

  const byKey = new Map(current.map((row) => [rowKey(row), row]));
  const rows = [];
  const sizeList = sizes.length ? sizes : [""];
  const colorList = colors.length ? colors : [""];
  const weightList = weights.length ? weights : [""];
  for (const size of sizeList) {
    for (const color of colorList) {
      for (const weight of weightList) {
        const key = `${size}|${color}|${weight}`;
        rows.push(byKey.get(key) || { ...emptyRow(), size, color, weight });
      }
    }
  }
  return rows.slice(0, 200);
};

export const autoSku = (row, base) => {
  const prefix = (base || "SKU").trim().toUpperCase().replace(/\s+/g, "-").slice(0, 24);
  const parts = [row.size, row.color, row.weight]
    .map((value) => String(value || "").trim().toUpperCase().replace(/\s+/g, "-"))
    .filter(Boolean);
  return [prefix, ...parts].join("-").slice(0, 60);
};

export const validateProduct = (form, rows) => {
  const errors = {};
  if (!String(form.name || "").trim()) errors.name = "اسم المنتج مطلوب";
  else if (String(form.name).trim().length < 2) errors.name = "الاسم قصير جداً (حرفان على الأقل)";

  const price = Number(form.price);
  if (form.price === "" || !Number.isFinite(price) || price <= 0) {
    errors.price = "سعر البيع مطلوب ويجب أن يكون أكبر من صفر";
  }
  const compare = Number(form.compare_at_price) || 0;
  if (compare > 0 && compare <= price) {
    errors.compare_at_price = "السعر المقارن يجب أن يكون أعلى من سعر البيع";
  }

  if (form.has_variants) {
    if (!rows.length) {
      errors.variants = "أضف تركيبة واحدة على الأقل، أو أوقف خيار «منتج بخيارات»";
    } else {
      const skus = rows.map((row) => String(row.sku || "").trim()).filter(Boolean);
      if (new Set(skus).size !== skus.length) errors.variants = "توجد رموز SKU مكررة بين التركيبات";
    }
  }

  if (form.publish_status !== "draft" && !(form.images || []).length) {
    errors.images = "أضف صورة واحدة على الأقل قبل النشر";
  }
  if (form.publish_status === "scheduled" && !form.publish_at) {
    errors.publish_at = "حدد تاريخ ووقت النشر المجدول";
  }
  return errors;
};

export const buildPayload = (form, rows, tiers, canWriteFinance) => {
  const images = (form.images || []).filter(Boolean).slice(0, 10);
  const alts = (form.image_alts || []).slice(0, images.length);
  const payload = {
    name: String(form.name || "").trim(),
    slug: form.slug || slugify(form.name || "") || `product-${Date.now().toString(36).slice(-6)}`,
    short_description: form.short_description,
    description: form.description,
    brand: String(form.brand || "").trim().slice(0, 60),
    features: (form.features || []).map((item) => String(item).trim()).filter(Boolean).slice(0, 10),
    custom_fields: (form.custom_fields || [])
      .map((row) => ({ name: String(row.name || "").trim(), value: String(row.value || "").trim() }))
      .filter((row) => row.name && row.value)
      .slice(0, 12),
    free_delivery: form.free_delivery === true,
    coupon_code: String(form.coupon_code || "").trim().toUpperCase().slice(0, 24),
    max_quantity_per_order: Math.round(Number(form.max_quantity_per_order) || 0),
    follow_store_settings: form.follow_store_settings !== false,
    images,
    image_alts: images.map((_, index) => String(alts[index] || "").slice(0, 160)),
    video_url: form.video_url,
    price: Number(form.price) || 0,
    compare_at_price: Number(form.compare_at_price) || 0,
    wholesale_price: Number(form.wholesale_price) || 0,
    quantity_prices: normalizeTiers(tiers).map((tier) => ({
      min_quantity: Number(tier.min_quantity) || 2,
      price: Number(tier.price) || 0,
      label: tier.label || "",
      badge: tier.badge || "",
    })),
    sku: form.sku,
    barcode: form.barcode,
    category_id: form.category_id || "",
    tags: form.tags,
    groups: (form.groups || []).map((group) => String(group).slice(0, 40)).filter(Boolean).slice(0, 20),
    is_featured: form.is_featured === true,
    track_inventory: form.track_inventory,
    stock_quantity: Math.round(Number(form.stock_quantity) || 0),
    low_stock_threshold: Math.round(Number(form.low_stock_threshold) || 0),
    hide_when_out_of_stock: form.hide_when_out_of_stock === true,
    publish_status: form.publish_status,
    is_active: form.publish_status !== "draft",
    publish_at: form.publish_at || "",
    has_variants: form.has_variants,
    variants: form.has_variants
      ? rows.map((row) => ({
          id: row.id || null,
          size: row.size || "",
          color: row.color || "",
          weight: row.weight || "",
          sku: row.sku || "",
          barcode: row.barcode || "",
          stock_quantity: Math.round(Number(row.stock_quantity) || 0),
          low_stock_threshold: Math.round(Number(row.low_stock_threshold) || 0),
          price_override:
            row.price_override === "" || row.price_override === null ? null : Number(row.price_override),
          compare_at_price:
            row.compare_at_price === "" || row.compare_at_price === null ? null : Number(row.compare_at_price),
          weight_grams: Math.round(Number(row.weight_grams) || 0),
          image_url: row.image_url || "",
          is_active: row.is_active !== false,
        }))
      : [],
    weight_grams: Math.round(Number(form.weight_grams) || 0),
    dimensions: {
      length_cm: Math.round(Number(form.dimensions.length_cm) || 0),
      width_cm: Math.round(Number(form.dimensions.width_cm) || 0),
      height_cm: Math.round(Number(form.dimensions.height_cm) || 0),
    },
    excluded_wilayas: form.excluded_wilayas,
    custom_delivery_fee: Number(form.custom_delivery_fee) || 0,
    seo_title: form.seo_title,
    seo_description: form.seo_description,
    share_image: form.share_image,
  };
  if (canWriteFinance && form.cost_price !== "") payload.cost_price = Number(form.cost_price) || 0;
  return payload;
};