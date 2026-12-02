import { Image } from "@/components/ui/image";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function IdentityTab({ tokens, setGroup }) {
  const identity = tokens.identity;
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-[11.5px] text-muted-foreground">شعار المتجر</Label>
        <div className="mt-1.5 flex items-center gap-2">
          <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-paper-2">
            {identity.logo_url ? <Image src={identity.logo_url} alt="شعار" className="h-full w-full object-cover" /> : null}
          </span>
          <Input
            value={identity.logo_url}
            onChange={(event) => setGroup("identity", { logo_url: event.target.value })}
            placeholder="https://…/logo.png"
            className="text-[12px]"
            dir="ltr"
          />
        </div>
      </div>
      <div>
        <Label className="text-[11.5px] text-muted-foreground">أيقونة الموقع (favicon)</Label>
        <div className="mt-1.5 flex items-center gap-2">
          <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-paper-2">
            {identity.favicon_url ? <Image src={identity.favicon_url} alt="أيقونة" className="h-full w-full object-cover" /> : null}
          </span>
          <Input
            value={identity.favicon_url}
            onChange={(event) => setGroup("identity", { favicon_url: event.target.value })}
            placeholder="https://…/icon.png"
            className="text-[12px]"
            dir="ltr"
          />
        </div>
        <p className="mt-1 text-[10.5px] text-muted-foreground">تظهر في تبويب المتصفح لصفحات متجرك العامة.</p>
      </div>
    </div>
  );
}