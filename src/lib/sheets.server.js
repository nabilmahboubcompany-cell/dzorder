import { parseCsv } from "@/lib/csv";
import { validateWebhookUrl } from "@/lib/webhook-retry.js";
import { logIntegration } from "@/lib/integration-log.server";
import { LOCAL_COLUMNS } from "@/lib/sheets-columns";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const num = (value) => Math.round(Number(String(value ?? "").replace(/[^\d.-]/g, "")) || 0);
const text = (value, max = 120) => String(value ?? "").trim().slice(0, max);

export { LOCAL_COLUMNS };

export function sheetCsvUrl(sheetUrl, sheetName = "") {
  const raw = String(sheetUrl || "").trim();
  const safe = validateWebhookUrl(raw);
  if (!safe) throw new Error("رابط الجدول غير صالح: يجب أن يكون رابط HTTPS عاماً");
  if (/output=csv|format=csv/i.test(safe)) return safe;
  const match = safe.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!match) throw new Error("رابط Google Sheets غير معروف — انسخ رابط الجدول من المتصفح");
  const params = new URLSearchParams({ tqx: "out:csv" });
  if (sheetName) params.set("sheet", sheetName);
  return `https://docs.google.com/spreadsheets/d/${match[1]}/gviz/tq?${params.toString()}`;
}

export async function fetchSheetRows({ sheet_url, sheet_name }) {
  const url = sheetCsvUrl(sheet_url, sheet_name);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { headers: { accept: "text/csv" }, signal: controller.signal });
    if (!response.ok) throw new Error(`تعذّر قراءة الجدول (HTTP ${response.status}) — تأكد أن الجدول منشور للعرض`);
    const csv = await response.text();
    const parsed = parseCsv(csv);
    if (!parsed.headers.length) throw new Error("الجدول فارغ أو غير قابل للقراءة");
    return parsed;
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("انتهت مهلة قراءة الجدول (12 ثانية)");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function pushRows({ script_url, sheet_name, rows }) {
  const safe = validateWebhookUrl(script_url);
  if (!safe) throw new Error("أضف رابط Apps Script صالحاً (HTTPS) للكتابة في الجدول");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(safe, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sheet: sheet_name || "", rows }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`رفض Apps Script الكتابة (HTTP ${response.status})`);
    return rows.length;
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("انتهت مهلة الكتابة في الجدول (12 ثانية)");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

const resolveColumn = (columns, headers, localKey) => {
  const mapped = asArray(columns).find((column) => column?.local === localKey)?.remote;
  if (mapped && headers.includes(mapped)) return mapped;
  const aliases = LOCAL_COLUMNS.find((column) => column.key === localKey)?.aliases || [];
  return headers.find((header) => aliases.includes(String(header).trim().toLowerCase())) || "";
};

const indexRows = (headers, rows, columns) => {
  const map = {};
  for (const column of LOCAL_COLUMNS) map[column.key] = resolveColumn(columns, headers, column.key);
  return rows
    .map((row) => {
      const pick = (key) => (map[key] ? row[headers.indexOf(map[key])] : "");
      return {
        name: text(pick("name")),
        price: num(pick("price")),
        stock_quantity: Math.max(0, num(pick("stock_quantity"))),
        sku: text(pick("sku"), 60),
      };
    })
    .filter((row) => row.name.length >= 2);
};

/** One sheet run: pull remote changes, push local ones, and surface conflicts. */
export async function runSheetSync({ db, store, sync }) {
  const started = Date.now();
  const { headers, rows } = await fetchSheetRows({ sheet_url: sync.sheet_url, sheet_name: sync.sheet_name });
  const remote = indexRows(headers, rows, sync.columns);

  const products = asArray(await db.Product.filter({ store_id: store.id }, { limit: 500 }));
  const bySku = new Map();
  const byName = new Map();
  products.forEach((product) => {
    if (product.sku) bySku.set(String(product.sku).trim().toLowerCase(), product);
    byName.set(String(product.name).trim().toLowerCase(), product);
  });

  const lastRun = sync.last_run_at ? new Date(sync.last_run_at).getTime() : 0;
  const canPush = ["push", "two_way"].includes(sync.direction || "pull");
  const canPull = ["pull", "two_way"].includes(sync.direction || "pull");
  const conflicts = [];
  const toCreate = [];
  const toUpdate = [];
  const pushRowsOut = [];

  for (const row of remote) {
    const match = (row.sku && bySku.get(row.sku.toLowerCase())) || byName.get(row.name.toLowerCase());
    if (!match) {
      if (canPull) toCreate.push({ ...row, slug: `sheet-${Date.now().toString(36)}-${toCreate.length + 1}` });
      continue;
    }
    const remoteChanged =
      (row.price > 0 && row.price !== Math.round(Number(match.price) || 0)) ||
      row.stock_quantity !== Math.round(Number(match.stock_quantity) || 0);
    const localChanged = lastRun ? new Date(match.updated_date || 0).getTime() > lastRun : false;

    if (remoteChanged && localChanged) {
      conflicts.push({
        sku: row.sku || match.sku || "",
        name: match.name,
        product_id: match.id,
        local: { price: Math.round(Number(match.price) || 0), stock_quantity: Math.round(Number(match.stock_quantity) || 0) },
        remote: { price: row.price, stock_quantity: row.stock_quantity },
        local_updated: match.updated_date || "",
      });
      continue;
    }
    if (remoteChanged && canPull) {
      toUpdate.push({ id: match.id, price: row.price || match.price, stock_quantity: row.stock_quantity });
    } else if (localChanged && canPush) {
      pushRowsOut.push({
        sku: row.sku || match.sku || "",
        name: match.name,
        price: Math.round(Number(match.price) || 0),
        stock_quantity: Math.round(Number(match.stock_quantity) || 0),
      });
    }
  }

  let created = 0;
  if (toCreate.length) {
    const createdRows = await db.Product.bulkCreate(
      toCreate.map((row) => ({
        store_id: store.id,
        name: row.name,
        price: row.price || 1,
        sku: row.sku,
        stock_quantity: row.stock_quantity,
        slug: row.slug,
        is_active: true,
      })),
    ).catch(() => []);
    created = asArray(createdRows).length;
  }
  let updated = 0;
  for (const item of toUpdate) {
    try {
      await db.Product.update(item.id, { price: item.price, stock_quantity: item.stock_quantity });
      updated += 1;
    } catch {
      // The next run retries this row.
    }
  }

  let pushed = 0;
  if (pushRowsOut.length) {
    if (!sync.script_url) {
      throw new Error("حدّدت اتجاه دفع لكن رابط Apps Script غير مضاف — أضفه في إعداد المزامنة");
    }
    pushed = await pushRows({ script_url: sync.script_url, sheet_name: sync.sheet_name, rows: pushRowsOut });
  }

  const status = conflicts.length ? "conflicts" : "success";
  const message = `${created} جديد · ${updated} محدّث من الجدول · ${pushed} مدفوع للجدول${
    conflicts.length ? ` · ${conflicts.length} تعارض` : ""
  }`;

  await db.SheetSync.update(sync.id, {
    last_run_at: new Date().toISOString(),
    last_status: status,
    last_message: message,
    pulled_count: created + updated,
    pushed_count: pushed,
    conflicts,
  });

  await logIntegration(db, {
    store_id: store.id,
    kind: "sheets",
    action: "مزامنة جدول",
    target: sync.name,
    status: "success",
    reason: message,
    duration_ms: Date.now() - started,
    ref_id: sync.id,
  });

  return { created, updated, pushed, conflicts: conflicts.length, message, headers, preview: remote.slice(0, 10) };
}

export async function runDueSheetSyncs({ db, store, limit = 3 }) {
  const syncs = asArray(await db.SheetSync.filter({ store_id: store.id, is_enabled: true }, { limit: 20 }));
  const due = syncs.filter((sync) => {
    const minutes = Number(sync.schedule_minutes || 0);
    if (!minutes) return false;
    if (!sync.last_run_at) return true;
    return Date.now() - new Date(sync.last_run_at).getTime() >= minutes * 60_000;
  });
  const results = [];
  for (const sync of due.slice(0, limit)) {
    try {
      results.push({ id: sync.id, ...(await runSheetSync({ db, store, sync })) });
    } catch (error) {
      await db.SheetSync.update(sync.id, {
        last_run_at: new Date().toISOString(),
        last_status: "failed",
        last_message: String(error?.message || error).slice(0, 300),
      });
      await logIntegration(db, {
        store_id: store.id,
        kind: "sheets",
        action: "مزامنة جدول مجدولة",
        target: sync.name,
        status: "failed",
        reason: String(error?.message || error),
        ref_id: sync.id,
        retryable: true,
      });
      results.push({ id: sync.id, error: String(error?.message || error) });
    }
  }
  return results;
}