import { createFileRoute } from "@tanstack/react-router";
import { secrets } from "base44:runtime";
import { runAutomationEngine } from "@/lib/automation.server";

// منفّذ الأتمتة المجدول. يستدعيه سير عمل مجدول عبر الدالة automationRun كل 15 دقيقة.
// الحماية بمفتاح داخلي موجود أصلاً في إعدادات التطبيق، فلا يحتاج التاجر إلى إعداد أي سر إضافي.
const INTERNAL_KEY_NAME = "DZORDER_CARRIER_ENCRYPTION_KEY";

const safeEqual = (left, right) => {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return diff === 0;
};

export const Route = createFileRoute("/api/automation-run")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const internalKey = secrets.get(INTERNAL_KEY_NAME);
        if (!internalKey) {
          return Response.json({ ok: false, error: "المفتاح الداخلي للتطبيق غير متاح" }, { status: 503 });
        }
        if (!safeEqual(request.headers.get("x-automation-secret") || "", internalKey)) {
          return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
        }

        const result = await runAutomationEngine({
          base44: context.getBase44(),
          source: "scheduled",
        });
        return Response.json({ ok: true, ...result });
      },
    },
  },
});