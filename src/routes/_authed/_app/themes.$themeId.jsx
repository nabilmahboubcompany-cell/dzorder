import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Eye, Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import {
  exportThemeBundle,
  getThemeMarket,
  importThemeBundle,
  restoreThemeVersion,
  saveThemeSettings,
} from "@/lib/theme-market-fns";
import { TOKEN_GROUPS, normalizeTokens, tokensFromPreset } from "@/lib/theme-tokens";
import { PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ThemeMiniStore from "@/components/theme/market/ThemeMiniStore";
import ThemePreviewDialog from "@/components/theme/market/ThemePreviewDialog";
import ThemeVersionList from "@/components/theme/settings/ThemeVersionList";
import ThemeTransferPanel from "@/components/theme/settings/ThemeTransferPanel";
import PaletteTab from "@/components/theme/settings/PaletteTab";
import TypeTab from "@/components/theme/settings/TypeTab";
import ShapeTab from "@/components/theme/settings/ShapeTab";
import ChromeTab from "@/components/theme/settings/ChromeTab";
import LayoutTab from "@/components/theme/settings/LayoutTab";
import HeroTab from "@/components/theme/settings/HeroTab";
import IdentityTab from "@/components/theme/settings/IdentityTab";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/themes/$themeId")({
  component: ThemeSettingsPage,
});

const TAB_COMPONENTS = {
  palette: PaletteTab,
  fonts: TypeTab,
  buttons: ShapeTab,
  chrome: ChromeTab,
  layout: LayoutTab,
  hero: HeroTab,
  identity: IdentityTab,
};

function ThemeSettingsPage() {
  const { themeId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetchMarket = useServerFn(getThemeMarket);
  const saveFn = useServerFn(saveThemeSettings);
  const restoreFn = useServerFn(restoreThemeVersion);
  const exportFn = useServerFn(exportThemeBundle);
  const importFn = useServerFn(importThemeBundle);

  const { data, isLoading } = useQuery({ queryKey: ["theme-market"], queryFn: () => fetchMarket() });
  const [tokens, setTokens] = useState(null);
  const [baseline, setBaseline] = useState(null);
  const [name, setName] = useState("");
  const [tab, setTab] = useState("palette");
  const [previewOpen, setPreviewOpen] = useState(false);

  const presetSlug = themeId.startsWith("preset-") ? themeId.slice("preset-".length) : "";
  const preset = useMemo(() => (data?.presets || []).find((item) => item.slug === presetSlug) || null, [data, presetSlug]);
  const savedTheme = useMemo(() => (data?.saved || []).find((item) => item.id === themeId) || null, [data, themeId]);

  useEffect(() => {
    if (!data || tokens) return;
    const start = preset ? tokensFromPreset(preset) : savedTheme ? normalizeTokens(savedTheme.tokens) : data.current;
    setTokens(start);
    setBaseline(start);
    setName(savedTheme?.name || (preset ? `${preset.name} — نسختي` : data.active?.name || "سمة مخصصة"));
  }, [data, preset, savedTheme, tokens]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["theme-market"] });
  const dirty = useMemo(() => Boolean(tokens && baseline && JSON.stringify(tokens) !== JSON.stringify(baseline)), [tokens, baseline]);

  const setGroup = (group, patch) =>
    setTokens((current) => ({ ...current, [group]: { ...current[group], ...patch } }));

  const saveMutation = useMutation({
    mutationFn: () => saveFn({ data: { theme_id: savedTheme?.id, name, tokens, label: name } }),
    onSuccess: (result) => {
      toast.success(`تم حفظ السمة وتطبيقها. ${result.change_summary}`);
      setBaseline(tokens);
      refresh();
      if (!savedTheme && result.theme_id) {
        navigate({ to: "/themes/$themeId", params: { themeId: result.theme_id }, replace: true });
      }
    },
    onError: (error) => toast.error(error?.message || "تعذّر حفظ السمة"),
  });

  const restoreMutation = useMutation({
    mutationFn: (version) => restoreFn({ data: { version_id: version.id, theme_id: savedTheme?.id } }),
    onSuccess: (result, version) => {
      const restored = normalizeTokens(version.tokens);
      setTokens(restored);
      setBaseline(restored);
      toast.success("تم استرجاع الإصدار وتطبيقه على المتجر");
      refresh();
      if (!savedTheme && result?.theme_id) {
        navigate({ to: "/themes/$themeId", params: { themeId: result.theme_id }, replace: true });
      }
    },
    onError: (error) => toast.error(error?.message || "تعذّر استرجاع الإصدار"),
  });

  const onImport = async (bundle, confirmForeign) => {
    const result = await importFn({ data: { bundle, confirm_foreign: confirmForeign } });
    if (result?.ok) {
      const imported = normalizeTokens(bundle.theme);
      setTokens(imported);
      setBaseline(imported);
      refresh();
    }
    return result;
  };

  if (isLoading || !data || !tokens) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const ActiveTab = TAB_COMPONENTS[tab];
  const title = savedTheme?.name || preset?.name || "سمة مخصصة";

  return (
    <div className="space-y-4">
      <Link to="/themes" className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground">
        <ArrowRight className="h-3.5 w-3.5" />
        سوق السمات
      </Link>

      <PageHeader
        title={`إعدادات السمة: ${title}`}
        description="كل تغيير يظهر فوراً في المعاينة. الحفظ يطبّق السمة على المتجر وينشئ إصداراً في السجل."
        action={
          <Button variant="outline" onClick={() => setPreviewOpen(true)}>
            <Eye className="h-4 w-4" />
            معاينة كاملة
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Panel>
            <div className="flex flex-wrap gap-1 border-b border-border p-1.5">
              {TOKEN_GROUPS.map((group) => (
                <button
                  key={group.key}
                  type="button"
                  onClick={() => setTab(group.key)}
                  className={cn(
                    "rounded px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
                    tab === group.key ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {group.label}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-border bg-paper-2/50 px-3 py-2">
              <p className="text-[11.5px] font-semibold text-foreground">{TOKEN_GROUPS.find((group) => group.key === tab)?.label}</p>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-[11px]"
                onClick={() => setTokens((current) => ({ ...current, [tab]: baseline[tab] }))}
              >
                <RotateCcw className="h-3 w-3" />
                إرجاع للافتراضي
              </Button>
            </div>
            <div className="p-3">
              <ActiveTab tokens={tokens} setGroup={setGroup} />
            </div>
          </Panel>

          <ThemeVersionList versions={data.versions} onRestore={(version) => restoreMutation.mutate(version)} pending={restoreMutation.isPending} />
          <ThemeTransferPanel
            onExport={() => exportFn()}
            onImport={onImport}
            pending={saveMutation.isPending || restoreMutation.isPending}
            storeName={data.store.name}
          />
        </div>

        <div className="space-y-3 lg:sticky lg:top-4 lg:self-start">
          <Panel>
            <PanelHeader title="المعاينة" description="تُحدَّث مع كل تغيير" />
            <div className="space-y-3 p-3">
              <ThemeMiniStore tokens={tokens} name={data.store.name} />
              <div>
                <Label className="text-[11px] text-muted-foreground">اسم السمة</Label>
                <Input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-8 text-[12px]" maxLength={60} />
              </div>
              <Button className="w-full" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !dirty}>
                {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {dirty ? "حفظ وتطبيق" : "محفوظة"}
              </Button>
              <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                الحفظ يحدّث واجهة المتجر العامة فوراً. الطلبات والمخزون لا تتأثر.
              </p>
            </div>
          </Panel>
        </div>
      </div>

      <ThemePreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        theme={{ name }}
        tokens={tokens}
        storeName={data.store.name}
      />
    </div>
  );
}