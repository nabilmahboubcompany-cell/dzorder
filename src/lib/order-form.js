// Dynamic order form model. A merchant owns the whole definition (fields,
// types, options, labels, styling) and every submitted answer is stored on the
// order itself, so later edits to the form never rewrite past orders.
//
// This file is the single source of truth for every form in the app: the
// landing order form, the forms builder and the public /f/ pages all resolve
// their definition here — there is no second copy of a field definition.
export const FIELD_TYPES = [
  { value: "text", label: "نص" },
  { value: "phone", label: "هاتف" },
  { value: "email", label: "بريد إلكتروني" },
  { value: "number", label: "رقم" },
  { value: "select", label: "قائمة منسدلة" },
  { value: "radio", label: "اختيار واحد" },
  { value: "multiselect", label: "اختيار متعدد" },
  { value: "checkbox", label: "مربع اختيار" },
  { value: "yesno", label: "نعم / لا" },
  { value: "textarea", label: "نص طويل" },
  { value: "date", label: "تاريخ" },
  { value: "address", label: "عنوان (ولاية + بلدية)" },
  { value: "file", label: "صورة / ملف" },
  { value: "hidden", label: "مخفي (قيمة ثابتة)" },
  { value: "computed", label: "محسوب (للعرض فقط)" },
];

export const TYPE_VALUES = FIELD_TYPES.map((type) => type.value);
export const OPTION_TYPES = ["select", "radio", "multiselect"];

export const FORM_TYPES = [
  { value: "order", label: "طلب" },
  { value: "contact", label: "اتصال" },
  { value: "satisfaction", label: "استبيان رضا" },
  { value: "return", label: "طلب مرتجع" },
  { value: "offer", label: "تسجيل في عرض" },
];

export const FORM_TYPE_VALUES = FORM_TYPES.map((type) => type.value);

export const VALIDATION_PRESETS = [
  { value: "", label: "بدون تحقق إضافي" },
  { value: "phone_dz", label: "هاتف جزائري (05/06/07)" },
  { value: "email", label: "بريد إلكتروني" },
  { value: "url", label: "رابط" },
  { value: "digits", label: "أرقام فقط" },
  { value: "arabic_name", label: "اسم عربي" },
  { value: "custom", label: "نمط مخصص (Regex)" },
];

export const PATTERNS = {
  phone_dz: /^0[567]\d{8}$/,
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  url: /^https?:\/\/[^\s]+$/,
  digits: /^\d+$/,
  arabic_name: /^[\u0621-\u064A\s'’-]{2,60}$/,
};

export const CONDITION_OPERATORS = [
  { value: "eq", label: "يساوي" },
  { value: "neq", label: "لا يساوي" },
  { value: "gt", label: "أكبر من" },
  { value: "lt", label: "أصغر من" },
  { value: "empty", label: "فارغ" },
  { value: "not_empty", label: "غير فارغ" },
];

export const CONDITION_ACTIONS = [
  { value: "show", label: "يظهر فقط إذا" },
  { value: "hide", label: "يختفي إذا" },
  { value: "require", label: "يصبح إلزامياً إذا" },
];

export const BUTTON_SIZES = [
  { value: "sm", label: "صغير" },
  { value: "md", label: "متوسط" },
  { value: "lg", label: "كبير" },
];

export const FORM_RADII = [
  { value: "sharp", label: "حادّة" },
  { value: "soft", label: "ناعمة" },
  { value: "pill", label: "دائرية" },
];

export const FORM_SPACING = [
  { value: "compact", label: "مضغوط" },
  { value: "normal", label: "عادي" },
  { value: "relaxed", label: "واسع" },
];

export const MAX_FIELDS = 20;
export const MAX_OPTIONS = 12;

// Fields that map onto the order's own columns and can never be removed.
export const SYSTEM_FIELD_META = [
  { key: "full_name", type: "text", label: "الاسم الكامل", placeholder: "", locked: true, required: true },
  { key: "phone", type: "phone", label: "رقم الهاتف", placeholder: "0555000000", locked: true, required: true },
  { key: "secondary_phone", type: "phone", label: "رقم هاتف ثانوي", placeholder: "" },
  { key: "wilaya_code", type: "wilaya", label: "الولاية", required: true },
  { key: "municipality", type: "text", label: "البلدية", placeholder: "" },
  { key: "address", type: "text", label: "العنوان الكامل", placeholder: "", required: true, full: true },
  { key: "notes", type: "textarea", label: "ملاحظة للبائع", placeholder: "", full: true },
];

const SYSTEM_KEYS = new Set(SYSTEM_FIELD_META.map((meta) => meta.key));
export const isSystemField = (field) => SYSTEM_KEYS.has(field?.key) || !!field?.system;

const text = (value, fallback, max) => (value == null ? fallback : String(value)).slice(0, max);
const num = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const cleanOptions = (options) =>
  (Array.isArray(options) ? options : [])
    .map((option) => text(option, "", 40).trim())
    .filter(Boolean)
    .slice(0, MAX_OPTIONS);

const cleanRule = (raw) => {
  if (!raw || typeof raw !== "object" || !raw.key) return null;
  const op = CONDITION_OPERATORS.some((item) => item.value === raw.op) ? raw.op : "eq";
  return { key: text(raw.key, "", 40), op, value: text(raw.value, "", 120) };
};

// شرط واحد قديم ({key, op, value}) أو مجموعة شروط AND/OR جديدة ({mode, rules[]}).
const cleanConditional = (raw) => {
  if (!raw || typeof raw !== "object") return null;
  const action = CONDITION_ACTIONS.some((item) => item.value === raw.action) ? raw.action : "show";
  const rules = (Array.isArray(raw.rules) ? raw.rules : [raw]).map(cleanRule).filter(Boolean).slice(0, 5);
  if (!rules.length) return null;
  return { mode: raw.mode === "or" ? "or" : "and", rules, action };
};

export const MAX_STEPS = 4;
export const DEFAULT_STEPS = [
  { title: "معلومات التواصل" },
  { title: "عنوان التوصيل" },
  { title: "تأكيد الطلب" },
];

const cleanSteps = (raw) => {
  const list = (Array.isArray(raw) ? raw : []).slice(0, MAX_STEPS);
  const steps = list.map((item, index) => ({
    title: text(item?.title, DEFAULT_STEPS[index]?.title || `خطوة ${index + 1}`, 40).trim() || `خطوة ${index + 1}`,
  }));
  return steps.length >= 2 ? steps : DEFAULT_STEPS.map((step) => ({ ...step }));
};

const cleanComputed = (raw) => {
  if (!raw || typeof raw !== "object") return null;
  const formula = text(raw.formula, "", 160).trim();
  if (!formula) return null;
  return {
    formula,
    decimals: Math.min(4, Math.max(0, num(raw.decimals, 0))),
    prefix: text(raw.prefix, "", 12),
    suffix: text(raw.suffix, "", 12),
  };
};

export const DEFAULT_ORDER_FORM = {
  title: "اطلب الآن",
  subtitle: "املأ معلوماتك وسنتصل بك لتأكيد الطلب قبل الإرسال.",
  submit_text: "تأكيد الطلب",
  note: "سنتصل بك لتأكيد الطلب. الدفع عند الاستلام.",
  success_message: "تم إرسال طلبك بنجاح، سنتصل بك قريباً.",
  required_mark: "*",
  allow_quantity: true,
  summary_enabled: true,
  steps_enabled: false,
  steps: DEFAULT_STEPS.map((step) => ({ ...step })),
  button_color: "",
  button_size: "md",
  radius: "soft",
  spacing: "normal",
  fields: SYSTEM_FIELD_META.map((meta) => ({
    id: meta.key,
    key: meta.key,
    type: meta.type,
    label: meta.label,
    placeholder: meta.placeholder || "",
    description: "",
    enabled: true,
    required: !!meta.required,
    full: !!meta.full,
    options: [],
  })),
};

const baseField = {
  step: null,
  placeholder: "",
  description: "",
  default_value: "",
  max_length: 0,
  min_value: null,
  max_value: null,
  pattern: "",
  pattern_custom: "",
  error_message: "",
  accept: "any",
  max_mb: 5,
  conditional: null,
  computed: null,
};

const resolveSystemField = (meta, entry) => ({
  ...baseField,
  step: entry.step == null || entry.step === "" ? null : Math.min(MAX_STEPS - 1, Math.max(0, num(entry.step))),
  id: meta.key,
  key: meta.key,
  type: meta.type,
  system: true,
  locked: !!meta.locked,
  label: text(entry.label, meta.label, 60).trim() || meta.label,
  placeholder: text(entry.placeholder, meta.placeholder || "", 80),
  description: text(entry.description, "", 120),
  enabled: meta.locked ? true : entry.enabled !== false,
  // الخانات غير المقفلة (الولاية، العنوان، البلدية…) يتحكم فيها التاجر بالكامل،
  // وتبقى إلزامية افتراضياً إن لم يغيّرها.
  required: meta.locked ? true : entry.required == null ? !!meta.required : entry.required === true,
  full: !!meta.full,
  options: [],
  default_value: "",
});

const resolveCustomField = (entry) => {
  const id = String(entry.id || entry.key || "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 24);
  if (!id) return null;
  const type = TYPE_VALUES.includes(entry.type) ? entry.type : "text";
  return {
    ...baseField,
    step: entry.step == null || entry.step === "" ? null : Math.min(MAX_STEPS - 1, Math.max(0, num(entry.step))),
    id,
    key: `cf_${id}`,
    type,
    system: false,
    locked: false,
    label: text(entry.label, "خانة جديدة", 60).trim() || "خانة جديدة",
    placeholder: text(entry.placeholder, "", 80),
    description: text(entry.description, "", 160),
    enabled: entry.enabled !== false,
    required: entry.required === true,
    full: entry.full === true,
    options: OPTION_TYPES.includes(type) ? cleanOptions(entry.options) : [],
    default_value: text(entry.default_value, "", 300),
    max_length: Math.min(300, Math.max(0, num(entry.max_length, 0))),
    min_value: entry.min_value == null || entry.min_value === "" ? null : num(entry.min_value),
    max_value: entry.max_value == null || entry.max_value === "" ? null : num(entry.max_value),
    pattern: VALIDATION_PRESETS.some((preset) => preset.value === entry.pattern) ? entry.pattern : "",
    pattern_custom: text(entry.pattern_custom, "", 160),
    error_message: text(entry.error_message, "", 120),
    accept: ["image", "pdf", "any"].includes(entry.accept) ? entry.accept : "any",
    max_mb: Math.min(20, Math.max(1, num(entry.max_mb, 5))),
    conditional: cleanConditional(entry.conditional),
    computed: type === "computed" ? cleanComputed(entry.computed) : null,
  };
};

export function resolveOrderForm(config) {
  const saved = config && typeof config === "object" ? config : {};
  const savedFields = Array.isArray(saved.fields) ? saved.fields : [];
  const byKey = new Map(
    savedFields.filter((field) => field && typeof field.key === "string").map((field) => [field.key, field]),
  );

  let fields;
  if (!savedFields.length) {
    fields = DEFAULT_ORDER_FORM.fields.map((field) => resolveSystemField(
      SYSTEM_FIELD_META.find((meta) => meta.key === field.key),
      field,
    ));
  } else {
    fields = savedFields
      .map((entry) => {
        if (!entry || typeof entry.key !== "string") return null;
        const meta = SYSTEM_FIELD_META.find((item) => item.key === entry.key);
        if (meta) return resolveSystemField(meta, entry);
        return resolveCustomField(entry);
      })
      .filter(Boolean)
      .slice(0, MAX_FIELDS + SYSTEM_FIELD_META.length);

    // Locked fields always exist, in their canonical place.
    SYSTEM_FIELD_META.forEach((meta, index) => {
      if (!fields.some((field) => field.key === meta.key)) {
        fields.splice(Math.min(index, fields.length), 0, resolveSystemField(meta, {}));
      }
    });
  }

  return {
    title: text(saved.title, DEFAULT_ORDER_FORM.title, 80).trim() || DEFAULT_ORDER_FORM.title,
    subtitle: text(saved.subtitle, DEFAULT_ORDER_FORM.subtitle, 200),
    submit_text: text(saved.submit_text, DEFAULT_ORDER_FORM.submit_text, 40).trim() || DEFAULT_ORDER_FORM.submit_text,
    note: text(saved.note, DEFAULT_ORDER_FORM.note, 200),
    success_message: text(saved.success_message, DEFAULT_ORDER_FORM.success_message, 200),
    required_mark: text(saved.required_mark, DEFAULT_ORDER_FORM.required_mark, 3) || "*",
    allow_quantity: saved.allow_quantity !== false,
    summary_enabled: saved.summary_enabled !== false,
    steps_enabled: saved.steps_enabled === true,
    steps: cleanSteps(saved.steps),
    button_color: /^#[0-9a-fA-F]{6}$/.test(String(saved.button_color || "")) ? saved.button_color : "",
    button_size: BUTTON_SIZES.some((size) => size.value === saved.button_size) ? saved.button_size : "md",
    radius: FORM_RADII.some((radius) => radius.value === saved.radius) ? saved.radius : "soft",
    spacing: FORM_SPACING.some((space) => space.value === saved.spacing) ? saved.spacing : "normal",
    fields,
  };
}

export function orderFormPayload(config) {
  const form = resolveOrderForm(config);
  return {
    title: form.title,
    subtitle: form.subtitle,
    submit_text: form.submit_text,
    note: form.note,
    success_message: form.success_message,
    required_mark: form.required_mark,
    allow_quantity: form.allow_quantity,
    summary_enabled: form.summary_enabled,
    steps_enabled: form.steps_enabled,
    steps: form.steps,
    button_color: form.button_color,
    button_size: form.button_size,
    radius: form.radius,
    spacing: form.spacing,
    fields: form.fields.map((field) => ({
      id: field.id,
      key: field.key,
      type: field.type,
      step: field.step,
      label: field.label,
      placeholder: field.placeholder,
      description: field.description,
      enabled: field.enabled,
      required: field.required,
      full: field.full,
      options: field.options,
      default_value: field.default_value,
      max_length: field.max_length,
      min_value: field.min_value,
      max_value: field.max_value,
      pattern: field.pattern,
      pattern_custom: field.pattern_custom,
      error_message: field.error_message,
      accept: field.accept,
      max_mb: field.max_mb,
      conditional: field.conditional,
      computed: field.computed,
    })),
  };
}

export const customFields = (form) => form.fields.filter((field) => !field.system);
export const answerFields = (form) =>
  customFields(form).filter((field) => field.enabled && field.type !== "computed" && field.type !== "hidden");

export const emptyAnswers = (form) =>
  Object.fromEntries(customFields(form).map((field) => [field.key, field.default_value || ""]));

/* ---------------------------------- logic --------------------------------- */

const asString = (value) => (Array.isArray(value) ? value.join("، ") : String(value ?? ""));

export function evalCondition(condition, values) {
  if (!condition || !condition.key) return false;
  const current = asString(values?.[condition.key] ?? "").trim();
  const target = String(condition.value ?? "").trim();
  switch (condition.op) {
    case "neq":
      return current !== target;
    case "gt":
      return Number(current) > Number(target);
    case "lt":
      return Number(current) < Number(target);
    case "empty":
      return !current;
    case "not_empty":
      return !!current;
    default:
      return current === target;
  }
}

// شروط الحقل كقائمة قواعد؛ الشكل القديم (شرط واحد) يُقرأ كما هو.
export function conditionRules(conditional) {
  if (!conditional || typeof conditional !== "object") return [];
  if (Array.isArray(conditional.rules)) return conditional.rules.filter((rule) => rule && rule.key);
  return conditional.key ? [conditional] : [];
}

export function evalConditionGroup(conditional, values) {
  const rules = conditionRules(conditional);
  if (!rules.length) return true;
  const mode = conditional.mode === "or" ? "or" : "and";
  return mode === "or"
    ? rules.some((rule) => evalCondition(rule, values))
    : rules.every((rule) => evalCondition(rule, values));
}

export function fieldVisible(field, values) {
  if (!field || !field.enabled) return false;
  if (field.type === "hidden" || field.type === "computed") return false;
  const condition = field.conditional;
  if (!conditionRules(condition).length) return true;
  const met = evalConditionGroup(condition, values);
  if (condition.action === "show") return met;
  if (condition.action === "hide") return !met;
  return true;
}

export function fieldRequired(field, values) {
  if (field.required) return true;
  const condition = field.conditional;
  if (condition?.action === "require" && conditionRules(condition).length) {
    return evalConditionGroup(condition, values);
  }
  return false;
}

// الحقل في أي خطوة؟ null = الخطوة الأخيرة.
export const fieldStep = (field, lastStep = 0) => {
  if (field?.step == null || field?.step === "") return lastStep;
  return Math.min(lastStep, Math.max(0, Number(field.step) || 0));
};

// تحقق خطوة واحدة قبل الانتقال: الحقول الديناميكية الظاهرة في هذه الخطوة.
export function validateStepAnswers(form, rawValues, step, lastStep = 0) {
  const values = rawValues || {};
  for (const field of customFields(form)) {
    if (!field.enabled || field.type === "hidden" || field.type === "computed") continue;
    if (fieldStep(field, lastStep) !== step) continue;
    if (!fieldVisible(field, values)) continue;
    const value = asString(values[field.key] ?? "").trim();
    if (!value) {
      if (fieldRequired(field, values)) {
        return { ok: false, error: field.error_message || `الخانة «${field.label}» مطلوبة` };
      }
      continue;
    }
    if (field.type === "phone" && !PATTERNS.phone_dz.test(value.replace(/\s/g, ""))) {
      return { ok: false, error: field.error_message || `رقم هاتف جزائري غير صحيح في «${field.label}»` };
    }
    if (field.type === "email" && !PATTERNS.email.test(value)) {
      return { ok: false, error: field.error_message || `بريد إلكتروني غير صحيح في «${field.label}»` };
    }
    if (field.max_length && value.length > field.max_length) {
      return { ok: false, error: field.error_message || `«${field.label}» أطول من ${field.max_length} حرف` };
    }
    const pattern = patternFor(field);
    if (pattern && !pattern.test(value)) {
      return { ok: false, error: field.error_message || `صيغة غير صحيحة في «${field.label}»` };
    }
  }
  return { ok: true };
}

// Computed fields are display-only: they never reach the saved answers.
export function computedValue(field, values, context = {}) {
  const formula = field?.computed?.formula;
  if (!formula) return "";
  const scope = { ...context };
  Object.entries(values || {}).forEach(([key, value]) => {
    const parsed = Number(asString(value).replace(/[^\d.-]/g, ""));
    if (Number.isFinite(parsed)) scope[key] = parsed;
  });
  const tokens = formula.match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
  if (tokens.some((token) => !(token in scope))) return "";
  const expression = formula.replace(/[A-Za-z_][A-Za-z0-9_]*/g, (token) => String(Number(scope[token]) || 0));
  if (!/^[\d\s+\-*/().]+$/.test(expression)) return "";
  try {
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict";return (${expression})`)();
    if (!Number.isFinite(result)) return "";
    const fixed = Number(result).toFixed(field.computed.decimals || 0);
    return `${field.computed.prefix || ""}${fixed}${field.computed.suffix ? ` ${field.computed.suffix}` : ""}`;
  } catch {
    return "";
  }
}

const patternFor = (field) => {
  if (field.pattern === "custom") {
    if (!field.pattern_custom) return null;
    try {
      return new RegExp(field.pattern_custom);
    } catch {
      return null;
    }
  }
  return field.pattern ? PATTERNS[field.pattern] || null : null;
};

// Server-side validation of the merchant-defined part of the form. Returns the
// answers exactly as they must be stored on the order.
export function validateAnswers(form, raw, context = {}) {
  const list = Array.isArray(raw) ? raw : [];
  const submitted = new Map(
    list
      .filter((answer) => answer && typeof answer.key === "string")
      .map((answer) => [answer.key, asString(answer.value).slice(0, 500)]),
  );

  const values = {};
  customFields(form).forEach((field) => {
    values[field.key] = submitted.get(field.key) ?? field.default_value ?? "";
  });

  const answers = [];
  for (const field of customFields(form)) {
    if (!field.enabled) continue;
    if (field.type === "computed") continue;
    if (field.type === "hidden") {
      const hiddenValue = field.default_value || submitted.get(field.key) || "";
      if (hiddenValue) answers.push({ key: field.key, label: field.label, value: hiddenValue });
      continue;
    }
    if (!fieldVisible(field, values)) continue;

    const value = (submitted.get(field.key) || "").trim();
    const required = fieldRequired(field, values);
    if (!value) {
      if (required) return { ok: false, error: field.error_message || `الخانة «${field.label}» مطلوبة` };
      continue;
    }
    if (field.max_length && value.length > field.max_length) {
      return { ok: false, error: field.error_message || `«${field.label}» أطول من ${field.max_length} حرف` };
    }
    if (OPTION_TYPES.includes(field.type) && field.options.length) {
      const parts = field.type === "multiselect" ? value.split("،").map((part) => part.trim()) : [value];
      if (parts.some((part) => !field.options.includes(part))) {
        return { ok: false, error: field.error_message || `قيمة غير صحيحة في «${field.label}»` };
      }
    }
    if (field.type === "number") {
      if (!/^-?\d+(\.\d+)?$/.test(value)) {
        return { ok: false, error: field.error_message || `«${field.label}» يجب أن يكون رقماً` };
      }
      const parsed = Number(value);
      if (field.min_value != null && parsed < field.min_value) {
        return { ok: false, error: field.error_message || `أقل قيمة في «${field.label}» هي ${field.min_value}` };
      }
      if (field.max_value != null && parsed > field.max_value) {
        return { ok: false, error: field.error_message || `أكبر قيمة في «${field.label}» هي ${field.max_value}` };
      }
    }
    if (field.type === "date" && Number.isNaN(Date.parse(value))) {
      return { ok: false, error: field.error_message || `تاريخ غير صحيح في «${field.label}»` };
    }
    if (field.type === "email" && !PATTERNS.email.test(value)) {
      return { ok: false, error: field.error_message || `بريد إلكتروني غير صحيح في «${field.label}»` };
    }
    if (field.type === "phone" && !PATTERNS.phone_dz.test(value.replace(/\s/g, ""))) {
      return { ok: false, error: field.error_message || `رقم هاتف جزائري غير صحيح في «${field.label}»` };
    }
    if (field.type === "yesno" && !["نعم", "لا"].includes(value)) {
      return { ok: false, error: field.error_message || `اختر نعم أو لا في «${field.label}»` };
    }
    const pattern = patternFor(field);
    if (pattern && !pattern.test(value)) {
      return { ok: false, error: field.error_message || `صيغة غير صحيحة في «${field.label}»` };
    }
    answers.push({ key: field.key, label: field.label, value });
  }

  // الأخطاء المخصّصة لكل حقل تُستخدم أيضاً لرسائل الحقول الأساسية في الطلب.
  void context;
  return { ok: true, answers: answers.slice(0, MAX_FIELDS + 4) };
}

/* ------------------------------ order summary ----------------------------- */

// Human-readable lines for the "ملخص الطلب" shown right above the submit button.
export function summaryLines(form, values, context = {}) {
  const lines = [];
  answerFields(form).forEach((field) => {
    if (!fieldVisible(field, values)) return;
    const value = asString(values[field.key] ?? "").trim();
    if (!value) return;
    if (field.type === "file") {
      lines.push({ label: field.label, value: "ملف مرفق" });
      return;
    }
    lines.push({ label: field.label, value });
  });
  customFields(form)
    .filter((field) => field.type === "computed" && field.enabled)
    .forEach((field) => {
      const value = computedValue(field, values, context);
      if (value) lines.push({ label: field.label, value });
    });
  return lines;
}