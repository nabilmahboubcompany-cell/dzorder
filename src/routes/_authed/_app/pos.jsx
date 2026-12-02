import { createFileRoute } from "@tanstack/react-router";
import PosTerminal from "@/components/pos/PosTerminal";

export const Route = createFileRoute("/_authed/_app/pos")({
  head: () => ({ meta: [{ title: "نقطة البيع — DzOrder" }] }),
  component: PosPage,
});

function PosPage() {
  return <PosTerminal />;
}