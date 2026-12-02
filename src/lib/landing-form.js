// Backwards-compatible entry point: the order form is now a fully dynamic
// definition (see src/lib/order-form.js). Existing callers keep importing the
// same helpers.
export {
  DEFAULT_ORDER_FORM,
  FIELD_TYPES,
  SYSTEM_FIELD_META as LANDING_FORM_FIELDS,
  customFields,
  emptyAnswers,
  orderFormPayload,
  resolveOrderForm,
  validateAnswers,
} from "@/lib/order-form";