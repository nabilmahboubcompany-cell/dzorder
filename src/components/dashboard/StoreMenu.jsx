import { ChevronDown, ExternalLink, Palette, Settings, Store } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogoMark } from "@/components/brand/Logo";

/** Store context in the top bar: current store, public shop and its settings. */
export default function StoreMenu({ store, caption, canManage }) {
  const navigate = useNavigate();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="hidden items-center gap-2 rounded-md border border-border bg-paper-2 py-1.5 pe-2 ps-1.5 transition-colors hover:bg-card sm:flex"
          aria-label="المتجر الحالي"
        >
          {store?.logo_url ? (
            <img src={store.logo_url} alt={store.name || "شعار المتجر"} className="h-7 w-7 rounded-md object-cover" />
          ) : (
            <LogoMark className="h-7 w-7 rounded-md" />
          )}
          <span className="max-w-[130px] truncate text-[12.5px] font-medium text-foreground">{store?.name || "متجري"}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 rounded-lg border-border bg-popover">
        <DropdownMenuLabel className="pb-1">
          <p className="truncate text-[13px] font-semibold text-foreground">{store?.name || "متجري"}</p>
          <p className="truncate text-[11px] font-normal text-muted-foreground">{caption}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {store?.slug ? (
          <DropdownMenuItem asChild>
            <a href={`/shop/${store.slug}`} target="_blank" rel="noreferrer" className="gap-2">
              <ExternalLink className="h-4 w-4" /> زيارة المتجر
            </a>
          </DropdownMenuItem>
        ) : null}
        {canManage ? (
          <>
            <DropdownMenuItem onClick={() => navigate({ to: "/store" })} className="gap-2">
              <Store className="h-4 w-4" /> إعدادات المتجر
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate({ to: "/theme" })} className="gap-2">
              <Palette className="h-4 w-4" /> مظهر المتجر
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate({ to: "/settings" })} className="gap-2">
              <Settings className="h-4 w-4" /> إعدادات الحساب
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}