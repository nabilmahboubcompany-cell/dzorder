// Small, dependency-free CSV reader for the import center. Handles a UTF-8 BOM,
// quoted fields, escaped quotes and both comma and semicolon delimiters.

export const MAX_IMPORT_ROWS = 500;

export function parseCsv(text) {
  const clean = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (!clean.trim()) return { headers: [], rows: [] };

  const firstLine = clean.split("\n")[0];
  const commas = (firstLine.match(/,/g) || []).length;
  const semicolons = (firstLine.match(/;/g) || []).length;
  const delimiter = semicolons > commas ? ";" : ",";

  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < clean.length; index += 1) {
    const char = clean[index];
    if (quoted) {
      if (char === '"') {
        if (clean[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }

  const nonEmpty = rows.filter((line) => line.some((cell) => String(cell).trim() !== ""));
  if (!nonEmpty.length) return { headers: [], rows: [] };
  const headers = nonEmpty[0].map((header) => String(header).trim());
  const data = nonEmpty.slice(1).map((line) => headers.map((_, index) => String(line[index] ?? "").trim()));
  return { headers, rows: data };
}

export const PRODUCT_FIELDS = [
  { key: "name", label: "اسم المنتج", required: true, aliases: ["name", "product", "product name", "الاسم", "اسم المنتج", "المنتج"] },
  { key: "price", label: "السعر", required: true, aliases: ["price", "selling price", "السعر", "سعر البيع", "الثمن"] },
  { key: "cost_price", label: "تكلفة الشراء", aliases: ["cost", "cost_price", "purchase price", "التكلفة", "سعر الشراء"] },
  { key: "stock_quantity", label: "الكمية في المخزون", aliases: ["stock", "stock_quantity", "qty", "quantity", "المخزون", "الكمية"] },
  { key: "sku", label: "رمز المنتج SKU", aliases: ["sku", "code", "reference", "الرمز", "الكود"] },
  { key: "category_name", label: "الفئة", aliases: ["category", "category_name", "collection", "الفئة", "القسم"] },
  { key: "short_description", label: "وصف مختصر", aliases: ["description", "short_description", "details", "الوصف", "وصف مختصر"] },
];

export const CUSTOMER_FIELDS = [
  { key: "full_name", label: "الاسم الكامل", required: true, aliases: ["name", "full_name", "customer", "customer name", "الاسم", "الاسم الكامل"] },
  { key: "phone", label: "رقم الهاتف", required: true, aliases: ["phone", "mobile", "telephone", "الهاتف", "رقم الهاتف", "الهاتف المحمول"] },
  { key: "wilaya_name", label: "الولاية", aliases: ["wilaya", "wilaya_name", "province", "state", "الولاية"] },
  { key: "municipality", label: "البلدية", aliases: ["municipality", "commune", "city", "البلدية", "المدينة"] },
  { key: "address", label: "العنوان", aliases: ["address", "street", "location", "العنوان"] },
  { key: "notes", label: "ملاحظات", aliases: ["notes", "note", "comment", "ملاحظات", "ملاحظة"] },
];

export const ORDER_FIELDS = [
  { key: "customer_name", label: "اسم الزبون", required: true, aliases: ["customer", "customer name", "name", "billing name", "الاسم", "اسم الزبون"] },
  { key: "phone", label: "رقم الهاتف", required: true, aliases: ["phone", "mobile", "telephone", "billing phone", "الهاتف", "رقم الهاتف"] },
  { key: "product_name", label: "اسم المنتج", aliases: ["product", "product name", "item", "lineitem name", "المنتج", "اسم المنتج"] },
  { key: "quantity", label: "الكمية", aliases: ["quantity", "qty", "lineitem quantity", "الكمية"] },
  { key: "unit_price", label: "سعر الوحدة", aliases: ["price", "unit price", "lineitem price", "السعر", "سعر الوحدة"] },
  { key: "total", label: "إجمالي الطلب", aliases: ["total", "order total", "grand total", "الإجمالي", "إجمالي الطلب"] },
  { key: "order_number", label: "رقم الطلب", aliases: ["order number", "number", "name", "id", "رقم الطلب"] },
  { key: "wilaya_name", label: "الولاية", aliases: ["wilaya", "province", "state", "billing province", "الولاية"] },
  { key: "municipality", label: "البلدية", aliases: ["municipality", "commune", "city", "billing city", "البلدية"] },
  { key: "address", label: "العنوان", aliases: ["address", "billing address", "street", "العنوان"] },
  { key: "status", label: "الحالة", aliases: ["status", "financial status", "order status", "الحالة"] },
  { key: "created_at", label: "تاريخ الطلب", aliases: ["created at", "date", "order date", "التاريخ"] },
];

// Column names each platform exports by default, so mapping starts pre-filled.
export const PLATFORM_ALIASES = {
  shopify: {
    customer_name: ["billing name", "shipping name", "customer name"],
    phone: ["billing phone", "shipping phone", "phone"],
    product_name: ["lineitem name"],
    quantity: ["lineitem quantity"],
    unit_price: ["lineitem price"],
    total: ["total"],
    order_number: ["name", "order number"],
    wilaya_name: ["billing province", "shipping province"],
    municipality: ["billing city", "shipping city"],
    address: ["billing address1", "shipping address1"],
    status: ["financial status"],
    created_at: ["created at", "paid at"],
    name: ["title", "product title"],
    price: ["variant price", "price"],
    sku: ["variant sku", "sku"],
    stock_quantity: ["variant inventory qty", "inventory quantity"],
    category_name: ["product type", "type"],
    short_description: ["body (html)", "description"],
  },
  woocommerce: {
    customer_name: ["billing first name", "customer name", "billing company"],
    phone: ["billing phone", "phone"],
    product_name: ["item name", "product name"],
    quantity: ["quantity"],
    unit_price: ["item cost", "line total"],
    total: ["order total", "total"],
    order_number: ["order number", "order id"],
    wilaya_name: ["billing state", "shipping state"],
    municipality: ["billing city", "shipping city"],
    address: ["billing address 1", "shipping address 1"],
    status: ["status", "order status"],
    created_at: ["date created", "order date"],
    name: ["name", "product name"],
    price: ["regular price", "sale price", "price"],
    sku: ["sku"],
    stock_quantity: ["stock", "stock quantity"],
    category_name: ["categories", "category"],
    short_description: ["short description", "description"],
  },
  youcan: {
    customer_name: ["customer", "customer name", "full name"],
    phone: ["phone", "customer phone"],
    product_name: ["product", "product name"],
    quantity: ["quantity"],
    unit_price: ["price", "unit price"],
    total: ["total", "order total"],
    order_number: ["reference", "order number"],
    wilaya_name: ["state", "wilaya"],
    municipality: ["city", "commune"],
    address: ["address", "street"],
    status: ["status"],
    created_at: ["created at", "date"],
    name: ["name", "title"],
    price: ["price"],
    sku: ["sku", "reference"],
    stock_quantity: ["quantity", "stock"],
    category_name: ["category", "collection"],
    short_description: ["description"],
  },
};

export function autoMapHeaders(headers, fields, platform = "") {
  const mapping = {};
  const normalized = headers.map((header) => String(header || "").trim().toLowerCase());
  const preset = PLATFORM_ALIASES[platform] || {};
  fields.forEach((field) => {
    const aliases = [...(preset[field.key] || []), ...field.aliases].map((alias) => alias.toLowerCase());
    const index = normalized.findIndex((header) => aliases.includes(header));
    mapping[field.key] = index >= 0 ? index : "";
  });
  return mapping;
}

export function buildRecords(rows, mapping, fields) {
  return rows.map((row) => {
    const record = {};
    fields.forEach((field) => {
      const index = mapping[field.key];
      record[field.key] = index === "" || index === undefined ? "" : String(row[index] ?? "").trim();
    });
    return record;
  });
}

export const toNumber = (value) => {
  const normalized = String(value ?? "")
    .replace(/[\s\u00A0]/g, "")
    .replace(/[^\d.,-]/g, "")
    .replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
};

export const normalizePhone = (value) => {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("00213")) return `0${digits.slice(5)}`;
  if (digits.startsWith("213")) return `0${digits.slice(3)}`;
  if (digits.startsWith("0")) return digits;
  return digits.length === 9 ? `0${digits}` : digits;
};

export const isValidAlgerianPhone = (value) => /^0[567]\d{8}$/.test(normalizePhone(value));

// Client-side preview only; the server re-validates every row on import.
export function validateProductRecord(record) {
  const errors = [];
  const name = String(record.name || "").trim();
  const price = toNumber(record.price);
  const cost = record.cost_price === "" ? 0 : toNumber(record.cost_price);
  const stock = record.stock_quantity === "" ? 0 : toNumber(record.stock_quantity);
  if (name.length < 2) errors.push("اسم المنتج مطلوب (حرفان على الأقل)");
  if (!Number.isFinite(price) || price <= 0) errors.push("السعر يجب أن يكون رقماً أكبر من صفر");
  if (!Number.isFinite(cost) || cost < 0) errors.push("تكلفة غير صالحة");
  if (!Number.isFinite(stock) || stock < 0 || !Number.isInteger(stock)) errors.push("الكمية يجب أن تكون عدداً صحيحاً موجباً");
  return errors;
}

export function validateCustomerRecord(record) {
  const errors = [];
  if (String(record.full_name || "").trim().length < 2) errors.push("الاسم الكامل مطلوب");
  if (!isValidAlgerianPhone(record.phone)) errors.push("رقم هاتف جزائري غير صالح (05/06/07)");
  return errors;
}

export function validateOrderRecord(record) {
  const errors = [];
  if (String(record.customer_name || "").trim().length < 2) errors.push("اسم الزبون مطلوب");
  if (!isValidAlgerianPhone(record.phone)) errors.push("رقم هاتف جزائري غير صالح (05/06/07)");
  const quantity = record.quantity === "" ? 1 : toNumber(record.quantity);
  const unitPrice = record.unit_price === "" ? 0 : toNumber(record.unit_price);
  const total = record.total === "" ? 0 : toNumber(record.total);
  if (!Number.isFinite(quantity) || quantity < 1 || !Number.isInteger(quantity)) errors.push("الكمية يجب أن تكون عدداً صحيحاً");
  if (!Number.isFinite(unitPrice) || unitPrice < 0) errors.push("سعر الوحدة غير صالح");
  if (!Number.isFinite(total) || total < 0) errors.push("إجمالي الطلب غير صالح");
  return errors;
}

export function buildTemplateCsv(fields) {
  const headers = fields.map((field) => field.label).join(",");
  const sample =
    fields[0]?.key === "name"
      ? "قميص قطن,2500,1200,10,SHIRT-01,ملابس,قميص صيفي مريح"
      : fields[0]?.key === "customer_name"
        ? "أحمد بن علي,0550123456,قميص قطن,1,2500,2500,ORD-1001,الجزائر,باب الزوار,حي السلام 12,new,2026-11-01"
        : "أحمد بن علي,0550123456,الجزائر,باب الزوار,حي السلام 12,زبون من فيسبوك";
  return `\uFEFF${headers}\n${sample}\n`;
}