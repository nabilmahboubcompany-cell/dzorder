import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Loader2, MessageCircle, Star } from "lucide-react";
import { toast } from "sonner";
import { listReviewRequests } from "@/lib/reviews-fns";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/constants";
import { digitsOf } from "@/lib/phone";

function buildLink(token) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}/review/${token}`;
}

function whatsappNumber(phone) {
  const digits = digitsOf(phone);
  if (!digits) return "";
  if (digits.startsWith("213")) return digits;
  if (digits.startsWith("0")) return `213${digits.slice(1)}`;
  return digits;
}

export default function ReviewRequestsPanel() {
  const fetchRequests = useServerFn(listReviewRequests);
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["review-requests"],
    queryFn: () => fetchRequests(),
  });

  const copyLink = async (token) => {
    try {
      await navigator.clipboard.writeText(buildLink(token));
      toast.success("تم نسخ رابط التقييم");
    } catch {
      toast.error("تعذر نسخ الرابط");
    }
  };

  const sendWhatsapp = (order) => {
    const number = whatsappNumber(order.phone);
    const text = `مرحباً ${order.customer_name}، شكراً لطلبك. يسعدنا أن تشاركنا رأيك في المنتجات:\n${buildLink(order.token)}`;
    const url = number
      ? `https://wa.me/${number}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener");
  };

  return (
    <Panel className="mb-4">
      <PanelHeader
        title="طلبات التقييم"
        description="طلبات مسلّمة لم تُقيَّم بعد — أرسل الرابط للزبون عبر واتساب"
        action={<span className="num text-[12px] text-muted-foreground">{orders.length}</span>}
      />
      {isLoading ? (
        <div className="grid place-items-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : orders.length === 0 ? (
        <p className="px-4 py-6 text-center text-[12.5px] text-muted-foreground">
          لا توجد طلبات بانتظار التقييم حالياً.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {orders.slice(0, 12).map((order) => (
            <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-semibold text-foreground">{order.customer_name}</p>
                  <span className="num rounded-full bg-paper-2 px-2 py-[2px] text-[10.5px] text-muted-foreground">
                    {order.order_number}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                  {order.items.map((item) => item.product_name).join(" · ")}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Star className="h-3 w-3" /> {formatDate(order.delivered_at)}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5 rounded-md text-[12px]"
                  onClick={() => copyLink(order.token)}
                >
                  <Copy className="h-3.5 w-3.5" /> نسخ الرابط
                </Button>
                <Button
                  size="sm"
                  className="h-8 gap-1.5 rounded-md bg-primary text-[12px] font-semibold text-primary-foreground hover:bg-brand-600"
                  onClick={() => sendWhatsapp(order)}
                >
                  <MessageCircle className="h-3.5 w-3.5" /> واتساب
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}