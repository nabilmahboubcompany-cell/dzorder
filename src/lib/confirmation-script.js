// سكربت تأكيد الطلب: نصوص قصيرة يقولها موظف التأكيد بالترتيب،
// وما يعود به كل اتصال. النصوص ثابتة، وتُملأ الأقواس من بيانات الطلب.
export const CONFIRMATION_SCRIPT = [
  {
    title: "الافتتاح",
    text: "السلام عليكم، معك موظف من المتجر. وصلنا طلبك رقم {رقم الطلب}، هل الوقت مناسب للتحقق منه؟",
  },
  {
    title: "تأكيد البيانات",
    text: "الطلب فيه {المنتجات} بمبلغ {الإجمالي}، ويوصل إلى {البلدية} — {العنوان}. صحّح لي أي معلومة خاطئة.",
  },
  {
    title: "طريقة الدفع",
    text: "الدفع نقداً عند استلام الطرد، ولا تدفع شيئاً الآن.",
  },
  {
    title: "اعتراض: «سأفكر»",
    text: "مفهوم. الطرد يوصل عادة في غضون أيام، وإذا غيّرت رأيك قبل الإرسال نلغيه بمكالمة واحدة دون أي تكلفة.",
  },
  {
    title: "اعتراض: «السعر مرتفع»",
    text: "السعر يشمل التوصيل إلى بابك، وعند طلب كمية أكبر ينزل سعر الوحدة.",
  },
  {
    title: "الإغلاق",
    text: "سجّلت طلبك مؤكداً، ويصلك رقم التتبع عند الإرسال. شكراً لثقتك.",
  },
];

export const CALL_OUTCOMES = [
  { value: "no_answer", label: "لا يرد", tone: "border-line-strong bg-paper-2 text-muted-foreground" },
  { value: "busy", label: "مشغول", tone: "border-amber-200 bg-amber-50 text-amber-700" },
  { value: "wrong_number", label: "رقم خاطئ", tone: "border-red-200 bg-red-50 text-red-600" },
  { value: "callback", label: "معاودة لاحقاً", tone: "border-blue-200 bg-blue-50 text-blue-700" },
  { value: "agreed", label: "وافق على التأكيد", tone: "border-brand-200 bg-brand-50 text-brand-700" },
  { value: "refused", label: "رفض الطلب", tone: "border-red-200 bg-red-50 text-red-600" },
];

export const CALL_OUTCOME_VALUES = CALL_OUTCOMES.map((outcome) => outcome.value);

export const CALL_OUTCOME_LABELS = Object.fromEntries(
  CALL_OUTCOMES.map((outcome) => [outcome.value, outcome.label]),
);