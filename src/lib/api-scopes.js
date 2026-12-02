// Every permission an API key can hold. `read` lists records, `write` creates them.
export const API_SCOPES = [
  { value: "products:read", label: "المنتجات — قراءة", group: "المنتجات" },
  { value: "products:write", label: "المنتجات — إنشاء", group: "المنتجات" },
  { value: "orders:read", label: "الطلبات — قراءة", group: "الطلبات" },
  { value: "orders:write", label: "الطلبات — إنشاء", group: "الطلبات" },
  { value: "customers:read", label: "الزبائن — قراءة", group: "الزبائن" },
  { value: "customers:write", label: "الزبائن — إنشاء", group: "الزبائن" },
  { value: "inventory:read", label: "المخزون — قراءة", group: "المخزون" },
  { value: "inventory:write", label: "المخزون — تعديل", group: "المخزون" },
];

export const API_SCOPE_VALUES = API_SCOPES.map((scope) => scope.value);

export const scopeLabel = (value) => API_SCOPES.find((scope) => scope.value === value)?.label || value;