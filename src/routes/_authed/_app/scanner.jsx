import { createFileRoute } from "@tanstack/react-router";
import Scanner from "@/components/pos/Scanner";
import { PageHeader } from "@/components/dashboard/ui";

export const Route = createFileRoute("/_authed/_app/scanner")({
  head: () => ({ meta: [{ title: "الماسح الضوئي — DzOrder" }] }),
  component: ScannerPage,
});

function ScannerPage() {
  return (
    <div>
      <PageHeader title="الماسح الضوئي" description="امسح أي باركود للتحقق من المنتج وخياره ومخزونه." />
      <div className="mx-auto max-w-2xl">
        <Scanner />
      </div>
    </div>
  );
}