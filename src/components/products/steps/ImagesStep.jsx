import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Crop, ImagePlus, Loader2, Star, Trash2, UploadCloud, Video } from "lucide-react";
import { toast } from "sonner";
import { Image } from "@/components/ui/image";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import CropDialog from "@/components/products/CropDialog";
import { uploadImage } from "@/components/products/image-tools";

const MAX_IMAGES = 10;

export default function ImagesStep({ form, update, errors = {} }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);
  const [cropIndex, setCropIndex] = useState(null);
  const [urlDraft, setUrlDraft] = useState("");

  const images = form.images || [];
  const alts = form.image_alts || [];

  const commit = (nextImages, nextAlts) => {
    update("images", nextImages);
    update("image_alts", nextAlts);
  };

  const upload = async (fileList) => {
    const files = Array.from(fileList || []).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;
    const room = MAX_IMAGES - images.length;
    if (room <= 0) {
      toast.info(`وصلت للحد الأقصى ${MAX_IMAGES} صور`);
      return;
    }
    if (files.length > room) toast.info(`أضفنا ${room} صور فقط من ${files.length}`);
    const batch = files.slice(0, room);
    setUploading(true);
    setProgress({ done: 0, total: batch.length });
    const added = [];
    for (const file of batch) {
      try {
        const url = await uploadImage(file);
        if (url) added.push(url);
      } catch (error) {
        toast.error(error?.message || `تعذر رفع ${file.name}`);
      }
      setProgress((prev) => ({ ...prev, done: prev.done + 1 }));
    }
    if (added.length) commit([...images, ...added], [...alts, ...added.map(() => "")]);
    setUploading(false);
    setProgress({ done: 0, total: 0 });
  };

  const move = (from, to) => {
    if (from === to || from === null || to < 0) return;
    const nextImages = [...images];
    const nextAlts = [...alts];
    const [movedImage] = nextImages.splice(from, 1);
    const [movedAlt] = nextAlts.splice(from, 1);
    nextImages.splice(to, 0, movedImage);
    nextAlts.splice(to, 0, movedAlt);
    commit(nextImages, nextAlts);
  };

  const removeAt = (index) => {
    commit(images.filter((_, i) => i !== index), alts.filter((_, i) => i !== index));
  };

  const setMain = (index) => move(index, 0);

  const replaceAt = (index, url) => {
    const nextImages = [...images];
    nextImages[index] = url;
    commit(nextImages, [...alts]);
  };

  const addUrl = () => {
    const url = urlDraft.trim();
    if (!/^https?:\/\//i.test(url)) {
      toast.error("ألصق رابط صورة يبدأ بـ https://");
      return;
    }
    if (images.length >= MAX_IMAGES) {
      toast.info(`وصلت للحد الأقصى ${MAX_IMAGES} صور`);
      return;
    }
    commit([...images, url], [...alts, ""]);
    setUrlDraft("");
  };

  const pick = () => inputRef.current?.click();
  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (!uploading) upload(event.dataTransfer?.files);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-[15px] font-semibold text-foreground">معرض صور المنتج</h3>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              اسحب الصور لإعادة الترتيب، النجمة تجعل الصورة غلافاً. الضغط التلقائي يقلّل الحجم قبل الرفع.
            </p>
          </div>
          <span className="num shrink-0 rounded-full bg-paper-2 px-2.5 py-1 text-[11px] text-muted-foreground">
            {images.length}/{MAX_IMAGES}
          </span>
        </div>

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

        {images.length === 0 ? (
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
              "flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-12 text-center transition-colors",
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
                <span className="text-[13px] font-semibold text-foreground">اسحب الصور هنا أو اضغط للاختيار</span>
                <span className="text-[11.5px] text-muted-foreground">حتى {MAX_IMAGES} صور — JPG أو PNG</span>
              </>
            )}
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((url, index) => (
              <div key={`${url}-${index}`} className="space-y-1.5">
                <div
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    move(dragIndex, index);
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className={cn(
                    "group relative aspect-square cursor-grab overflow-hidden rounded-lg border border-border bg-paper-2 active:cursor-grabbing",
                    dragIndex === index && "ring-2 ring-primary",
                  )}
                >
                  <Image src={url} alt={alts[index] || `صورة ${index + 1}`} className="h-full w-full object-cover" />
                  {index === 0 ? (
                    <span className="absolute start-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                      <Star className="h-2.5 w-2.5" /> الغلاف
                    </span>
                  ) : null}
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-1.5">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => move(index, index - 1)}
                        disabled={index === 0}
                        aria-label="تحريك للأمام"
                        className="grid h-6 w-6 place-items-center rounded-md bg-white/90 text-foreground hover:bg-white disabled:opacity-35"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, index + 1)}
                        disabled={index === images.length - 1}
                        aria-label="تحريك للخلف"
                        className="grid h-6 w-6 place-items-center rounded-md bg-white/90 text-foreground hover:bg-white disabled:opacity-35"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setCropIndex(index)}
                        aria-label="قص الصورة"
                        className="grid h-6 w-6 place-items-center rounded-md bg-white/90 text-foreground hover:bg-white"
                      >
                        <Crop className="h-3.5 w-3.5" />
                      </button>
                      {index === 0 ? null : (
                        <button
                          type="button"
                          onClick={() => setMain(index)}
                          aria-label="اجعلها الغلاف"
                          className="grid h-6 w-6 place-items-center rounded-md bg-white/90 text-foreground hover:bg-white"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeAt(index)}
                        aria-label="حذف الصورة"
                        className="grid h-6 w-6 place-items-center rounded-md bg-white/90 text-destructive hover:bg-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
                <Input
                  value={alts[index] || ""}
                  onChange={(event) => {
                    const nextAlts = images.map((_, i) => (i === index ? event.target.value : alts[i] || ""));
                    update("image_alts", nextAlts);
                  }}
                  placeholder="نص بديل للصورة"
                  className="h-8 text-[11.5px]"
                  maxLength={160}
                />
              </div>
            ))}

            {images.length < MAX_IMAGES ? (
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
                    <span className="num text-[10.5px] font-semibold">
                      {progress.done}/{progress.total}
                    </span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-5 w-5" strokeWidth={1.6} />
                    <span className="text-[10.5px] font-semibold">إضافة صور</span>
                  </>
                )}
              </button>
            ) : null}
          </div>
        )}

        {errors.images ? <p className="mt-2 text-[11.5px] font-medium text-destructive">{errors.images}</p> : null}

        <div className="mt-3 flex gap-2">
          <Input
            dir="ltr"
            value={urlDraft}
            onChange={(event) => setUrlDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addUrl();
              }
            }}
            placeholder="أو ألصق رابط صورة https://..."
            className="h-9 text-[12px]"
          />
          <button
            type="button"
            onClick={addUrl}
            className="h-9 shrink-0 rounded-md border border-border px-3 text-[11.5px] font-medium text-foreground transition-colors hover:bg-paper-2"
          >
            إضافة الرابط
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <Label className="flex items-center gap-1.5 text-[12px]">
          <Video className="h-3.5 w-3.5" /> رابط فيديو المنتج (اختياري)
        </Label>
        <Input
          dir="ltr"
          value={form.video_url}
          onChange={(event) => update("video_url", event.target.value)}
          placeholder="https://.../video.mp4"
          className="mt-1.5"
        />
        <p className="mt-1 text-[11px] text-muted-foreground">رابط MP4 مباشر أو يوتيوب — يظهر داخل صفحة المنتج.</p>
      </div>

      <CropDialog
        open={cropIndex !== null}
        url={cropIndex !== null ? images[cropIndex] : ""}
        onOpenChange={(open) => {
          if (!open) setCropIndex(null);
        }}
        onDone={(url) => {
          if (cropIndex !== null) replaceAt(cropIndex, url);
        }}
      />
    </div>
  );
}