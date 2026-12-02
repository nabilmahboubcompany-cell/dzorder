// D2 — خادم سوق السمات: تطبيق سمة، حفظ، إصدارات، قوالب صفحات، إعدادات مقاطع،
// وتصدير/استيراد ملف السمة. كل الكتابات تمر على حقول المتجر التي يقرأها المتجر العام.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import {
  PAGE_TYPES,
  PAGE_TYPE_VALUES,
  THEME_PRESETS,
  pageTypeMeta,
  presetBySlug,
} from "@/lib/theme-catalog";
import {
  buildBundle,
  diffSummary,
  normalizeTokens,
  storePatchFromTokens,
  tokensFromPreset,
  tokensFromStore,
  validateBundle,
} from "@/lib/theme-tokens";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const MAX_SECTIONS = 20;

async function requireOwnerStudio(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

const author = (user) => user?.full_name || user?.email || "";

const presetRow = (row) => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  mood: row.mood || "",
  description: row.description || "",
  cover_url: row.cover_url || "",
  tone: row.tone === "dark" ? "dark" : "light",
  style: row.style === "classic" ? "classic" : "modern",
  palette: row.palette || {},
  fonts: row.fonts || {},
  chrome: row.chrome || {},
  layout: row.layout || {},
  hero: row.hero || {},
});

const savedRow = (row) => ({
  id: row.id,
  name: row.name || "",
  description: row.description || "",
  source: row.source || "custom",
  preset_slug: row.preset_slug || "",
  derived_from: row.derived_from || "",
  cover_url: row.cover_url || "",
  tokens: normalizeTokens(row.tokens),
  applied_at: row.applied_at || "",
  created_by_name: row.created_by_name || "",
});

const versionRow = (row) => ({
  id: row.id,
  label: row.label || "",
  change_summary: row.change_summary || row.description || "",
  created_by_name: row.created_by_name || "",
  published_at: row.published_at || row.created_date || "",
  tokens: normalizeTokens(row.document?.tokens || row.tokens),
});

const templateRow = (row) => ({
  id: row.id,
  page_type: row.page_type,
  name: row.name || "",
  note: row.note || "",
  sections: Array.isArray(row.sections) ? row.sections : [],
  is_active: row.is_active === true,
});

const sectionRow = (row) => ({
  id: row.id,
  section_type: row.section_type,
  name: row.name || "",
  values: row.values && typeof row.values === "object" ? row.values : {},
  style: row.style && typeof row.style === "object" ? row.style : {},
});

const defaultSections = (pageType) =>
  (pageTypeMeta(pageType).sections || []).slice(0, MAX_SECTIONS).map((type, index) => ({
    id: `${pageType}_${index + 1}`,
    type,
    values: {},
    style: {},
  }));

// قوالب الصفحات: نُنشئ قالباً افتراضياً لكل نوع عند أول زيارة.
async function ensureTemplates(db, store, user) {
  const rows = asArray(await db.PageTemplate.filter({ store_id: store.id }, { limit: 100 }));
  const known = new Set(rows.map((row) => row.page_type));
  const missing = PAGE_TYPES.filter((type) => !known.has(type.value));
  if (!missing.length) return rows;
  const created = await db.PageTemplate.bulkCreate(
    missing.map((type) => ({
      store_id: store.id,
      page_type: type.value,
      name: `قالب ${type.label}`,
      note: type.hint,
      sections: defaultSections(type.value),
      is_active: true,
      created_by_name: author(user),
    })),
  );
  return [...rows, ...asArray(created)];
}

async function writeTheme({ db, store, user, tokens, label, source, presetSlug, themeId, derivedFrom, coverUrl, name }) {
  const clean = normalizeTokens(tokens);
  const summary = diffSummary(tokensFromStore(store), clean);
  await db.Store.update(store.id, storePatchFromTokens(clean, store));
  const now = new Date().toISOString();
  const version = await db.ThemeVersion.create({
    store_id: store.id,
    surface: "theme",
    label: String(label || name || "حفظ السمة").slice(0, 60),
    change_summary: summary,
    description: summary,
    document: { tokens: clean },
    created_by_name: author(user),
    published_at: now,
  });

  let id = themeId || "";
  if (id) {
    await db.SavedTheme.update(id, { tokens: clean, applied_at: now });
  } else {
    const row = await db.SavedTheme.create({
      store_id: store.id,
      name: String(name || "سمة مخصّصة").slice(0, 60),
      description: String(summary).slice(0, 160),
      source,
      preset_slug: presetSlug || "",
      derived_from: derivedFrom || "",
      cover_url: coverUrl || "",
      tokens: clean,
      applied_at: now,
      created_by_name: author(user),
    });
    id = row.id;
  }
  return { theme_id: id, change_summary: summary, version: versionRow(version) };
}

export const getThemeMarket = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const [presets, saved, versions, templates, presetsRows] = await Promise.all([
      db.ThemePreset.filter({ is_active: true }, { sort: "sort_order", limit: 40 }),
      db.SavedTheme.filter({ store_id: store.id }, { sort: "-created_date", limit: 40 }),
      db.ThemeVersion.filter({ store_id: store.id, surface: "theme" }, { sort: "-created_date", limit: 20 }),
      ensureTemplates(db, store, context.user),
      db.SectionPreset.filter({ store_id: store.id }, { sort: "-created_date", limit: 60 }),
    ]);

    const presetList = asArray(presets).map(presetRow);
    const savedList = asArray(saved).map(savedRow);
    const active = [...savedList]
      .filter((row) => row.applied_at)
      .sort((a, b) => String(b.applied_at).localeCompare(String(a.applied_at)))[0] || null;

    return {
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        logo_url: store.logo_url || "",
        description: store.description || "",
      },
      presets: presetList.length ? presetList : THEME_PRESETS.map((preset, index) => presetRow({ ...preset, id: preset.slug, sort_order: index })),
      saved: savedList,
      active,
      current: tokensFromStore(store),
      versions: asArray(versions).map(versionRow),
      page_types: PAGE_TYPES,
      templates: asArray(templates).map(templateRow),
      section_presets: asArray(presetsRows).map(sectionRow),
      export_version: 1,
    };
  });

const tokensInput = z.any();

export const applyTheme = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      preset_slug: z.string().max(40).optional(),
      theme_id: z.string().max(64).optional(),
      tokens: tokensInput.optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    let tokens = data.tokens ? normalizeTokens(data.tokens) : null;
    let name = "سمة مخصّصة";
    let source = "custom";
    let presetSlug = "";
    let coverUrl = "";
    let themeId = data.theme_id || "";

    if (data.preset_slug) {
      const preset = presetBySlug(data.preset_slug);
      tokens = tokensFromPreset(preset || {});
      name = preset?.name || "سمة جاهزة";
      source = "preset";
      presetSlug = data.preset_slug;
      coverUrl = preset?.cover_url || "";
      themeId = "";
    }
    if (!tokens) throw new Error("لا توجد سمة لتطبيقها");

    const result = await writeTheme({ db, store, user: context.user, tokens, label: name, source, presetSlug, themeId, coverUrl, name });
    return { ok: true, ...result };
  });

export const copyTheme = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      preset_slug: z.string().max(40).optional(),
      theme_id: z.string().max(64).optional(),
      name: z.string().max(60).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    let tokens;
    let baseName = "سمة";
    let source = "custom";
    let presetSlug = "";
    let derivedFrom = "";

    if (data.preset_slug) {
      const preset = presetBySlug(data.preset_slug);
      tokens = tokensFromPreset(preset || {});
      baseName = preset?.name || "سمة";
      source = "preset";
      presetSlug = data.preset_slug;
      derivedFrom = `preset:${data.preset_slug}`;
    } else if (data.theme_id) {
      const row = await db.SavedTheme.get(data.theme_id);
      if (!row || row.store_id !== store.id) throw Object.assign(new Error("السمة غير موجودة"), { status: 404 });
      tokens = normalizeTokens(row.tokens);
      baseName = row.name || "سمة";
      derivedFrom = row.id;
      presetSlug = row.preset_slug || "";
    } else {
      tokens = tokensFromStore(store);
      derivedFrom = "current";
    }

    const row = await db.SavedTheme.create({
      store_id: store.id,
      name: String(data.name || `${baseName} — نسخة`).slice(0, 60),
      description: "نسخة مشتقة قابلة للتعديل",
      source,
      preset_slug: presetSlug,
      derived_from: derivedFrom,
      tokens: normalizeTokens(tokens),
      applied_at: "",
      created_by_name: author(context.user),
    });
    return { ok: true, theme: savedRow(row) };
  });

export const saveThemeSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      theme_id: z.string().max(64).optional(),
      name: z.string().max(60).optional(),
      tokens: tokensInput,
      label: z.string().max(60).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const tokens = normalizeTokens(data.tokens);
    let themeId = data.theme_id || "";
    let name = data.name || "سمة مخصّصة";
    let source = "custom";
    let presetSlug = "";
    let derivedFrom = "";
    let coverUrl = "";

    if (themeId) {
      const row = await db.SavedTheme.get(themeId);
      if (!row || row.store_id !== store.id) throw Object.assign(new Error("السمة غير موجودة"), { status: 404 });
      name = row.name;
      source = row.source || "custom";
      presetSlug = row.preset_slug || "";
      derivedFrom = row.derived_from || "";
      coverUrl = row.cover_url || "";
    } else {
      const existing = asArray(await db.SavedTheme.filter({ store_id: store.id }, { sort: "-created_date", limit: 1 }))[0];
      if (existing) {
        themeId = existing.id;
        name = existing.name;
        source = existing.source || "custom";
        presetSlug = existing.preset_slug || "";
        derivedFrom = existing.derived_from || "";
        coverUrl = existing.cover_url || "";
      }
    }

    const result = await writeTheme({
      db,
      store,
      user: context.user,
      tokens,
      label: data.label || name,
      source,
      presetSlug,
      themeId,
      derivedFrom,
      coverUrl,
      name,
    });
    return { ok: true, ...result };
  });

export const restoreThemeVersion = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ version_id: z.string().max(64), theme_id: z.string().max(64).optional() }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const version = await db.ThemeVersion.get(data.version_id);
    if (!version || version.store_id !== store.id || version.surface !== "theme") {
      throw Object.assign(new Error("الإصدار غير موجود"), { status: 404 });
    }
    const tokens = normalizeTokens(version.document?.tokens || version.tokens);
    const result = await writeTheme({
      db,
      store,
      user: context.user,
      tokens,
      label: `استرجاع: ${version.label || "إصدار"}`.slice(0, 60),
      source: "custom",
      themeId: data.theme_id || "",
      name: `استرجاع ${version.label || ""}`.slice(0, 60),
    });
    return { ok: true, ...result };
  });

export const setActivePageTemplate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ template_id: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const template = await db.PageTemplate.get(data.template_id);
    if (!template || template.store_id !== store.id) throw Object.assign(new Error("القالب غير موجود"), { status: 404 });
    const siblings = asArray(await db.PageTemplate.filter({ store_id: store.id, page_type: template.page_type }, { limit: 50 }));
    await Promise.all(
      siblings
        .filter((row) => row.is_active && row.id !== template.id)
        .map((row) => db.PageTemplate.update(row.id, { is_active: false })),
    );
    await db.PageTemplate.update(template.id, { is_active: true });
    return { ok: true };
  });

export const createPageTemplate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      page_type: z.enum(PAGE_TYPE_VALUES),
      from_id: z.string().max(64).optional(),
      name: z.string().max(60).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    let sections = defaultSections(data.page_type);
    if (data.from_id) {
      const source = await db.PageTemplate.get(data.from_id);
      if (source && source.store_id === store.id && Array.isArray(source.sections)) {
        sections = source.sections.slice(0, MAX_SECTIONS);
      }
    }
    const row = await db.PageTemplate.create({
      store_id: store.id,
      page_type: data.page_type,
      name: String(data.name || `${pageTypeMeta(data.page_type).label} — نسخة`).slice(0, 60),
      note: "قالب منسوخ",
      sections,
      is_active: false,
      created_by_name: author(context.user),
    });
    return { ok: true, template: templateRow(row) };
  });

export const updatePageTemplate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      template_id: z.string().max(64),
      name: z.string().min(1).max(60),
      note: z.string().max(120).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const template = await db.PageTemplate.get(data.template_id);
    if (!template || template.store_id !== store.id) throw Object.assign(new Error("القالب غير موجود"), { status: 404 });
    const row = await db.PageTemplate.update(template.id, {
      name: data.name.trim().slice(0, 60),
      note: (data.note || "").trim().slice(0, 120),
    });
    return { ok: true, template: templateRow(row) };
  });

export const deletePageTemplate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ template_id: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const template = await db.PageTemplate.get(data.template_id);
    if (!template || template.store_id !== store.id) throw Object.assign(new Error("القالب غير موجود"), { status: 404 });
    if (template.is_active) throw new Error("لا يمكن حذف القالب النشط — عيّن قالباً آخر أولاً");
    const siblings = asArray(await db.PageTemplate.filter({ store_id: store.id, page_type: template.page_type }, { limit: 50 }));
    if (siblings.length <= 1) throw new Error("هذا آخر قالب لهذا النوع ولا يمكن حذفه");
    await db.PageTemplate.delete(template.id);
    return { ok: true };
  });

export const listSectionPresets = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ section_type: z.string().max(40) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const rows = asArray(
      await db.SectionPreset.filter({ store_id: store.id, section_type: data.section_type }, { sort: "-created_date", limit: 30 }),
    );
    return rows.map(sectionRow);
  });

export const saveSectionPreset = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      section_type: z.string().max(40),
      name: z.string().min(1).max(60),
      values: z.any().optional(),
      style: z.any().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const row = await db.SectionPreset.create({
      store_id: store.id,
      section_type: data.section_type,
      name: data.name.slice(0, 60),
      values: data.values && typeof data.values === "object" ? data.values : {},
      style: data.style && typeof data.style === "object" ? data.style : {},
      source: "custom",
      created_by_name: author(context.user),
    });
    return { ok: true, preset: sectionRow(row) };
  });

export const exportThemeBundle = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const [templates, presets] = await Promise.all([
      db.PageTemplate.filter({ store_id: store.id }, { limit: 100 }),
      db.SectionPreset.filter({ store_id: store.id }, { limit: 60 }),
    ]);
    return buildBundle({
      store,
      tokens: tokensFromStore(store),
      pageTemplates: asArray(templates).map(templateRow),
      sectionPresets: asArray(presets).map(sectionRow),
    });
  });

export const importThemeBundle = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ bundle: z.any(), confirm_foreign: z.boolean().optional() }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const check = validateBundle(data.bundle);
    if (!check.ok) throw new Error(check.error);
    const bundle = check.bundle;

    if (bundle.store_id && bundle.store_id !== store.id && !data.confirm_foreign) {
      return {
        needs_confirm: true,
        store_name: bundle.store_name || "متجر آخر",
        message: `هذا الملف صادر من متجر «${bundle.store_name || "آخر"}». الاستيراد سيستبدل سمة متجرك الحالية.`,
      };
    }

    const result = await writeTheme({
      db,
      store,
      user: context.user,
      tokens: bundle.tokens,
      label: "استيراد ملف سمة",
      source: "imported",
      name: `سمة مستوردة${bundle.store_name ? ` — ${bundle.store_name}` : ""}`.slice(0, 60),
    });

    const existing = asArray(await db.PageTemplate.filter({ store_id: store.id }, { limit: 100 }));
    const byType = new Map();
    existing.forEach((row) => byType.set(row.page_type, row));

    for (const template of bundle.page_templates) {
      const sections = (Array.isArray(template.sections) ? template.sections : []).slice(0, MAX_SECTIONS);
      const current = byType.get(template.page_type);
      if (current) {
        await db.PageTemplate.update(current.id, {
          name: String(template.name || current.name).slice(0, 60),
          sections,
          is_active: template.is_active === true,
        });
      } else {
        await db.PageTemplate.create({
          store_id: store.id,
          page_type: template.page_type,
          name: String(template.name || "قالب مستورد").slice(0, 60),
          note: "مستورد من ملف سمة",
          sections,
          is_active: template.is_active === true,
          created_by_name: author(context.user),
        });
      }
    }

    for (const preset of bundle.section_presets) {
      if (!preset.section_type || !preset.name) continue;
      await db.SectionPreset.create({
        store_id: store.id,
        section_type: String(preset.section_type).slice(0, 40),
        name: String(preset.name).slice(0, 60),
        values: preset.values && typeof preset.values === "object" ? preset.values : {},
        style: preset.style && typeof preset.style === "object" ? preset.style : {},
        source: "imported",
        created_by_name: author(context.user),
      });
    }

    return {
      ok: true,
      theme_id: result.theme_id,
      change_summary: result.change_summary,
      templates: bundle.page_templates.length,
      presets: bundle.section_presets.length,
    };
  });