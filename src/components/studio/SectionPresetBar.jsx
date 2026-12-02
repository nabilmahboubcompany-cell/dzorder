import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Plus, Sparkles } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { listSectionPresets, saveSectionPreset } from "@/lib/theme-market-fns";
import { presetsForSection } from "@/lib/theme-catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// مكتبة إعدادات المقاطع: إعدادات جاهزة بضغطة، وحفظ الحالي كإعداد.
export default function SectionPresetBar({ sectionType, definition, values, style, onApply }) {
  const queryClient = useQueryClient();
  const fetchPresets = useServerFn(listSectionPresets);
  const savePresetFn = useServerFn(saveSectionPreset);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: saved = [] } = useQuery({
    queryKey: ["section-presets", sectionType],
    queryFn: () => fetchPresets({ data: { section_type: sectionType } }),
    enabled: Boolean(sectionType),
  });

  const allowed = new Set((definition?.fields || []).map((field) => field.key));

  const apply = (preset) => {
    const safeValues = Object.fromEntries(
      Object.entries(preset.values || {}).filter(([key]) => allowed.has(key)),
    );
    onApply({ values: safeValues, style: preset.style || {} });
    toast.success(`طُبّق إعداد «${preset.name}»`);
  };

  const save = useMutation({
    mutationFn: () => savePresetFn({ data: { section_type: sectionType, name: name.trim(), values, style } }),
    onSuccess: () => {
      toast.success("حُفظ الإعداد في مكتبتك");
      setName("");
      queryClient.invalidateQueries({ queryKey: ["section-presets", sectionType] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر حفظ الإعداد"),
  });

  const builtIn = presetsForSection(sectionType);

  return (
    <div className="rounded-md border border-border bg-paper-2/50 p-2.5">
      <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-foreground">
        <Sparkles className="h-3.5 w-3.5" /> إعدادات جاهزة
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {builtIn.map((preset) => (
          <button
            key={preset.name}
            type="button"
            onClick={() => apply(preset)}
            className={cn(
              "rounded border border-border bg-card px-2 py-1 text-[10.5px] font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground",
            )}
          >
            {preset.name}
          </button>
        ))}
        {saved.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => apply(preset)}
            className="rounded border border-primary/40 bg-accent px-2 py-1 text-[10.5px] font-medium text-accent-foreground"
          >
            {preset.name}
          </button>
        ))}
      </div>

      <div className="mt-2 flex gap-1.5">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="احفظ الحالي كإعداد…"
          className="h-7 text-[11px]"
          maxLength={60}
        />
        <Button
          size="sm"
          variant="outline"
          className="h-7 shrink-0 px-2 text-[10.5px]"
          disabled={!name.trim() || save.isPending || saving}
          onClick={() => {
            setSaving(true);
            save.mutate(undefined, { onSettled: () => setSaving(false) });
          }}
        >
          {save.isPending || saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
          حفظ
        </Button>
      </div>
    </div>
  );
}