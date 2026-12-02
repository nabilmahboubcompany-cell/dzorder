import { carrierRequest, firstRecord, pickLabelUrl, pickTracking } from "@/lib/carriers/http.server";

const nameParts = (fullName) => {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] || "Client", last: parts.slice(1).join(" ") || "." };
};

const stopdesk = (parcel) => parcel.delivery_type === "office";

/* ------------------------------- Yalidine -------------------------------- */
const YALIDINE = "https://api.yalidine.app/v1";

const yalidine = {
  name: "Yalidine",
  async test({ credentials }) {
    const data = await carrierRequest({
      url: `${YALIDINE}/wilayas/`,
      headers: { "X-API-ID": credentials.api_id, "X-API-TOKEN": credentials.api_token },
      providerName: "Yalidine",
    });
    const rows = Array.isArray(data) ? data : data?.data || [];
    return { detail: `${rows.length || 0} ولاية متاحة على حسابك` };
  },
  async create({ credentials, integration, parcel }) {
    const { first, last } = nameParts(parcel.customer_name);
    const data = await carrierRequest({
      url: `${YALIDINE}/parcels/`,
      method: "POST",
      headers: { "X-API-ID": credentials.api_id, "X-API-TOKEN": credentials.api_token },
      providerName: "Yalidine",
      body: {
        order_id: parcel.order_number,
        from_wilaya_name: integration.origin_wilaya_name || parcel.wilaya_name,
        firstname: first,
        familyname: last,
        contact_phone: parcel.phone,
        address: parcel.address || parcel.commune || parcel.wilaya_name,
        to_commune_name: parcel.commune || "",
        to_wilaya_name: parcel.wilaya_name,
        product_list: parcel.product_list || "Produit",
        price: Math.round(parcel.cod_amount || 0),
        do_insurance: false,
        declared_value: Math.round(parcel.cod_amount || 0),
        freeshipping: false,
        is_stopdesk: stopdesk(parcel),
        has_exchange: false,
      },
    });
    return { tracking: pickTracking(data), label_url: pickLabelUrl(data) };
  },
  async info({ credentials, tracking }) {
    const data = await carrierRequest({
      url: `${YALIDINE}/parcels/?tracking=${encodeURIComponent(tracking)}`,
      headers: { "X-API-ID": credentials.api_id, "X-API-TOKEN": credentials.api_token },
      providerName: "Yalidine",
    });
    const record = firstRecord(data) || {};
    return { status: record.status || record.last_status || "", label: record.label || "" };
  },
  async cancel({ credentials, tracking }) {
    await carrierRequest({
      url: `${YALIDINE}/parcels/${encodeURIComponent(tracking)}/`,
      method: "DELETE",
      headers: { "X-API-ID": credentials.api_id, "X-API-TOKEN": credentials.api_token },
      providerName: "Yalidine",
    });
    return true;
  },
};

/* --------------------- ZR Express / NOEST / Maystro / Ecotrack ----------- */
function restAdapter(config) {
  const info = (data) => {
    const record = firstRecord(data) || {};
    return {
      status: record.status || record.etat || record.state || record.last_status || record.situation || "",
      label: record.label || record.label_url || record.etiquette || "",
    };
  };

  return {
    name: config.name,
    async test({ credentials, integration }) {
      const headers = await config.headers(credentials, integration);
      await carrierRequest({
        url: config.url(credentials, integration, config.testPath),
        method: config.testMethod || "GET",
        headers,
        body: config.testBody ? config.testBody(credentials) : undefined,
        providerName: config.name,
      });
      return { detail: "تم التحقق من المفاتيح بنجاح" };
    },
    async create({ credentials, integration, parcel }) {
      const headers = await config.headers(credentials, integration);
      const data = await carrierRequest({
        url: config.url(credentials, integration, config.createPath),
        method: "POST",
        headers,
        body: config.createBody(parcel, credentials, integration),
        providerName: config.name,
      });
      return { tracking: pickTracking(data), label_url: pickLabelUrl(data) };
    },
    async info({ credentials, integration, tracking }) {
      const headers = await config.headers(credentials, integration);
      const data = await carrierRequest({
        url: config.url(credentials, integration, config.infoPath(tracking)),
        headers,
        providerName: config.name,
      });
      return info(data);
    },
    async cancel({ credentials, integration, tracking }) {
      const headers = await config.headers(credentials, integration);
      await carrierRequest({
        url: config.url(credentials, integration, config.deletePath(tracking)),
        method: config.deleteMethod || "DELETE",
        headers,
        body: config.deleteBody ? config.deleteBody(credentials) : undefined,
        providerName: config.name,
      });
      return true;
    },
  };
}

const ZR_BASE = "https://api.zrexpress.app/api/v1";

const zrExpress = restAdapter({
  name: "ZR Express",
  testPath: "/auth/login",
  testMethod: "POST",
  testBody: (credentials) => ({ key: credentials.api_key, token: credentials.api_token }),
  url: (_credentials, _integration, path) => `${ZR_BASE}${path}`,
  headers: async (credentials) => {
    const login = await carrierRequest({
      url: `${ZR_BASE}/auth/login`,
      method: "POST",
      body: { key: credentials.api_key, token: credentials.api_token },
      providerName: "ZR Express",
    });
    const token = login?.token || login?.data?.token || login?.access_token || "";
    if (!token) throw new Error("ZR Express لم تُرجع رمز دخول صالحاً");
    return { Authorization: `Bearer ${token}` };
  },
  createPath: "/orders",
  createBody: (parcel) => ({
    reference: parcel.order_number,
    client: parcel.customer_name,
    telephone: parcel.phone,
    adresse: parcel.address || parcel.commune || parcel.wilaya_name,
    commune: parcel.commune || "",
    wilaya: parcel.wilaya_name,
    montant: Math.round(parcel.cod_amount || 0),
    produit: parcel.product_list || "Produit",
    type: stopdesk(parcel) ? "stopdesk" : "domicile",
    remarque: parcel.notes || "",
  }),
  infoPath: (tracking) => `/orders/${encodeURIComponent(tracking)}`,
  deletePath: (tracking) => `/orders/${encodeURIComponent(tracking)}`,
});

const NOEST_BASE = "https://noest.app/api/v1";

const noest = restAdapter({
  name: "NOEST",
  url: (_credentials, _integration, path) => `${NOEST_BASE}${path}`,
  headers: (credentials) => ({ api_token: credentials.api_token }),
  testPath: "/wilayas",
  createPath: "/orders",
  createBody: (parcel) => ({
    reference: parcel.order_number,
    client: parcel.customer_name,
    telephone: parcel.phone,
    adresse: parcel.address || parcel.commune || parcel.wilaya_name,
    commune: parcel.commune || "",
    wilaya: parcel.wilaya_name,
    montant: Math.round(parcel.cod_amount || 0),
    produit: parcel.product_list || "Produit",
    type: stopdesk(parcel) ? "stopdesk" : "domicile",
    remarque: parcel.notes || "",
  }),
  infoPath: (tracking) => `/orders/${encodeURIComponent(tracking)}`,
  deletePath: (tracking) => `/orders/${encodeURIComponent(tracking)}`,
});

const MAYSTRO_BASE = "https://api.maystro-delivery.com";

const maystro = restAdapter({
  name: "Maystro Delivery",
  url: (_credentials, _integration, path) => `${MAYSTRO_BASE}${path}`,
  headers: (credentials) => ({ Authorization: `Token ${credentials.api_token}` }),
  testPath: "/wilayas",
  createPath: "/orders",
  createBody: (parcel) => ({
    reference: parcel.order_number,
    client_name: parcel.customer_name,
    phone: parcel.phone,
    address: parcel.address || parcel.commune || parcel.wilaya_name,
    commune: parcel.commune || "",
    wilaya: parcel.wilaya_name,
    price: Math.round(parcel.cod_amount || 0),
    product: parcel.product_list || "Produit",
    delivery_type: stopdesk(parcel) ? "stopdesk" : "home",
  }),
  infoPath: (tracking) => `/orders/${encodeURIComponent(tracking)}`,
  deletePath: (tracking) => `/orders/${encodeURIComponent(tracking)}`,
});

const ecotrackBase = (credentials, integration) => {
  const company = String(integration.ecotrack_company || "").trim().toLowerCase();
  if (!/^[a-z0-9-]{2,40}$/.test(company)) {
    throw new Error("أدخل اسم شركة Ecotrack (مثل dhd أو anderson) لبناء عنوان الـAPI");
  }
  return `https://${company}.ecotrack.dz/api/v1`;
};

const ecotrack = restAdapter({
  name: "Ecotrack",
  url: (credentials, integration, path) => `${ecotrackBase(credentials, integration)}${path}`,
  headers: (credentials) => ({ api_token: credentials.api_token }),
  testPath: "/get/wilayas",
  createPath: "/create/order",
  createBody: (parcel, credentials) => ({
    api_token: credentials.api_token,
    reference: parcel.order_number,
    nom_client: parcel.customer_name,
    telephone: parcel.phone,
    adresse: parcel.address || parcel.commune || parcel.wilaya_name,
    wilaya: parcel.wilaya_name,
    commune: parcel.commune || "",
    montant: Math.round(parcel.cod_amount || 0),
    produit: parcel.product_list || "Produit",
    type: stopdesk(parcel) ? "stopdesk" : "domicile",
    remarque: parcel.notes || "",
  }),
  infoPath: (tracking) => `/get/order/info/${encodeURIComponent(tracking)}`,
  deletePath: (tracking) => `/delete/order/${encodeURIComponent(tracking)}`,
  deleteMethod: "POST",
  deleteBody: (credentials) => ({ api_token: credentials.api_token }),
});

const ADAPTERS = { yalidine, zr_express: zrExpress, noest, maystro, ecotrack };

export function carrierAdapter(provider) {
  const adapter = ADAPTERS[provider];
  if (!adapter) throw new Error("شركة التوصيل غير مدعومة بعد");
  return adapter;
}