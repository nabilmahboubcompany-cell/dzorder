import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { getItemHistory } from "@/lib/inventory-fns";
import MovementList from "@/components/inventory/MovementList";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function ItemHistoryDialog({ open, onOpenChange, target }) {
  const productId = target?.product?.id;
  const variantId = target?.variant?.id || "";
  const { data, isLoading } = useQuery({
    queryKey: ["item-history", productId, variantId],
    enabled: open && !!productId,
    queryFn: () => getItemHistory({ data: { product_id: productId, variant_id: variantId || null } }),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            سجل حركات {target?.product?.name}
            {target?.variant ? ` — ${target.variant.label}` : ""}
          </DialogTitle>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto rounded-lg border border-border">
          {isLoading ? (
            <div className="grid place-items-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            </div>
          ) : (
            <MovementList movements={data?.movements ?? []} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}