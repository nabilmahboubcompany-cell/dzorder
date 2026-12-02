// Catalogue shared by the integration log screens and the server writers.
export const INTEGRATION_KINDS = [
  { value: "app", label: "تطبيق" },
  { value: "import", label: "استيراد" },
  { value: "sheets", label: "Google Sheets" },
  { value: "webhook", label: "Webhook صادر" },
  { value: "api", label: "واجهة API" },
  { value: "notification", label: "إشعار" },
];

export const kindLabel = (value) => INTEGRATION_KINDS.find((kind) => kind.value === value)?.label || value || "—";

export const STATUS_META = {
  success: { label: "نجاح", className: "chip-success" },
  failed: { label: "فشل", className: "chip-danger" },
  skipped: { label: "متجاوز", className: "chip-neutral" },
};

export const statusMeta = (value) => STATUS_META[value] || STATUS_META.skipped;