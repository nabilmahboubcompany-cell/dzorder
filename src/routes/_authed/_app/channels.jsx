import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link2, Loader2, Plug, Plus, ShieldCheck } from "lucide-react";
import { listChannels } from "@/lib/growth-fns";
import { PageHeader, Panel, PanelHeader, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import ChannelDialog from "@/components/growth/ChannelDialog";
import ChannelCard from "@/components/growth/ChannelCard";

export const Route = createFileRoute("/_authed/_app/channels")({
  head: () => ({ meta: [{ title: "قنوات البيع — DzOrder" }] }),
  component: ChannelsPage,
});

const STEPS = [
  { title: "أنشئ القناة", body: "اختر المنصة وأعطها اسماً يميّزها داخل لوحتك." },
  { title: "انسخ رابط الاستقبال", body: "رابط واحد خاص بمتجرك مع رمز سري، تضعه في المنصة الخارجية." },
  { title: "الطلبات تصل هنا", body: "كل طلب قادم يُسجَّل مرة واحدة فقط، ويُسند لفريقك تلقائياً." },
];

function ChannelsPage() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const fetchChannels = useServerFn(listChannels);
  const { data: channels = [], isLoading } = useQuery({
    queryKey: ["channels"],
    queryFn: () => fetchChannels(),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["channels"] });

  return (
    <div className="space-y-5">
      <PageHeader
        title="قنوات البيع"
        description="اربط Shopify أو YouCan أو Google Sheets أو أي نظام آخر، وتصل طلباته إلى نفس لوحة الطلبات دون تكرار."
        action={
          <Button className="gap-2" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> ربط قناة
          </Button>
        }
      />

      <Panel>
        <PanelHeader title="القنوات المرتبطة" description="كل قناة لها رابط استقبال ورمز خاص بها." />
        {isLoading ? (
          <div className="grid place-items-center py-14"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : channels.length === 0 ? (
          <EmptyState
            icon={Plug}
            title="لا توجد قناة مرتبطة"
            description="ابدأ بقناة واحدة. يمكنك إيقافها في أي وقت دون أن تتأثر الطلبات المسجّلة."
          />
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {channels.map((channel) => (
              <ChannelCard key={channel.id} channel={channel} onChanged={refresh} />
            ))}
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader title="كيف تعمل" description="ثلاث خطوات، بدون إعداد تقني معقّد." />
        <div className="grid gap-0 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-y-0">
          {STEPS.map((step, index) => (
            <div key={step.title} className="p-5">
              <span className="num grid h-8 w-8 place-items-center rounded-full bg-accent text-[12.5px] font-bold text-accent-foreground">
                {index + 1}
              </span>
              <p className="mt-3 font-display text-[14px] font-semibold text-foreground">{step.title}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{step.body}</p>
            </div>
          ))}
        </div>
      </Panel>

      <div className="flex items-start gap-2 rounded-lg border border-border bg-paper-2 p-4 text-[12px] leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} />
        <p>
          رمز كل قناة سرّي ولا يظهر لأعضاء الفريق. إن تسرّب، اضغط «رابط جديد» فيتوقف الرابط القديم فوراً.
          <Link2 className="mx-1 inline h-3.5 w-3.5 align-text-bottom" /> لا تُشارك الرابط في مكان عام.
        </p>
      </div>

      <ChannelDialog open={open} onOpenChange={setOpen} onCreated={refresh} />
    </div>
  );
}