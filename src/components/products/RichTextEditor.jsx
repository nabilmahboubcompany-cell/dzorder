import { useMemo, useRef, useState } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { toast } from "sonner";
import { uploadImage } from "@/components/products/image-tools";
import { cn } from "@/lib/utils";

const TOOLBAR = [
  [{ header: [1, 2, 3, false] }],
  ["bold", "italic", "strike"],
  [{ align: [] }],
  [{ list: "bullet" }, { list: "ordered" }],
  ["blockquote"],
  ["image"],
  ["undo", "redo"],
];

const FORMATS = ["header", "bold", "italic", "strike", "align", "list", "blockquote", "image"];

export default function RichTextEditor({ value, onChange, placeholder = "اكتب وصف المنتج…", error = "" }) {
  const quillRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const modules = useMemo(
    () => ({
      toolbar: {
        container: TOOLBAR,
        handlers: {
          image: () => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = "image/*";
            input.onchange = async () => {
              const file = input.files?.[0];
              if (!file) return;
              setUploading(true);
              try {
                const url = await uploadImage(file);
                const quill = quillRef.current?.getEditor?.();
                const range = quill?.getSelection(true) || { index: quill?.getLength() || 0 };
                quill?.insertEmbed(range.index, "image", url, "user");
                quill?.setSelection(range.index + 1, 0);
                onChange(quill?.root?.innerHTML || "");
              } catch (uploadError) {
                toast.error(uploadError?.message || "تعذر رفع الصورة داخل الوصف");
              } finally {
                setUploading(false);
              }
            };
            input.click();
          },
        },
      },
    }),
    [onChange],
  );

  return (
    <div className={cn("rich-editor rounded-md border border-input bg-transparent", error && "border-destructive")}>
      <ReactQuill
        ref={quillRef}
        theme="snow"
        value={value || ""}
        onChange={(html) => onChange(html)}
        modules={modules}
        formats={FORMATS}
        placeholder={placeholder}
      />
      {uploading ? <p className="px-3 pb-2 text-[11px] text-muted-foreground">جارٍ رفع الصورة…</p> : null}
    </div>
  );
}