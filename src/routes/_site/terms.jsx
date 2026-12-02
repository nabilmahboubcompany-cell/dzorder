import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_site/terms")({
  head: () => ({
    meta: [
      { title: "شروط الاستخدام — DzOrder" },
      {
        name: "description",
        content: "شروط استخدام منصة DzOrder: مسؤوليات البائع، أسعار الاشتراك، التجربة المجانية، وتعليق الحسابات المخالفة.",
      },
      { property: "og:title", content: "شروط الاستخدام — DzOrder" },
      { property: "og:description", content: "مسؤوليات البائع، أسعار الاشتراك، والتجربة المجانية في منصة DzOrder." },
      { property: "og:type", content: "article" },
      { property: "og:url", content: "https://dzorder.base44.app/terms" },
    ],
    links: [{ rel: "canonical", href: "https://dzorder.base44.app/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="container-page max-w-3xl py-14">
      <h1 className="font-display text-3xl font-bold text-navy-900">شروط الاستخدام</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-navy-600">
        <p>باستخدامك منصة DzOrder فإنك توافق على هذه الشروط. المنصة أداة لإدارة الطلبات والمخزون والمبيعات للبائعين الجزائريين.</p>
        <p>كل بائع مسؤول عن صحة المعلومات التي ينشرها في متجره، وعن قانونية المنتجات التي يبيعها، وعن تعامله مع زبائنه.</p>
        <p>الأسعار المعلنة للاشتراك بالدينار الجزائري وقابلة للتغيير مع إشعار مسبق. التجربة المجانية محدودة المدة والاستخدام.</p>
        <p>لا تقدّم المنصة أي ضمان بخصوص عمليات الدفع عند الاستلام أو خدمات شركات التوصيل، وهي مسؤولية البائع ومزوّد الخدمة.</p>
        <p>نحتفظ بحق تعليق أي حساب يخالف الشروط أو يستخدم المنصة لأغراض غير قانونية.</p>
      </div>
    </div>
  );
}