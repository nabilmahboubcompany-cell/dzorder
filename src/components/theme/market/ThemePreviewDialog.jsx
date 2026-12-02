import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import DeviceFrame from "@/components/theme/market/DeviceFrame";
import StorePreview from "@/components/theme/StorePreview";
import { DEMO_PRODUCTS, previewStoreFromTokens } from "@/lib/theme-preview";
import { resolveStoreTheme } from "@/lib/storefront-theme";

export default function ThemePreviewDialog({ open, onOpenChange, theme, tokens, storeName }) {
  const [device, setDevice] = useState("desktop");
  const store = useMemo(() => previewStoreFromTokens(tokens, { name: storeName || "متجرك" }), [tokens, storeName]);
  const resolved = useMemo(() => resolveStoreTheme(store), [store]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>معاينة سمة {theme?.name || ""}</DialogTitle>
          <DialogDescription>معاينة حيّة بالسمة نفسها التي سيراها الزبون، بدون أي تغيير على متجرك.</DialogDescription>
        </DialogHeader>
        <DeviceFrame device={device} onChange={setDevice}>
          <StorePreview store={store} theme={resolved} products={DEMO_PRODUCTS} />
        </DeviceFrame>
      </DialogContent>
    </Dialog>
  );
}