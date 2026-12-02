import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Package, X, ZoomIn } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { lookFor, mediaRadiusClassFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// Product media: thumbnails, dots, arrows and a full-screen lightbox on tap.
export default function ProductGallery({ images = [], name, theme, badge, className }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const look = lookFor(theme);
  const current = images[active];
  const contain = look.wocart;
  const portrait = look.boutique;
  const total = images.length;

  const step = (delta) => setActive((index) => (index + delta + total) % total);

  useEffect(() => {
    if (!open) return;
    const onKey = (event) => {
      if (event.key === "ArrowLeft") step(1);
      if (event.key === "ArrowRight") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, total]);

  return (
    <div className={className}>
      <div className={cn("group relative overflow-hidden bg-black/[0.04]", look.card, radiusClassFor(theme))}>
        <button
          type="button"
          onClick={() => current && setOpen(true)}
          aria-label="تكبير الصورة"
          className="block w-full"
        >
          <div className={cn("relative aspect-square w-full", portrait && "sm:aspect-[4/5]")}>
            {current ? (
              <Image
                src={current}
                alt={name}
                className={cn(
                  "h-full w-full transition-transform duration-700 group-hover:scale-[1.04]",
                  contain ? "object-contain p-4" : "object-cover",
                )}
              />
            ) : (
              <div className="grid h-full place-items-center text-black/20">
                <Package className="h-12 w-12" strokeWidth={1.25} />
              </div>
            )}
          </div>
        </button>

        {badge ? <div className="absolute start-3 top-3">{badge}</div> : null}

        {current ? (
          <span className="pointer-events-none absolute end-3 bottom-3 grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur">
            <ZoomIn className="h-4 w-4" />
          </span>
        ) : null}

        {total > 1 ? (
          <>
            <span className="num absolute end-3 top-3 rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur">
              {active + 1} / {total}
            </span>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="الصورة السابقة"
              className="absolute start-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-black/70 shadow-sm transition hover:bg-white sm:grid"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="الصورة التالية"
              className="absolute end-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-black/70 shadow-sm transition hover:bg-white sm:grid"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>

      {total > 1 ? (
        <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`${name} ${index + 1}`}
              className={cn(
                "h-16 w-16 shrink-0 overflow-hidden bg-black/[0.04] ring-1 transition-all sm:h-20 sm:w-20",
                mediaRadiusClassFor(theme),
                index === active ? "ring-2" : "ring-black/10 hover:ring-black/25",
              )}
            >
              <Image
                src={image}
                alt=""
                loading="lazy"
                className={cn("h-full w-full", contain ? "object-contain p-1" : "object-cover")}
              />
            </button>
          ))}
        </div>
      ) : null}

      {total > 1 ? (
        <div className="mt-2 flex justify-center gap-1.5 sm:hidden">
          {images.map((image, index) => (
            <button
              key={`dot-${image}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`الصورة ${index + 1}`}
              className={cn(
                "h-1.5 rounded-full transition-all",
                index === active ? "w-5 bg-black/60" : "w-1.5 bg-black/20",
              )}
            />
          ))}
        </div>
      ) : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[100vw] border-0 bg-black/95 p-0 sm:max-w-3xl [&>button]:hidden">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <div className="relative">
            <div className="flex items-center justify-between px-3 py-2 text-white/80">
              <span className="num text-[12px]">
                {active + 1} / {total}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative grid max-h-[78vh] place-items-center overflow-hidden">
              {current ? <Image src={current} alt={name} className="max-h-[78vh] w-full object-contain" /> : null}
              {total > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="السابق"
                    className="absolute start-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="التالي"
                    className="absolute end-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                </>
              ) : null}
            </div>
            {total > 1 ? (
              <div className="flex justify-center gap-2 py-3">
                {images.map((image, index) => (
                  <button
                    key={`light-${image}-${index}`}
                    type="button"
                    onClick={() => setActive(index)}
                    aria-label={`الصورة ${index + 1}`}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      index === active ? "w-6 bg-white" : "w-1.5 bg-white/35",
                    )}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}