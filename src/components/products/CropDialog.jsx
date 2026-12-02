import { useRef, useState } from "react";
import { Loader2, Crop } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { cropAndUpload } from "@/components/products/image-tools";

const RATIOS = [
  { key: "1:1", value: 1, label: "مربع 1:1" },
  { key: "4:5", value: 4 / 5, label: "متجر 4:5" },
  { key: "3:4", value: 3 / 4, label: "طولي 3:4" },
  { key: "16:9", value: 16 / 9, label: "أفقي 16:9" },
];

const FRAME_W = 300;

export default function CropDialog({ url, open, onOpenChange, onDone }) {
  const [ratioKey, setRatioKey] = useState("4:5");
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [natural, setNatural] = useState({ w: 1, h: 1 });
  const [busy, setBusy] = useState(false);
  const drag = useRef(null);

  const ratio = RATIOS.find((item) => item.key === ratioKey) || RATIOS[1];
  const frameH = Math.round(FRAME_W / ratio.value);
  const scale = Math.max(FRAME_W / natural.w, frameH / natural.h) * zoom;
  const drawnW = natural.w * scale;
  const drawnH = natural.h * scale;

  const clamp = (value, max) => Math.min(Math.max(value, -max), max);
  const maxX = Math.max(0, (drawnW - FRAME_W) / 2);
  const maxY = Math.max(0, (drawnH - frameH) / 2);

  const onPointerDown = (event) => {
    drag.current = { startX: event.clientX, startY: event.clientY, ox: offset.x, oy: offset.y };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.startX;
    const dy = event.clientY - drag.current.startY;
    setOffset({ x: clamp(drag.current.ox + dx, maxX), y: clamp(drag.current.oy + dy, maxY) });
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const confirm = async () => {
    setBusy(true);
    try {
      const nextUrl = await cropAndUpload(url, {
        frameW: FRAME_W,
        frameH,
        zoom,
        x: clamp(offset.x, maxX),
        y: clamp(offset.y, maxY),
      });
      if (nextUrl) onDone(nextUrl);
      onOpenChange(false);
    } catch (error) {
      toast.error(error?.message || "تعذر قص الصورة");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[15px]">
            <Crop className="h-4 w-4 text-primary" /> قص الصورة
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-wrap gap-1.5">
          {RATIOS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setRatioKey(item.key);
                setOffset({ x: 0, y: 0 });
              }}
              className={cn(
                "rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                ratioKey === item.key
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border text-muted-foreground hover:bg-paper-2",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex justify-center">
          <div
            className="relative touch-none overflow-hidden rounded-lg border border-border bg-rail"
            style={{ width: FRAME_W, height: frameH }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
          >
            {url ? (
              <img
                src={url}
                alt="قص"
                draggable={false}
                onLoad={(event) =>
                  setNatural({ w: event.currentTarget.naturalWidth || 1, h: event.currentTarget.naturalHeight || 1 })
                }
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  width: drawnW,
                  height: drawnH,
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                  maxWidth: "none",
                  cursor: "grab",
                }}
              />
            ) : null}
            <span className="pointer-events-none absolute inset-0 border border-white/40" />
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-[11.5px] text-muted-foreground">اسحب الصورة لتحديد الجزء الظاهر، وكبّر بالمنزلق.</p>
          <Slider value={[zoom]} min={1} max={2.5} step={0.05} onValueChange={(value) => setZoom(value[0])} />
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button type="button" onClick={confirm} disabled={busy} className="gap-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crop className="h-4 w-4" />} قص وحفظ
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}