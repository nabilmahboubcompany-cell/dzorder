import { useEffect, useState } from "react";
import { Cookie } from "lucide-react";
import { applyConsent, readConsent, saveConsent } from "@/lib/consent";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export default function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [ads, setAds] = useState(false);

  useEffect(() => {
    const saved = readConsent();
    setAnalytics(saved.analytics);
    setAds(saved.ads);
    if (saved.decided) applyConsent(saved);
    else setOpen(true);

    const reopen = () => {
      const current = readConsent();
      setAnalytics(current.analytics);
      setAds(current.ads);
      setOpen(true);
    };
    window.addEventListener("dz-open-consent", reopen);
    return () => window.removeEventListener("dz-open-consent", reopen);
  }, []);

  if (!open) return null;

  const decide = (choice) => {
    saveConsent(choice);
    setOpen(false);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[9999] border-t border-white/10 bg-navy-950/98 px-4 py-4 text-white shadow-[0_-10px_40px_rgba(0,0,0,0.45)] backdrop-blur">
      <div className="container-page flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-400">
            <Cookie className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">نحترم خصوصيتك</p>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-navy-300">
              نستعمل الكوكيز الضرورية لتشغيل الموقع، ويمكنك اختيار السماح بكوكيز التحليلات وكوكيز الإعلانات.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-navy-200">
              <label className="flex items-center gap-2">
                <Checkbox
                  checked={analytics}
                  onCheckedChange={(value) => setAnalytics(!!value)}
                  className="border-white/40 data-[state=checked]:bg-brand-500 data-[state=checked]:text-navy-950"
                />
                تحليلات
              </label>
              <label className="flex items-center gap-2">
                <Checkbox
                  checked={ads}
                  onCheckedChange={(value) => setAds(!!value)}
                  className="border-white/40 data-[state=checked]:bg-brand-500 data-[state=checked]:text-navy-950"
                />
                إعلانات وتتبع
              </label>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <Button
            variant="outline"
            className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={() => decide({ analytics: false, ads: false })}
          >
            رفض الكل
          </Button>
          <Button
            variant="outline"
            className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={() => decide({ analytics, ads })}
          >
            حفظ اختياري
          </Button>
          <Button
            className="bg-brand-500 font-bold text-navy-950 hover:bg-brand-400"
            onClick={() => decide({ analytics: true, ads: true })}
          >
            قبول الكل
          </Button>
        </div>
      </div>
    </div>
  );
}