import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_site/privacy")({
  head: () => ({
    meta: [
      { title: "سياسة الخصوصية — DzOrder" },
      {
        name: "description",
        content: "ما نجمعه من بيانات، وكيف نعزل بيانات كل بائع، ومن يصل إلى إثباتات الدفع، وكيف تطلب حذف حسابك.",
      },
      { property: "og:title", content: "سياسة الخصوصية — DzOrder" },
      { property: "og:description", content: "بيانات كل بائع معزولة تماماً، ولا تُشارك مع أي طرف آخر." },
      { property: "og:type", content: "article" },
      { property: "og:url", content: "https://dzorder.base44.app/privacy" },
    ],
    links: [{ rel: "canonical", href: "https://dzorder.base44.app/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="container-page max-w-3xl py-14">
      <h1 className="font-display text-3xl font-bold text-navy-900">سياسة الخصوصية</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-navy-600">
        <p>نجمع فقط البيانات اللازمة لتشغيل متجرك: بيانات الحساب، بيانات المتجر، المنتجات، الطلبات ومعلومات الزبائن التي تدخلها.</p>
        <p>بيانات كل بائع معزولة تماماً: لا يمكن لبائع آخر الوصول إلى منتجاتك أو طلباتك أو زبائنك.</p>
        <p>صفحة تتبع الطلب تعرض فقط حالة الطلب ومعلومات غير حساسة، ولا تُظهر العنوان الكامل أو الملاحظات الداخلية.</p>
        <p>إثباتات الدفع تُخزَّن بشكل خاص ولا يصل إليها إلا فريق الإدارة المكلّف بمراجعة الاشتراكات.</p>
        <p>يمكنك طلب حذف حسابك وبياناتك عبر التواصل مع الدعم.</p>
      </div>
    </div>
  );
}