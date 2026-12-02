import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Palette, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { applyTheme, copyTheme, getThemeMarket } from "@/lib/theme-market-fns";
import { tokensFromPreset } from "@/lib/theme-tokens";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import ThemeCard from "@/components/theme/market/ThemeCard";
import ThemeFilters from "@/components/theme/market/ThemeFilters";
import ApplyThemeDialog from "@/components/theme/market/ApplyThemeDialog";
import ThemePreviewDialog from "@/components/theme/market/ThemePreviewDialog";

export const Route = createFileRoute("/_authed/_app/themes/")({
  component: ThemesMarketPage,
});

function ThemesMarketPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const fetchMarket = useServerFn(getThemeMarket);
  const applyFn = useServerFn(applyTheme);
  const copyFn = useServerFn(copyTheme);

  const { data, isLoading } = useQuery({ queryKey: ["theme-market"], queryFn: () => fetchMarket() });
  const [tone, setTone] = useState("");
  const [style, setStyle] = useState("");
  const [preview, setPreview] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [busyId, setBusyId] = useState("");

  const presets = useMemo(
    () => (data?.presets || []).map((preset) => ({ ...preset, tokens: tokensFromPreset(preset) })),
    [data],
  );
  const saved = useMemo(() => (data?.saved || []).map((row) => ({ ...row, tokens: row.tokens })), [data]);
  const filtered = presets.filter(
    (preset) => (!tone || preset.tone === tone) && (!style || preset.style === style),
  );

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["theme-market"] });

  const applyMutation = useMutation({
    mutationFn: (payload) => applyFn({ data: payload }),
    onSuccess: (result) => {
      toast.success(`تم تطبيق السمة. ${result?.change_summary ? `تغيّر: ${result.change_summary}` : ""}`);
      setConfirm(null);
      setBusyId("");
      refresh();
    },
    onError: (error) => {
      setBusyId("");
      toast.error(error?.message || "تعذّر تطبيق السمة");
    },
  });

  const copyMutation = useMutation({
    mutationFn: (payload) => copyFn({ data: payload }),
    onSuccess: (result) => {
      toast.success("أُنشئت نسخة قابلة للتعديل");
      refresh();
      navigate({ to: "/themes/$themeId", params: { themeId: result.theme.id } });
    },
    onError: (error) => toast.error(error?.message || "تعذّر نسخ السمة"),
  });

  const isActive = (theme) =>
    theme.source && data?.active
      ? data.active.id === theme.id
      : Boolean(data?.active && data.active.preset_slug === theme.slug && data.active.source === "preset");

  const edit = (theme) => {
    const target = theme.slug ? `preset-${theme.slug}` : theme.id;
    navigate({ to: "/themes/$themeId", params: { themeId: target } });
  };

  const apply = (theme) => {
    setConfirm(theme);
  };

  const copy = (theme) => {
    setBusyId(theme.id || theme.slug);
    copyMutation.mutate(theme.slug ? { preset_slug: theme.slug } : { theme_id: theme.id });
  };

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="سوق السمات"
        description="عشر سمات عربية جاهزة. المعاينة حيّة، والتطبيق يغيّر ألوان وخطوط وتخطيط متجرك فوراً."
        action={
          <Button
            variant="outline"
            onClick={() =>
              navigate({ to: "/themes/$themeId", params: { themeId: data.active?.id || "current" } })
            }
          >
            <Palette className="h-4 w-4" />
            إعدادات السمة
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-accent px-3 py-2.5">
        <Sparkles className="h-4 w-4 text-accent-foreground" />
        <p className="text-[12px] font-semibold text-accent-foreground">
          السمة النشطة: {data.active?.name || "لم تُطبّق سمة بعد"}
        </p>
        {data.active ? (
          <span className="flex items-center gap-1">
            {[data.active.tokens?.palette?.primary, data.active.tokens?.palette?.secondary, data.active.tokens?.palette?.background]
              .filter(Boolean)
              .map((color, index) => (
                <span key={`${color}-${index}`} className="h-3.5 w-3.5 rounded-full border border-white/60" style={{ backgroundColor: color }} />
              ))}
          </span>
        ) : null}
        <span className="ms-auto text-[11px] text-accent-foreground/80">{data.versions.length} إصدار محفوظ</span>
      </div>

      <ThemeFilters tone={tone} style={style} count={filtered.length} onChange={({ tone: nextTone, style: nextStyle }) => {
        if (nextTone !== undefined) setTone(nextTone);
        if (nextStyle !== undefined) setStyle(nextStyle);
      }} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((preset) => (
          <ThemeCard
            key={preset.slug}
            theme={preset}
            tokens={preset.tokens}
            active={isActive(preset)}
            busy={busyId === (preset.id || preset.slug)}
            onPreview={() => setPreview(preset)}
            onApply={() => apply(preset)}
            onCopy={() => copy(preset)}
            onEdit={() => edit(preset)}
          />
        ))}
      </div>

      {saved.length ? (
        <div className="space-y-2">
          <h2 className="font-display text-[15px] font-semibold text-foreground">سماتي</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {saved.map((theme) => (
              <ThemeCard
                key={theme.id}
                theme={theme}
                tokens={theme.tokens}
                active={data.active?.id === theme.id}
                busy={busyId === theme.id}
                onPreview={() => setPreview(theme)}
                onApply={() => apply(theme)}
                onCopy={() => copy(theme)}
                onEdit={() => navigate({ to: "/themes/$themeId", params: { themeId: theme.id } })}
              />
            ))}
          </div>
        </div>
      ) : null}

      <ThemePreviewDialog
        open={Boolean(preview)}
        onOpenChange={(open) => !open && setPreview(null)}
        theme={preview}
        tokens={preview?.tokens}
        storeName={data.store.name}
      />

      <ApplyThemeDialog
        open={Boolean(confirm)}
        onOpenChange={(open) => !open && setConfirm(null)}
        theme={confirm}
        tokens={confirm?.tokens}
        current={data.current}
        pending={applyMutation.isPending}
        onConfirm={() => {
          if (!confirm) return;
          setBusyId(confirm.id || confirm.slug);
          applyMutation.mutate(confirm.slug ? { preset_slug: confirm.slug } : { theme_id: confirm.id });
        }}
      />
    </div>
  );
}