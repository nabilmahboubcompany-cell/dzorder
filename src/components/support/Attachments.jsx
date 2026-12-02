import { useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";

const nameOf = (uri) => {
  const raw = String(uri || "").split("/").pop() || "مرفق";
  return decodeURIComponent(raw).slice(0, 40);
};

export default function Attachments({ items = [] }) {
  const [busy, setBusy] = useState("");

  if (!items.length) return null;

  const open = async (uri) => {
    setBusy(uri);
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri });
      window.open(signed_url, "_blank", "noopener");
    } catch {
      toast.error("تعذّر فتح المرفق");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {items.map((uri) => (
        <button
          key={uri}
          type="button"
          onClick={() => open(uri)}
          className="flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-2.5 py-1.5 text-[11px] text-navy-600 transition-colors hover:border-brand-300 hover:text-brand-700"
        >
          {busy === uri ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
          {nameOf(uri)}
        </button>
      ))}
    </div>
  );
}