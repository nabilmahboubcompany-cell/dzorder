import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { listImportJobs } from "@/lib/import-fns";
import { formatDateTime } from "@/lib/constants";
import { PageHeader, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authed/_app/imports")({
  component: ImportHistoryPage,
});

const statusMeta = {
  completed: { label: "مكتمل", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  partial: { label: "جزئي", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  failed: { label: "فاشل", tone: "bg-red-50 text-red-600 border-red-200" },
};

function ImportHistoryPage() {
  const fetchJobs = useServerFn(listImportJobs);
  const { data: jobs = [], isLoading } = useQuery({ queryKey: ["import-jobs"], queryFn: () => fetchJobs() });

  return (
    <div>
      <PageHeader
        title="سجل الاستيراد"
        description="كل ملف تم استيراده، من نفّذه، ونتيجته"
        action={
          <Button asChild className="gap-2 bg-brand-600 hover:bg-brand-700">
            <Link to="/import">
              <Upload className="h-4 w-4" /> استيراد جديد
            </Link>
          </Button>
        }
      />

      <Link to="/import" className="mb-3 inline-flex items-center gap-1.5 text-xs text-navy-500 hover:text-brand-700">
        <ArrowRight className="h-3.5 w-3.5" /> مركز الاستيراد
      </Link>

      {isLoading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState icon={FileSpreadsheet} title="لا توجد عمليات استيراد" description="ابدأ باستيراد ملف المنتجات أو الزبائن." />
      ) : (
        <div className="space-y-2">
          {jobs.map((job) => {
            const status = statusMeta[job.status] || statusMeta.completed;
            return (
              <Card key={job.id} className="flex flex-wrap items-center justify-between gap-3 border-navy-100 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-navy-900">{job.file_name}</p>
                    <span className="rounded-full bg-navy-50 px-2 py-0.5 text-[10px] text-navy-600">
                      {job.import_type === "products" ? "منتجات" : "زبائن"}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] ${status.tone}`}>{status.label}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-navy-500">
                    {job.total_rows} صفاً • {job.success_count} ناجح • {job.skipped_count} متجاوز • {job.failed_count} فاشل
                  </p>
                  <p className="text-[11px] text-navy-400">
                    {formatDateTime(job.created_date)} • {job.created_by_name || "—"}
                  </p>
                </div>
                <div className="num text-left text-[11px] text-navy-400">
                  <p className="text-emerald-600">{job.success_count}</p>
                  <p>{job.total_rows}</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}