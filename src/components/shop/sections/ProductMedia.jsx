import { Copy, Facebook, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import ProductGallery from "@/components/shop/ProductGallery";
import StoreTrustBar from "@/components/shop/StoreTrustBar";
import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function ProductMedia({ store, product, theme, t, badge, showGallery = true, showTrust = true, showShare = true }) {
  const look = lookFor(theme);
  const productUrl = typeof window !== "undefined" ? window.location.href : "";
  const shareText = encodeURIComponent(product.name);

  const chip = cn(
    "flex items-center gap-1.5 border border-black/10 bg-white px-3 py-1.5 text-[11.5px] font-medium text-black/65 hover:border-black/25",
    look.chip,
  );

  return (
    <div>
      {showGallery ? <ProductGallery images={product.images || []} name={product.name} theme={theme} badge={badge} /> : null}

      {showTrust ? <StoreTrustBar store={store} theme={theme} t={t} className="mt-4 hidden lg:grid" /> : null}

      {showShare ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={`https://wa.me/?text=${shareText}%20${encodeURIComponent(productUrl)}`}
            target="_blank"
            rel="noreferrer"
            className={chip}
          >
            <MessageCircle className="h-3.5 w-3.5" /> {t("share_whatsapp")}
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productUrl)}`}
            target="_blank"
            rel="noreferrer"
            className={chip}
          >
            <Facebook className="h-3.5 w-3.5" /> {t("share_facebook")}
          </a>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(productUrl);
              toast.success(t("link_copied"));
            }}
            className={chip}
          >
            <Copy className="h-3.5 w-3.5" /> {t("copy_link")}
          </button>
        </div>
      ) : null}
    </div>
  );
}