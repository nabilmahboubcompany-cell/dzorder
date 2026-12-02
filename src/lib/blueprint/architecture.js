// المعمارية الموحدة: الوحدات، علاقات البيانات، خطة الكيانات، وخطة الترحيل.
// القاعدة الحاكمة: لا مصدر حقيقة مزدوج، ولا كيان جديد إذا كان التوسيع آمناً.
export const ARCH_PRINCIPLES = [
  "كل سجل تشغيلي يحمل store_id، والوصول يُفلتر على الخادم لا في الواجهة.",
  "الطلب هو محور الربط: المنتج والزبون والشحنة والحملة والموظف يشيرون إليه بنفس المعرّفات.",
  "الحالة التشغيلية والحالة المالية منفصلتان: delivered لا تعني paid.",
  "المخزون لا يُخصم إلا بحركة مسجّلة، والحجز ليس خصماً.",
  "كل تكامل خارجي يمر عبر طبقة محوّل واحدة، ولا يُستدعى مزود من الواجهة.",
  "كل إجراء آلي أو مالي يترك سجلاً قابلاً للتدقيق.",
];

export const ARCH_MODULES = [
  {
    key: "store",
    name: "بناء المتجر",
    purpose: "هوية المتجر وأقسامه ونشره.",
    entities: ["Store", "ThemePage"],
    dependsOn: [],
  },
  {
    key: "funnels",
    name: "المسارات والعروض",
    purpose: "توجيه الزائر عبر خطوات حتى الطلب.",
    entities: ["ProductLanding", "LandingExperiment", "Funnel (جديد)", "Offer (جديد)"],
    dependsOn: ["store", "catalog"],
  },
  {
    key: "catalog",
    name: "الكتالوج",
    purpose: "المنتج وخياراته وتصنيفاته وتقييماته.",
    entities: ["Product", "ProductVariant", "ProductCategory", "ProductReview"],
    dependsOn: ["store"],
  },
  {
    key: "orders",
    name: "الطلبات",
    purpose: "دورة حياة الطلب من الإنشاء إلى التسليم.",
    entities: ["Order", "OrderItem", "OrderStatusHistory"],
    dependsOn: ["catalog", "crm", "store"],
  },
  {
    key: "crm",
    name: "الزبائن",
    purpose: "تاريخ الزبون وقرار الثقة.",
    entities: ["Customer", "BlockedCustomer", "AbandonedCart"],
    dependsOn: ["store"],
  },
  {
    key: "confirmation",
    name: "مركز التأكيد",
    purpose: "تحويل طلب جديد إلى طلب مؤكد بأقل رفض.",
    entities: ["Order", "CallAttempt (جديد)", "ConfirmationScript (جديد)"],
    dependsOn: ["orders", "crm"],
  },
  {
    key: "shipping",
    name: "الشحن",
    purpose: "إنشاء شحنة وتتبعها وتحصيلها.",
    entities: ["Shipment", "DeliveryCompany", "DeliveryRate", "CarrierIntegration", "Driver", "DriverSettlement"],
    dependsOn: ["orders"],
  },
  {
    key: "inventory",
    name: "المخزون",
    purpose: "رصيد صحيح لكل مستودع مع حركة موثقة وخصم ذري مشروط بالكمية.",
    entities: ["InventoryMovement", "Warehouse (جديد)", "StockReservation (جديد)", "StockTransfer (جديد)"],
    dependsOn: ["catalog"],
  },
  {
    key: "suppliers",
    name: "الموردون",
    purpose: "شراء البضاعة وتكلفتها الحقيقية.",
    entities: ["Supplier (جديد)", "PurchaseOrder (جديد)", "GoodsReceipt (جديد)"],
    dependsOn: ["inventory", "catalog"],
  },
  {
    key: "finance",
    name: "المالية",
    purpose: "التمييز بين المنشأ والمسلَّم والمحصل والصافي.",
    entities: ["Expense", "LedgerEntry", "PaymentRecord", "WalletTransaction (جديد)"],
    dependsOn: ["orders", "shipping", "marketing"],
  },
  {
    key: "marketing",
    name: "التسويق",
    purpose: "ربط الإنفاق بالطلب المسلَّم.",
    entities: ["AdSpend", "AdAccount (جديد)", "Campaign (جديد)", "MessageCampaign", "CampaignRecipient"],
    dependsOn: ["orders"],
  },
  {
    key: "automation",
    name: "الأتمتة",
    purpose: "تنفيذ قواعد على أحداث حقيقية.",
    entities: ["AutomationRule", "AutomationRun (جديد)", "MessageCampaign"],
    dependsOn: ["orders", "marketing"],
  },
  {
    key: "team",
    name: "الفريق",
    purpose: "من يعمل وماذا يرى.",
    entities: ["TeamMember", "TeamActivity"],
    dependsOn: ["store"],
  },
  {
    key: "ai",
    name: "الذكاء الاصطناعي",
    purpose: "مساعدة بحدود وصلاحيات.",
    entities: ["AiUsage (جديد)", "AiRun (جديد)"],
    dependsOn: ["catalog", "orders"],
  },
  {
    key: "analytics",
    name: "التحليل",
    purpose: "قرار من أرقام محسوبة على الخادم.",
    entities: ["تجميعات على الكيانات القائمة"],
    dependsOn: ["orders", "finance", "marketing"],
  },
  {
    key: "integrations",
    name: "التكاملات",
    purpose: "دخول وخروج بيانات موثوق.",
    entities: ["ChannelConnection", "ChannelInbound", "WebhookDelivery", "CarrierIntegration"],
    dependsOn: ["orders", "shipping"],
  },
  {
    key: "billing",
    name: "الاشتراكات",
    purpose: "دخل متكرر وحدود واضحة.",
    entities: ["SubscriptionPlan", "SellerSubscription", "PaymentRecord"],
    dependsOn: [],
  },
  {
    key: "mobile",
    name: "العمليات الميدانية",
    purpose: "قرار ومهمة من الهاتف.",
    entities: ["Device (جديد)", "PushToken (جديد)"],
    dependsOn: ["orders", "shipping"],
  },
];

export const RELATIONS = [
  { from: "Store", to: "Product / Order / Customer", rule: "1 : N — كل سجل تشغيلي يحمل store_id", guard: "فلترة خادمية إلزامية" },
  { from: "Order", to: "OrderItem", rule: "1 : N — البنود تحمل لقطة الاسم والسعر والتكلفة", guard: "لا يُعدّل البند بعد التسليم" },
  { from: "Order", to: "OrderStatusHistory", rule: "1 : N — كل تغيير حالة يترك سطراً", guard: "سجل ملحق فقط" },
  { from: "Order", to: "Shipment", rule: "1 : N — إعادة الإرسال بعد المرتجع", guard: "شحنة نشطة واحدة" },
  { from: "Order", to: "Customer", rule: "N : 1 — الربط بالهاتف المطبع", guard: "منع تكرار الزبون" },
  { from: "Product", to: "ProductVariant", rule: "1 : N — الخيار هو مصدر المخزون عند تعدد المقاسات", guard: "سعر الخيار يتجاوز سعر المنتج" },
  { from: "Product", to: "InventoryMovement", rule: "1 : N — كل تغيير رصيد له حركة", guard: "الحركة لا تُحذف" },
  { from: "AdSpend", to: "Order", rule: "N : 1 عبر campaign + UTM", guard: "نسبة الإسناد تُسجَّل على الطلب" },
  { from: "TeamMember", to: "Order", rule: "1 : N عبر assigned_to_id", guard: "الصلاحية تُفحص على الخادم" },
  { from: "SubscriptionPlan", to: "SellerSubscription", rule: "1 : N", guard: "الحدود تُقرأ من الباقة لا من الواجهة" },
];

export const ENTITY_PLAN = [
  { entity: "Store", action: "توسيع", change: "إضافة نطاق فرعي، حالة نشر، وسياسة إسناد افتراضية", risk: "منخفض" },
  { entity: "Product", action: "توسيع", change: "باركود، مجموعة (Collection)، وزن للشحن", risk: "منخفض" },
  { entity: "ProductVariant", action: "توسيع", change: "باركود ومخزون لكل مستودع عبر الحركة", risk: "منخفض" },
  { entity: "Order", action: "توسيع", change: "utm_source/medium/campaign، attribution_ratio، duplicate_of", risk: "متوسط" },
  { entity: "OrderItem", action: "توسيع", change: "لقطة تكلفة البضاعة وخصم الباندل", risk: "متوسط" },
  { entity: "Shipment", action: "توسيع", change: "carrier_status_raw، last_movement_at، label_url", risk: "منخفض" },
  { entity: "InventoryMovement", action: "توسيع", change: "warehouse_id، reservation_id، reason", risk: "متوسط" },
  { entity: "Customer", action: "توسيع", change: "segment، ltv، delivered_count، refused_count", risk: "منخفض" },
  { entity: "TeamMember", action: "توسيع", change: "shift، commission_rate، marketing/automation permissions", risk: "منخفض" },
  { entity: "AutomationRule", action: "توسيع", change: "conditions، actions، last_run_at، provider", risk: "متوسط" },
  { entity: "CallAttempt", action: "جديد", change: "order_id، agent، نتيجة، مدة، ملاحظة", risk: "منخفض" },
  { entity: "ReturnRequest", action: "جديد", change: "order_id، سبب، قرار، مخزون، قيد عكسي", risk: "متوسط" },
  { entity: "Warehouse", action: "جديد", change: "اسم، عنوان، حالة، مستودع افتراضي", risk: "متوسط" },
  { entity: "StockReservation", action: "جديد", change: "order_id، variant، كمية، انتهاء", risk: "متوسط" },
  { entity: "Supplier", action: "جديد", change: "اسم، هاتف، شروط دفع، رصيد", risk: "منخفض" },
  { entity: "PurchaseOrder", action: "جديد", change: "مورد، بنود، حالة، استلام", risk: "متوسط" },
  { entity: "WalletTransaction", action: "جديد", change: "نوع، مبلغ، مرجع، رصيد بعد", risk: "مرتفع" },
  { entity: "AdAccount", action: "جديد", change: "منصة، معرّف، توكن مشفّر، حالة", risk: "مرتفع" },
  { entity: "Funnel", action: "جديد", change: "خطوات مرتبة، شروط، عروض", risk: "مرتفع" },
  { entity: "AutomationRun", action: "جديد", change: "قاعدة، هدف، نتيجة، وقت", risk: "منخفض" },
];

export const MIGRATION_STEPS = [
  {
    order: 1,
    title: "نقطة استعادة",
    action: "تصدير نسخة من كل الكيانات المستخدمة قبل أي كتابة مخطط، والاحتفاظ بها خارج التطبيق.",
    safety: "قراءة فقط، لا تعديل.",
  },
  {
    order: 2,
    title: "إضافة حقول اختيارية فقط",
    action: "كل توسيع يبدأ بحقل غير مطلوب بقيمة افتراضية، فلا ينكسر أي سجل قديم.",
    safety: "السجلات القديمة تُقرأ كما هي.",
  },
  {
    order: 3,
    title: "تعبئة رجعية محدودة",
    action: "سكربت يملأ الحقول الجديدة من البيانات القائمة (مثل تكلفة البند من تكلفة المنتج) بدفعات صغيرة.",
    safety: "كل دفعة تُتحقق بعدها بعدّ السجلات.",
  },
  {
    order: 4,
    title: "قراءة مزدوجة قبل الكتابة",
    action: "الشاشات الجديدة تقرأ الحقل الجديد مع القديم، وتكتب الجديد فقط بعد ثبات النتيجة.",
    safety: "إمكانية الرجوع بإخفاء الواجهة دون فقد بيانات.",
  },
  {
    order: 5,
    title: "تفعيل القيود",
    action: "بعد ثبات البيانات، تصبح الحقول مطلوبة ومنطق الحجز إلزامياً.",
    safety: "اختبار على متجر تجريبي قبل تعميم القيد.",
  },
  {
    order: 6,
    title: "تنظيف",
    action: "إزالة الحقول البديلة القديمة في إصدار لاحق فقط بعد دورة كاملة بلا مشاكل.",
    safety: "لا حذف في نفس الإصدار الذي أضاف البديل.",
  },
];

export const ARCH_DECISIONS = [
  {
    title: "لا كيان «Funnel» قبل تثبيت دورة الطلب",
    body: "المسار يضاعف حالات الطلب والدفع. إضافته قبل كشف التكرار والحجز تجعل الأخطاء أغلى.",
  },
  {
    title: "المستودع يبدأ كمستودع واحد افتراضي",
    body: "إضافة warehouse_id مع مستودع افتراضي لكل متجر تعطي البنية دون تعقيد الواجهة فوراً.",
  },
  {
    title: "المالية تُبنى على لقطة لا على حساب لحظي",
    body: "تكلفة البند تُحفظ في الطلب وقت البيع، وإلا تغيّر ربح الشهر الماضي عند تعديل تكلفة المنتج.",
  },
  {
    title: "طبقة محوّل شركات التوصيل قبل الشركة الرابعة",
    body: "محوّل واحد منفَّذ؛ إضافة شركات بدونه تكرّر المنطق أربع مرات.",
  },
  {
    title: "الرسائل لا تُسمّى أتمتة قبل مزود",
    body: "القاعدة الحالية تنتج صفاً يدوياً. تسميتها أتمتة توحي بقدرة غير موجودة.",
  },
];