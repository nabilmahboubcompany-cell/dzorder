import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Star, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

const MAX_BYTES = 8 * 1024 * 1024;

export default function ImageUploader({ value = [], onChange, max = 5, hint, sortable = false }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);

  const reorder = (from, to) => {
    if (from === to || from === null) return;
    const next = [...value];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const remaining = Math.max(0, max - value.length);

  const upload = async (fileList) => {
    const files = Array.from(fileList || []).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;
    if (!remaining) {
      toast.info(`وصلت للحد الأقصى ${max} صور`);
      return;
    }
    if (files.length > remaining) toast.info(`أضفنا ${remaining} صور فقط من ${files.length}`);
    const batch = files.slice(0, remaining);
    setUploading(true);
    setProgress({ done: 0, total: batch.length });
    const uploaded = [];
    for (const file of batch) {
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name} أكبر من 8 ميغابايت`);
      } else {
        try {
          const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
          if (file_url) uploaded.push(file_url);
        } catch {
          toast.error(`تعذر رفع ${file.name}`);
        }
      }
      setProgress((prev) => ({ ...prev, done: prev.done + 1 }));
    }
    if (uploaded.length) onChange([...value, ...uploaded].slice(0, max));
    setUploading(false);
    setProgress({ done: 0, total: 0 });
  };

  const move = (index, direction) => {
    const next = [...value];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const remove = (index) => onChange(value.filter((_, i) => i !== index));

  const pick = () => inputRef.current?.click();

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (uploading) return;
    upload(event.dataTransfer?.files);
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          upload(event.target.files);
          event.target.value = "";
        }}
      />

      {value.length === 0 ? (
        <button
          type="button"
          onClick={pick}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          disabled={uploading}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center transition-colors",
            dragging ? "border-primary bg-accent" : "border-line-strong bg-paper-2 hover:border-primary/60",
          )}
        >
          {uploading ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="num text-[12px] font-semibold text-foreground">
                جارٍ الرفع {progress.done}/{progress.total}
              </span>
            </>
          ) : (
            <>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-muted-foreground">
                <UploadCloud className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <span className="text-[13px] font-semibold text-foreground">أضف صوراً من جهازك</span>
              <span className="text-[11.5px] text-muted-foreground">اسحب الصور هنا أو اضغط للاختيار — حتى {max} صور</span>
            </>
          )}
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {value.map((url, index) => (
            <div
              key={`${url}-${index}`}
              draggable={sortable}
              onDragStart={() => sortable && setDragIndex(index)}
              onDragOver={(event) => sortable && event.preventDefault()}
              onDrop={() => {
                if (!sortable) return;
                reorder(dragIndex, index);
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              className={cn(
                "group relative aspect-square overflow-hidden rounded-lg border border-border bg-paper-2",
                sortable && "cursor-grab active:cursor-grabbing",
                dragIndex === index && "ring-2 ring-primary",
              )}
            >
              <Image src={url} alt={`صورة ${index + 1}`} className="h-full w-full object-cover" />
              {index === 0 ? (
                <span className="absolute start-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                  <Star className="h-2.5 w-2.5" /> الغلاف
                </span>
              ) : null}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-1.5">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label="تحريك للأمام"
                    className="grid h-6 w-6 place-items-center rounded-md bg-white/90 text-foreground transition-colors hover:bg-white disabled:opacity-35"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === value.length - 1}
                    aria-label="تحريك للخلف"
                    className="grid h-6 w-6 place-items-center rounded-md bg-white/90 text-foreground transition-colors hover:bg-white disabled:opacity-35"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  aria-label="حذف الصورة"
                  className="grid h-6 w-6 place-items-center rounded-md bg-white/90 text-destructive transition-colors hover:bg-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}

          {value.length < max ? (
            <button
              type="button"
              onClick={pick}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              disabled={uploading}
              className={cn(
                "flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed text-muted-foreground transition-colors",
                dragging ? "border-primary bg-accent text-primary" : "border-line-strong hover:border-primary/60 hover:text-primary",
              )}
            >
              {uploading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="num text-[10.5px] font-semibold">{progress.done}/{progress.total}</span>
                </>
              ) : (
                <>
                  <ImagePlus className="h-5 w-5" strokeWidth={1.6} />
                  <span className="text-[10.5px] font-semibold">إضافة صورة</span>
                </>
              )}
            </button>
          ) : null}
        </div>
      )}

      <p className="text-[11px] text-muted-foreground">
        {hint || `الصورة الأولى هي الغلاف — يمكنك تغيير الترتيب أو الحذف في أي وقت.`}
      </p>
    </div>
  );
}