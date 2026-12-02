import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createExperiment } from "@/lib/growth-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function ExperimentDialog({ open, onOpenChange, landings = [], onCreated }) {
  const create = useServerFn(createExperiment);
  const [name, setName] = useState("");
  const [productId, setProductId] = useState("");
  const [slugA, setSlugA] = useState("");
  const [slugB, setSlugB] = useState("");

  const products = useMemo(() => {
    const map = new Map();
    landings.forEach((item) => {
      if (!item.product_id) return;
      if (!map.has(item.product_id)) map.set(item.product_id, item.product_name || item.name);
    });
    return [...map.entries()].map(([id, label]) => ({ id, label }));
  }, [landings]);

  const productLandings = landings.filter((item) => item.product_id === productId);

  const mutation = useMutation({
    mutationFn: (payload) => create({ data: payload }),
    onSuccess: () => {
      toast.success("تم إنشاء التجربة، ابدأها عندما تكون جاهزاً");
      setName("");
      setSlugA("");
      setSlugB("");
      onCreated?.();
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر إنشاء التجربة"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!slugA || !slugB) return toast.error("اختر الصفحتين");
    if (slugA === slugB) return toast.error("اختر صفحتين مختلفتين");
    mutation.mutate({ name: name.trim() || "تجربة بدون اسم", slug_a: slugA, slug_b: slugB, split: 50 });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>تجربة A/B جديدة</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="exp-name">اسم التجربة</Label>
            <Input id="exp-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="مثال: عنوان الفستان" />
          </div>

          <div className="space-y-1.5">
            <Label>المنتج</Label>
            <Select value={productId} onValueChange={(value) => { setProductId(value); setSlugA(""); setSlugB(""); }}>
              <SelectTrigger><SelectValue placeholder="اختر المنتج" /></SelectTrigger>
              <SelectContent>
                {products.map((item) => <SelectItem key={item.id} value={item.id}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>النسخة A</Label>
              <Select value={slugA} onValueChange={setSlugA} disabled={!productId}>
                <SelectTrigger><SelectValue placeholder="صفحة A" /></SelectTrigger>
                <SelectContent>
                  {productLandings.map((item) => <SelectItem key={item.id} value={item.slug}>{item.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>النسخة B</Label>
              <Select value={slugB} onValueChange={setSlugB} disabled={!productId}>
                <SelectTrigger><SelectValue placeholder="صفحة B" /></SelectTrigger>
                <SelectContent>
                  {productLandings.filter((item) => item.slug !== slugA).map((item) => (
                    <SelectItem key={item.id} value={item.slug}>{item.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            يجب أن تكون الصفحتان منشورتين ولنفس المنتج. تُوزَّع الزيارات مناصفة، وكل زائر يبقى على نسخته.
          </p>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" disabled={mutation.isPending || !slugA || !slugB}>
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} إنشاء
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}