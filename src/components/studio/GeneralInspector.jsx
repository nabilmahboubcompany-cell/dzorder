import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HEADER_STYLES } from "@/lib/storefront-theme";

const Row = ({ label, hint, children }) => (
  <div className="flex items-center justify-between gap-3">
    <div className="min-w-0">
      <p className="text-[11.5px] font-medium text-foreground">{label}</p>
      {hint ? <p className="text-[10px] text-muted-foreground">{hint}</p> : null}
    </div>
    {children}
  </div>
);

export default function GeneralInspector({ general, onChange }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Row
          label="شريط الإعلان"
          hint="يظهر فوق الترويسة في كل صفحات المتجر"
          children={
            <Switch
              checked={general.announcement_enabled === true}
              onCheckedChange={(checked) => onChange({ announcement_enabled: checked })}
            />
          }
        />
        <Input
          value={general.announcement_text || ""}
          maxLength={140}
          placeholder="توصيل لكل الولايات — الدفع عند الاستلام"
          onChange={(event) => onChange({ announcement_text: event.target.value })}
          className="h-9 text-[12px]"
        />
      </div>

      <div>
        <p className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">شكل الترويسة</p>
        <Select value={general.header_style || "auto"} onValueChange={(value) => onChange({ header_style: value })}>
          <SelectTrigger className="h-9 text-[12px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {HEADER_STYLES.map((style) => (
              <SelectItem key={style.value} value={style.value} className="text-[12px]">
                {style.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <p className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">سطر التذييل</p>
        <Textarea
          rows={2}
          value={general.footer_note || ""}
          maxLength={200}
          placeholder="مثال: متجر عائلي — شكراً لثقتكم."
          onChange={(event) => onChange({ footer_note: event.target.value })}
          className="text-[12px]"
        />
      </div>

      <div className="space-y-2 rounded-md border border-border bg-card p-2.5">
        <p className="text-[11.5px] font-semibold text-foreground">أزرار المحادثة</p>
        <Row
          label="واتساب"
          children={
            <Switch
              checked={general.show_whatsapp !== false}
              onCheckedChange={(checked) => onChange({ show_whatsapp: checked })}
            />
          }
        />
        <Row
          label="ماسنجر"
          children={
            <Switch
              checked={general.show_messenger === true}
              onCheckedChange={(checked) => onChange({ show_messenger: checked })}
            />
          }
        />
        {general.show_messenger ? (
          <Input
            value={general.messenger_link || ""}
            maxLength={300}
            placeholder="https://m.me/your-page"
            onChange={(event) => onChange({ messenger_link: event.target.value })}
            className="h-8 text-[11.5px]"
            dir="ltr"
          />
        ) : null}
        <Row
          label="اتصال هاتفي"
          children={
            <Switch checked={general.show_call === true} onCheckedChange={(checked) => onChange({ show_call: checked })} />
          }
        />
      </div>

      <Row
        label="زر العودة للأعلى"
        hint="يظهر بعد التمرير للأسفل"
        children={
          <Switch
            checked={general.back_to_top !== false}
            onCheckedChange={(checked) => onChange({ back_to_top: checked })}
          />
        }
      />

      <p className="rounded-md bg-paper-2 px-2.5 py-2 text-[10.5px] leading-relaxed text-muted-foreground">
        هذه الإعدادات عامة وتُطبَّق على كل صفحات المتجر: الرئيسية، المنتجات، وصفحات الهبوط.
      </p>
    </div>
  );
}