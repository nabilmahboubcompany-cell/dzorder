import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, Package, Plus, Search } from "lucide-react";
import Alert from "@/components/ds/Alert";
import Breadcrumbs from "@/components/ds/Breadcrumbs";
import Button from "@/components/ds/Button";
import Card, { CardBody, CardHeader } from "@/components/ds/Card";
import DataTable from "@/components/ds/DataTable";
import Dropdown from "@/components/ds/Dropdown";
import EmptyState from "@/components/ds/EmptyState";
import Field from "@/components/ds/Field";
import Modal from "@/components/ds/Modal";
import Pagination from "@/components/ds/Pagination";
import Skeleton, { SkeletonText } from "@/components/ds/Skeleton";
import StatusBadge from "@/components/ds/StatusBadge";
import Tabs from "@/components/ds/Tabs";
import { colors, fontSizes, radii, shadows, space } from "@/lib/design-tokens";

export const Route = createFileRoute("/_site/design-system")({
  head: () => ({
    meta: [
      { title: "دليل التصميم — DzOrder" },
      { name: "description", content: "مرجع داخلي لمكوّنات واجهة DzOrder وحالاتها." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DesignSystemPage,
});

const PALETTES = [
  { name: "primary", label: "أساسي" },
  { name: "secondary", label: "ثانوي" },
  { name: "success", label: "نجاح" },
  { name: "warning", label: "تحذير" },
  { name: "danger", label: "خطر" },
  { name: "neutral", label: "محايد" },
];

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

const ROWS = [
  { id: "1", number: "DZ-1042", customer: "أمين ب.", total: "6,400 دج", status: "مؤكد" },
  { id: "2", number: "DZ-1043", customer: "سارة م.", total: "3,900 دج", status: "قيد التحضير" },
  { id: "3", number: "DZ-1044", customer: "يوسف ح.", total: "12,150 دج", status: "ملغى" },
];

function Section({ title, description, children }) {
  return (
    <section className="border-t border-border pt-8">
      <h2 className="font-display text-[18px] font-semibold text-foreground">{title}</h2>
      {description ? <p className="mt-1 text-[12.5px] text-muted-foreground">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function DesignSystemPage() {
  const [modal, setModal] = useState(false);
  const [page, setPage] = useState(2);
  const [field, setField] = useState({ text: "", select: "home", multi: ["fashion"], search: "" });
  const [tableLoading, setTableLoading] = useState(false);

  return (
    <div className="container-page max-w-5xl py-10 sm:py-14">
      <Breadcrumbs items={[{ label: "الرئيسية", to: "/" }, { label: "دليل التصميم" }]} />
      <h1 className="mt-4 font-display text-[28px] font-bold text-foreground">دليل التصميم</h1>
      <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
        مرجع واحد للتوكنات والمكوّنات المستخدمة في المنصة. كل عنصر هنا هو المكوّن الحقيقي المستخدم في الصفحات.
      </p>

      <div className="mt-8 space-y-10">
        <Section title="الألوان" description="ستة سلالم من 50 إلى 900، بنسب تباين مقروءة في الوضعين الفاتح والداكن.">
          <div className="space-y-3">
            {PALETTES.map((palette) => (
              <div key={palette.name} className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                <span className="w-20 shrink-0 text-[12px] font-semibold text-foreground">{palette.label}</span>
                <div className="flex flex-1 overflow-hidden rounded-[8px] border border-border">
                  {STEPS.map((step) => (
                    <div
                      key={step}
                      className="h-9 flex-1"
                      style={{ backgroundColor: colors[palette.name][step] }}
                      title={`${palette.name}-${step}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="أحجام النص" description="من 12 إلى 32 بكسل مع ارتفاع سطر مناسب للعربية.">
          <div className="space-y-2 rounded-[12px] border border-border bg-card p-5">
            {Object.entries(fontSizes).map(([key, value]) => (
              <p key={key} className="text-foreground" style={{ fontSize: value.size, lineHeight: `${value.line}px` }}>
                نص تجريبي {key} — {value.size}px
              </p>
            ))}
          </div>
        </Section>

        <Section title="التباعد والزوايا والظلال">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardBody>
                <p className="text-[12px] font-semibold text-muted-foreground">تباعد 4 → 64</p>
                <div className="mt-3 space-y-2">
                  {Object.entries(space).map(([key, value]) => (
                    <div key={key} className="flex items-center gap-2">
                      <span className="w-8 text-[11px] text-muted-foreground">{value}</span>
                      <span className="h-2 rounded-sm bg-brand-300" style={{ width: value * 2 }} />
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <p className="text-[12px] font-semibold text-muted-foreground">زوايا</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {Object.entries(radii).map(([key, value]) => (
                    <span
                      key={key}
                      className="grid h-14 w-14 place-items-center border border-border bg-paper-2 text-[10px] text-muted-foreground"
                      style={{ borderRadius: Math.min(value, 24) }}
                    >
                      {key}
                    </span>
                  ))}
                </div>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <p className="text-[12px] font-semibold text-muted-foreground">ظلال</p>
                <div className="mt-3 space-y-2">
                  {Object.entries(shadows).map(([key, value]) => (
                    <div key={key} className="rounded-[8px] bg-card px-3 py-2 text-[11px] text-muted-foreground" style={{ boxShadow: value }}>
                      {key}
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          </div>
        </Section>

        <Section title="الأزرار" description="5 أنواع × 3 أحجام، مع حالة تحميل ومعطّل.">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary">أساسي</Button>
              <Button variant="secondary">ثانوي</Button>
              <Button variant="outline">محدد</Button>
              <Button variant="ghost">شفاف</Button>
              <Button variant="danger">خطر</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm">صغير</Button>
              <Button size="md">متوسط</Button>
              <Button size="lg">كبير</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button loading>جارٍ الحفظ</Button>
              <Button disabled>معطّل</Button>
              <Button variant="outline" icon={Plus}>
                إضافة منتج
              </Button>
            </div>
          </div>
        </Section>

        <Section title="الحقول" description="نص، رقم، هاتف، بحث، تاريخ، قائمة، اختيار متعدد، ومساحة نص.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="نص" value={field.text} onChange={(next) => setField({ ...field, text: next })} placeholder="اسم المنتج" />
            <Field label="رقم" type="number" placeholder="1200" />
            <Field label="هاتف" type="phone" placeholder="05xx xx xx xx" />
            <Field label="بحث" type="search" value={field.search} onChange={(next) => setField({ ...field, search: next })} placeholder="ابحث برقم الطلب" />
            <Field label="تاريخ" type="date" />
            <Field
              label="قائمة"
              type="select"
              value={field.select}
              onChange={(next) => setField({ ...field, select: next })}
              options={[
                { value: "home", label: "توصيل للمنزل" },
                { value: "office", label: "توصيل للمكتب" },
              ]}
            />
            <Field
              label="اختيار متعدد"
              type="multiselect"
              value={field.multi}
              onChange={(next) => setField({ ...field, multi: next })}
              options={[
                { value: "fashion", label: "أزياء" },
                { value: "beauty", label: "تجميل" },
                { value: "home", label: "منزل" },
              ]}
            />
            <Field label="حقل بخطأ" value="" onChange={() => {}} error="هذا الحقل مطلوب" placeholder="أدخل قيمة" />
            <div className="sm:col-span-2">
              <Field label="مساحة نص" type="textarea" rows={3} placeholder="ملاحظات الطلب" />
            </div>
          </div>
        </Section>

        <Section title="الشارات والتنبيهات">
          <div className="flex flex-wrap gap-2">
            <StatusBadge tone="success">مكتمل</StatusBadge>
            <StatusBadge tone="warning">قيد التحضير</StatusBadge>
            <StatusBadge tone="danger">ملغى</StatusBadge>
            <StatusBadge tone="info">جديد</StatusBadge>
            <StatusBadge tone="neutral">مسودة</StatusBadge>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Alert tone="info" title="معلومة">التوصيل للمكتب أرخص بـ 200 دج.</Alert>
            <Alert tone="success" title="نجاح">تم حفظ المنتج بنجاح.</Alert>
            <Alert tone="warning" title="تحذير">المخزون أقل من الحد الأدنى.</Alert>
            <Alert tone="danger" title="خطأ">تعذر إتمام العملية، حاول مرة أخرى.</Alert>
          </div>
        </Section>

        <Section title="الجدول" description="حالة تحميل وهيكل فارغ مدمجان.">
          <div className="mb-3 flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setTableLoading((value) => !value)}>
              {tableLoading ? "إظهار البيانات" : "إظهار التحميل"}
            </Button>
          </div>
          <DataTable
            loading={tableLoading}
            rows={ROWS}
            columns={[
              { key: "number", header: "الطلب" },
              { key: "customer", header: "العميل" },
              { key: "total", header: "المجموع", align: "end" },
              {
                key: "status",
                header: "الحالة",
                render: (row) => (
                  <StatusBadge tone={row.status === "مؤكد" ? "success" : row.status === "ملغى" ? "danger" : "warning"}>
                    {row.status}
                  </StatusBadge>
                ),
              },
            ]}
            empty={<EmptyState title="لا توجد طلبات" description="ستظهر الطلبات الجديدة هنا." />}
          />
        </Section>

        <Section title="التبويبات والنافذة والقائمة">
          <Tabs
            items={[
              { value: "one", label: "الوصف", content: <p className="text-[13px] text-muted-foreground">محتوى تبويب الوصف.</p> },
              { value: "two", label: "المواصفات", content: <p className="text-[13px] text-muted-foreground">محتوى تبويب المواصفات.</p> },
              { value: "three", label: "التقييمات", content: <p className="text-[13px] text-muted-foreground">محتوى تبويب التقييمات.</p> },
            ]}
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setModal(true)}>
              افتح نافذة
            </Button>
            <Dropdown
              label="إجراءات"
              trigger={
                <Button variant="outline" icon={ChevronDown}>
                  قائمة منسدلة
                </Button>
              }
              items={[
                { label: "تعديل", onSelect: () => {} },
                { label: "تصدير", onSelect: () => {} },
                { label: "حذف", tone: "danger", separatorBefore: true, onSelect: () => {} },
              ]}
            />
          </div>
          <Modal
            open={modal}
            onOpenChange={setModal}
            title="تأكيد الإجراء"
            description="هذه نافذة موحّدة تُستخدم في كل المنصة."
            footer={
              <>
                <Button variant="ghost" onClick={() => setModal(false)}>
                  إلغاء
                </Button>
                <Button onClick={() => setModal(false)}>تأكيد</Button>
              </>
            }
          >
            <p className="text-[13px] text-muted-foreground">لن يتم حذف أي بيانات قبل التأكيد.</p>
          </Modal>
        </Section>

        <Section title="المسار والترقيم والحالات">
          <Breadcrumbs items={[{ label: "الرئيسية", to: "/" }, { label: "الطلبات", to: "/blog" }, { label: "الطلب DZ-1042" }]} />
          <Pagination className="mt-5" page={page} pageCount={5} onPageChange={setPage} />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <EmptyState icon={Package} title="لا منتجات بعد" description="أضف منتجك الأول ليظهر في المتجر." action={<Button size="sm" icon={Plus}>إضافة منتج</Button>} />
            <Card>
              <CardHeader title="هيكل تحميل" description="يُستخدم أثناء جلب البيانات" />
              <CardBody className="space-y-3">
                <Skeleton className="h-5 w-1/2" />
                <SkeletonText lines={3} />
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-24" />
                  <Skeleton className="h-9 w-24" />
                </div>
              </CardBody>
            </Card>
          </div>
        </Section>
      </div>
    </div>
  );
}