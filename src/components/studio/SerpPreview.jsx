// معاينة نتيجة البحث: كيف يظهر العنوان والوصف والرابط في جوجل.
export default function SerpPreview({ title, description, slug, storeName, basePath = "/shop" }) {
  const cleanTitle = String(title || "").trim() || `${storeName || "متجرك"} — متجر إلكتروني`;
  const cleanDescription =
    String(description || "").trim() || "تسوّق أونلاين مع التوصيل إلى كل الولايات والدفع عند الاستلام.";
  const path = `${basePath}/${String(slug || "").trim() || "store"}`;

  return (
    <div className="rounded-md border border-border bg-card p-3" dir="rtl">
      <p className="text-[10px] text-muted-foreground">معاينة نتيجة البحث</p>
      <div className="mt-1.5">
        <p className="num truncate text-[11px] text-[#3c4043]" dir="ltr" style={{ textAlign: "right" }}>
          dzorder.app{path}
        </p>
        <p className="mt-0.5 line-clamp-2 text-[14px] leading-snug text-[#1a0dab]">{cleanTitle.slice(0, 70)}</p>
        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-[#4d5156]">
          {cleanDescription.slice(0, 160)}
        </p>
      </div>
    </div>
  );
}