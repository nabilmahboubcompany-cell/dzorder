import { base44 } from "@/api/base44Client";

const MAX_EDGE = 1600;
const MAX_BYTES = 8 * 1024 * 1024;

export const readImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("تعذر قراءة الصورة"));
    img.src = src;
  });

/** يصغّر الصورة الكبيرة إلى 1600px ويحوّلها JPEG قبل الرفع. */
export const compressImage = async (file) => {
  if (!file.type.startsWith("image/")) throw new Error("الملف ليس صورة");
  if (file.size <= 700 * 1024) return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await readImage(url);
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if (!blob) return file;
    const name = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${name}.jpg`, { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url);
  }
};

export const uploadImage = async (file) => {
  const prepared = await compressImage(file);
  if (prepared.size > MAX_BYTES) throw new Error("الصورة أكبر من 8 ميغابايت");
  const { file_url } = await base44.integrations.Core.UploadPublicFile({ file: prepared });
  return file_url;
};

/**
 * يقص المنطقة الظاهرة داخل إطار المعاينة ويحوّلها إلى صورة جديدة مرفوعة.
 * x و y هما إزاحة الصورة بالبكسل داخل الإطار، وzoom تكبير إضافي فوق تغطية الإطار.
 */
export const cropAndUpload = async (src, { frameW, frameH, zoom, x, y }) => {
  const img = await readImage(src);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const scale = Math.max(frameW / w, frameH / h) * zoom;
  const drawnW = w * scale;
  const drawnH = h * scale;
  const left = Math.min(Math.max((drawnW - frameW) / 2 - x, 0), Math.max(0, drawnW - frameW));
  const top = Math.min(Math.max((drawnH - frameH) / 2 - y, 0), Math.max(0, drawnH - frameH));
  const sx = left / scale;
  const sy = top / scale;
  const sw = frameW / scale;
  const sh = frameH / scale;

  const outW = Math.min(1600, Math.round(sw));
  const outH = Math.max(1, Math.round((sh / sw) * outW));
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  canvas.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("تعذر قص الصورة");
  const file = new File([blob], "cropped.jpg", { type: "image/jpeg" });
  const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
  return file_url;
};