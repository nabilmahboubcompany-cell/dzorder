import { Loader2, ScanBarcode, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, Panel, PanelHeader } from "@/components/dashboard/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function BarcodeAliasList({
  aliases = [],
  loading = false,
  search = "",
  onSearch,
  onDelete,
  deletingId = "",
}) {
  return (
    <Panel>
      <PanelHeader
        title="الأكواد المرتبطة"
        description={`${aliases.length} كوداً مرتبطاً بمنتجاتك`}
        action={
          <div className="relative w-44 sm:w-56">
            <Search className="pointer-events-none absolute inset-y-0 start-2.5 my-auto h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => onSearch?.(event.target.value)}
              placeholder="ابحث بكود أو منتج"
              className="h-9 ps-8 text-[12.5px]"
            />
          </div>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          جارٍ التحميل…
        </div>
      ) : aliases.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={ScanBarcode}
            title="لا توجد أكواد مرتبطة"
            description="اربط أي باركود بمنتج أو خيار من النموذج المجاور، وسيتعرف عليه الماسح ونقطة البيع."
          />
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {aliases.map((alias) => (
            <li key={alias.id} className="flex items-center gap-3 px-4 py-3">
              <code className="num shrink-0 rounded bg-paper-2 px-2 py-1 font-mono text-[12px] text-foreground">
                {alias.code}
              </code>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-foreground">{alias.product_name || "منتج محذوف"}</p>
                <p className="truncate text-[11.5px] text-muted-foreground">
                  {[alias.variant_label || "المنتج كامل", alias.note].filter(Boolean).join(" — ")}
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground" disabled={deletingId === alias.id}>
                    {deletingId === alias.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>حذف الكود {alias.code}؟</AlertDialogTitle>
                    <AlertDialogDescription>
                      سيتوقف الماسح ونقطة البيع عن التعرف على هذا الكود. يمكنك ربطه من جديد في أي وقت.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onDelete?.(alias)}>حذف</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}