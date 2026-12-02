import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, CloudUpload, Copy, Loader2, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { normalizeTiers } from "@/lib/pricing";
import { duplicateProduct, saveProductEditor } from "@/lib/product-fns";
import { manageProductCategory, manageSellerProduct } from "@/lib/seller-fns";
import {
  STEPS, asRows, buildPayload, initialForm, optionsFrom, stepForField, validateProduct,
} from "@/lib/product-wizard";
import ProductWizardNav from "@/components/products/ProductWizardNav";
import ProductPreviewCard from "@/components/products/ProductPreviewCard";
import BasicStep from "@/components/products/steps/BasicStep";
import ImagesStep from "@/components/products/steps/ImagesStep";
import VariantsStep from "@/components/products/steps/VariantsStep";
import PricingStockStep from "@/components/products/steps/PricingStockStep";
import ShippingStep from "@/components/products/steps/ShippingStep";
import SeoStep from "@/components/products/steps/SeoStep";
import PublishStep from "@/components/products/steps/PublishStep";

const STEP_FIELDS = [
  ["name"],
  ["images"],
  ["variants"],
  ["price", "compare_at_price"],
  ["weight_grams"],
  ["slug", "seo_title", "seo_description"],
  ["publish_status", "publish_at"],
];

export default function ProductEditor({
  store,
  categories = [],
  wilayas = [],
  product = null,
  variants = [],
  canReadFinance = false,
  canWriteFinance = false,
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const saveProduct = useServerFn(saveProductEditor);
  const duplicate = useServerFn(duplicateProduct);
  const manageProduct = useServerFn(manageSellerProduct);
  const manageCategory = useServerFn(manageProductCategory);

  const [form, setForm] = useState(() => initialForm(product, canReadFinance));
  const [rows, setRows] = useState(() => asRows(variants));
  const [tiers, setTiers] = useState(() => normalizeTiers(product?.quantity_prices));
  const [options, setOptions] = useState(() => optionsFrom(product));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [draftAt, setDraftAt] = useState(null);
  const [restorable, setRestorable] = useState(null);

  const dirtyRef = useRef(false);
  const firstRef = useRef(true);
  const draftKey = `dzorder:product-draft:${store?.id || "store"}:${product?.id || "new"}`;

  const markDirty = () => {
    dirtyRef.current = true;
  };
  const update = (key, value) => {
    markDirty();
    setForm((prev) => ({ ...prev, [key]: value }));
  };
  const changeRows = (updater) => {
    markDirty();
    setRows(updater);
  };
  const changeTiers = (updater) => {
    markDirty();
    setTiers(updater);
  };
  const changeOptions = (updater) => {
    markDirty();
    setOptions(updater);
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.savedAt && (parsed.form?.name || parsed.form?.price !== "")) setRestorable(parsed);
    } catch {
      /* مسودة تالفة تُتجاهل */
    }
  }, [draftKey]);

  useEffect(() => {
    if (firstRef.current) {
      firstRef.current = false;
      return;
    }
    if (!dirtyRef.current || saving) return;
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(
          draftKey,
          JSON.stringify({ form, rows, tiers, options, savedAt: Date.now() }),
        );
        setDraftAt(Date.now());
      } catch {
        /* التخزين ممتلئ أو معطّل */
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [form, rows, tiers, options, draftKey, saving]);

  const clearDraft = () => {
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      /* تجاهل */
    }
    setDraftAt(null);
    setRestorable(null);
    dirtyRef.current = false;
  };

  const restore = () => {
    if (!restorable) return;
    setForm((prev) => ({ ...prev, ...restorable.form }));
    if (Array.isArray(restorable.rows)) setRows(restorable.rows);
    if (Array.isArray(restorable.tiers)) setTiers(restorable.tiers);
    if (restorable.options) setOptions(restorable.options);
    markDirty();
    setRestorable(null);
    toast.success("تم استرجاع المسودة");
  };

  const addCategory = async (name) => {
    try {
      const created = await manageCategory({ data: { action: "create", name, sort_order: categories.length } });
      queryClient.invalidateQueries({ queryKey: ["product-editor"] });
      toast.success("تمت إضافة الفئة");
      return created.id;
    } catch (error) {
      toast.error(error?.message || "تعذر إضافة الفئة");
      return "";
    }
  };

  const goNext = () => {
    const found = validateProduct(form, rows);
    const stepKeys = STEP_FIELDS[step] || [];
    const stepErrors = Object.fromEntries(Object.entries(found).filter(([field]) => stepKeys.includes(field)));
    if (Object.keys(stepErrors).length) {
      setErrors((prev) => ({ ...prev, ...stepErrors }));
      toast.error(Object.values(stepErrors)[0]);
      return;
    }
    setStep((prev) => Math.min(prev + 1, STEPS.length - 1));
  };

  const persist = async (status) => {
    const nextForm = { ...form, publish_status: status };
    const found = validateProduct(nextForm, rows);
    if (Object.keys(found).length) {
      setErrors(found);
      setStep(stepForField(Object.keys(found)[0]));
      toast.error(Object.values(found)[0]);
      return;
    }
    setSaving(true);
    try {
      const payload = { id: product?.id || null, ...buildPayload(nextForm, rows, tiers, canWriteFinance) };
      const saved = await saveProduct({ data: payload });
      clearDraft();
      await queryClient.invalidateQueries();
      if (status === "draft") {
        toast.success("تم حفظ المسودة — يمكنك استكمالها لاحقاً");
        if (!product) {
          navigate({ to: "/products/$productId", params: { productId: saved.id } });
          return;
        }
        return;
      }
      toast.success(product ? "تم تحديث المنتج" : "تم نشر المنتج في المتجر");
      navigate({ to: "/products" });
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ المنتج");
    } finally {
      setSaving(false);
    }
  };

  const duplicateNow = async () => {
    if (!product) return;
    try {
      const created = await duplicate({ data: { product_id: product.id } });
      await queryClient.invalidateQueries();
      toast.success("تم نسخ المنتج كمسودة");
      navigate({ to: "/products/$productId", params: { productId: created.id } });
    } catch (error) {
      toast.error(error?.message || "تعذر نسخ المنتج");
    }
  };

  const deleteNow = async () => {
    if (!product) return;
    try {
      await manageProduct({ data: { action: "delete", product_id: product.id } });
      await queryClient.invalidateQueries();
      toast.success("تم حذف المنتج");
      navigate({ to: "/products" });
    } catch (error) {
      toast.error(error?.message || "تعذر حذف المنتج");
    }
  };

  const renderStep = () => {
    if (step === 0) {
      return <BasicStep form={form} update={update} categories={categories} onAddCategory={addCategory} errors={errors} />;
    }
    if (step === 1) return <ImagesStep form={form} update={update} errors={errors} />;
    if (step === 2) {
      return (
        <VariantsStep
          form={form}
          update={update}
          rows={rows}
          setRows={changeRows}
          options={options}
          setOptions={changeOptions}
          images={form.images}
          errors={errors}
        />
      );
    }
    if (step === 3) {
      return (
        <PricingStockStep
          form={form}
          update={update}
          tiers={tiers}
          setTiers={changeTiers}
          rows={rows}
          canWriteFinance={canWriteFinance}
          errors={errors}
        />
      );
    }
    if (step === 4) return <ShippingStep form={form} update={update} wilayas={wilayas} />;
    if (step === 5) return <SeoStep form={form} update={update} errors={errors} store={store} />;
    return <PublishStep form={form} update={update} rows={rows} errors={errors} onGoStep={setStep} />;
  };

  const lastStep = step === STEPS.length - 1;

  return (
    <div className="space-y-4">
      {restorable ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-accent px-3 py-2">
          <p className="text-[12px] font-medium text-accent-foreground">
            لديك مسودة محفوظة تلقائياً من {new Date(restorable.savedAt).toLocaleString("ar-DZ")}.
          </p>
          <div className="flex gap-2">
            <Button type="button" size="sm" className="h-7 text-[11.5px]" onClick={restore}>
              استكمال
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-[11.5px]"
              onClick={() => {
                clearDraft();
                setRestorable(null);
              }}
            >
              تجاهل
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <ProductWizardNav step={step} onStep={setStep} errors={errors} />

          {renderStep()}

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
            <Button
              type="button"
              variant="outline"
              className="h-9 gap-1.5"
              disabled={step === 0 || saving}
              onClick={() => setStep((prev) => Math.max(0, prev - 1))}
            >
              <ArrowRight className="h-4 w-4" /> السابق
            </Button>
            {lastStep ? null : (
              <Button type="button" variant="outline" className="h-9 gap-1.5" disabled={saving} onClick={goNext}>
                التالي <ArrowLeft className="h-4 w-4" />
              </Button>
            )}

            <span className="ms-auto flex items-center gap-2">
              {draftAt ? (
                <span className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                  <Check className="h-3 w-3 text-primary" /> حفظ تلقائي
                </span>
              ) : null}
              <Button type="button" variant="ghost" className="h-9 gap-1.5 text-[12px]" disabled={saving} onClick={() => persist("draft")}>
                <CloudUpload className="h-4 w-4" /> حفظ كمسودة
              </Button>
              <Button type="button" className="h-9 gap-1.5" disabled={saving} onClick={() => persist(form.publish_status)}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {product ? "حفظ التعديلات" : "نشر المنتج"}
              </Button>
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <ProductPreviewCard form={form} rows={rows} store={store} />

          <div className="rounded-lg border border-border bg-card p-3">
            <p className="text-[12px] font-semibold text-foreground">أدوات</p>
            <div className="mt-2 flex flex-col gap-1.5">
              {product ? (
                <Button type="button" variant="ghost" size="sm" className="h-8 justify-start gap-2 text-[11.5px]" onClick={duplicateNow}>
                  <Copy className="h-3.5 w-3.5" /> نسخ المنتج
                </Button>
              ) : null}
              <Link to="/products" className="flex h-8 items-center gap-2 rounded-md px-2 text-[11.5px] text-muted-foreground hover:bg-paper-2 hover:text-foreground">
                <Save className="h-3.5 w-3.5" /> استيراد وتصدير CSV
              </Link>
              {product ? (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button type="button" variant="ghost" size="sm" className="h-8 justify-start gap-2 text-[11.5px] text-destructive hover:text-destructive">
                      <Trash2 className="h-3.5 w-3.5" /> حذف المنتج
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>حذف «{product.name}»؟</AlertDialogTitle>
                      <AlertDialogDescription>سيُحذف المنتج من متجرك. الطلبات السابقة تبقى محفوظة.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>إلغاء</AlertDialogCancel>
                      <AlertDialogAction onClick={deleteNow} className="bg-red-600 hover:bg-red-700">
                        حذف
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}