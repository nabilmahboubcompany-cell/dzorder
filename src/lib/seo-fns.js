import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const text = (value) => String(value ?? "").trim();

const ratio = (rows, test) => (rows.length ? rows.filter(test).length / rows.length : 0);

// مركز SEO: يقيس ما يملكه البائع فعلاً في بياناته، ولا يخترع أرقاماً.
// كل فحص له وزن، والنسبة الجزئية تُحسب في النتيجة (منتج بلا وصف يخفض الدرجة).
export const getSeoWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });

    const db = base44.asServiceRole.entities;
    const [productsRaw, landingsRaw] = await Promise.all([
      db.Product.filter({ store_id: store.id }, { sort: "-created_date", limit: 200 }),
      db.ProductLanding.filter({ store_id: store.id }, { limit: 100 }),
    ]);

    const products = asArray(productsRaw);
    const landings = asArray(landingsRaw);
    const published = landings.filter((landing) => landing.is_published !== false);

    const checks = [
      {
        key: "store_description",
        group: "المتجر",
        label: "وصف المتجر مكتوب",
        hint: "اكتب 80 حرفاً على الأقل يشرح ما تبيعه ومن أنت.",
        weight: 6,
        progress: text(store.description).length >= 80 ? 1 : 0,
        fixTo: "/store",
      },
      {
        key: "store_logo",
        group: "المتجر",
        label: "شعار المتجر",
        hint: "الشعار يظهر في التبويب ونتائج البحث.",
        weight: 4,
        progress: text(store.logo_url) ? 1 : 0,
        fixTo: "/store",
      },
      {
        key: "store_phone",
        group: "المتجر",
        label: "رقم هاتف للتواصل",
        hint: "يساعد الزبون ويظهر في صفحة التتبع.",
        weight: 3,
        progress: text(store.phone) ? 1 : 0,
        fixTo: "/store",
      },
      {
        key: "store_whatsapp",
        group: "المتجر",
        label: "واتساب مربوط",
        hint: "زر واتساب يرفع نسبة إتمام الطلب.",
        weight: 3,
        progress: text(store.whatsapp) ? 1 : 0,
        fixTo: "/store",
      },
      {
        key: "shipping_policy",
        group: "المتجر",
        label: "سياسة التوصيل",
        hint: "صفحة سياسة تظهر للزبون وتبني الثقة.",
        weight: 4,
        progress: text(store.shipping_policy).length >= 40 ? 1 : 0,
        fixTo: "/store",
      },
      {
        key: "returns_policy",
        group: "المتجر",
        label: "سياسة الاسترجاع",
        hint: "اشرح شروط الاسترجاع والاستبدال.",
        weight: 4,
        progress: text(store.returns_policy).length >= 40 ? 1 : 0,
        fixTo: "/store",
      },
      {
        key: "store_published",
        group: "المتجر",
        label: "المتجر منشور",
        hint: "المتجر غير المنشور لا يظهر لأي زائر.",
        weight: 6,
        progress: store.is_published !== false && !store.is_suspended ? 1 : 0,
        fixTo: "/store",
      },
      {
        key: "product_short",
        group: "المنتجات",
        label: "وصف قصير لكل منتج",
        hint: "الوصف القصير هو ما يظهر في نتائج البحث — 60 حرفاً على الأقل.",
        weight: 12,
        progress: ratio(products, (product) => text(product.short_description).length >= 60),
        fixTo: "/products",
      },
      {
        key: "product_image",
        group: "المنتجات",
        label: "صورة لكل منتج",
        hint: "منتج بلا صورة لا يُنقر عليه.",
        weight: 10,
        progress: ratio(products, (product) => (product.images || []).filter(Boolean).length > 0),
        fixTo: "/products",
      },
      {
        key: "product_description",
        group: "المنتجات",
        label: "وصف تفصيلي",
        hint: "200 حرف على الأقل: المقاسات، الاستخدام، ما يميزه.",
        weight: 10,
        progress: ratio(products, (product) => text(product.description).length >= 200),
        fixTo: "/products",
      },
      {
        key: "product_category",
        group: "المنتجات",
        label: "تصنيف لكل منتج",
        hint: "التصنيف يبني صفحات فلترة تظهر في البحث.",
        weight: 6,
        progress: ratio(products, (product) => Boolean(product.category_id)),
        fixTo: "/products/categories",
      },
      {
        key: "product_price",
        group: "المنتجات",
        label: "سعر ورابط صالح",
        hint: "كل منتج له سعر أكبر من صفر ورابط فرعي.",
        weight: 7,
        progress: ratio(products, (product) => Number(product.price) > 0 && Boolean(text(product.slug))),
        fixTo: "/products",
      },
      {
        key: "landing_published",
        group: "صفحات الهبوط",
        label: "صفحة هبوط منشورة",
        hint: "صفحة هبوط لكل منتج رئيسي ترفع نسبة التحويل.",
        weight: 6,
        progress: published.length > 0 ? 1 : 0,
        fixTo: "/landing",
      },
      {
        key: "landing_title",
        group: "صفحات الهبوط",
        label: "عنوان SEO لكل صفحة",
        hint: "العنوان الذي يظهر في نتائج البحث والمشاركة.",
        weight: 10,
        progress: ratio(published, (landing) => text(landing.seo_title).length >= 10),
        fixTo: "/landing",
      },
      {
        key: "landing_description",
        group: "صفحات الهبوط",
        label: "وصف SEO لكل صفحة",
        hint: "من 60 إلى 160 حرفاً يشرح العرض.",
        weight: 9,
        progress: ratio(published, (landing) => text(landing.seo_description).length >= 60),
        fixTo: "/landing",
      },
    ];

    const totalWeight = checks.reduce((sum, check) => sum + check.weight, 0);
    const earned = checks.reduce((sum, check) => sum + check.weight * check.progress, 0);
    const score = Math.round((earned / totalWeight) * 100);

    // أضعف المنتجات: كل نقص يُخصم ربعاً، والترتيب تصاعدي ليبدأ التاجر بالأسهل أثراً.
    const weakProducts = products
      .map((product) => {
        const issues = [];
        if (!(product.images || []).filter(Boolean).length) issues.push("بلا صورة");
        if (text(product.short_description).length < 60) issues.push("وصف قصير ناقص");
        if (text(product.description).length < 200) issues.push("وصف تفصيلي ناقص");
        if (!product.category_id) issues.push("بلا تصنيف");
        return {
          id: product.id,
          name: product.name,
          slug: product.slug || "",
          image: product.images?.[0] || "",
          price: Math.round(Number(product.price) || 0),
          is_active: product.is_active !== false,
          issues,
          score: Math.max(0, 100 - issues.length * 25),
        };
      })
      .filter((product) => product.issues.length)
      .sort((a, b) => a.score - b.score)
      .slice(0, 8);

    return {
      store: {
        name: store.name,
        slug: store.slug,
        logo_url: store.logo_url || "",
        is_published: store.is_published !== false && !store.is_suspended,
      },
      score,
      checks,
      products: weakProducts,
      stats: {
        products: products.length,
        landings: published.length,
        missing_short: products.filter((product) => text(product.short_description).length < 60).length,
        missing_image: products.filter((product) => !(product.images || []).filter(Boolean).length).length,
      },
    };
  });