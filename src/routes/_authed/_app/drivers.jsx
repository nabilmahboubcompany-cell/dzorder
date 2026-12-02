import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authed/_app/drivers")({
  beforeLoad: () => {
    throw redirect({ to: "/delivery" });
  },
});
