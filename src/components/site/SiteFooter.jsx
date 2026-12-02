import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Mail, MessageCircle, Phone } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { openConsentSettings } from "@/lib/consent";
import { getPublicContent } from "@/lib/public-fns";

/**
 * جهات الاتصال تُقرأ من إعدادات المنصة. لا يُعرض أي سطر بلا قيمة حقيقية
 * بدل عرض رقم أو بريد وهمي.
 */
export function SiteFooter() {
  const { data } = useQuery({
    queryKey: ["public-content"],
    queryFn: () => getPublicContent(),
    staleTime: 5 * 60 * 1000,
  });
  const contact = data?.contact || {};
  const lines = [
    contact.phone ? { icon: Phone, value: contact.phone, href: `tel:${contact.phone}` } : null,
    contact.whatsapp
      ? { icon: MessageCircle, value: contact.whatsapp, href: `https://wa.me/${String(contact.whatsapp).replace(/\D/g, "")}` }
      : null,
    contact.email ? { icon: Mail, value: contact.email, href: `mailto:${contact.email}` } : null,
  ].filter(Boolean);

  return (
    <footer className="bg-rail text-rail-foreground">
      <div className="container-page grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo tone="light" />
          <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-rail-muted">
            منصة جزائرية لإدارة الطلبات والمخزون والتوصيل والمالية، ومتجر إلكتروني خاص بكل بائع. صُممت للبائعين
            على فيسبوك وإنستغرام.
          </p>
          {lines.length ? (
            <div className="mt-6 space-y-2.5 text-[13px]">
              {lines.map((line) => (
                <a
                  key={line.value}
                  href={line.href}
                  className="flex items-center gap-2 transition-colors hover:text-white"
                >
                  <line.icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span dir="ltr">{line.value}</span>
                </a>
              ))}
            </div>
          ) : null}
        </div>

        <div>
          <h3 className="mb-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-navy-50/60">المنصة</h3>
          <ul className="space-y-2.5 text-[13.5px]">
            <li>
              <Link to="/" hash="features" className="transition-colors hover:text-navy-50">
                المميزات
              </Link>
            </li>
            <li>
              <Link to="/pricing" className="transition-colors hover:text-navy-50">
                الأسعار
              </Link>
            </li>
            <li>
              <Link to="/register" className="transition-colors hover:text-navy-50">
                إنشاء متجر
              </Link>
            </li>
            <li>
              <button type="button" onClick={openConsentSettings} className="transition-colors hover:text-navy-50">
                إعدادات الكوكيز
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-navy-50/60">المحتوى</h3>
          <ul className="space-y-2.5 text-[13.5px]">
            <li>
              <Link to="/blog" className="transition-colors hover:text-navy-50">
                المدونة
              </Link>
            </li>
            <li>
              <Link to="/about" className="transition-colors hover:text-navy-50">
                من نحن
              </Link>
            </li>
            <li>
              <Link to="/contact" className="transition-colors hover:text-navy-50">
                اتصل بنا
              </Link>
            </li>
            <li>
              <Link to="/track" className="transition-colors hover:text-navy-50">
                تتبع طلب
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-navy-50/60">قانوني</h3>
          <ul className="space-y-2.5 text-[13.5px]">
            <li>
              <Link to="/terms" className="transition-colors hover:text-navy-50">
                شروط الاستخدام
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="transition-colors hover:text-navy-50">
                سياسة الخصوصية
              </Link>
            </li>
            <li>
              <Link to="/refund" className="transition-colors hover:text-navy-50">
                سياسة الاسترجاع
              </Link>
            </li>
            <li>
              <Link to="/login" className="transition-colors hover:text-navy-50">
                دخول البائعين
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-[12px] text-navy-400 sm:flex-row">
          <p>© {new Date().getFullYear()} DzOrder. جميع الحقوق محفوظة.</p>
          <p>صُنع في الجزائر</p>
        </div>
      </div>
    </footer>
  );
}