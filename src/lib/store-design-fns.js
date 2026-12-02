import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import {
  BUTTON_VALUES,
  CORNER_OPTIONS,
  FONT_PAIR_VALUES,
  SPACING_OPTIONS,
  THEME_PRESETS,
  WIDTH_OPTIONS,
  designFromStore,
  presetMeta,
  tokensFromDesign,
} from "@/lib/store-design";
import { FONT_VALUES, HEADING_FONT_VALUES, isHex } from "@/lib/storefront-theme";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

const CORNER_VALUES = CORNER_OPTIONS.map((option) => option.value);
const SPACING_VALUES = SPACING_OPTIONS.map((option) => option.value);
const WIDTH_VALUES = WIDTH_OPTIONS.map((option) => option.value);

async function requireOwnerStudio(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

const cleanHex = (value, fallback) => (isHex(value) ? String(value).trim() : fallback);

const pick = (value, values, fallback) => (values.includes(value) ? value : fallback);

const themeRow = (row) => ({
  id: row.id,
  name: row.name || "",
  note: row.note || "",
  source: row.source || "preset",
  tokens: row.tokens || {},
  applied_at: row.applied_at || row.created_date || "",
});

const designSchema = z.object({
  primary: z.string().max(7),
  secondary: z.string().max(7),
  background: z.string().max(7),
  text: z.string().max(7),
  font_pair: z.string().max(40).optional(),
  font_family: z.enum(FONT_VALUES),
  heading_font: z.enum(HEADING_FONT_VALUES).optional(),
  corner_style: z.enum(CORNER_VALUES).optional(),
  section_spacing: z.enum(SPACING_VALUES).optional(),
  button_shape: z.enum(BUTTON_VALUES).optional(),
  content_width: z.enum(WIDTH_VALUES).optional(),
  dark_mode: z.boolean().optional(),
});

// كتابة التصميم على المتجر — نفس الحقول التي يقرأها المتجر العام.
async function writeDesign(db, store, input) {
  const current = store.appearance && typeof store.appearance === "object" ? store.appearance : {};
  const patch = {
    primary_color: cleanHex(input.primary, designFromStore(store).primary),
    secondary_color: cleanHex(input.secondary, designFromStore(store).secondary),
    background_color: cleanHex(input.background, designFromStore(store).background),
    font_family: pick(input.font_family, FONT_VALUES, store.font_family || "plex"),
    corner_style: pick(input.corner_style, CORNER_VALUES, "auto"),
    section_spacing: pick(input.section_spacing, SPACING_VALUES, "comfortable"),
    button_shape: pick(input.button_shape, BUTTON_VALUES, "auto"),
    appearance: {
      ...current,
      text: cleanHex(input.text, "#111318"),
      heading_font: pick(input.heading_font, HEADING_FONT_VALUES, "auto"),
      font_pair: pick(input.font_pair, FONT_PAIR_VALUES, ""),
      content_width: pick(input.content_width, WIDTH_VALUES, "standard"),
      dark_mode: input.dark_mode === true,
    },
    theme_updated_at: new Date().toISOString(),
  };
  await db.Store.update(store.id, patch);
  return designFromStore({ ...store, ...patch });
}

async function recordTheme(db, store, context, { name, source, tokens, note }) {
  const row = await db.StoreTheme.create({
    store_id: store.id,
    name: String(name || "سمة").slice(0, 60),
    note: String(note || "").slice(0, 160),
    source,
    tokens,
    applied_at: new Date().toISOString(),
    created_by_name: context.user.full_name || context.user.email || "",
  });
  const rows = asArray(await db.StoreTheme.filter({ store_id: store.id }, { sort: "-created_date", limit: 30 }));
  // سجل السمات يحتفظ بآخر 20 سمة فقط.
  const extra = rows.slice(20);
  if (extra.length) await Promise.all(extra.map((item) => db.StoreTheme.delete(item.id)));
  return themeRow(row);
}

export const getDesignStudio = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const themes = asArray(
      await db.StoreTheme.filter({ store_id: store.id }, { sort: "-applied_at", limit: 20 }),
    );
    return {
      design: designFromStore(store),
      themes: themes.map(themeRow),
      store: { id: store.id, slug: store.slug, name: store.name },
    };
  });

export const saveStoreDesign = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(designSchema)
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const design = await writeDesign(db, store, data);
    return { ok: true, design };
  });

const generalSchema = z.object({
  announcement_enabled: z.boolean().optional(),
  announcement_text: z.string().max(140).optional(),
  header_style: z.string().max(20).optional(),
  footer_note: z.string().max(200).optional(),
  show_whatsapp: z.boolean().optional(),
  show_messenger: z.boolean().optional(),
  messenger_link: z.string().max(300).optional(),
  show_call: z.boolean().optional(),
  back_to_top: z.boolean().optional(),
});

export const saveStoreGeneral = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(generalSchema)
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const current = store.appearance && typeof store.appearance === "object" ? store.appearance : {};
    const link = String(data.messenger_link || "").trim();
    const patch = {
      announcement_enabled: data.announcement_enabled === true,
      announcement_text: String(data.announcement_text || "").trim().slice(0, 140),
      header_style: ["auto", "classic", "centered", "compact"].includes(data.header_style)
        ? data.header_style
        : store.header_style || "auto",
      appearance: {
        ...current,
        footer_note: String(data.footer_note || "").trim().slice(0, 200),
        show_whatsapp: data.show_whatsapp !== false,
        show_messenger: data.show_messenger === true,
        messenger_link: /^(https?:\/\/|m\.me\/)/i.test(link) ? link : "",
        show_call: data.show_call === true,
        back_to_top: data.back_to_top !== false,
      },
      theme_updated_at: new Date().toISOString(),
    };
    await db.Store.update(store.id, patch);
    return { ok: true };
  });

export const applyThemePreset = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ preset: z.string().max(40) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const preset = presetMeta(data.preset);
    if (!preset) throw new Error("هذه السمة غير معروفة");
    const tokens = tokensFromDesign(preset.tokens);
    const design = await writeDesign(db, store, tokens);
    const record = await recordTheme(db, store, context, {
      name: preset.name,
      source: "preset",
      tokens,
      note: preset.origin,
    });
    return { ok: true, design, theme: record, preset: preset.value, presetName: preset.name };
  });

// سمة مخصصة من التصميم الحالي — تُحفظ في السجل ويمكن تطبيقها لاحقاً.
export const saveCustomTheme = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ name: z.string().min(2).max(60) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const tokens = tokensFromDesign(designFromStore(store));
    const theme = await recordTheme(db, store, context, {
      name: data.name.trim(),
      source: "custom",
      tokens,
      note: "سمة مخصصة من تصميمك الحالي",
    });
    return { ok: true, theme };
  });

export const applySavedTheme = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const row = asArray(await db.StoreTheme.filter({ id: data.id, store_id: store.id }, { limit: 1 }))[0];
    if (!row) throw new Error("هذه السمة غير موجودة");
    const design = await writeDesign(db, store, tokensFromDesign(row.tokens || {}));
    await db.StoreTheme.update(row.id, { applied_at: new Date().toISOString() });
    return { ok: true, design };
  });

export const listThemePresets = createServerFn({ method: "GET" }).handler(() =>
  THEME_PRESETS.map(({ tokens, ...preset }) => preset),
);