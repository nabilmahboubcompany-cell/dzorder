import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bookmark, Save, Trash2 } from "lucide-react";
import { listSavedViews, saveSavedView, deleteSavedView } from "@/lib/views-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function SavedViewsBar({ page, params, onApply }) {
  const queryClient = useQueryClient();
  const fetchViews = useServerFn(listSavedViews);
  const saveView = useServerFn(saveSavedView);
  const removeView = useServerFn(deleteSavedView);
  const [selected, setSelected] = useState("current");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  const { data } = useQuery({ queryKey: ["saved-views", page], queryFn: () => fetchViews({ data: { page } }) });
  const views = data?.views || [];
  const current = views.find((view) => view.id === selected);

  const apply = (id) => {
    setSelected(id);
    if (id === "current") return;
    const view = views.find((item) => item.id === id);
    if (view) onApply(view.params || {});
  };

  const save = async () => {
    if (!name.trim()) {
      toast.error("اكتب اسماً للعرض");
      return;
    }
    try {
      const created = await saveView({ data: { page, name: name.trim(), params } });
      await queryClient.invalidateQueries({ queryKey: ["saved-views", page] });
      setSelected(created.view.id);
      setName("");
      setOpen(false);
      toast.success("تم حفظ العرض");
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ العرض");
    }
  };

  const remove = async () => {
    if (!current) return;
    try {
      await removeView({ data: { view_id: current.id } });
      await queryClient.invalidateQueries({ queryKey: ["saved-views", page] });
      setSelected("current");
      toast.success("تم حذف العرض");
    } catch (error) {
      toast.error(error?.message || "تعذر حذف العرض");
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <Select value={selected} onValueChange={apply}>
        <SelectTrigger className="h-9 w-[150px] text-[12px]">
          <span className="flex items-center gap-1.5">
            <Bookmark className="h-3.5 w-3.5 text-muted-foreground" />
            <SelectValue placeholder="طرق العرض" />
          </span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="current">العرض الحالي</SelectItem>
          {views.map((view) => (
            <SelectItem key={view.id} value={view.id}>{view.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={() => setOpen(true)} aria-label="حفظ العرض الحالي">
        <Save className="h-3.5 w-3.5" />
      </Button>
      {current ? (
        <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={remove} aria-label="حذف العرض">
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      ) : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">حفظ عرض مخصص</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label className="text-[12px]">اسم العرض</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="مثال: منتجات بدون مخزون" />
            <p className="text-[11px] text-muted-foreground">يُحفظ البحث والفلاتر والفرز الحالي باسم تختاره.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button onClick={save}>حفظ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}