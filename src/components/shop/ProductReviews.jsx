import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Loader2, Mic, Square, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { submitProductReview } from "@/lib/reviews-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Image } from "@/components/ui/image";
import { storeT } from "@/lib/storefront-i18n";

function Stars({ value, size = "h-4 w-4" }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={size}
          style={{ color: star <= value ? "var(--shop-primary)" : "#d4d4d8" }}
          fill={star <= value ? "var(--shop-primary)" : "none"}
        />
      ))}
    </span>
  );
}

export default function ProductReviews({ store, product, reviews = [], ratingAverage = 0, ratingCount = 0 }) {
  const t = storeT(store);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [form, setForm] = useState({ customer_name: "", phone: "", comment: "" });
  const [images, setImages] = useState([]);
  const [audioUrl, setAudioUrl] = useState("");
  const [recording, setRecording] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const [uploading, setUploading] = useState(false);
  const submit = useServerFn(submitProductReview);

  const mutation = useMutation({
    mutationFn: () =>
      submit({
        data: {
          slug: store.slug,
          product_id: product.id,
          customer_name: form.customer_name,
          phone: form.phone,
          rating,
          comment: form.comment,
          images,
          audio_url: audioUrl || "",
        },
      }),
    onSuccess: () => {
      toast.success("شكراً لك، تقييمك سيظهر بعد مراجعة المتجر");
      setForm({ customer_name: "", phone: "", comment: "" });
      setImages([]);
      setAudioUrl("");
      setRating(5);
      setOpen(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر إرسال التقييم"),
  });

  const uploadPhotos = async (files) => {
    const list = Array.from(files || []).slice(0, 3 - images.length);
    if (!list.length) return;
    setUploading(true);
    try {
      const urls = [];
      for (const file of list) {
        const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
        urls.push(file_url);
      }
      setImages((prev) => [...prev, ...urls].slice(0, 3));
    } catch {
      toast.error("تعذر رفع الصور");
    } finally {
      setUploading(false);
    }
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("التسجيل الصوتي غير مدعوم في هذا المتصفح");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (!blob.size) return;
        setUploadingAudio(true);
        try {
          const file = new File([blob], `review-${Date.now()}.webm`, { type: blob.type || "audio/webm" });
          const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
          setAudioUrl(file_url);
        } catch {
          toast.error("تعذر رفع التسجيل الصوتي");
        } finally {
          setUploadingAudio(false);
        }
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
    } catch {
      toast.error("لم يتم السماح باستخدام الميكروفون");
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
  };

  const send = (event) => {
    event.preventDefault();
    if (form.customer_name.trim().length < 2 || form.phone.trim().length < 8) {
      toast.error("أدخل اسمك ورقم هاتفك");
      return;
    }
    mutation.mutate();
  };

  return (
    <section className="mt-10 border-t border-black/10 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-black/85">{t("reviews")}</h2>
          <div className="mt-1 flex items-center gap-2 text-xs text-black/55">
            <Stars value={Math.round(ratingAverage)} />
            <span className="num">{ratingAverage || 0} / 5</span>
            <span>({ratingCount})</span>
          </div>
        </div>
        <Button type="button" variant="outline" className="text-xs" onClick={() => setOpen((value) => !value)}>
          {open ? t("cancel") : t("write_review")}
        </Button>
      </div>

      {open ? (
        <form onSubmit={send} className="mt-4 rounded-2xl border border-black/10 bg-white p-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-black/60">تقييمك:</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} type="button" onClick={() => setRating(star)} aria-label={`${star} نجوم`}>
                  <Star
                    className="h-5 w-5"
                    style={{ color: star <= rating ? "var(--shop-primary)" : "#d4d4d8" }}
                    fill={star <= rating ? "var(--shop-primary)" : "none"}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("full_name")} *</Label>
              <Input
                value={form.customer_name}
                maxLength={60}
                onChange={(event) => setForm({ ...form, customer_name: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("phone")} *</Label>
              <Input
                dir="ltr"
                value={form.phone}
                maxLength={20}
                placeholder="0555000000"
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">{t("comment")}</Label>
              <Textarea
                rows={3}
                maxLength={600}
                value={form.comment}
                onChange={(event) => setForm({ ...form, comment: event.target.value })}
                placeholder={t("comment_placeholder")}
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {images.map((url) => (
              <div key={url} className="relative h-16 w-16 overflow-hidden rounded-lg border border-black/10">
                <Image src={url} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((item) => item !== url))}
                  className="absolute left-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-white/90 text-red-600"
                  aria-label="حذف الصورة"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            {images.length < 3 ? (
              <label className="grid h-16 w-16 cursor-pointer place-items-center rounded-lg border border-dashed border-black/20 text-black/40">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(event) => uploadPhotos(event.target.files)}
                />
              </label>
            ) : null}

            {audioUrl ? (
              <div className="flex w-full items-center gap-2 rounded-lg border border-black/10 bg-black/[0.02] px-2 py-1.5">
                <audio controls src={audioUrl} className="h-8 flex-1" />
                <button
                  type="button"
                  onClick={() => setAudioUrl("")}
                  className="grid h-6 w-6 place-items-center rounded-full bg-white text-red-600"
                  aria-label="حذف التسجيل"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={recording ? stopRecording : startRecording}
                disabled={uploadingAudio}
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 px-3 py-1.5 text-[11px] font-semibold text-black/60 hover:text-black/85 disabled:opacity-60"
              >
                {uploadingAudio ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : recording ? (
                  <Square className="h-3.5 w-3.5 text-red-600" />
                ) : (
                  <Mic className="h-3.5 w-3.5" />
                )}
                {uploadingAudio ? "جارٍ الرفع…" : recording ? "إيقاف التسجيل" : "ملاحظة صوتية"}
              </button>
            )}
          </div>

          <Button
            type="submit"
            disabled={mutation.isPending}
            className="mt-3 w-full py-2.5 text-sm font-bold text-white hover:opacity-90"
            style={{ backgroundColor: "var(--shop-primary)" }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t("send_review")}
          </Button>
        </form>
      ) : null}

      <div className="mt-4 space-y-3">
        {reviews.length === 0 ? (
          <p className="text-xs text-black/45">
            {t("no_reviews")}. {t("reviews_hint")}
          </p>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="rounded-xl border border-black/10 bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-sm font-semibold text-black/80">{review.customer_name}</p>
                  {review.verified ? (
                    <span className="rounded-full bg-black/[0.06] px-1.5 py-[1px] text-[10px] font-semibold text-black/55">
                      شراء موثّق
                    </span>
                  ) : null}
                </div>
                <Stars value={review.rating} size="h-3.5 w-3.5" />
              </div>
              {review.comment ? <p className="mt-1 text-xs leading-relaxed text-black/60">{review.comment}</p> : null}
              {review.audio_url ? (
                <audio controls src={review.audio_url} className="mt-2 h-8 w-full max-w-xs" />
              ) : null}
              {review.images?.length ? (
                <div className="mt-2 flex gap-2">
                  {review.images.map((url) => (
                    <div key={url} className="h-16 w-16 overflow-hidden rounded-lg border border-black/10">
                      <Image src={url} alt="" className="h-full w-full object-cover" />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>
    </section>
  );
}