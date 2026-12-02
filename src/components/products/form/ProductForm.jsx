import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveProductEditor } from "@/lib/product-fns";
import { manageProductCategory } from "@/lib/seller-fns";
import { asRows, buildPayload, initialForm, optionsFrom } from "@/lib/product-wizard";
import { normalizeTiers } from "@/lib/pricing";
import { slugify } from "@/lib/constants";
import FormHeader from "./FormHeader";
import MainColumn from "./MainColumn";
import SideColumn from "./SideColumn";
import LandingTabPanel from "./LandingTabPanel";

export default function ProductForm({
  store,
  categories = [],
  brands = [],
  products = [],
  product = null,
  variants = [],
  crossSellIds = [],
  canReadFinance = false,
  canWriteFinance = false,
}) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveProductEditor);
  const manageCategory = useServerFn(manageProductCategory);

  const [tab, setTab] = useState("details");
  const [form, setForm] = useState(() => initialForm(product, canReadFinance));
  const [rows, setRows] = useState(() => asRows(variants));
  const [tiers, setTiers] = useState(() => normalizeTiers(product?.quantity_prices));
  const [options, setOptions] = useState(() => optionsFrom(product));
  const [crossSell, setCrossSell] = useState(() => crossSellIds || []);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState(product?.id || "");

  const update = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      // رابط المنتج يُشتق من الاسم حتى يعدّله التاجر بنفسه.
      if (key === "name" && !prev.slug_touched) next.slug = slugify(String(value || ""));
      return next;
    });
  };

  const validate = () => {
    const found = {};
    const name = String(form.name || "").trim();
    if (!name || name.length < 2) found.name = "اسم المنتج مطلوب (حرفان على الأقل)";
    const price = Number(form.price);
    if (form.price === "" || !Number.isFinite(price) || price <= 0) found.price = "السعر الحالي مطلوب";
    const compare = Number(form.compare_at_price) || 0;
    if (compare > 0 && compare <= price) found.compare_at_price = "السعر القديم يجب أن يكون أعلى من السعر الحالي";
    if (form.has_variants && rows.length === 0) found.variants = "أضف تركيبة واحدة على الأقل أو أوقف الخيارات";
    if (form.publish_status === "scheduled" && !form.publish_at) found.publish_at = "حدد موعد النشر";
    if (!form.slug && !name) found.slug = "رابط المنتج مطلوب";
    return found;
  };

  const persist = async () => {
    const found = validate();
    if (Object.keys(found).length) {
      setErrors(found);
      toast.error(Object.values(found)[0]);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        id: savedId || null,
        ...buildPayload(form, rows, tiers, canWriteFinance),
        cross_sell_ids: crossSell,
      };
      const saved = await save({ data: payload });
      const firstSave = !savedId;
      setSavedId(saved.id);
      setErrors({});
      await queryClient.invalidateQueries();
      toast.success(firstSave ? "تم إنشاء المنتج" : "تم تحديث المنتج");
      if (firstSave) setTab("landing");
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ المنتج");
    } finally {
      setSaving(false);
    }
  };

  const addCategory = async (name) => {
    try {
      const created = await manageCategory({ data: { action: "create", name, sort_order: categories.length } });
      await queryClient.invalidateQueries({ queryKey: ["product-editor"] });
      toast.success("تمت إضافة التصنيف");
      return created?.id || "";
    } catch (error) {
      toast.error(error?.message || "تعذر إضافة التصنيف");
      return "";
    }
  };

  const canLanding = Boolean(product || savedId);

  const readiness = useMemo(() => {
    const checks = [
      { label: "الاسم", ok: String(form.name || "").trim().length >= 2 },
      { label: "السعر", ok: Number(form.price) > 0 },
      { label: "صورة", ok: (form.images || []).filter(Boolean).length > 0 },
      { label: "وصف", ok: String(form.description || "").trim().length >= 30 },
      { label: "فئة", ok: Boolean(form.category_id) },
      { label: "مخزون", ok: form.track_inventory === false || Number(form.stock_quantity) > 0 || form.has_variants },
    ];
    const done = checks.filter((check) => check.ok).length;
    return {
      percent: Math.round((done / checks.length) * 100),
      missing: checks.filter((check) => !check.ok).map((check) => check.label),
    };
  }, [form]);

  return (
    <div>
      <FormHeader
        tab={tab}
        onTab={setTab}
        isNew={!product && !savedId}
        saving={saving}
        canLanding={canLanding}
        onSave={persist}
        readiness={readiness}
      />

      {tab === "landing" ? (
        <LandingTabPanel productId={savedId} productName={form.name} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <MainColumn
            form={form}
            update={update}
            rows={rows}
            setRows={setRows}
            options={options}
            setOptions={setOptions}
            tiers={tiers}
            setTiers={setTiers}
            products={products}
            crossSell={crossSell}
            setCrossSell={setCrossSell}
            errors={errors}
          />
          <SideColumn
            form={form}
            update={update}
            categories={categories}
            brands={brands}
            storeSlug={store?.slug || ""}
            productId={savedId}
            onAddCategory={addCategory}
            errors={errors}
          />
        </div>
      )}
    </div>
  );
}