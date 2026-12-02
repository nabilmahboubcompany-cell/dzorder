import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Gift, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteOrderBump, deleteUpsellOffer, saveOrderBump, saveUpsellOffer } from "@/lib/funnel-fns";
import { formatMoney } from "@/lib/constants";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import OrderBumpDialog from "@/components/funnel/OrderBumpDialog";
import UpsellOfferDialog from "@/components/funnel/UpsellOfferDialog";

const scopeLabel = (bump) =>
  bump.applies_to === "product" ? "منتج محدد" : bump.applies_to === "landing" ? "صفحة هبوط" : "كل الصفحات";

const triggerLabel = (offer) => (offer.trigger === "order_confirmed" ? "بعد التأكيد" : "بعد الطلب");

// العروض التي تزيد قيمة الطلب: داخل الفورم، وبعده.
export default function OffersPanel({ offers, onRefresh }) {
  const products = offers?.products || [];
  const nameOf = (id) => products.find((product) => product.id === id)?.name || "منتج محذوف";
  const priceOf = (id, override) => Number(override) || products.find((product) => product.id === id)?.price || 0;

  const [bumpOpen, setBumpOpen] = useState(false);
  const [editingBump, setEditingBump] = useState(null);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [editingUpsell, setEditingUpsell] = useState(null);

  const saveBump = useServerFn(saveOrderBump);
  const removeBump = useServerFn(deleteOrderBump);
  const saveUpsell = useServerFn(saveUpsellOffer);
  const removeUpsell = useServerFn(deleteUpsellOffer);

  const bumpMutation = useMutation({
    mutationFn: (payload) => saveBump({ data: payload }),
    onSuccess: onRefresh,
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const upsellMutation = useMutation({
    mutationFn: (payload) => saveUpsell({ data: payload }),
    onSuccess: onRefresh,
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const deleteMutation = useMutation({
    mutationFn: ({ kind, id }) => (kind === "bump" ? removeBump({ data: { id } }) : removeUpsell({ data: { id } })),
    onSuccess: () => {
      toast.success("تم الحذف");
      onRefresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const toggleBump = (bump) =>
    bumpMutation.mutate({
      id: bump.id,
      product_id: bump.product_id,
      title: bump.title || "",
      description: bump.description || "",
      price_override: Number(bump.price_override) || 0,
      discount_percent: Number(bump.discount_percent) || 0,
      applies_to: bump.applies_to || "all",
      target_id: bump.target_id || "",
      image_url: bump.image_url || "",
      is_active: bump.is_active === false,
    });

  const toggleUpsell = (offer) =>
    upsellMutation.mutate({
      id: offer.id,
      trigger: offer.trigger || "order_placed",
      product_id: offer.product_id,
      title: offer.title || "",
      description: offer.description || "",
      price_override: Number(offer.price_override) || 0,
      discount_percent: Number(offer.discount_percent) || 0,
      downsell_product_id: offer.downsell_product_id || "",
      downsell_title: offer.downsell_title || "",
      is_active: offer.is_active === false,
    });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel>
        <PanelHeader
          title="عرض إضافي داخل الفورم"
          description="يظهر كخيار اختياري ويزيد مجموع الطلب فوراً."
          action={
            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 rounded-md text-[12px]"
              onClick={() => {
                setEditingBump(null);
                setBumpOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" /> إضافة
            </Button>
          }
        />
        <div className="divide-y divide-border">
          {(offers?.bumps || []).length === 0 ? (
            <p className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">
              لا يوجد عرض بعد. أضف منتجاً يكمّل المنتج الأساسي.
            </p>
          ) : (
            (offers?.bumps || []).map((bump) => (
              <div key={bump.id} className="flex items-center gap-3 px-4 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                  <Gift className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-foreground">
                    {bump.title || nameOf(bump.product_id)}
                  </p>
                  <p className="num text-[11px] text-muted-foreground">
                    {formatMoney(priceOf(bump.product_id, bump.price_override))} · {scopeLabel(bump)}
                  </p>
                </div>
                <Switch checked={bump.is_active !== false} onCheckedChange={() => toggleBump(bump)} />
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-muted-foreground"
                  onClick={() => {
                    setEditingBump(bump);
                    setBumpOpen(true);
                  }}
                  aria-label="تعديل"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-destructive"
                  onClick={() => deleteMutation.mutate({ kind: "bump", id: bump.id })}
                  aria-label="حذف"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))
          )}
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title="عرض بعد الطلب"
          description="يُضاف للطلب بنقرة واحدة، مع بديل أخف عند الرفض."
          action={
            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 rounded-md text-[12px]"
              onClick={() => {
                setEditingUpsell(null);
                setUpsellOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" /> إضافة
            </Button>
          }
        />
        <div className="divide-y divide-border">
          {(offers?.upsells || []).length === 0 ? (
            <p className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">
              لا يوجد عرض بعد. أضف منتجاً أغلى يُقترح بعد إتمام الطلب.
            </p>
          ) : (
            (offers?.upsells || []).map((offer) => (
              <div key={offer.id} className="flex items-center gap-3 px-4 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-foreground">
                    {offer.title || nameOf(offer.product_id)}
                  </p>
                  <p className="num text-[11px] text-muted-foreground">
                    {formatMoney(priceOf(offer.product_id, offer.price_override))} · {triggerLabel(offer)}
                    {offer.downsell_product_id ? ` · بديل: ${nameOf(offer.downsell_product_id)}` : ""}
                  </p>
                </div>
                <Switch checked={offer.is_active !== false} onCheckedChange={() => toggleUpsell(offer)} />
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-muted-foreground"
                  onClick={() => {
                    setEditingUpsell(offer);
                    setUpsellOpen(true);
                  }}
                  aria-label="تعديل"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-destructive"
                  onClick={() => deleteMutation.mutate({ kind: "upsell", id: offer.id })}
                  aria-label="حذف"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))
          )}
        </div>
      </Panel>

      <OrderBumpDialog
        open={bumpOpen}
        onOpenChange={setBumpOpen}
        products={products}
        landings={offers?.landings || []}
        bump={editingBump}
        onSaved={onRefresh}
      />
      <UpsellOfferDialog
        open={upsellOpen}
        onOpenChange={setUpsellOpen}
        products={products}
        offer={editingUpsell}
        onSaved={onRefresh}
      />
    </div>
  );
}