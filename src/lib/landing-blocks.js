// بلوكات صفحة الهبوط: أنواع مغلقة وحقول محدودة، فما يُحفظ لا يمكنه إدخال
// HTML أو CSS في الصفحة العامة. الصفحة تُعرض بترتيب البلوكات الذي يختاره التاجر،
// ثم نموذج الطلب في النهاية.

const SAFE_URL = /^(https?:\/\/|\/)[^\s"'<>]*$/i;

const cleanUrl = (value) => (SAFE_URL.test(String(value || "").trim()) ? String(value).trim().slice(0, 700) : "");
const cleanText = (value, max) => String(value ?? "").trim().slice(0, max);
// آخر موعد للعدّاد: تاريخ ووقت بصيغة YYYY-MM-DD HH:mm فقط.
const cleanDateTime = (value) =>
  String(value ?? "")
    .trim()
    .replace(/[^\d\-/\s:T]/g, "")
    .slice(0, 20);

export const IMAGE_LAYOUTS = [
  { value: "single", label: "صورة واحدة كبيرة" },
  { value: "stack", label: "صور واحدة تحت الأخرى" },
  { value: "grid", label: "شبكة عمودين" },
];

const ALIGNMENTS = [
  { value: "center", label: "في الوسط" },
  { value: "start", label: "في البداية" },
];

export const BLOCK_DEFINITIONS = [
  {
    type: "images",
    label: "صور",
    description: "صورة واحدة أو حتى ثماني صور، مرتّبة كما تريد.",
    fields: [
      { key: "images", kind: "images", label: "الصور", max: 8 },
      { key: "layout", kind: "select", label: "الترتيب", default: "stack", options: IMAGE_LAYOUTS },
      { key: "caption", kind: "text", label: "تعليق تحت الصور", max: 140 },
    ],
  },
  {
    type: "video",
    label: "فيديو",
    description: "فيديو يوتيوب أو ملف MP4 يعرض المنتج أثناء الاستخدام.",
    fields: [
      { key: "title", kind: "text", label: "العنوان", max: 70 },
      { key: "url", kind: "text", label: "رابط الفيديو (يوتيوب أو MP4)", max: 400, placeholder: "https://youtu.be/…" },
      { key: "caption", kind: "text", label: "تعليق تحت الفيديو", max: 140 },
    ],
  },
  {
    type: "heading",
    label: "عنوان ووصف",
    description: "أول ما يقرأه الزبون: عنوان العرض ووصف قصير.",
    fields: [
      { key: "eyebrow", kind: "text", label: "سطر علوي", max: 40 },
      { key: "title", kind: "text", label: "العنوان", max: 90 },
      { key: "subtitle", kind: "textarea", label: "الوصف", max: 220 },
      { key: "align", kind: "select", label: "المحاذاة", default: "center", options: ALIGNMENTS },
    ],
  },
  {
    type: "text",
    label: "نص تفصيلي",
    description: "فقرة تشرح المنتج، طريقة الاستخدام أو المقاسات.",
    fields: [
      { key: "title", kind: "text", label: "العنوان", max: 70 },
      { key: "body", kind: "textarea", label: "النص", max: 1600 },
    ],
  },
  {
    type: "features",
    label: "مزايا",
    description: "بطاقات قصيرة تشرح لماذا يشتري الزبون.",
    fields: [
      { key: "title", kind: "text", label: "العنوان", max: 60 },
      {
        key: "items",
        kind: "items",
        label: "المزايا",
        max: 6,
        itemFields: [
          { key: "title", label: "العنوان", max: 40 },
          { key: "text", label: "الوصف", max: 120 },
        ],
      },
    ],
  },
  {
    type: "faq",
    label: "أسئلة شائعة",
    description: "أسئلة وأجوبة تقلّل تردد الزبون قبل الطلب.",
    fields: [
      { key: "title", kind: "text", label: "العنوان", max: 60 },
      {
        key: "items",
        kind: "items",
        label: "الأسئلة",
        max: 10,
        itemFields: [
          { key: "question", label: "السؤال", max: 120 },
          { key: "answer", label: "الجواب", max: 400 },
        ],
      },
    ],
  },
  {
    type: "reviews",
    label: "آراء زبائن",
    description: "اقتباسات قصيرة من زبائن، بنجومها.",
    fields: [
      { key: "title", kind: "text", label: "العنوان", max: 60 },
      {
        key: "items",
        kind: "items",
        label: "الآراء",
        max: 6,
        itemFields: [
          { key: "name", label: "الاسم", max: 40 },
          { key: "text", label: "الرأي", max: 200 },
          { key: "rating", label: "النجوم 1–5", max: 1 },
        ],
      },
    ],
  },
  {
    type: "countdown",
    label: "عدّاد تنازلي",
    description: "عرض بوقت محدود — آخر موعد يظهر للزبون بالعدّاد.",
    fields: [
      { key: "title", kind: "text", label: "العنوان", max: 70 },
      { key: "deadline", kind: "datetime", label: "آخر موعد", max: 20, placeholder: "2026-12-31 23:59" },
      { key: "note", kind: "text", label: "سطر تحت العدّاد", max: 120 },
    ],
  },
  {
    type: "cta",
    label: "دعوة للطلب",
    description: "شريط بارز يدفع الزبون إلى نموذج الطلب.",
    fields: [
      { key: "title", kind: "text", label: "العنوان", max: 70 },
      { key: "subtitle", kind: "textarea", label: "الوصف", max: 160 },
      { key: "label", kind: "text", label: "نص الزر", max: 30 },
    ],
  },
];

export const BLOCK_TYPES = BLOCK_DEFINITIONS.map((definition) => definition.type);

export const blockDefinition = (type) => BLOCK_DEFINITIONS.find((item) => item.type === type) || null;

export const newBlockId = () => `b_${Math.random().toString(36).slice(2, 9)}`;

export function createBlock(type, values = {}) {
  const definition = blockDefinition(type);
  if (!definition) return null;
  const filled = {};
  definition.fields.forEach((field) => {
    const raw = values?.[field.key];
    if (field.kind === "items") filled[field.key] = Array.isArray(raw) ? raw.map((item) => ({ ...item })) : [];
    else if (field.kind === "images") filled[field.key] = Array.isArray(raw) ? [...raw] : [];
    else filled[field.key] = raw === undefined || raw === null ? (field.default ?? "") : raw;
  });
  return { id: newBlockId(), type, values: filled };
}

export function sanitizeBlock(block) {
  const definition = blockDefinition(block?.type);
  if (!definition) return null;
  const source = block?.values && typeof block.values === "object" ? block.values : {};
  const values = {};

  definition.fields.forEach((field) => {
    const raw = source[field.key];
    if (field.kind === "text" || field.kind === "textarea") {
      values[field.key] = cleanText(raw, field.max);
    } else if (field.kind === "datetime") {
      values[field.key] = cleanDateTime(raw);
    } else if (field.kind === "select") {
      values[field.key] = field.options.some((option) => option.value === raw) ? raw : field.default;
    } else if (field.kind === "images") {
      values[field.key] = (Array.isArray(raw) ? raw : []).map(cleanUrl).filter(Boolean).slice(0, field.max);
    } else if (field.kind === "items") {
      values[field.key] = (Array.isArray(raw) ? raw : [])
        .slice(0, field.max)
        .map((item) => {
          const row = {};
          field.itemFields.forEach((itemField) => {
            row[itemField.key] = cleanText(item?.[itemField.key], itemField.max);
          });
          return row;
        })
        .filter((row) => Object.values(row).some(Boolean));
    }
  });

  return {
    id: typeof block?.id === "string" && block.id ? block.id.slice(0, 40) : newBlockId(),
    type: definition.type,
    values,
  };
}

export function sanitizeBlocks(list) {
  return (Array.isArray(list) ? list : []).map(sanitizeBlock).filter(Boolean).slice(0, 24);
}

// أول فتح للمحرّر: نبني بلوكات من محتوى الصفحة الحالي بدل أن نبدأ من صفحة فارغة.
export function seedBlocks({ landing, product }) {
  const images = ((landing?.images?.length ? landing.images : product?.images) || []).filter(Boolean).slice(0, 8);
  const blocks = [];

  blocks.push(
    createBlock("heading", {
      eyebrow: "",
      title: landing?.headline || product?.name || "",
      subtitle: landing?.subheadline || product?.short_description || "",
      align: "center",
    }),
  );

  if (images.length) {
    blocks.push(createBlock("images", { images, layout: images.length > 1 ? "stack" : "single", caption: "" }));
  }

  const body = landing?.description || product?.description || "";
  if (body) blocks.push(createBlock("text", { title: "تفاصيل المنتج", body }));

  const benefits = (landing?.benefits || []).filter(Boolean).slice(0, 6);
  if (benefits.length) {
    blocks.push(
      createBlock("features", {
        title: "لماذا هذا المنتج",
        items: benefits.map((benefit) => ({ title: benefit, text: "" })),
      }),
    );
  }

  const faq = (landing?.faq || []).filter((item) => item?.question && item?.answer).slice(0, 10);
  if (faq.length) {
    blocks.push(
      createBlock("faq", {
        title: "أسئلة شائعة",
        items: faq.map((item) => ({ question: item.question, answer: item.answer })),
      }),
    );
  }

  const note = [landing?.guarantee_text, landing?.delivery_text].filter(Boolean).join(" — ");
  if (note) blocks.push(createBlock("cta", { title: "اطلب الآن", subtitle: note, label: landing?.cta_text || "اطلب الآن" }));

  return sanitizeBlocks(blocks);
}