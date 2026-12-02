import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import SectionHeading from "@/components/shop/SectionHeading";
import { subscribeNewsletter } from "@/lib/public-fns";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function NewsletterSection({ section, store = {}, theme }) {
  const v = section.values || {};
  const subscribe = useServerFn(subscribeNewsletter);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const look = lookFor(theme);

  const submit = async (event) => {
    event.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    try {
      await subscribe({ data: { storeId: store.id, email } });
      setEmail("");
      toast.success("تم تسجيل بريدك، شكراً لك");
    } catch (error) {
      toast.error(error?.message || "تعذّر التسجيل");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={cn("pt-8", look.section)}>
      <div className={cn("bg-[color:var(--shop-card)] p-5", look.card, radiusClassFor(theme))}>
        <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={v.placeholder || "بريدك الإلكتروني"}
            className="h-10 flex-1 rounded-md border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-[color:var(--shop-primary)]"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-md px-5 text-[12.5px] font-semibold text-white disabled:opacity-60"
            style={{ backgroundColor: "var(--shop-primary)" }}
          >
            {busy ? "..." : v.cta_label || "اشترك"}
          </button>
        </form>
        {v.note ? <p className={cn("mt-2 text-[10.5px]", look.muted)}>{v.note}</p> : null}
      </div>
    </section>
  );
}