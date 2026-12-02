import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, MessageCircle, Phone, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "@/hooks/useWorkspace";
import { deleteAbandonedCart, listAbandonedCarts, updateAbandonedCart } from "@/lib/recovery-fns";
import { formatMoney } from "@/lib/constants";
import { PageHeader, EmptyState, Panel } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/abandoned-carts")({
  component: AbandonedCartsPage,
});

const FILTERS = [
  { key: "open", label: "غير مكتملة" },
  { key: "recovered", label: "تم استرجاعها" },
  { key: "all", label: "الكل" },
];

const CHIP = "inline-flex items-center rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors";

const waNumber = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("213")) return digits;
  if (digits.startsWith("0")) return `213${digits.slice(1)}`;
  return digits;
};

function AbandonedCartsPage() {
  const queryClient = useQueryClient();
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const fetchCarts = useServerFn(listAbandonedCarts);
  const update = useServerFn(updateAbandonedCart);
  const remove = useServerFn(deleteAbandonedCart);
  const [filter, setFilter] = useState("open");

  const { data: carts = [], isLoading } = useQuery({
    queryKey: ["abandoned-carts"],
    queryFn: () => fetchCarts(),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["abandoned-carts"] });

  const mutation = useMutation({
    mutationFn: (payload) => update({ data: payload }),
    onSuccess: () => refresh(),
    onError: (error) => toast.error(error?.message || "تعذر التحديث"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف السلة");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const visible = carts.filter((cart) => (filter === "all" ? true : cart.status === filter));
  const openCount = carts.filter((cart) => cart.status === "open").length;
  const lostValue = carts
    .filter((cart) => cart.status === "open")
    .reduce((sum, cart) => sum + cart.subtotal, 0);
  const recoveredCarts = carts.filter((cart) => cart.status === "recovered");
  const recoveredValue = recoveredCarts.reduce((sum, cart) => sum + cart.subtotal, 0);
  const recoveryRate = carts.length ? Math.round((recoveredCarts.length / carts.length) * 100) : 0;
  const reminderSent = carts.filter((cart) => cart.reminder_sent_at).length;

  const reminderText = (cart) => {
    const lines = cart.items.map((item) => `• ${item.name} × ${item.quantity}`).join("\n");
    return encodeURIComponent(
      `مرحباً ${cart.customer_name || ""}، سلتك في ${store?.name || "متجرنا"} ما زالت محفوظة:\n${lines}\nالمجموع: ${formatMoney(cart.subtotal)}\nأكمل طلبك من هنا: ${window.location.origin}/shop/${store?.slug || ""}/cart`,
    );
  };

  return (
    <div>
      <PageHeader
        title="السلات المتروكة"
        description="زبائن أدخلوا معلوماتهم ولم يكملوا الطلب — تابعهم برسالة واتساب"
      />

      <div className="grid grid-cols-2 divide-x divide-x-reverse divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-4 sm:divide-y-0">
        <div className="px-4 py-4 sm:px-5">
          <p className="text-[12px] font-medium text-muted-foreground">سلات غير مكتملة</p>
          <p className="num mt-2 font-display text-[24px] font-bold leading-none tracking-tight text-foreground sm:text-[28px]">
            {openCount}
          </p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">{reminderSent} تذكير أُرسل</p>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <p className="text-[12px] font-medium text-muted-foreground">قيمة قابلة للاسترجاع</p>
          <p className="num mt-2 font-display text-[24px] font-bold leading-none tracking-tight text-accent-foreground sm:text-[28px]">
            {formatMoney(lostValue)}
          </p>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <p className="text-[12px] font-medium text-muted-foreground">تم استرجاعها</p>
          <p className="num mt-2 font-display text-[24px] font-bold leading-none tracking-tight text-foreground sm:text-[28px]">
            {recoveredCarts.length}
          </p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">نسبة الاسترجاع {recoveryRate}%</p>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <p className="text-[12px] font-medium text-muted-foreground">قيمة مستعادة</p>
          <p className="num mt-2 font-display text-[24px] font-bold leading-none tracking-tight text-brand-700 sm:text-[28px]">
            {formatMoney(recoveredValue)}
          </p>
        </div>
      </div>

      <div className="mb-3 mt-3 flex flex-wrap gap-1.5">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={cn(
              CHIP,
              filter === item.key
                ? "border-rail bg-rail text-white"
                : "border-border bg-card text-muted-foreground hover:bg-paper-2 hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="لا توجد سلات في هذه القائمة"
          description="تُسجّل السلة تلقائياً عندما يكتب الزبون رقم هاتفه ثم يغادر."
        />
      ) : (
        <Panel>
          <div className="divide-y divide-border">
            {visible.map((cart) => (
              <div key={cart.id} className="px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-foreground">
                      {cart.customer_name || "زبون بدون اسم"}
                      <span className="num ms-2 font-normal text-muted-foreground" dir="ltr">
                        {cart.phone}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {cart.items_count} قطعة · {cart.wilaya_name || "بدون ولاية"} ·{" "}
                      {new Date(cart.last_activity).toLocaleDateString("ar-DZ")}
                      {cart.reminder_sent_at ? " · تم إرسال تذكير" : ""}
                    </p>
                    <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                      {cart.items.map((item) => `${item.name} ×${item.quantity}`).join(" · ")}
                    </p>
                  </div>
                  <p className="num shrink-0 text-[15px] font-bold text-foreground">{formatMoney(cart.subtotal)}</p>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {cart.status === "open" ? (
                    <>
                      <a
                        href={`https://wa.me/${waNumber(cart.phone)}?text=${reminderText(cart)}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => mutation.mutate({ id: cart.id, reminder_sent_at: new Date().toISOString() })}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-green-600 px-3 text-[12px] font-semibold text-white hover:bg-green-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> تذكير واتساب
                      </a>
                      <a
                        href={`tel:${cart.phone}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[12px] font-medium text-foreground hover:bg-paper-2"
                      >
                        <Phone className="h-3.5 w-3.5" /> اتصال
                      </a>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 gap-1.5 rounded-md text-[12px] text-accent-foreground hover:bg-accent"
                        onClick={() => mutation.mutate({ id: cart.id, status: "recovered" })}
                      >
                        <Check className="h-3.5 w-3.5" /> تم استرجاعها
                      </Button>
                    </>
                  ) : (
                    <span className="chip-success rounded-full px-2.5 py-1 text-[11px] font-semibold">تم استرجاعها</span>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1.5 rounded-md text-[12px] text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => deleteMutation.mutate(cart.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> حذف
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}