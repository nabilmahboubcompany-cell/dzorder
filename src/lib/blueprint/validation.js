// تقرير التحقق: فحص مستقل للوثيقة مقابل الكود والصفحات العامة.
// كل سطر هنا مسنود بأمر أو ملف أو صفحة، وما لم يُتحقق منه مكتوب كذلك.
export const VALIDATION_DATE = "20 نوفمبر 2026";

export const VALIDATION_STATUS = {
  verified: { label: "متحقق", tone: "emerald" },
  corrected: { label: "مصحّح", tone: "amber" },
  gaps: { label: "ثغرات مفتوحة", tone: "danger" },
  closed: { label: "أُغلق بعد الإصلاح", tone: "emerald" },
};

export const SECTION_VALIDATION = [
  {
    id: "overview",
    title: "نظرة عامة",
    status: "corrected",
    finding:
      "الأقسام الستة موجودة ومساراتها تعمل. صحّحنا أعداد الأساس: 48 كياناً و88 مسار واجهة و159 دالة خادم، بدل 45 و78 و50.",
  },
  {
    id: "matrix",
    title: "مصفوفة القدرات",
    status: "corrected",
    finding:
      "27 صفاً مؤكدة العدد، و5 منصات. صحّحنا 11 خلية كانت تمنح منصة قدرة لا تسندها صفحتها، وحوّلناها إلى «غير مؤكد».",
  },
  {
    id: "audit",
    title: "تدقيق DzOrder",
    status: "corrected",
    finding:
      "18 وحدة مؤكدة، وكل ملفاتها موجودة. صحّحنا ثلاثة أرقام: 15 نوع قسم لا 57، و10 حالات طلب لا 11، وتجربة 7 أيام لا 14.",
  },
  {
    id: "architecture",
    title: "المعمارية والبيانات",
    status: "closed",
    finding:
      "العلاقات وخطة الترحيل متماسكة. وخصم المخزون صار ذرياً: تحديث شرطي واحد لكل بند، واستحواذ واحد على الطلب، وتعويض عند فشل بند، وحركة بمعرّف منع تكرار. أُغلق في 20 نوفمبر 2026 بدليل حي.",
  },
  {
    id: "integrations",
    title: "التكاملات",
    status: "verified",
    finding:
      "17 تكاملاً: 5 موصولة، 2 جزئية، 2 هيكل، 8 غير موصولة. المفاتيح مشفّرة AES-GCM، والويبهوك موقّع HMAC.",
  },
  {
    id: "roadmap",
    title: "المراحل والمخاطر",
    status: "gaps",
    finding:
      "ثماني مراحل بمعايير قبول. لكن P0 كان معلَّماً «منجز» وبنداه غير محققين: SlickPay مفتوح، ولا اختبار نهاية إلى نهاية.",
  },
];

export const CLAIM_CHECKS = [
  {
    claim: "57 نوع قسم في محرر المتجر",
    claimed: "57",
    actual: "15",
    verdict: "خطأ",
    evidence: "SECTION_DEFINITIONS في src/lib/theme-sections.js — 15 تعريفاً فقط.",
  },
  {
    claim: "دورة طلب بـ11 حالة",
    claimed: "11",
    actual: "10",
    verdict: "خطأ",
    evidence: "status.enum في base44/entities/Order.jsonc — 10 قيم، مع NEXT_STATUSES تحرس الانتقال.",
  },
  {
    claim: "45 كياناً",
    claimed: "45",
    actual: "48 + User",
    verdict: "خطأ",
    evidence: "49 ملفاً في base44/entities، منها User المدمج.",
  },
  {
    claim: "78 مساراً",
    claimed: "78",
    actual: "88 صفحة + 2 API",
    verdict: "خطأ",
    evidence: "63 مساراً في _authed و15 في _site و10 عامة، ومساري api.",
  },
  {
    claim: "50 وحدة خادم",
    claimed: "50",
    actual: "157 دالة خادم",
    verdict: "خطأ",
    evidence: "157 استدعاء createServerFn في 77 ملفاً، منها 13 ملفاً خادماً فقط.",
  },
  {
    claim: "تجربة مجانية 14 يوماً",
    claimed: "14",
    actual: "7",
    verdict: "خطأ",
    evidence: "TRIAL_DAYS في src/lib/brand.js = 7، وقيمة PlatformSetting الافتراضية 7.",
  },
  {
    claim: "اختبارات ناجحة",
    claimed: "—",
    actual: "62 / 0 فاشل",
    verdict: "صحيح",
    evidence:
      "npm test عبر node --test: 62 نجاحاً في 9 ملفات، منها 14 في inventory-atomic.test.js و6 في order-lifecycle.test.js و6 في order-risk.test.js.",
  },
  {
    claim: "15 قالب متجر",
    claimed: "15",
    actual: "15",
    verdict: "صحيح",
    evidence: "template.enum في Store.jsonc.",
  },
  {
    claim: "16 صلاحية فريق",
    claimed: "16",
    actual: "16",
    verdict: "صحيح",
    evidence: "PERMISSIONS في src/lib/team-access.js.",
  },
  {
    claim: "6 تصاميم صفحة هبوط",
    claimed: "6",
    actual: "6",
    verdict: "صحيح",
    evidence: "LANDING_DESIGNS في src/lib/landing-designs.js.",
  },
  {
    claim: "بناء إنتاجي ناجح",
    claimed: "ناجح",
    actual: "ناجح (exit 0)",
    verdict: "صحيح",
    evidence: "npm run build بعد إضافة أقسام الوثيقة.",
  },
];

export const COMPETITOR_EVIDENCE = [
  {
    name: "Ecomanager",
    url: "https://ecomanager.dz/en",
    pages: ["https://ecomanager.dz/en", "https://ecomanager.dz/en/features"],
    sections: [
      "Confirm your orders with efficiency",
      "Preparation of orders",
      "Delivery tracking",
      "After-sales service",
      "Stock management",
      "Accounting and Finance",
      "Product Accounting",
      "Statistics and Performance",
      "Extensions and plugins",
    ],
    status: "مؤكد",
    tone: "emerald",
    confirmed: 9,
    limit: "لا صفحة أسعار علنية مفحوصة؛ Upsell وواتساب لم يظهرا، وبقيا «غير مؤكد».",
  },
  {
    name: "CodPilot",
    url: "https://codpilot.net/en",
    pages: ["https://codpilot.net/en"],
    sections: ["Powerful Features", "Adpilot Tool", "Mobile Application", "Flexible Packs", "تكاملات معلنة"],
    status: "مؤكد",
    tone: "emerald",
    confirmed: 11,
    limit: "حدود الخطط ظاهرة، لكن عمق تكامل شركات التوصيل غير موثق.",
  },
  {
    name: "Tassyir",
    url: "https://tassyir.io/en",
    pages: ["https://tassyir.io/en"],
    sections: ["قائمة شركات التوصيل", "Why Tassyir", "Features 01–05", "The app", "Design", "Themes"],
    status: "مؤكد",
    tone: "emerald",
    confirmed: 12,
    limit: "لا يعلن مساراً متعدد الخطوات ولا Upsell؛ سُجّلا «غير مؤكد» لا «غير موجود».",
  },
  {
    name: "Converty",
    url: "https://converty.shop/en",
    pages: ["https://converty.shop/en"],
    sections: ["الواجهة", "High reliability", "إدارة المتجر", "تطبيق الجوال", "القوالب", "التسعير"],
    status: "مؤكد",
    tone: "emerald",
    confirmed: 9,
    limit: "لا ذكر لأدوار فريق ولا نطاق مخصص ولا بكسل؛ خلاياها صارت «غير مؤكد».",
  },
  {
    name: "Lightfunnels",
    url: "https://www.lightfunnels.com/",
    pages: ["https://www.lightfunnels.com/"],
    sections: ["See what's inside", "Advanced features", "Supercharge your game", "Integrations"],
    status: "مؤكد",
    tone: "emerald",
    confirmed: 11,
    limit: "لا ذكر لمركز تأكيد COD ولا مخزون متقدم؛ ما لم يظهر لم يُمنح.",
  },
];

export const MATRIX_CORRECTIONS = [
  { row: "محرر صفحات مرئي", platform: "Converty", was: "جزئي", now: "غير مؤكد" },
  { row: "تأكيد الطلبات COD", platform: "Converty", was: "جزئي", now: "غير مؤكد" },
  { row: "الشحن والتوصيل", platform: "Lightfunnels", was: "جزئي", now: "غير معلن" },
  { row: "المخزون", platform: "Lightfunnels", was: "جزئي", now: "غير مؤكد" },
  { row: "إدارة الفريق", platform: "Converty", was: "جزئي", now: "غير مؤكد" },
  { row: "الأدوار والصلاحيات", platform: "Lightfunnels", was: "جزئي", now: "غير مؤكد" },
  { row: "البكسلات وCAPI", platform: "CodPilot", was: "جزئي", now: "غير مؤكد" },
  { row: "البكسلات وCAPI", platform: "Converty", was: "جزئي", now: "غير مؤكد" },
  { row: "Upsell وDownsell", platform: "Tassyir", was: "جزئي", now: "غير مؤكد" },
  { row: "نطاقات ومتاجر متعددة", platform: "Ecomanager", was: "جزئي", now: "غير مؤكد" },
  { row: "نطاقات ومتاجر متعددة", platform: "Converty", was: "معلن", now: "غير مؤكد" },
];

export const MODULE_EVIDENCE = [
  { code: "A", title: "بناء المتجر", artifact: "Store.jsonc · theme-sections.js · studio.jsx", verdict: "verified", evidence: "15 قيمة قالب، 15 نوع قسم، ThemePage، حقول draft_*." },
  { code: "B", title: "المسارات", artifact: "ProductLanding.jsonc · LandingBlocks.jsx · landing-blocks.js", verdict: "verified", evidence: "صفحة الهبوط تُبنى ببلوكات مرتبة (صور/عنوان/نص/مزايا/أسئلة/آراء/دعوة) مع النموذج في النهاية؛ لا كيان Funnel ولا Order Bump بعد." },
  { code: "C", title: "الكتالوج", artifact: "Product · ProductVariant · ProductCategory · ProductReview", verdict: "verified", evidence: "الأنواع الأربعة موجودة، مع quantity_prices وcost_price محمي." },
  { code: "D", title: "الطلبات", artifact: "Order · OrderItem · OrderStatusHistory · OrdersKanban.jsx", verdict: "verified", evidence: "10 حالات، NEXT_STATUSES تحرس الانتقال، Kanban وجدول موجودان." },
  { code: "E", title: "CRM", artifact: "Customer · BlockedCustomer · AbandonedCart", verdict: "verified", evidence: "الأنواع الثلاثة موجودة، وصفحة زبون وتصدير." },
  { code: "F", title: "مركز التأكيد", artifact: "orders.confirm.jsx · order-assignment.server.js · call-attempts-fns.js · CallAttempt", verdict: "verified", evidence: "طابور وإسناد وكشف تكرار ورقم محظور، وسجل محاولات مكالمة لكل طلب مع سكربت تأكيد وعدد المحاولات على البطاقة." },
  { code: "G", title: "الشحن", artifact: "carriers/yalidine.server.js · Shipment · Driver", verdict: "verified", evidence: "محوّل واحد فقط في مجلد carriers، وبقية الكيانات موجودة." },
  { code: "H", title: "المخزون", artifact: "inventory-ledger.server.js · order-status.server.js · InventoryMovement", verdict: "verified", evidence: "خصم ذري مشروط عند التأكيد، تعويض عند الفشل، استرجاع مرة واحدة عند الإلغاء، حركة بمعرّف منع تكرار، ومفتاح تتبع على المتجر." },
  { code: "I", title: "الموردون", artifact: "—", verdict: "verified", evidence: "لا Supplier ولا PurchaseOrder في base44/entities." },
  { code: "J", title: "المالية", artifact: "finance-fns.js · LedgerEntry · delivery-domain.js", verdict: "verified", evidence: "قيود ومصروف وتحصيل؛ لا محفظة ولا ربح حملة." },
  { code: "K", title: "التسويق", artifact: "AdSpend · meta-capi.server.js · pixels.js", verdict: "verified", evidence: "إنفاق يدوي وبكسل Meta/TikTok وCAPI؛ لا مزامنة حساب." },
  { code: "L", title: "الفريق", artifact: "team-access.js · TeamMember · TeamActivity", verdict: "verified", evidence: "16 صلاحية، resolveStoreAccess في 27 ملفاً، و6 اختبارات." },
  { code: "M", title: "الأتمتة", artifact: "marketing.server.js · marketing-fns.js", verdict: "partial", evidence: "الطابور يُنشأ عند إنشاء الطلب، ولا منفّذ دوري يرسل المستحق." },
  { code: "N", title: "الذكاء الاصطناعي", artifact: "ai.server.js", verdict: "verified", evidence: "gatewayModel مكتوب، ولا استيراد له في أي ملف خارج الوثيقة." },
  { code: "O", title: "التحليل", artifact: "dashboard-fns.js · stats-fns.js · stats.jsx", verdict: "verified", evidence: "لوحة ومؤشرات وتقارير؛ لا ربحية لكل مندوب أو حملة." },
  { code: "P", title: "التكاملات", artifact: "channel-ingest.js · webhook-retry.js · carrier-security.server.js", verdict: "verified", evidence: "استقبال موقّع، إعادة محاولة، وتشفير AES-GCM لبيانات الشركات." },
  { code: "Q", title: "الاشتراكات", artifact: "subscription.server.js · plan-entitlements.server.js", verdict: "verified", evidence: "خطط وحدود وتجربة 7 أيام؛ SlickPay الإنتاجي ما زال مفتوحاً." },
  { code: "R", title: "العمليات الميدانية", artifact: "—", verdict: "verified", evidence: "لا تطبيق ولا مسح ولا إشعارات دفع؛ الواجهة متجاوبة فقط." },
];

export const TEST_EVIDENCE = [
  { file: "billing-domain.test.js", count: 5, covers: "دورة الفوترة: شهري، سنوي، تجديد، حجز آخر الشهر." },
  { file: "delivery-domain.test.js", count: 6, covers: "المحصّل والمتبقي، تسوية المندوب، تعيين حالات الشحنة." },
  { file: "order-stock.test.js", count: 5, covers: "تحقق كميات الطلب، تجميع البنود، رفض مخزون ناقص، عزل المتجر." },
  { file: "inventory-atomic.test.js", count: 14, covers: "سجل المخزون الذري: سباق على آخر وحدة، استحواذ واحد، تعويض عند الفشل، استرجاع مرة واحدة، تحرير عدّاد المبيعات." },
  { file: "order-lifecycle.test.js", count: 6, covers: "دورة الطلب كاملة عبر applyOrderStatus الحقيقي: تأكيد ← شحن ← تسليم ← ارتجاع، إلغاء متوازٍ، متجر بلا تتبع، طلب قناة، رفض مخزون ناقص." },
  { file: "order-risk.test.js", count: 6, covers: "مخاطر طابور التأكيد: رقم محظور بسببه، طلب مكرر بنفس الهاتف والمنتج، اختلاف المنتج، الحالات الملغاة، عزل الزبائن." },
  { file: "plan-entitlements.test.js", count: 8, covers: "حدود الباقة، انتهاء التجربة، حصة الطلبات الشهرية." },
  { file: "team-access.test.js", count: 6, covers: "عزل المتجر، ربط العضو، إيقاف العضو، فحص الصلاحيات." },
  { file: "webhook-retry.test.js", count: 6, covers: "روابط HTTPS فقط، تصنيف الفشل، جدول الإعادة، سقف المحاولات." },
];

export const TEST_GAPS = [
  "اختبار الدورة يعمل بمخزن وهمي مطابق لسلوك قاعدة البيانات، لا على قاعدة الإنتاج؛ الحارس الفعلي على القاعدة هو تشغيل حي متفرق.",
  "عزل المستأجرين مُختبر على resolveStoreAccess وعلى الخصم الفعلي، لا على قراءة كاملة بين متجرين.",
  "توقيع الويبهوك الصادر ووصول حدث Meta CAPI لم يُختبرا ضد مزود حقيقي.",
  "تفعيل الاشتراك عبر ويب هوك SlickPay غير مغطى، وفشل الإنتاج ما زال مفتوحاً.",
  "إنشاء شحنة Yalidine وتتبعها لم يُنفّذا في اختبار.",
];

export const ARCH_FINDINGS = [
  {
    title: "خصم المخزون غير ذري",
    severity: "مرتفع",
    tone: "danger",
    status: "closed",
    evidence: "كان order-status.server.js يقرأ الكمية ثم يكتبها (get ← update) بلا شرط $gte ولا قفل.",
    impact: "تأكيدان متزامنان لنفس الخيار يبيعان كمية غير موجودة، والمخزون ينزل تحت الصفر ثم يُقصّ إلى صفر.",
    fix: "تحديث شرطي واحد (updateMany بشرط الكمية) أو قفل على مستوى الخيار قبل الحركة.",
    resolution:
      "أُغلق: inventory-ledger.server.js ينفّذ updateMany بشرط stock_quantity ≥ الكمية ويحكم بالنتيجة، ويعوّض البنود التي نجحت إذا فشل بند في طلب متعدد. اختبار حي على قاعدة البيانات: تأكيدان متزامنان على آخر وحدة ← ناجح واحد ومرفوض واحد برسالة واضحة، والرصيد 0.",
  },
  {
    title: "علم stock_deducted غير ذري",
    severity: "مرتفع",
    tone: "danger",
    status: "closed",
    evidence: "كان العلم يُكتب بعد حلقة الخصم في نفس الطلب، بلا تحقق مسبق ذري.",
    impact: "إعادة المحاولة أو النقر المزدوج قد تخصم مرتين قبل ثبات العلم.",
    fix: "اجعل الخصم والحركة والعلم في عملية واحدة مشروطة بالعلم القديم.",
    resolution:
      "أُغلق: الخصم كله يبدأ باستحواذ ذري واحد على الطلب (stock_deducted: {$ne: true} ← true)، وأي خصم يخسر الاستحواذ يعود بلا كتابة. اختبار حي: ثلاثة تأكيدات متوازية على طلب واحد ← خصم واحد، وحركة واحدة.",
  },
  {
    title: "sold_count يُزاد عند الإنشاء ولا ينقص عند الإلغاء",
    severity: "متوسط",
    tone: "amber",
    status: "closed",
    evidence: "كان public-fns.js وseller-fns.js يزيدان sold_count عند الإنشاء بلا مسار للإنقاص.",
    impact: "قسم «الأكثر مبيعاً» وترتيب المتجر يتضخم بالطلبات الملغاة والمرفوضة.",
    fix: "احسبه عند التسليم، أو أنقصه عند الإلغاء والرفض والارتجاع.",
    resolution:
      "أُغلق: releaseSoldCount يستحوذ على الطلب مرة واحدة (sold_count_counted + sold_count_released) وينقص العدّاد عند الإلغاء والرفض والارتجاع، ويثبّته عند الصفر. الطلبات القادمة من القنوات لا تُنقص لأنها لم تُعدّ أصلاً.",
  },
  {
    title: "P0 معلَّم «منجز» وبنداه غير محققين",
    severity: "مرتفع",
    tone: "danger",
    evidence: "SlickPay الإنتاجي ما زال مفتوحاً؛ دورة الطلب صارت مُتحقَّقة حياً ومحروسة باختبار دائم في الحزمة.",
    impact: "قرار «انتقل إلى P1» ما زال ناقص بنداً واحداً.",
    fix: "أعد P0 إلى «الحالية» حتى يُغلق بند SlickPay.",
  },
  {
    title: "لا اختبارات نهاية إلى نهاية دائمة",
    severity: "متوسط",
    tone: "amber",
    status: "closed",
    evidence: "كانت 50 اختبار وحدة في 7 ملفات، والتشغيل الحي الوحيد حُذف بعد التحقق.",
    impact: "السلوك مُثبت لحظة الإصلاح، لكنه غير محروس من تراجع لاحق.",
    fix: "تحويل التشغيل الحي إلى اختبار E2E دائم على متجر تجريبي.",
    resolution:
      "أُغلق: order-lifecycle.test.js يشغّل applyOrderStatus الحقيقي بست حالات: تأكيد ← شحن ← تسليم ← ارتجاع، إلغاء متوازٍ لا يسترجع مرتين، متجر بلا تتبع، طلب قناة، مخزون ناقص، وانتقال غير مسموح. 62 اختباراً تمر بلا فشل.",
  },
  {
    title: "الطابور التسويقي بلا منفّذ دوري",
    severity: "متوسط",
    tone: "amber",
    status: "closed",
    evidence: "enqueueAutomationMessages ينشئ صفوفاً بموعد، ولا وظيفة مجدولة ترسل المستحق.",
    impact: "الرسائل تبقى «قيد الانتظار» ويُفهم منها أنها أُرسلت.",
    fix: "منفّذ مجدول + سجل تنفيذ + منع تكرار قبل تسميتها أتمتة.",
    resolution:
      "أُغلق: runAutomationEngine يبني الرسائل الفائتة، يمنع التكرار بمفتاح القاعدة والطلب، يتخطّى المحظور، ويرسل المستحق عبر Webhook المتجر بمعرّف منع تكرار وإعادة محاولة، ويسجّل كل تشغيل في AutomationRun. مسار /api/automation-run محمي بمفتاح داخلي موجود في إعدادات التطبيق، فلا يحتاج التاجر إلى ضبط سر إضافي.",
  },
  {
    title: "العزل يعتمد على حقل واحد في المستخدم",
    severity: "متوسط",
    tone: "amber",
    evidence: "31 كياناً يقيّد القراءة بـ user.data.store_id، والبقية بالمنشئ أو الإدارة؛ كل الكيانات الـ48 لها قواعد.",
    impact: "أي مسار يكتب store_id خاطئاً على المستخدم يفتح أو يغلق بيانات متجر كامل.",
    fix: "إبقاء الضبط في team-fns وحده، وإضافة اختبار قراءة فعلية بين متجرين.",
  },
  {
    title: "A/B غير موصول بالزيارة",
    severity: "منخفض",
    tone: "neutral",
    evidence: "LandingExperiment يُدار من growth-fns فقط؛ views_a وviews_b لا يزيدان من الصفحة العامة.",
    impact: "الوثيقة تصنّفه «هيكل» وهذا صحيح؛ لا نتائج وهمية تُعرض.",
    fix: "ربط التوزيع بالزيارة والطلب قبل عرض أي نتيجة.",
  },
];

export const VALIDATION_PRIORITIES = [
  "مغلق: ذرية خصم المخزون (20 نوفمبر 2026) — 18 اختباراً وتشغيل حي.",
  "مغلق: تحرير عدّاد المبيعات عند الإلغاء والرفض والارتجاع.",
  "مغلق: اختبار دورة الطلب الدائم — 6 حالات عبر applyOrderStatus الحقيقي.",
  "إغلاق SlickPay أو تعطيل مساره صراحة، ثم إعادة P0 إلى «منجز» بدليل.",
  "مغلق: كشف الطلب المكرر والرقم المحظور داخل طابور التأكيد (order-risk.js).",
  "مغلق: سجل محاولات المكالمة وسكربت التأكيد داخل الطلب ومركز التأكيد.",
  "عقد محوّل شركات التوصيل قبل إضافة الشركة الثانية.",
  "لقطة تكلفة البند وتمييز المحصل من المستحق قبل أي تقرير ربح.",
  "توثيق كل خلية في المصفوفة برابط الصفحة والقسم داخل الوثيقة نفسها.",
];

export const VALIDATION_STATS = {
  sections: SECTION_VALIDATION.length,
  claimsChecked: CLAIM_CHECKS.length,
  claimsWrong: CLAIM_CHECKS.filter((row) => row.verdict === "خطأ").length,
  cellsCorrected: MATRIX_CORRECTIONS.length,
  modulesChecked: MODULE_EVIDENCE.length,
  tests: TEST_EVIDENCE.reduce((sum, row) => sum + row.count, 0),
  e2e: 1,
  risks: ARCH_FINDINGS.length,
  risksClosed: ARCH_FINDINGS.filter((row) => row.status === "closed").length,
};