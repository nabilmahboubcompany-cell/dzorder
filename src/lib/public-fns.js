import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { slickpayConfigured } from "@/lib/slickpay.server";
import { resolveOrderForm, validateAnswers } from "@/lib/landing-form";
import { resolveFormDefinition } from "@/lib/forms-fns";
import { checkCoupon, normalizeCouponCode } from "@/lib/coupon";
import { sendOrderWebhook } from "@/lib/webhook.server";
import { normalizeTiers, tierPrice } from "@/lib/pricing";
import { resolveBumpOffer } from "@/lib/conversion.server";
import { matchBump } from "@/lib/conversion";
import { isValidDzPhone } from "@/lib/phone";
import { sendNewOrderEmail } from "@/lib/order-email.server";
import { landingDefaultDocument, resolveDocument } from "@/lib/theme-sections";
import { sanitizeBlocks } from "@/lib/landing-blocks";
import { assertOrderQuota } from "@/lib/plan-entitlements.server";
import { autoAssignOrder } from "@/lib/order-assignment.server";
import { attributeCampaignOrder, enqueueAutomationMessages } from "@/lib/marketing.server";
import { enforceRateLimit } from "@/lib/rate-limit.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

// منتج ظاهر الآن في المتجر: ليس مجدولاً لمستقبل، وغير مخفي بسبب نفاد المخزون.
const isLive = (product) => {
  if (!product) return false;
  if (product.publish_at) {
    const at = new Date(product.publish_at).getTime();
    if (Number.isFinite(at) && at > Date.now()) return false;
  }
  if (
    product.hide_when_out_of_stock === true &&
    product.track_inventory !== false &&
    Math.round(Number(product.stock_quantity) || 0) <= 0
  ) {
    return false;
  }
  return true;
};
const digits = (value) => String(value || "").replace(/\D/g, "").slice(-9);

// ضوابط استقبال الطلبات الافتراضية. الفورم المحفوظ في باني النماذج يحمل ضوابطه
// الخاصة، وهذه القيم تُستخدم فقط للفورمات القديمة المضمّنة في الصفحة.
const DEFAULT_FORM_SETTINGS = {
  dedupe_days: 7,
  min_fill_ms: 3000,
  honeypot: true,
  summary: true,
  duplicate_block: false,
  min_quantity: 0,
  max_quantity: 0,
};

// تعريف الفورم الفعلي لصفحة هبوط: النموذج المحفوظ أولاً (لا نسخة ثانية من
// الحقول)، وإلا تعريف الصفحة نفسه، وإلا فورم المتجر.
const resolveStoreForm = async (db, store, landingRow) => {
  if (landingRow?.form_id) {
    const row = await db.FormTemplate.get(landingRow.form_id).catch(() => null);
    if (row && row.store_id === store.id && row.is_active !== false) {
      const resolved = resolveFormDefinition(row);
      return { form: resolved.form, settings: resolved.settings, row };
    }
  }
  return {
    form: resolveOrderForm(landingRow?.form || store.product_form),
    settings: DEFAULT_FORM_SETTINGS,
    row: null,
  };
};

const requestMeta = () => {
  try {
    const request = getRequest();
    const ip = (request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "")
      .split(",")[0]
      .trim();
    return { ip, userAgent: (request.headers.get("user-agent") || "").slice(0, 200) };
  } catch {
    return { ip: "", userAgent: "" };
  }
};
const round = (value) => Math.round(Number(value) || 0);
const safeOrigin = (value) => {
  try {
    const url = new URL(String(value || ""));
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.origin;
  } catch {
    return null;
  }
};

// The origin the request actually arrived on: a caller cannot swap it for
// their own domain and hijack the payment return URL or the email links.
const requestOrigin = () => {
  try {
    return new URL(getRequest().url).origin;
  } catch {
    return null;
  }
};

// Pixel ids stored on StoreSetting (Snap / Google Ads / GA4 / GTM) merged into
// the public store payload so the storefront can load them behind consent.
async function pixelsFor(db, store) {
  const setting = asArray(await db.StoreSetting.filter({ store_id: store.id }, { limit: 1 }).catch(() => []))[0] || {};
  return {
    snap_pixel_id: setting.snap_pixel_id || "",
    google_ads_id: setting.google_ads_id || "",
    ga4_measurement_id: setting.ga4_measurement_id || "",
    gtm_container_id: setting.gtm_container_id || "",
  };
}

export const publicStore = (store, onlineEnabled = false, pixels = {}) => ({
  id: store.id,
  name: store.name,
  slug: store.slug,
  description: store.description || "",
  logo_url: store.logo_url || "",
  banner_url: store.banner_url || "",
  phone: store.phone || "",
  whatsapp: store.whatsapp || "",
  facebook: store.facebook || "",
  instagram: store.instagram || "",
  // بيانات الموقع الجغرافي للتاجر لا تُنشر في واجهة المتجر العامة.
  // المتاجر تعمل بالدفع عند الاستلام فقط.
  payment_methods: ["cod"],
  online_payment_available: false,
  default_delivery_fee: round(store.default_delivery_fee ?? 500),
  inventory_tracking_enabled: store.inventory_tracking_enabled !== false,
  default_language: store.default_language === "fr" ? "fr" : "ar",
  currency: store.currency || "DZD",
  target_market: store.target_market || "DZ",
  theme: store.theme || "modern_minimal",
  primary_color: store.primary_color || "",
  secondary_color: store.secondary_color || "",
  background_color: store.background_color || "",
  meta_pixel_id: store.meta_pixel_id || "",
  tiktok_pixel_id: store.tiktok_pixel_id || "",
  snap_pixel_id: pixels.snap_pixel_id || "",
  google_ads_id: pixels.google_ads_id || "",
  ga4_measurement_id: pixels.ga4_measurement_id || "",
  gtm_container_id: pixels.gtm_container_id || "",
  has_shipping_policy: !!store.shipping_policy,
  has_returns_policy: !!store.returns_policy,
  free_delivery_threshold: round(store.free_delivery_threshold),
  gift_product_id: store.gift_product_id || "",
  gift_product_name: store.gift_product_name || "",
  gift_threshold: round(store.gift_threshold),
  card_layout: store.card_layout || "grid",
  font_family: store.font_family || "plex",
  header_style: store.header_style || "auto",
  announcement_text: store.announcement_text || "",
  announcement_enabled: !!store.announcement_enabled,
  template: store.template || "atelier",
  button_shape: store.button_shape || "auto",
  checkout_mode: store.checkout_mode === "direct" ? "direct" : "cart",
  // تجربة الشراء التي يضبطها التاجر: السلة، الفورم في صفحة المنتج، ومحدّد الكمية.
  quick_checkout_enabled: store.quick_checkout_enabled !== false,
  quantity_selector_enabled: store.quantity_selector_enabled !== false,
  corner_style: store.corner_style || "auto",
  section_spacing: store.section_spacing || "comfortable",
  image_ratio: store.image_ratio || "auto",
  heading_scale: store.heading_scale || "medium",
  appearance: store.appearance && typeof store.appearance === "object" ? store.appearance : {},
  nav_links: (Array.isArray(store.nav_links) ? store.nav_links : [])
    .filter((link) => link?.label && link?.url)
    .slice(0, 6)
    .map((link) => ({ label: String(link.label).slice(0, 20), url: String(link.url).slice(0, 300) })),
  product_form: store.product_form || null,
  featured_product_ids: store.featured_product_ids || [],
});

export const publicProduct = (product, tracked = true) => ({
  id: product.id,
  name: product.name,
  slug: product.slug,
  short_description: product.short_description || "",
  description: product.description || "",
  images: product.images || [],
  price: round(product.price),
  compare_at_price: round(product.compare_at_price),
  quantity_prices: normalizeTiers(product.quantity_prices),
  stock_quantity: round(product.stock_quantity),
  has_variants: !!product.has_variants,
  sizes: product.sizes || [],
  colors: product.colors || [],
  category_id: product.category_id || "",
  category_name: product.category_name || "",
  sold_count: round(product.sold_count),
  created_date: product.created_date || "",
  // المتجر أو المنتج الذي يعمل بلا مخزون لا يعرض «نفد المخزون» ولا يقيّد الكمية.
  inventory_tracked: tracked !== false && product.track_inventory !== false,
});

// متوسط التقييم وعدد المراجعات المنشورة لمجموعة منتجات — لبطاقات المتجر وصفحة المنتج.
async function ratingsMap(db, storeId, ids) {
  const list = [...new Set(ids.filter(Boolean))];
  if (!list.length) return {};
  const rows = asArray(
    await db.ProductReview.filter(
      { store_id: storeId, is_approved: true, product_id: { $in: list } },
      { limit: 500 },
    ),
  );
  const grouped = {};
  rows.forEach((row) => {
    const key = row.product_id;
    if (!key) return;
    const entry = (grouped[key] ||= { sum: 0, count: 0 });
    entry.sum += round(row.rating);
    entry.count += 1;
  });
  return Object.fromEntries(
    Object.entries(grouped).map(([key, entry]) => [
      key,
      { count: entry.count, average: Math.round((entry.sum / entry.count) * 10) / 10 },
    ]),
  );
}

async function findStore(base44, slug) {
  const stores = asArray(await base44.asServiceRole.entities.Store.filter({ slug }));
  const store = stores[0];
  if (!store || !store.is_published || store.is_suspended) return null;
  return store;
}

async function onlinePaymentsAvailable(base44) {
  if (!slickpayConfigured()) return false;
  const rows = asArray(await base44.asServiceRole.entities.PlatformSetting.list({ limit: 1 }));
  return rows[0]?.online_payments_enabled !== false;
}

const generateOrderNumber = () => {
  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `DZ${stamp}-${rand}`;
};

export const getPublicStore = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(120) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const store = await findStore(base44, data.slug);
    if (!store) return null;
    const onlineEnabled = await onlinePaymentsAvailable(base44);

    const products = asArray(
      await base44.asServiceRole.entities.Product.filter(
        { store_id: store.id, is_active: true },
        { sort: "-created_date", limit: 100 },
      ),
    );
    const categories = asArray(
      await base44.asServiceRole.entities.ProductCategory.filter(
        { store_id: store.id },
        { sort: "sort_order", limit: 50 },
      ),
    );
    const pages = asArray(
      await base44.asServiceRole.entities.ThemePage.filter({ store_id: store.id, surface: "home" }, { limit: 1 }),
    );

    // آراء زبائن حقيقية موافق عليها في هذا المتجر فقط.
    const reviewRows = await base44.asServiceRole.entities.ProductReview.filter(
      { store_id: store.id, is_approved: true },
      { sort: "-created_date", limit: 12 },
    );

    const listRatings = await ratingsMap(base44.asServiceRole.entities, store.id, products.map((row) => row.id));

    return {
      store: publicStore(store, onlineEnabled, await pixelsFor(base44.asServiceRole.entities, store)),
      products: products
        .filter(isLive)
        .map((product) => ({
          ...publicProduct(product, store.inventory_tracking_enabled !== false),
          rating_average: listRatings[product.id]?.average || 0,
          rating_count: listRatings[product.id]?.count || 0,
        })),
      categories: categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug || "" })),
      testimonials: asArray(reviewRows)
        .filter((review) => String(review.comment || "").trim())
        .map((review) => ({
          id: review.id,
          customer_name: review.customer_name || "",
          rating: Math.min(5, Math.max(1, round(review.rating))),
          comment: review.comment || "",
          product_name: review.product_name || "",
        })),
      home_document: pages[0]?.document || null,
      home_seo: pages[0]?.seo || null,
    };
  });

// صفحة القسم: الفلترة والترتيب على الخادم، والصفحة تعرض النتائج فقط.
const CATEGORY_SORTS = {
  newest: "-created_date",
  price_asc: "price",
  price_desc: "-price",
  best: "-sold_count",
};

export const getPublicCategory = createServerFn({ method: "GET" })
  .validator(
    z.object({
      slug: z.string().min(1).max(120),
      categorySlug: z.string().min(1).max(160),
      sort: z.enum(["newest", "price_asc", "price_desc", "best"]).optional().nullable(),
      min_price: z.number().min(0).max(100000000).optional().nullable(),
      max_price: z.number().min(0).max(100000000).optional().nullable(),
      in_stock: z.boolean().optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const store = await findStore(base44, data.slug);
    if (!store) return null;
    const db = base44.asServiceRole.entities;

    const categories = asArray(
      await db.ProductCategory.filter({ store_id: store.id }, { sort: "sort_order", limit: 50 }),
    );
    const category = categories.find((item) => item.slug === data.categorySlug);

    const base = {
      store: publicStore(store, false, await pixelsFor(base44.asServiceRole.entities, store)),
      categories: categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug || "" })),
      category: category
        ? {
            id: category.id,
            name: category.name,
            slug: category.slug || "",
            description: category.description || "",
          }
        : null,
    };

    if (!category) return { ...base, products: [], price_range: { min: 0, max: 0 } };

    const scope = { store_id: store.id, is_active: true, category_id: category.id };
    const query = { ...scope };

    const priceFilter = {};
    if (typeof data.min_price === "number") priceFilter.$gte = data.min_price;
    if (typeof data.max_price === "number") priceFilter.$lte = data.max_price;
    if (Object.keys(priceFilter).length) query.price = priceFilter;

    // منتجات بالخيارات قد يكون مخزونها في الخيارات، ومنتج بلا تتبّع يُباع دائماً،
    // فلا يُستبعد أي منهما من «المتوفر فقط».
    if (data.in_stock) {
      query.$or = [{ stock_quantity: { $gt: 0 } }, { has_variants: true }, { track_inventory: false }];
    }

    const [page, lowest, highest] = await Promise.all([
      db.Product.filter(query, { sort: CATEGORY_SORTS[data.sort] || CATEGORY_SORTS.newest, limit: 60 }),
      db.Product.filter(scope, { sort: "price", limit: 1 }),
      db.Product.filter(scope, { sort: "-price", limit: 1 }),
    ]);

    return {
      ...base,
      products: asArray(page).filter(isLive).map((product) => publicProduct(product, store.inventory_tracking_enabled !== false)),
      price_range: {
        min: round(asArray(lowest)[0]?.price),
        max: round(asArray(highest)[0]?.price),
      },
    };
  });

export const getPublicProduct = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(120), productSlug: z.string().min(1).max(160) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const store = await findStore(base44, data.slug);
    if (!store) return null;

    const products = asArray(
      await base44.asServiceRole.entities.Product.filter({
        store_id: store.id,
        slug: data.productSlug,
        is_active: true,
      }),
    );
    const product = products[0];
    if (!product || !isLive(product)) return null;
    const tracked = store.inventory_tracking_enabled !== false;

    const variants = asArray(
      await base44.asServiceRole.entities.ProductVariant.filter({ product_id: product.id }),
    );
    const onlineEnabled = await onlinePaymentsAvailable(base44);

    const reviews = asArray(
      await base44.asServiceRole.entities.ProductReview.filter(
        { product_id: product.id, is_approved: true },
        { sort: "-created_date", limit: 30 },
      ),
    );
    const ratingCount = reviews.length;
    const ratingAverage = ratingCount
      ? Math.round((reviews.reduce((sum, item) => sum + round(item.rating), 0) / ratingCount) * 10) / 10
      : 0;

    const db = base44.asServiceRole.entities;
    const [productPages, storeProducts, categoryRows] = await Promise.all([
      db.ThemePage.filter({ store_id: store.id, surface: "product", target_id: product.id }, { limit: 1 }),
      db.Product.filter({ store_id: store.id, is_active: true }, { sort: "-created_date", limit: 24 }),
      db.ProductCategory.filter({ store_id: store.id }, { limit: 50 }),
    ]);

    // منتجات مشابهة: نفس القسم أولاً، ثم بقية المتجر إن لم يكفِ العدد.
    const relatedRows = product.category_id
      ? asArray(
          await db.Product.filter(
            { store_id: store.id, is_active: true, category_id: product.category_id, id: { $ne: product.id } },
            { sort: "-sold_count", limit: 8 },
          ),
        )
      : [];
    if (relatedRows.length < 4) {
      asArray(storeProducts).forEach((row) => {
        if (relatedRows.length >= 8 || row.id === product.id) return;
        if (relatedRows.some((item) => item.id === row.id)) return;
        relatedRows.push(row);
      });
    }
    const category = asArray(categoryRows).find((row) => row.id === product.category_id);

    // أسئلة الزبائن المنشورة + منتجات البيع المتقاطع + تقييمات القوائم.
    const [questionRows, crossRows] = await Promise.all([
      db.ProductQuestion.filter(
        { store_id: store.id, product_id: product.id, status: "published" },
        { sort: "-created_date", limit: 20 },
      ),
      db.ProductCrossSell.filter({ store_id: store.id, product_id: product.id }, { sort: "position", limit: 8 }),
    ]);
    const crossIds = asArray(crossRows).map((row) => row.related_id).filter(Boolean);
    const crossProducts = crossIds.length
      ? asArray(
          await db.Product.filter({ store_id: store.id, is_active: true, id: { $in: crossIds } }, { limit: 8 }),
        )
      : [];
    const listRatings = await ratingsMap(db, store.id, [
      ...asArray(storeProducts).map((row) => row.id),
      ...relatedRows.map((row) => row.id),
    ]);
    const withRating = (row) => ({
      ...publicProduct(row, tracked),
      rating_average: listRatings[row.id]?.average || 0,
      rating_count: listRatings[row.id]?.count || 0,
    });

    // العرض الإضافي المتاح لهذا المنتج، يظهر كخيار داخل فورم الطلب.
    const bumpOffers = asArray(
      await db.OrderBump.filter({ store_id: store.id, is_active: true }, { sort: "sort_order", limit: 20 }),
    );
    const bump = await resolveBumpOffer(db, store, matchBump(bumpOffers, { productId: product.id }));

    return {
      store: publicStore(store, onlineEnabled, await pixelsFor(base44.asServiceRole.entities, store)),
      sections: resolveDocument(asArray(productPages)[0]?.document, "product", store.template || "atelier"),
      page_seo: asArray(productPages)[0]?.seo || null,
      products: asArray(storeProducts).filter(isLive).map(withRating),
      related: relatedRows.filter(isLive).slice(0, 8).map(withRating),
      cross_sell: crossProducts.filter(isLive).map(withRating),
      questions: asArray(questionRows).map((row) => ({
        id: row.id,
        customer_name: row.customer_name || "زبون",
        question: row.question || "",
        answer: row.answer || "",
        created_date: row.created_date,
      })),
      category: category ? { name: category.name || "", slug: category.slug || "" } : null,
      product: publicProduct(product, tracked),
      bump,
      variants: variants.map((v) => ({
        id: v.id,
        size: v.size || "",
        color: v.color || "",
        stock_quantity: round(v.stock_quantity),
        price: round(v.price_override || product.price),
      })),
      reviews: reviews.map((review) => ({
        id: review.id,
        customer_name: review.customer_name || "",
        rating: round(review.rating),
        comment: review.comment || "",
        images: review.images || [],
        audio_url: review.audio_url || "",
        verified: Boolean(review.order_id),
        created_date: review.created_date,
      })),
      rating_average: ratingAverage,
      rating_count: ratingCount,
      shipping_policy: store.shipping_policy || "",
      returns_policy: store.returns_policy || "",
    };
  });

export const getPublicLanding = createServerFn({ method: "GET" })
  .validator(z.object({ landingSlug: z.string().min(1).max(200) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;

    const rows = asArray(await db.ProductLanding.filter({ slug: data.landingSlug }, { limit: 1 }));
    const landing = rows[0];
    if (!landing) return null;

    // حالة النشر: المسودة لا تظهر للزوار، والمجدولة تظهر في وقتها فقط.
    const publishStatus = landing.publish_status || (landing.is_published === false ? "draft" : "published");
    if (publishStatus === "draft") return null;
    if (publishStatus === "scheduled") {
      const publishTime = landing.publish_at ? new Date(landing.publish_at).getTime() : 0;
      if (!publishTime || publishTime > Date.now()) return null;
    }

    const store = asArray(await db.Store.filter({ id: landing.store_id }))[0];
    if (!store || !store.is_published || store.is_suspended) return null;

    const product = await db.Product.get(landing.product_id).catch(() => null);
    if (!product || !product.is_active) return null;

    const onlineEnabled = await onlinePaymentsAvailable(base44);

    // العرض الإضافي: يُحلّ على الخادم بسعره المحفوظ، لا بما يرسله المتصفح.
    let bump = null;
    const bumpConfig = landing.order_bump;
    if (bumpConfig?.enabled && bumpConfig.product_id) {
      const bumpProduct = await db.Product.get(bumpConfig.product_id).catch(() => null);
      const bumpPrice = round(bumpConfig.price) > 0 ? round(bumpConfig.price) : round(bumpProduct?.price);
      if (
        bumpProduct &&
        bumpProduct.is_active &&
        bumpProduct.store_id === store.id &&
        !bumpProduct.has_variants &&
        bumpPrice > 0
      ) {
        bump = {
          product_id: bumpProduct.id,
          name: bumpProduct.name,
          image: bumpProduct.images?.[0] || "",
          price: bumpPrice,
          title: bumpConfig.title || "",
        };
      }
    }

    // عرض ما بعد الطلب (Upsell): منتج ثانٍ يُقترح بعد إرسال الطلب، بسعره المحفوظ على الصفحة.
    let upsell = null;
    const upsellConfig = landing.order_upsell;
    if (upsellConfig?.enabled && upsellConfig.product_id) {
      const upsellProduct = await db.Product.get(upsellConfig.product_id).catch(() => null);
      const upsellPrice = round(upsellConfig.price) > 0 ? round(upsellConfig.price) : round(upsellProduct?.price);
      if (
        upsellProduct &&
        upsellProduct.is_active &&
        upsellProduct.store_id === store.id &&
        !upsellProduct.has_variants &&
        upsellPrice > 0
      ) {
        upsell = {
          product_id: upsellProduct.id,
          name: upsellProduct.name,
          image: upsellProduct.images?.[0] || "",
          price: upsellPrice,
          compare_price: round(upsellProduct.price),
          title: upsellConfig.title || "",
          note: upsellConfig.note || "",
          cta_text: upsellConfig.cta_text || "أضفه إلى طلبي",
        };
      }
    }

    // عرض بديل (Downsell): يُعرض إذا رفض الزبون العرض الأول.
    let downsell = null;
    const downsellConfig = landing.order_downsell;
    if (downsellConfig?.enabled && downsellConfig.product_id) {
      const downProduct = await db.Product.get(downsellConfig.product_id).catch(() => null);
      const downPrice = round(downsellConfig.price) > 0 ? round(downsellConfig.price) : round(downProduct?.price);
      if (
        downProduct &&
        downProduct.is_active &&
        downProduct.store_id === store.id &&
        !downProduct.has_variants &&
        downPrice > 0
      ) {
        downsell = {
          product_id: downProduct.id,
          name: downProduct.name,
          image: downProduct.images?.[0] || "",
          price: downPrice,
          compare_price: round(downProduct.price),
          title: downsellConfig.title || "",
          note: downsellConfig.note || "",
          cta_text: downsellConfig.cta_text || "أضفه إلى طلبي",
          timer_seconds: round(downsellConfig.timer_seconds),
        };
      }
    }

    const landingForm = await resolveStoreForm(db, store, landing);

    const [landingPages, storeProducts] = await Promise.all([
      db.ThemePage.filter({ store_id: store.id, surface: "landing", target_id: landing.id }, { limit: 1 }),
      db.Product.filter({ store_id: store.id, is_active: true }, { sort: "-created_date", limit: 24 }),
    ]);
    const savedDocument = asArray(landingPages)[0]?.document;

    return {
      store: publicStore(store, onlineEnabled, await pixelsFor(base44.asServiceRole.entities, store)),
      products: asArray(storeProducts).filter(isLive).map((row) => publicProduct(row, store.inventory_tracking_enabled !== false)),
      product: publicProduct(product, store.inventory_tracking_enabled !== false),
      hasSavedDocument: Boolean(savedDocument),
      page_seo: asArray(landingPages)[0]?.seo || null,
      sections: savedDocument
        ? resolveDocument(savedDocument, "landing", store.template || "atelier")
        : landingDefaultDocument(landing, landing.design),
      landing: {
        slug: landing.slug,
        headline: landing.headline || product.name,
        subheadline: landing.subheadline || product.short_description || "",
        description: landing.description || "",
        blocks: sanitizeBlocks(landing.blocks),
        images: (landing.images || []).filter(Boolean),
        benefits: (landing.benefits || []).filter(Boolean),
        faq: (landing.faq || []).filter((item) => item?.question && item?.answer),
        cta_text: landing.cta_text || "اطلب الآن",
        guarantee_text: landing.guarantee_text || "",
        delivery_text: landing.delivery_text || "",
        design: landing.design || "classic",
        seo_title: landing.seo_title || "",
        seo_description: landing.seo_description || "",
        share_image: landing.share_image || "",
        publish_status: publishStatus,
        publish_at: landing.publish_at || "",
        funnel_id: landing.funnel_id || "",
        campaign_id: landing.campaign_id || "",
        order_form: landingForm.form,
        form_id: landing.form_id || "",
        form_settings: landingForm.settings,
        order_bump: bump,
        order_upsell: upsell,
        order_downsell: downsell,
        thankyou_template: landing.thankyou_template || "tracking",
        custom_css: landing.custom_css || "",
      },
    };
  });

const itemSchema = z.object({
  product_id: z.string().min(1).max(64),
  variant_id: z.string().max(64).optional().nullable(),
  quantity: z.number().int().min(1).max(50),
});

export const placePublicOrder = createServerFn({ method: "POST" })
  .validator(
    z.object({
      slug: z.string().min(1).max(120),
      items: z.array(itemSchema).min(1).max(20),
      full_name: z.string().min(2).max(80),
      phone: z.string().min(8).max(20),
      secondary_phone: z.string().max(20).optional().nullable(),
      // التاجر يتحكم في خانات التوصيل: قد تكون الولاية أو العنوان معطّلة في فورم متجره.
      wilaya_code: z.string().max(8).optional().nullable(),
      municipality: z.string().max(80).optional().nullable(),
      address: z.string().max(300).optional().nullable(),
      delivery_type: z.enum(["home", "office"]).optional().nullable(),
      office_name: z.string().max(120).optional().nullable(),
      payment_method: z.string().min(1).max(30),
      coupon_code: z.string().max(24).optional().nullable(),
      bump: z.boolean().optional().nullable(),
      bump_id: z.string().max(64).optional().nullable(),
      bundle_label: z.string().max(60).optional().nullable(),
      funnel: z
        .object({
          id: z.string().max(64),
          step_id: z.string().max(40),
          step_index: z.number().int().min(0).max(30).optional(),
          session_token: z.string().min(8).max(64),
        })
        .optional()
        .nullable(),
      notes: z.string().max(400).optional().nullable(),
      landing_slug: z.string().max(200).optional().nullable(),
      custom_answers: z
        .array(z.object({ key: z.string().max(40), value: z.string().max(300) }))
        .max(20)
        .optional()
        .nullable(),
      origin: z.string().max(200).optional().nullable(),
      contact_hint: z.string().max(120).optional().nullable(),
      elapsed_ms: z.number().min(0).max(3600000).optional().nullable(),
      session_token: z.string().max(80).optional().nullable(),
      device_token: z.string().max(80).optional().nullable(),
      referrer: z.string().max(300).optional().nullable(),
      utm_source: z.string().max(80).optional().nullable(),
      utm_medium: z.string().max(80).optional().nullable(),
      utm_campaign: z.string().max(80).optional().nullable(),
      utm_content: z.string().max(80).optional().nullable(),
      utm_term: z.string().max(80).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    enforceRateLimit("place_order", { limit: 20, windowMs: 10 * 60 * 1000 });
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const appOrigin = requestOrigin() || safeOrigin(data.origin) || "";

    const store = await findStore(base44, data.slug);
    if (!store) throw new Error("المتجر غير متاح حالياً");

    // فورم الطلب الديناميكي: تعريف محفوظ من باني النماذج (لا نسخة ثانية)، وإلا
    // تعريف الصفحة، وإلا فورم المتجر.
    let landingRow = null;
    if (data.landing_slug) {
      const landingRows = asArray(
        await db.ProductLanding.filter({ slug: data.landing_slug, store_id: store.id }, { limit: 1 }),
      );
      landingRow = landingRows[0] || null;
    }
    const resolvedForm = await resolveStoreForm(db, store, landingRow);
    const orderForm = resolvedForm.form;
    const formSettings = resolvedForm.settings;

    const checkedAnswers = validateAnswers(orderForm, data.custom_answers || []);
    if (!checkedAnswers.ok) throw new Error(checkedAnswers.error);

    // منع الإرسال المزدوج من نفس الجلسة (نافذة 10 دقائق).
    if (data.session_token) {
      const recent = asArray(
        await db.Order.filter(
          { store_id: store.id, session_token: data.session_token },
          { sort: "-created_date", limit: 1 },
        ),
      )[0];
      if (recent && Date.now() - new Date(recent.created_date || 0).getTime() < 10 * 60 * 1000) {
        throw new Error("تم إرسال هذا الطلب بالفعل. لا تعده من فضلك.");
      }
    }

    // فحص السبام لا يرفض الطلب: يُحفظ معلّقاً (held) حتى يراجعه البائع.
    // المستوى والقواعد والقوائم تُقرأ من إعدادات المتجر؛ الطلبات المحتجزة لا
    // تُحسب في حد الخطة ولا تخرج إلى البكسلات.
    const meta = requestMeta();
    const spamSetting =
      asArray(await db.StoreSetting.filter({ store_id: store.id }, { limit: 1 }).catch(() => []))[0] || {};
    const spamLevel = spamSetting.spam_level || "standard";
    const spamRules =
      Array.isArray(spamSetting.spam_rules) && spamSetting.spam_rules.length
        ? spamSetting.spam_rules
        : ["honeypot", "fast_fill", "invalid_phone", "blocked_customer"];
    const guards = asArray(await db.SpamBlock.filter({ store_id: store.id }, { limit: 400 }).catch(() => []));
    const phoneKey = digits(data.phone).slice(-9);
    const deviceKey = String(data.device_token || "").slice(0, 80);
    const matchesGuard = (row) =>
      (row.type === "phone" && row.value === phoneKey) ||
      (row.type === "ip" && !!meta.ip && row.value === meta.ip) ||
      (row.type === "device" && !!deviceKey && row.value === deviceKey);
    const trustedVisitor = guards.some((row) => row.kind === "trusted" && matchesGuard(row));

    const spamFlags = [];
    if (spamLevel !== "off" && !trustedVisitor) {
      if (spamRules.includes("honeypot") && formSettings.honeypot !== false && String(data.contact_hint || "").trim()) {
        spamFlags.push("honeypot");
      }
      if (
        spamRules.includes("fast_fill") &&
        typeof data.elapsed_ms === "number" &&
        data.elapsed_ms < (formSettings.min_fill_ms ?? 3000)
      ) {
        spamFlags.push("fast_fill");
      }
      if (spamRules.includes("invalid_phone") && !isValidDzPhone(data.phone)) spamFlags.push("invalid_phone");
      const blockedPhone = asArray(
        await db.BlockedCustomer.filter({ store_id: store.id, phone: digits(data.phone) }, { limit: 1 }),
      )[0];
      if (spamRules.includes("blocked_customer") && blockedPhone) spamFlags.push("blocked_customer");
      if (guards.some((row) => row.kind === "block" && matchesGuard(row))) spamFlags.push("blocked_list");
      const noAgent = !String(meta.userAgent || "").trim();
      if (spamLevel === "strict" && (noAgent || spamRules.includes("no_user_agent")) && noAgent) {
        spamFlags.push("no_user_agent");
      }
    }
    const held = spamFlags.length > 0;

    // تنظيف الطلبات المعلّقة بعد 30 يوماً (لا تبقى في اللوحة للأبد).
    const staleBefore = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    await db.Order.deleteMany({ store_id: store.id, status: "held", created_date: { $lt: staleBefore } }).catch(
      () => null,
    );

    let quota = { subscription: null, over_quota: false };
    try {
      quota = await assertOrderQuota(db, store.id);
    } catch {
      // الطلبات المعلّقة لا تُحسب في حد الباقة، فتُقبل للمراجعة.
      if (!held) throw new Error("المتجر غير متاح مؤقتاً. يرجى التواصل مع البائع.");
    }
    const subscription = quota.subscription;

    // المتاجر تعمل بالدفع عند الاستلام فقط؛ الدفع الإلكتروني مخصص لاشتراكات المنصة.
    if (data.payment_method !== "cod") {
      throw new Error("الدفع عند الاستلام هو طريقة الدفع الوحيدة المتاحة في المتاجر");
    }

    const lineItems = [];
    let subtotal = 0;
    let costTotal = 0;

    const seenProducts = new Set();
    const minQuantity = round(formSettings.min_quantity);
    const maxQuantity = round(formSettings.max_quantity);
    for (const item of data.items) {
      if (seenProducts.has(item.product_id)) throw new Error("لا يمكن إضافة نفس المنتج مرتين في الطلب");
      seenProducts.add(item.product_id);
      if (minQuantity && item.quantity < minQuantity) {
        throw new Error(`الحد الأدنى للكمية هو ${minQuantity}`);
      }
      if (maxQuantity && item.quantity > maxQuantity) {
        throw new Error(`الحد الأقصى للكمية هو ${maxQuantity}`);
      }

      const product = await db.Product.get(item.product_id).catch(() => null);
      if (!product || product.store_id !== store.id || !product.is_active) {
        throw new Error("أحد المنتجات غير متوفر");
      }
      if (asArray(product.excluded_wilayas).includes(data.wilaya_code)) {
        throw new Error("لا نوصّل هذا المنتج إلى الولاية المختارة");
      }

      let variant = null;
      if (item.variant_id) {
        variant = await db.ProductVariant.get(item.variant_id).catch(() => null);
        if (!variant || variant.product_id !== product.id) throw new Error("الخيار المحدد غير متوفر");
      }

      const unitPrice = round(
        tierPrice(variant?.price_override || product.price, product.quantity_prices, item.quantity),
      );
      // متجر أو منتج بلا تتبّع مخزون لا يُرفض طلبه بسبب رصيد؛ التأكيد هو الذي يخصم فعلياً.
      if (store.inventory_tracking_enabled !== false && product.track_inventory !== false) {
        const available = product.has_variants
          ? round(variant?.stock_quantity ?? 0)
          : round(product.stock_quantity);
        if (available < item.quantity) {
          throw new Error(`الكمية المطلوبة من «${product.name}» غير متوفرة`);
        }
      }

      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      costTotal += round(product.cost_price) * item.quantity;

      lineItems.push({
        product_id: product.id,
        variant_id: variant?.id || "",
        product_name: product.name,
        variant_label: [variant?.size, variant?.color].filter(Boolean).join(" / "),
        image_url: product.images?.[0] || "",
        quantity: item.quantity,
        unit_price: unitPrice,
        cost_price: round(product.cost_price),
        category_id: product.category_id || "",
        line_total: lineTotal,
        bundle_label: data.bundle_label || "",
        is_bump: false,
        is_upsell: false,
      });
    }

    // العرض الإضافي (Order Bump): سعره من الصفحة المحفوظة، والكمية واحدة دائماً.
    const bumpConfig = landingRow?.order_bump;
    if (data.bump && bumpConfig?.enabled && bumpConfig.product_id) {
      const bumpProduct = await db.Product.get(bumpConfig.product_id).catch(() => null);
      if (bumpProduct && bumpProduct.is_active && bumpProduct.store_id === store.id && !bumpProduct.has_variants) {
        const tracked =
          store.inventory_tracking_enabled !== false && bumpProduct.track_inventory !== false;
        if (!tracked || round(bumpProduct.stock_quantity) >= 1) {
          const bumpPrice = round(bumpConfig.price) > 0 ? round(bumpConfig.price) : round(bumpProduct.price);
          subtotal += bumpPrice;
          costTotal += round(bumpProduct.cost_price);
          lineItems.push({
            product_id: bumpProduct.id,
            variant_id: "",
            product_name: `${bumpProduct.name} — عرض إضافي`,
            variant_label: "",
            image_url: bumpProduct.images?.[0] || "",
            quantity: 1,
            unit_price: bumpPrice,
            cost_price: round(bumpProduct.cost_price),
            line_total: bumpPrice,
          });
        }
      }
    }

    // عرض إضافي من كيان OrderBump: يخصّ منتجاً أو صفحة هبوط أو كل المتجر.
    let bumpTotal = 0;
    if (data.bump_id) {
      const offers = asArray(
        await db.OrderBump.filter({ store_id: store.id, is_active: true }, { sort: "sort_order", limit: 20 }),
      );
      const offer = offers.find((row) => row.id === data.bump_id) || null;
      const applies =
        offer &&
        (offer.applies_to === "all" ||
          (offer.applies_to === "product" && offer.target_id === data.items[0]?.product_id) ||
          (offer.applies_to === "landing" && offer.target_id === (landingRow?.id || "")));
      if (applies) {
        const resolved = await resolveBumpOffer(db, store, offer);
        const bumpProduct = resolved ? await db.Product.get(resolved.product_id).catch(() => null) : null;
        if (resolved && bumpProduct) {
          subtotal += resolved.price;
          costTotal += round(bumpProduct.cost_price);
          lineItems.push({
            product_id: bumpProduct.id,
            variant_id: "",
            product_name: `${bumpProduct.name} — عرض إضافي`,
            variant_label: "",
            image_url: resolved.image || "",
            quantity: 1,
            unit_price: resolved.price,
            cost_price: round(bumpProduct.cost_price),
            line_total: resolved.price,
            bundle_label: "",
            is_bump: true,
            is_upsell: false,
          });
          bumpTotal = resolved.price;
        }
      }
    }

    const giftThreshold = round(store.gift_threshold);
    if (giftThreshold > 0 && store.gift_product_id && subtotal >= giftThreshold) {
      const gift = await db.Product.get(store.gift_product_id).catch(() => null);
      if (gift && gift.store_id === store.id && gift.is_active) {
        lineItems.push({
          product_id: gift.id,
          variant_id: "",
          product_name: `${gift.name} — هدية`,
          variant_label: "",
          image_url: gift.images?.[0] || "",
          quantity: 1,
          unit_price: 0,
          cost_price: 0,
          line_total: 0,
          bundle_label: "",
          is_bump: false,
          is_upsell: false,
        });
      }
    }

    let discountTotal = 0;
    let appliedCoupon = null;
    if (data.coupon_code) {
      const code = normalizeCouponCode(data.coupon_code);
      const coupon = code
        ? asArray(await db.Coupon.filter({ store_id: store.id, code, is_active: true }, { limit: 1 }))[0]
        : null;
      if (coupon) {
        const phoneDigits = digits(data.phone);
        const history = phoneDigits
          ? asArray(await db.Order.filter({ store_id: store.id, phone: phoneDigits }, { limit: 200 })).filter(
              (row) => row.status !== "cancelled" && row.status !== "refused",
            )
          : [];
        const result = checkCoupon(coupon, subtotal, {
          items: lineItems.map((line) => ({
            product_id: line.product_id,
            category_id: line.category_id || "",
            line_total: line.line_total,
          })),
          customer_orders: history.length,
          customer_uses: history.filter((row) => row.coupon_code === coupon.code).length,
        });
        if (!result.ok) throw new Error(result.error);
        discountTotal = result.discount;
        appliedCoupon = coupon;
      }
    }

    let deliveryFee = round(store.default_delivery_fee ?? 500);
    if (data.wilaya_code) {
      const wilayas = asArray(await db.Wilaya.filter({ code: data.wilaya_code }));
      const wilayaRow = wilayas[0];
      if (wilayaRow?.delivery_fee_default) deliveryFee = round(wilayaRow.delivery_fee_default);
      // التوصيل إلى المكتب له سعره الخاص إن حدده الأدمن، وإلا سعر المنزل.
      if (data.delivery_type === "office" && round(wilayaRow?.delivery_fee_office) > 0) {
        deliveryFee = round(wilayaRow.delivery_fee_office);
      }
    }
    const freeDeliveryThreshold = round(store.free_delivery_threshold);
    if (freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold) deliveryFee = 0;

    const total = Math.max(0, subtotal - discountTotal + deliveryFee);
    const phone = digits(data.phone);
    const wilayaName = data.wilaya_code
      ? asArray(await db.Wilaya.filter({ code: data.wilaya_code }))[0]?.name_ar || ""
      : "";

    const existing = asArray(await db.Customer.filter({ store_id: store.id, phone }));
    let customerId = existing[0]?.id;
    if (existing[0]) {
      await db.Customer.update(existing[0].id, {
        full_name: data.full_name,
        secondary_phone: data.secondary_phone || existing[0].secondary_phone || "",
        wilaya_code: data.wilaya_code,
        wilaya_name: wilayaName,
        municipality: data.municipality || "",
        address: data.address,
        orders_count: (existing[0].orders_count || 0) + 1,
        total_spent: round(existing[0].total_spent) + total,
        last_order_date: new Date().toISOString(),
      });
    } else {
      const created = await db.Customer.create({
        store_id: store.id,
        full_name: data.full_name,
        phone,
        secondary_phone: data.secondary_phone || "",
        wilaya_code: data.wilaya_code,
        wilaya_name: wilayaName,
        municipality: data.municipality || "",
        address: data.address,
        orders_count: 1,
        total_spent: total,
        last_order_date: new Date().toISOString(),
      });
      customerId = created.id;
    }

    // منع التكرار: نفس الهاتف ونفس المنتج خلال النافذة المحددة في الفورم.
    const dedupeDays = Number(formSettings.dedupe_days ?? 7);
    let duplicate = null;
    if (dedupeDays > 0 && lineItems.length) {
      const since = new Date(Date.now() - dedupeDays * 24 * 60 * 60 * 1000).toISOString();
      const productIds = [...new Set(lineItems.map((line) => line.product_id).filter(Boolean))];
      const priorItems = productIds.length
        ? asArray(
            await db.OrderItem.filter(
              { store_id: store.id, product_id: { $in: productIds } },
              { limit: 200 },
            ).catch(() => []),
          )
        : [];
      const priorIds = [...new Set(priorItems.map((line) => line.order_id).filter(Boolean))];
      if (priorIds.length) {
        const priorOrders = asArray(
          await db.Order
            .filter(
              {
                store_id: store.id,
                id: { $in: priorIds },
                phone,
                created_date: { $gte: since },
              },
              { sort: "-created_date", limit: 20 },
            )
            .catch(() => []),
        );
        const match = priorOrders.find((row) => row.is_test !== true) || null;
        if (match) duplicate = { id: match.id, number: match.order_number || "" };
      }
    }

    const orderNumber = generateOrderNumber();
    const trackingToken = (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`).replace(/-/g, "");

    const order = await db.Order.create({
      store_id: store.id,
      order_number: orderNumber,
      tracking_token: trackingToken,
      customer_id: customerId,
      customer_name: data.full_name,
      phone,
      secondary_phone: data.secondary_phone || "",
      wilaya_code: data.wilaya_code,
      wilaya_name: wilayaName,
      municipality: data.municipality || "",
      address: data.address,
      delivery_type: data.delivery_type === "office" ? "office" : "home",
      office_name: data.delivery_type === "office" ? data.office_name || "" : "",
      items_count: lineItems.reduce((sum, i) => sum + i.quantity, 0),
      subtotal,
      cost_total: costTotal,
      coupon_code: appliedCoupon?.code || "",
      discount_total: discountTotal,
      delivery_fee: deliveryFee,
      total,
      payment_method: data.payment_method,
      payment_status: "unpaid",
      status: held ? "held" : "new",
      source: "store",
      source_page: data.landing_slug || "",
      custom_answers: checkedAnswers.answers,
      form_id: resolvedForm.row?.id || "",
      form_type: resolvedForm.row?.type || "order",
      is_test: false,
      session_token: data.session_token || "",
      fill_ms: round(data.elapsed_ms),
      ip_address: meta.ip,
      user_agent: meta.userAgent,
      referrer: (data.referrer || "").slice(0, 300),
      spam_flags: spamFlags,
      duplicate_of_id: duplicate?.id || "",
      duplicate_of_number: duplicate?.number || "",
      tags: duplicate ? ["مكرر"] : [],
      utm_source: (data.utm_source || "").slice(0, 80),
      utm_medium: (data.utm_medium || "").slice(0, 80),
      utm_campaign: (data.utm_campaign || "").slice(0, 80),
      utm_content: (data.utm_content || "").slice(0, 80),
      utm_term: (data.utm_term || "").slice(0, 80),
      bump_total: bumpTotal,
      funnel_id: data.funnel?.id || "",
      funnel_step_id: data.funnel?.step_id || "",
      funnel_session_token: data.funnel?.session_token || "",
      quota_over: quota.over_quota === true,
      stock_deducted: false,
      sold_count_counted: true,
      notes: data.notes || "",
    });

    if (appliedCoupon) {
      await db.Coupon.update(appliedCoupon.id, { used_count: round(appliedCoupon.used_count) + 1 });
    }

    await db.OrderItem.bulkCreate(
      lineItems.map((item) => ({ ...item, store_id: store.id, order_id: order.id })),
    );

    // تحليلات المسار: ربط الطلب بالجلسة التي أنتجته، وعدّاد إيراد المسار.
    if (data.funnel?.id && data.funnel.session_token) {
      const funnelRow = await db.Funnel.get(data.funnel.id).catch(() => null);
      if (funnelRow && funnelRow.store_id === store.id) {
        await db.FunnelSession.create({
          store_id: store.id,
          funnel_id: funnelRow.id,
          session_token: data.funnel.session_token,
          step_id: data.funnel.step_id,
          step_index: round(data.funnel.step_index),
          step_type: "checkout",
          event: "order",
          order_id: order.id,
          order_number: orderNumber,
          revenue: total,
        });
        await db.Funnel.update(funnelRow.id, {
          orders: round(funnelRow.orders) + 1,
          revenue: round(funnelRow.revenue) + total,
        });
      }
    }

    // عدّاد المبيعات الحقيقي لكل منتج — يغذّي قسم «الأكثر مبيعاً» في المتجر.
    await Promise.all(
      lineItems.map((item) =>
        db.Product.updateMany(
          { id: item.product_id, store_id: store.id },
          { $inc: { sold_count: round(item.quantity) } },
        ).catch(() => null),
      ),
    );

    // حدث الشراء لا يُرسل هنا: يُرسل مرة واحدة عند تأكيد الطلب (order-status.server)
    // بمعرّف حدث مشترك يمنع التكرار بين المتصفح والخادم.

    // الطلبات المعلّقة (held) لا تخرج إلى الأنظمة الخارجية ولا تُشغّل الأتمتة.
    if (!held) {
      await sendOrderWebhook({ base44: context.getBase44(), store, order, items: lineItems });
    }

    await db.OrderStatusHistory.create({
      store_id: store.id,
      order_id: order.id,
      from_status: "",
      to_status: held ? "held" : "new",
      note: held ? `طلب معلّق للاشتباه (${spamFlags.join("، ")})` : "طلب جديد من المتجر",
      changed_by: "المتجر",
    });

    // Marketing: queue the "new order" automations and attribute the order to
    // the last campaign message sent to this number (best effort, never blocks).
    if (!held) {
      await enqueueAutomationMessages(db, { store_id: store.id, trigger: "order_created", order });
      await attributeCampaignOrder(db, { store_id: store.id, phone, order });
    }

    const abandoned = asArray(
      await db.AbandonedCart.filter({ store_id: store.id, phone, status: "open" }, { limit: 1 }),
    )[0];
    if (abandoned) {
      await db.AbandonedCart.update(abandoned.id, {
        status: "recovered",
        recovered_order_number: orderNumber,
      });
    }

    await db.Notification.create({
      store_id: store.id,
      title: held ? "طلب مشبوه معلّق" : duplicate ? "طلب مكرر" : "طلب جديد",
      message: held
        ? `طلب ${orderNumber} من ${data.full_name} معلّق للمراجعة (${spamFlags.join("، ")})`
        : duplicate
          ? `طلب ${orderNumber} من ${data.full_name} مكرر للطلب ${duplicate.number}`
          : `طلب ${orderNumber} من ${data.full_name} بمبلغ ${round(total)} دج`,
      type: "order",
      is_read: false,
      link: `/orders/${order.id}`,
    });

    await autoAssignOrder(db, store.id, order);

    // Email failures must never block a customer order.
    await sendNewOrderEmail({
      base44,
      store,
      order,
      items: lineItems,
      origin: appOrigin,
    }).catch(() => {});

    if (subscription && !held) {
      await db.SellerSubscription.update(subscription.id, {
        orders_used: (subscription.orders_used || 0) + 1,
      });
    }

    base44.analytics.track({ eventName: "order_created" });

    return {
      order_number: orderNumber,
      tracking_token: trackingToken,
      total,
      subtotal,
      discount_total: discountTotal,
      coupon_code: appliedCoupon?.code || "",
      delivery_fee: deliveryFee,
      payment_url: "",
    };
  });

export const getStorePolicies = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(120) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const store = await findStore(base44, data.slug);
    if (!store || store.is_published === false || store.is_suspended) return null;
    return {
      store: publicStore(store),
      shipping_policy: store.shipping_policy || "",
      returns_policy: store.returns_policy || "",
    };
  });

export const getOrderConfirmation = createServerFn({ method: "GET" })
  .validator(z.object({ token: z.string().min(6).max(80) }))
  .handler(async ({ data, context }) => {
    enforceRateLimit("order_confirmation", { limit: 60, windowMs: 10 * 60 * 1000 });
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const orders = asArray(await db.Order.filter({ tracking_token: data.token }));
    const order = orders[0];
    if (!order) return null;

    const [store] = asArray(await db.Store.filter({ id: order.store_id }));
    const items = asArray(await db.OrderItem.filter({ order_id: order.id }));
    // صفحة الشكر يخصّصها التاجر من لوحته: نقرأ إعدادها مع الطلب نفسه.
    const [thankYou] = asArray(await db.StoreThankYou.filter({ store_id: order.store_id }, { limit: 1 }));

    return {
      order_id: order.id,
      order_number: order.order_number,
      status: order.status,
      total: round(order.total),
      subtotal: round(order.subtotal),
      discount_total: round(order.discount_total),
      coupon_code: order.coupon_code || "",
      delivery_fee: round(order.delivery_fee),
      payment_method: order.payment_method || "cod",
      payment_status: order.payment_status || "unpaid",
      payment_url: order.payment_url || "",
      created_date: order.created_date,
      store_name: store?.name || "",
      store_slug: store?.slug || "",
      store_phone: store?.phone || "",
      store_whatsapp: store?.whatsapp || "",
      wilaya_name: order.wilaya_name || "",
      delivery_type: order.delivery_type || "home",
      office_name: order.office_name || "",
      store_language: store?.default_language === "fr" ? "fr" : "ar",
      store_template: store?.template || "",
      store_logo_url: store?.logo_url || "",
      store_primary_color: store?.primary_color || "",
      store_secondary_color: store?.secondary_color || "",
      thank_you: thankYou && thankYou.is_enabled !== false
        ? {
            badge_text: thankYou.badge_text || "",
            title: thankYou.title || "",
            message: thankYou.message || "",
            image_url: thankYou.image_url || "",
            next_step_text: thankYou.next_step_text || "",
            cta_label: thankYou.cta_label || "",
            cta_url: thankYou.cta_url || "",
            show_order_number: thankYou.show_order_number !== false,
            show_summary: thankYou.show_summary !== false,
          }
        : null,
      items: items.map((i) => ({ name: i.product_name, variant: i.variant_label || "", quantity: i.quantity, line_total: round(i.line_total) })),
    };
  });

export const getPublicContent = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const db = context.getBase44().asServiceRole.entities;
  const [plans, testimonials, faqs, settings] = await Promise.all([
    db.SubscriptionPlan.filter({ is_active: true }, { sort: "sort_order", limit: 20 }),
    db.Testimonial.filter({ is_published: true }, { sort: "sort_order", limit: 6 }),
    db.Faq.filter({ is_published: true }, { sort: "sort_order", limit: 12 }),
    db.PlatformSetting.list({ limit: 1 }),
  ]);

  const setting = asArray(settings)[0] || {};

  return {
    brand: setting.brand_name || "DzOrder",
    contact: {
      email: setting.support_email || "",
      phone: setting.support_phone || "",
      whatsapp: setting.whatsapp_number || "",
    },
    trial_days: round(setting.trial_days) || 7,
    plans: asArray(plans).map((plan) => ({
      id: plan.id,
      slug: plan.slug || "",
      name: plan.name,
      description: plan.description || "",
      price: round(plan.price_monthly),
      price_monthly: round(plan.price_monthly),
      price_yearly: round(plan.price_yearly),
      trial_days: round(plan.trial_days),
      period: plan.price_monthly ? "شهرياً" : plan.trial_days ? `${plan.trial_days} يوم` : "مجاناً",
      tagline: plan.slug === "pro" ? "الأكثر اختياراً من بائعي فيسبوك" : plan.slug === "trial" ? "جرّب كل شيء بدون التزام" : "",
      features: plan.features || [],
      limits: plan.limits || {},
      max_products: plan.max_products || 0,
      max_orders_per_month: plan.max_orders_per_month || 0,
      highlighted: plan.slug === "pro",
    })),
    testimonials: asArray(testimonials).map((item) => ({ name: item.name, role: item.role || "", quote: item.quote })),
    faqs: asArray(faqs).map((item) => ({ q: item.question, a: item.answer })),
  };
});


export const trackOrder = createServerFn({ method: "POST" })
  .validator(
    z.object({
      order_number: z.string().min(4).max(40),
      // رقم الطلب وحده لا يكفي: آخر أربعة أرقام من هاتف الزبون شرط إلزامي.
      phone_last4: z.string().regex(/^\d{4}$/, "أدخل آخر 4 أرقام من رقم الهاتف"),
    }),
  )
  .handler(async ({ data, context }) => {
    enforceRateLimit("track_order", { limit: 30, windowMs: 10 * 60 * 1000 });
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;

    const orders = asArray(
      await db.Order.filter({ order_number: data.order_number.trim().toUpperCase() }),
    );
    const order = orders[0];
    if (!order) return { found: false };
    const storedDigits = digits(order.phone);
    if (storedDigits.length < 4 || storedDigits.slice(-4) !== data.phone_last4) return { found: false };

    const history = asArray(
      await db.OrderStatusHistory.filter({ order_id: order.id }, { sort: "created_date", limit: 20 }),
    );
    const items = asArray(await db.OrderItem.filter({ order_id: order.id }));
    const [store] = asArray(await db.Store.filter({ id: order.store_id }));
    const [company] = order.delivery_company_id
      ? asArray(await db.DeliveryCompany.filter({ id: order.delivery_company_id }, { limit: 1 }))
      : [];

    return {
      found: true,
      order_number: order.order_number,
      status: order.status,
      total: round(order.total),
      created_date: order.created_date,
      wilaya_name: order.wilaya_name || "",
      items_count: order.items_count || 0,
      delivery_company_name: order.delivery_company_name || company?.name || "",
      delivery_company_phone: company?.phone || "",
      tracking_url: company?.tracking_url || "",
      office_name: order.office_name || "",
      tracking_number: order.tracking_number || "",
      store_name: store?.name || "",
      store_phone: store?.phone || "",
      items: items.map((i) => ({ name: i.product_name, quantity: i.quantity })),
      timeline: history.map((h) => ({ status: h.to_status, note: h.note || "", date: h.created_date })),
    };
  });

// عرض ما بعد الطلب: الزبون يوافق على منتج إضافي بعد إرسال الطلب.
// كل شيء يُحلّ على الخادم من صفحة الهبوط المحفوظة، ورابط التتبع هو الإذن الوحيد، ومرة واحدة فقط.
export const applyPublicUpsell = createServerFn({ method: "POST" })
  .validator(
    z.object({
      token: z.string().min(8).max(64),
      kind: z.enum(["upsell", "downsell"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    enforceRateLimit("public_upsell", { limit: 20, windowMs: 10 * 60 * 1000 });
    const db = context.getBase44().asServiceRole.entities;

    const order = asArray(await db.Order.filter({ tracking_token: data.token }, { limit: 1 }))[0];
    if (!order) throw new Error("الطلب غير موجود");
    const kind = data.kind === "downsell" ? "downsell" : "upsell";
    if (kind === "upsell" && order.upsell_applied) return { ok: true, already: true, total: round(order.total) };
    if (!["new", "pending"].includes(order.status)) throw new Error("لا يمكن إضافة العرض بعد تأكيد الطلب");

    const landing = order.source_page
      ? asArray(
          await db.ProductLanding.filter({ slug: order.source_page, store_id: order.store_id }, { limit: 1 }),
        )[0]
      : null;
    const config = kind === "downsell" ? landing?.order_downsell : landing?.order_upsell;
    if (!config?.enabled || !config.product_id) throw new Error("لا يوجد عرض إضافي على هذا الطلب");

    const product = await db.Product.get(config.product_id).catch(() => null);
    if (!product || product.store_id !== order.store_id || !product.is_active || product.has_variants) {
      throw new Error("العرض الإضافي غير متوفر حالياً");
    }

    const store = asArray(await db.Store.filter({ id: order.store_id }, { limit: 1 }))[0];
    if (
      store?.inventory_tracking_enabled !== false &&
      product.track_inventory !== false &&
      round(product.stock_quantity) < 1
    ) {
      throw new Error("العرض الإضافي نفد من المخزون");
    }

    const price = round(config.price) > 0 ? round(config.price) : round(product.price);
    if (price <= 0) throw new Error("العرض الإضافي غير متوفر حالياً");

    await db.OrderItem.create({
      store_id: order.store_id,
      order_id: order.id,
      product_id: product.id,
      variant_id: "",
      product_name: `${product.name} — ${kind === "downsell" ? "عرض بديل" : "عرض بعد الطلب"}`,
      variant_label: "",
      image_url: product.images?.[0] || "",
      quantity: 1,
      unit_price: price,
      cost_price: round(product.cost_price),
      line_total: price,
      is_upsell: true,
    });

    const subtotal = round(order.subtotal) + price;
    const total = Math.max(0, round(order.total) + price);
    await db.Order.update(order.id, {
      subtotal,
      total,
      items_count: round(order.items_count) + 1,
      ...(kind === "downsell"
        ? { downsell_applied: true, downsell_total: price }
        : { upsell_applied: true, upsell_total: price }),
    });

    await db.Product.updateMany(
      { id: product.id, store_id: order.store_id },
      { $inc: { sold_count: 1 } },
    ).catch(() => null);

    return { ok: true, total, price, name: product.name };
  });

// النشرة البريدية: زائر المتجر يترك بريده، ويُحفظ مرة واحدة لكل متجر.
export const subscribeNewsletter = createServerFn({ method: "POST" })
  .validator(z.object({ storeId: z.string().min(1).max(64), email: z.string().email().max(160) }))
  .handler(async ({ data, context }) => {
    enforceRateLimit("newsletter", { limit: 5, windowMs: 60 * 60 * 1000 });
    const db = context.getBase44().asServiceRole.entities;
    const store = asArray(await db.Store.filter({ id: data.storeId }, { limit: 1 }))[0];
    if (!store || store.is_published === false || store.is_suspended) throw new Error("المتجر غير متوفر");

    const email = data.email.trim().toLowerCase();
    const existing = asArray(
      await db.NewsletterSubscriber.filter({ store_id: store.id, email }, { limit: 1 }),
    )[0];
    if (existing) {
      if (!existing.is_active) await db.NewsletterSubscriber.update(existing.id, { is_active: true });
      return { ok: true, already: true };
    }

    await db.NewsletterSubscriber.create({ store_id: store.id, email, source: "storefront", is_active: true });
    return { ok: true, already: false };
  });