import { createFileRoute, Link } from "@tanstack/react-router";

const SITE_URL = "https://dzorder.base44.app";
const TITLE = "سياسة الاسترجاع — DzOrder";
const DESCRIPTION = "كيف تُحسب مدة الاشتراك، ومتى يُرجَع المبلغ المدفوع لاشتراك DzOrder، وما يخص طلبات الزبائن في متجرك.";

export const Route = createFileRoute("/_site/refund")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { property: "og:url", content: `${SITE_URL}/refund` },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/refund` }],
  }),
  component: RefundPage,
});

const sections = [
  {
    title: "التجربة المجانية",
    body: "التجربة 7 أيام بكل الميزات وبلا بطاقة بنكية. لا يوجد أي خصم أو التزام مالي خلالها، ولا حاجة لإلغاء أي شيء قبل نهايتها.",
  },
  {
    title: "اشتراك المنصة",
    body: "الاشتراك شهري أو مسبق لثلاثة أو ستة أو اثني عشر شهراً، والدفع المسبق يمنح خصماً 10% / 15% / 20%. يُحسب الاشتراك من لحظة التفعيل، وإذا كان لديك اشتراك ساري تُضاف المدة الجديدة إلى نهايته.",
  },
  {
    title: "الاسترجاع",
    body: "يمكنك طلب استرجاع كامل خلال 7 أيام من أول دفعة إذا لم تستخدم المنصة لاستقبال طلبات حقيقية. بعد هذه المدة لا تُرجَع المدة المستهلكة، ويمكن استرجاع الجزء غير المستخدم من دفعة مسبقة بخصم تكلفة الخصم الممنوح عند الدفع المسبق.",
  },
  {
    title: "التخفيض والترقية",
    body: "التخفيض إلى خطة أقل أو الترقية إلى خطة أعلى متاحان في أي وقت من صفحة الاشتراك. عند الترقية تُحسب المدة المتبقية وتُضاف إليها الخطة الجديدة، وعند التخفيض تُطبَّق الخطة الأقل من تاريخ التجديد التالي.",
  },
  {
    title: "الدفع الإلكتروني واليدوي",
    body: "الدفع الإلكتروني عبر CIB أو الذهبية يُفعَّل تلقائياً بعد تأكيد البوابة. الدفع اليدوي (CCP أو تحويل) يُراجع من الإدارة قبل التفعيل، وإذا رُفض التحويل لا يُخصم أي مبلغ وتُرجَع أي مبالغ محوَّلة.",
  },
  {
    title: "طلبات الزبائن في متجرك",
    body: "المنصة لا تتقاضى رسوماً على الطلبات، ولا تتدخل في أثمان المنتجات أو التوصيل. الاسترجاع والاستبدال مع الزبون مسؤولية البائع وحده، وفق سياسة متجره وشركة التوصيل التي يتعامل معها.",
  },
];

function RefundPage() {
  return (
    <div className="container-page max-w-3xl py-14 lg:py-20">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">قانوني</p>
      <h1 className="mt-3 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-bold text-foreground">سياسة الاسترجاع</h1>
      <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
        هذه السياسة تخص اشتراكك في منصة DzOrder. لا تخص طلبات الزبائن في متجرك، فهي مسؤوليتك كبائع.
      </p>

      <div className="mt-8 space-y-5">
        {sections.map((section) => (
          <section key={section.title} className="rounded-lg border border-border bg-card p-5">
            <h2 className="font-display text-[15px] font-semibold text-foreground">{section.title}</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>

      <p className="mt-8 text-[12.5px] leading-relaxed text-muted-foreground">
        لأي طلب استرجاع أو سؤال حول فاتورة، تواصل معنا من صفحة الدعم داخل لوحة التحكم أو من{" "}
        <Link to="/pricing" className="font-semibold text-primary underline-offset-4 hover:underline">
          صفحة الأسعار
        </Link>
        .
      </p>
    </div>
  );
}