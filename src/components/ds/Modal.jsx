import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Modal({ open, onOpenChange, title, description, children, footer, className }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={className}>
        {title || description ? (
          <DialogHeader>
            {title ? <DialogTitle className="font-display text-[17px] font-semibold">{title}</DialogTitle> : null}
            {description ? <DialogDescription className="text-[12.5px]">{description}</DialogDescription> : null}
          </DialogHeader>
        ) : null}
        <div className="text-[13px] text-foreground">{children}</div>
        {footer ? <DialogFooter className="gap-2">{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}