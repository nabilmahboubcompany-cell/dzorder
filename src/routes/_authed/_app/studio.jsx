import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  getPageStudio,
  getThemeVersion,
  publishPageDocument,
  resetPageDocument,
  restoreThemeVersion,
  savePageDraft,
  savePageSeo,
} from "@/lib/theme-page-fns";
import {
  applySavedTheme,
  applyThemePreset,
  getDesignStudio,
  saveCustomTheme,
  saveStoreDesign,
  saveStoreGeneral,
} from "@/lib/store-design-fns";
import { MAX_SECTIONS_PER_PAGE, blankSection, createSection, newSectionId } from "@/lib/theme-sections";
import { designFromStore } from "@/lib/store-design";
import { buildPreviewContext } from "@/lib/studio-preview";
import { resolveStoreTheme } from "@/lib/storefront-theme";
import { storeT } from "@/lib/storefront-i18n";
import useUndoStack from "@/hooks/useUndoStack";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Panel } from "@/components/dashboard/ui";
import BrandEditor from "@/components/studio/BrandEditor";
import BuilderTopBar from "@/components/studio/BuilderTopBar";
import SectionsRail from "@/components/studio/SectionsRail";
import BuilderCanvas from "@/components/studio/BuilderCanvas";
import SectionInspector from "@/components/studio/SectionInspector";
import DesignInspector from "@/components/studio/DesignInspector";
import AssistantInspector from "@/components/studio/AssistantInspector";
import SectionLibrary from "@/components/studio/SectionLibrary";
import VersionPanel from "@/components/studio/VersionPanel";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/studio")({
  // Deep links from the landing editor: /studio?surface=landing&target=<landing id>
  validateSearch: (search) => ({
    surface: typeof search.surface === "string" ? search.surface : undefined,
    target: typeof search.target === "string" ? search.target : undefined,
  }),
  component: PageStudioPage,
});

const TABS = [
  { value: "sections", label: "الأقسام" },
  { value: "design", label: "التصميم" },
  { value: "assistant", label: "المساعد" },
];

const surfaceCopy = (surface, targetLabel) => {
  if (surface === "product") return `صفحة المنتج: ${targetLabel || "—"}`;
  if (surface === "landing") return `صفحة الهبوط: ${targetLabel || "—"}`;
  return "الصفحة الرئيسية للمتجر";
};

function PageStudioPage() {
  const fetchStudio = useServerFn(getPageStudio);
  const saveDraft = useServerFn(savePageDraft);
  const publishDocument = useServerFn(publishPageDocument);
  const resetDocument = useServerFn(resetPageDocument);
  const fetchVersion = useServerFn(getThemeVersion);
  const restoreVersion = useServerFn(restoreThemeVersion);
  const saveDesignFn = useServerFn(saveStoreDesign);
  const saveGeneralFn = useServerFn(saveStoreGeneral);
  const saveSeoFn = useServerFn(savePageSeo);
  const fetchDesignStudio = useServerFn(getDesignStudio);
  const applyPresetFn = useServerFn(applyThemePreset);
  const applySavedThemeFn = useServerFn(applySavedTheme);
  const saveCustomThemeFn = useServerFn(saveCustomTheme);
  const queryClient = useQueryClient();

  const search = Route.useSearch();
  const [surface, setSurface] = useState(search.surface || "home");
  const [targetId, setTargetId] = useState(search.target || "");
  const [tab, setTab] = useState("sections");
  const [selectedId, setSelectedId] = useState("");
  const [device, setDevice] = useState("desktop");
  const [dirty, setDirty] = useState(false);
  const [autosavedAt, setAutosavedAt] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versionPreview, setVersionPreview] = useState(null);
  const [design, setDesign] = useState(null);
  const [designDirty, setDesignDirty] = useState(false);
  const [general, setGeneral] = useState(null);
  const [generalDirty, setGeneralDirty] = useState(false);
  const [seo, setSeo] = useState({ title: "", description: "", image: "" });
  const [seoSlug, setSeoSlug] = useState("");
  const [savingSeo, setSavingSeo] = useState(false);
  const [currentTheme, setCurrentTheme] = useState("");

  const history = useUndoStack();
  const sections = history.sections;

  const { data, isLoading } = useQuery({
    queryKey: ["page-studio", surface, targetId],
    queryFn: () => fetchStudio({ data: { surface, targetId } }),
    enabled: surface !== "brand",
  });

  const { data: designStudio } = useQuery({
    queryKey: ["design-studio"],
    queryFn: () => fetchDesignStudio(),
    enabled: surface !== "brand",
  });

  const docKey = data ? `${data.surface}:${data.targetId}` : "";

  useEffect(() => {
    if (!data) return;
    history.reset(data.sections);
    setDirty(false);
    setVersionPreview(null);
    setAutosavedAt(data.draftUpdatedAt || "");
    setSelectedId(data.sections?.[0]?.id || "");
    setSeo({ title: data.seo?.title || "", description: data.seo?.description || "", image: data.seo?.image || "" });
    setSeoSlug(data.pageSlug || "");
  }, [docKey]);

  useEffect(() => {
    if (!data?.store) return;
    setDesign(designFromStore(data.store));
    setDesignDirty(false);
    setGeneral({
      announcement_enabled: data.store.announcement_enabled === true,
      announcement_text: data.store.announcement_text || "",
      header_style: data.store.header_style || "auto",
      footer_note: data.store.appearance?.footer_note || "",
      show_whatsapp: data.store.appearance?.show_whatsapp !== false,
      show_messenger: data.store.appearance?.show_messenger === true,
      messenger_link: data.store.appearance?.messenger_link || "",
      show_call: data.store.appearance?.show_call === true,
      back_to_top: data.store.appearance?.back_to_top !== false,
    });
    setGeneralDirty(false);
  }, [data?.store?.id]);

  // حفظ تلقائي للمسودة بعد توقف الكتابة — لا تظهر للزبائن قبل النشر.
  useEffect(() => {
    if (!dirty || !sections || !data || !data.targetId) return;
    const timer = setTimeout(async () => {
      try {
        const result = await saveDraft({ data: { surface, targetId: data.targetId, sections } });
        setAutosavedAt(result.savedAt);
      } catch (error) {
        toast.error(error?.message || "تعذّر الحفظ التلقائي");
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [sections, dirty, docKey]);

  useEffect(() => {
    if (!designDirty || !design) return;
    const timer = setTimeout(async () => {
      try {
        await saveDesignFn({ data: design });
        setDesignDirty(false);
      } catch (error) {
        toast.error(error?.message || "تعذّر حفظ التصميم");
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [design, designDirty]);

  useEffect(() => {
    if (!generalDirty || !general) return;
    const timer = setTimeout(async () => {
      try {
        await saveGeneralFn({ data: general });
        setGeneralDirty(false);
      } catch (error) {
        toast.error(error?.message || "تعذّر حفظ الإعدادات العامة");
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [general, generalDirty]);

  const previewStore = useMemo(() => {
    if (!data?.store || !design) return data?.store || {};
    return {
      ...data.store,
      primary_color: design.primary,
      secondary_color: design.secondary,
      background_color: design.background,
      font_family: design.font_family,
      corner_style: design.corner_style,
      section_spacing: design.section_spacing,
      button_shape: design.button_shape,
      appearance: {
        ...(data.store.appearance || {}),
        text: design.text,
        heading_font: design.heading_font,
        content_width: design.content_width,
        dark_mode: design.dark_mode,
      },
    };
  }, [data?.store, design]);

  const theme = useMemo(() => resolveStoreTheme(previewStore), [previewStore]);
  const previewText = useMemo(() => storeT(previewStore), [previewStore]);
  const previewCtx = useMemo(() => buildPreviewContext(data?.surface, data?.preview), [data]);

  const selected = (sections || []).find((section) => section.id === selectedId) || null;
  const selectedDefinition = selected ? data?.definitions.find((item) => item.type === selected.type) : null;

  const changeSurface = (next) => {
    if (next === surface) return;
    history.reset(null);
    setTargetId("");
    setSurface(next);
    setTab("sections");
  };

  const changeTarget = (next) => {
    if (next === (data?.targetId || "")) return;
    history.reset(null);
    setTargetId(next);
  };

  const edit = (next) => {
    history.commit(next);
    setDirty(true);
  };

  const updateValue = (id, key, value) => {
    edit(sections.map((section) => (section.id === id ? { ...section, values: { ...section.values, [key]: value } } : section)));
  };

  const changeStyle = (id, style) => edit(sections.map((section) => (section.id === id ? { ...section, style } : section)));

  // إعداد جاهز: يدمج قيم المقطع وتصميمه دون المساس بنصوص التاجر.
  const applySectionPreset = (id, preset) =>
    edit(
      sections.map((section) =>
        section.id === id
          ? {
              ...section,
              values: { ...section.values, ...(preset.values || {}) },
              style: { ...section.style, ...(preset.style || {}) },
            }
          : section,
      ),
    );

  const reorder = (result) => {
    if (!result.destination || result.source.index === result.destination.index) return;
    const next = [...sections];
    const [moved] = next.splice(result.source.index, 1);
    next.splice(result.destination.index, 0, moved);
    edit(next);
  };

  const removeSection = (id) => {
    const next = sections.filter((section) => section.id !== id);
    if (selectedId === id) setSelectedId(next[0]?.id || "");
    edit(next);
  };

  const duplicateSection = (id) => {
    if (sections.length >= MAX_SECTIONS_PER_PAGE) {
      toast.error(`الحد الأقصى ${MAX_SECTIONS_PER_PAGE} قسماً`);
      return;
    }
    const index = sections.findIndex((section) => section.id === id);
    const source = sections[index];
    if (!source) return;
    const clone = { ...source, id: newSectionId(), values: { ...source.values }, style: { ...(source.style || {}) } };
    const next = [...sections];
    next.splice(index + 1, 0, clone);
    edit(next);
    setSelectedId(clone.id);
  };

  const toggleHidden = (id) =>
    edit(sections.map((section) => (section.id === id ? { ...section, hidden: !section.hidden } : section)));

  const addSection = (type, mode) => {
    if (sections.length >= MAX_SECTIONS_PER_PAGE) {
      toast.error(`الحد الأقصى ${MAX_SECTIONS_PER_PAGE} قسماً`);
      return;
    }
    const section = mode === "blank" ? blankSection(type) : createSection(type);
    if (!section) return;
    edit([...sections, section]);
    setSelectedId(section.id);
    setTab("sections");
  };

  const publish = async () => {
    setPublishing(true);
    try {
      const result = await publishDocument({ data: { surface, targetId: data.targetId, sections } });
      history.reset(result.sections);
      setDirty(false);
      setVersionPreview(null);
      await queryClient.invalidateQueries({ queryKey: ["page-studio", surface, targetId] });
      toast.success(`تم النشر — ${result.version?.label || "نسخة جديدة"} محفوظة`);
    } catch (error) {
      toast.error(error?.message || "تعذّر النشر");
    } finally {
      setPublishing(false);
    }
  };

  const reset = async () => {
    setBusy(true);
    try {
      const result = await resetDocument({ data: { surface, targetId: data.targetId } });
      history.reset(result.sections);
      setDirty(false);
      toast.success("تمت استعادة التصميم الافتراضي");
    } catch (error) {
      toast.error(error?.message || "تعذّرت الاستعادة");
    } finally {
      setBusy(false);
    }
  };

  const previewOldVersion = async (id) => {
    setBusy(true);
    try {
      setVersionPreview(await fetchVersion({ data: { id } }));
      setVersionsOpen(false);
    } catch (error) {
      toast.error(error?.message || "تعذّرت المعاينة");
    } finally {
      setBusy(false);
    }
  };

  const restore = async (id) => {
    setBusy(true);
    try {
      const result = await restoreVersion({ data: { id } });
      setVersionPreview(null);
      if (result.surface === surface) {
        history.reset(result.sections);
        setDirty(false);
      }
      await queryClient.invalidateQueries({ queryKey: ["page-studio", surface, targetId] });
      toast.success("تم استرجاع الإصدار");
    } catch (error) {
      toast.error(error?.message || "تعذّر الاسترجاع");
    } finally {
      setBusy(false);
    }
  };

  const saveSeo = async () => {
    setSavingSeo(true);
    try {
      const result = await saveSeoFn({
        data: { surface, targetId: data.targetId, ...seo, slug: surface === "home" ? undefined : seoSlug },
      });
      setSeo(result.seo);
      setSeoSlug(result.slug || seoSlug);
      await queryClient.invalidateQueries({ queryKey: ["page-studio", surface, targetId] });
      toast.success("تم حفظ إعدادات SEO");
    } catch (error) {
      toast.error(error?.message || "تعذّر الحفظ");
    } finally {
      setSavingSeo(false);
    }
  };

  const applyPreset = async (preset) => {
    setBusy(true);
    try {
      const result = await applyPresetFn({ data: { preset } });
      setDesign(result.design);
      setCurrentTheme(result.presetName || "");
      await queryClient.invalidateQueries({ queryKey: ["design-studio"] });
      toast.success("تم تطبيق السمة على كل الصفحات");
    } catch (error) {
      toast.error(error?.message || "تعذّر تطبيق السمة");
    } finally {
      setBusy(false);
    }
  };

  const applySaved = async (id) => {
    setBusy(true);
    try {
      const result = await applySavedThemeFn({ data: { id } });
      setDesign(result.design);
      await queryClient.invalidateQueries({ queryKey: ["design-studio"] });
      toast.success("تم تطبيق السمة");
    } catch (error) {
      toast.error(error?.message || "تعذّر تطبيق السمة");
    } finally {
      setBusy(false);
    }
  };

  const saveCustom = async (name) => {
    setBusy(true);
    try {
      await saveCustomThemeFn({ data: { name } });
      await queryClient.invalidateQueries({ queryKey: ["design-studio"] });
      toast.success("حُفظت السمة في السجل");
    } catch (error) {
      toast.error(error?.message || "تعذّر حفظ السمة");
    } finally {
      setBusy(false);
    }
  };

  const previewUrl = (() => {
    if (!data?.store) return "";
    if (surface === "product") {
      const slug = data.preview?.product?.slug;
      return slug ? `/shop/${data.store.slug}/${slug}` : `/shop/${data.store.slug}`;
    }
    if (surface === "landing") {
      const slug = data.preview?.landing?.slug;
      return slug ? `/offer/${slug}` : "";
    }
    return `/shop/${data.store.slug}`;
  })();

  if (surface === "brand") {
    return (
      <div>
        <BuilderTopBar
          surface={surface}
          onSurface={changeSurface}
          device={device}
          onDevice={setDevice}
          canUndo={false}
          canRedo={false}
          onUndo={() => {}}
          onRedo={() => {}}
          dirty={false}
          previewUrl=""
          onPublish={() => {}}
          canPublish={false}
        />
        <BrandEditor />
      </div>
    );
  }

  if (isLoading || !data || !design || (sections === null && data.targetId)) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const needsTarget = surface !== "home";
  const emptyTarget = needsTarget && !data.targetId;
  const canvasSections = versionPreview?.sections || sections;
  const canPublish = (dirty || data.hasDraft) && !emptyTarget && !versionPreview;

  return (
    <div>
      <BuilderTopBar
        surface={surface}
        onSurface={changeSurface}
        targets={data.targets}
        targetId={data.targetId}
        onTarget={changeTarget}
        device={device}
        onDevice={setDevice}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        onUndo={history.undo}
        onRedo={history.redo}
        dirty={dirty || designDirty || generalDirty}
        autosavedAt={autosavedAt}
        previewUrl={previewUrl}
        onPublish={publish}
        publishing={publishing}
        canPublish={canPublish}
        onOpenVersions={() => setVersionsOpen(true)}
        versionsCount={data.versions.length}
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-muted-foreground">{surfaceCopy(surface, data.targetLabel)}</p>
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="h-8 text-[11.5px] text-muted-foreground" onClick={reset} disabled={busy}>
            استعادة الافتراضي
          </Button>
          <Link to="/theme" className="text-[11.5px] font-medium text-primary hover:underline">
            صفحة القوالب
          </Link>
        </div>
      </div>

      {emptyTarget ? (
        <Panel className="p-8 text-center">
          <p className="text-[14px] font-semibold text-foreground">
            {surface === "product" ? "لا يوجد منتج لتعديل صفحته بعد" : "لا توجد صفحة هبوط بعد"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
            {surface === "product"
              ? "أضف منتجاً أولاً، ثم عد إلى هنا لتخصيص صفحته."
              : "أنشئ صفحة هبوط لمنتج من قسم صفحات الهبوط، ثم عد إلى هنا لتخصيصها."}
          </p>
          <Button asChild className="mt-4 h-9 rounded-md text-[12.5px]">
            <Link to={surface === "product" ? "/products/new" : "/landing"}>
              {surface === "product" ? "إضافة منتج" : "صفحات الهبوط"}
            </Link>
          </Button>
        </Panel>
      ) : (
        <div className="grid items-start gap-3 xl:grid-cols-[248px_minmax(0,1fr)_340px]">
          <div className="order-2 xl:order-1">
            <SectionsRail
              sections={sections}
              selectedId={selectedId}
              onSelect={(id) => {
                setSelectedId(id);
                setTab("sections");
              }}
              onAdd={() => setLibraryOpen(true)}
              onRemove={removeSection}
              onToggleHidden={toggleHidden}
              onDuplicate={duplicateSection}
              onReorder={reorder}
            />
          </div>

          <div className="order-1 min-w-0 xl:order-2">
            <div className="dz-panel-3d rounded-lg border border-border bg-paper-2 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[11.5px] font-semibold text-foreground">
                  {versionPreview ? `معاينة: ${versionPreview.label}` : "معاينة حيّة"}
                </p>
                {versionPreview ? (
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => restore(versionPreview.id)} disabled={busy}>
                      استرجاع النسخة
                    </Button>
                    <button
                      type="button"
                      onClick={() => setVersionPreview(null)}
                      className="rounded px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      إغلاق
                    </button>
                  </div>
                ) : (
                  <p className="text-[10.5px] text-muted-foreground">اضغط أي قسم لتعديله</p>
                )}
              </div>
              <div className="max-h-[74vh] overflow-y-auto">
                <BuilderCanvas
                  sections={canvasSections}
                  surface={surface}
                  ctx={previewCtx}
                  store={previewStore}
                  products={data.products}
                  categories={data.categories}
                  theme={theme}
                  device={device}
                  selectedId={selectedId}
                  onSelect={(id) => {
                    setSelectedId(id);
                    setTab("sections");
                  }}
                />
              </div>
            </div>
          </div>

          <div className="order-3">
            <div className="rounded-lg border border-border bg-card">
              <div className="flex gap-0.5 border-b border-border p-1">
                {TABS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setTab(item.value)}
                    className={cn(
                      "flex-1 rounded px-2 py-1.5 text-[11.5px] font-semibold transition-colors",
                      tab === item.value ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="max-h-[74vh] overflow-y-auto p-3">
                {tab === "sections" ? (
                  <SectionInspector
                    section={selected}
                    definition={selectedDefinition}
                    onFieldChange={(key, value) => updateValue(selected.id, key, value)}
                    onStyleChange={(style) => changeStyle(selected.id, style)}
                    onApplyPreset={(preset) => applySectionPreset(selected.id, preset)}
                  />
                ) : null}

                {tab === "design" && design ? (
                  <DesignInspector
                    design={design}
                    onChange={(patch) => {
                      setDesign((current) => ({ ...current, ...patch }));
                      setDesignDirty(true);
                    }}
                    themes={designStudio?.themes || []}
                    current={currentTheme}
                    busy={busy}
                    onApplyPreset={applyPreset}
                    onApplySaved={applySaved}
                    onSaveCustom={saveCustom}
                  />
                ) : null}

                {tab === "assistant" ? (
                  <AssistantInspector
                    general={general}
                    onGeneralChange={(patch) => {
                      setGeneral((current) => ({ ...current, ...patch }));
                      setGeneralDirty(true);
                    }}
                    seo={seo}
                    onSeoChange={(patch) => setSeo((current) => ({ ...current, ...patch }))}
                    slug={seoSlug}
                    onSlugChange={setSeoSlug}
                    slugEditable={surface !== "home"}
                    onSaveSeo={saveSeo}
                    savingSeo={savingSeo}
                    storeName={data.store.name}
                    surface={surface}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}

      <SectionLibrary
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        definitions={data.definitions}
        used={sections.map((section) => section.type)}
        onAdd={addSection}
        store={previewStore}
        products={data.products}
        categories={data.categories}
        theme={theme}
        ctx={previewCtx}
        t={previewText}
      />

      <Dialog open={versionsOpen} onOpenChange={setVersionsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>سجل الإصدارات</DialogTitle>
          </DialogHeader>
          <VersionPanel versions={data.versions} busy={busy} onPreview={previewOldVersion} onRestore={restore} />
        </DialogContent>
      </Dialog>
    </div>
  );
}