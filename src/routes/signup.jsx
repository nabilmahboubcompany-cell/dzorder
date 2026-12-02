import { createFileRoute, redirect } from "@tanstack/react-router";

// /signup عنوان ثابت لإنشاء الحساب، حتى لا يعطي رابط خارجي 404.
export const Route = createFileRoute("/signup")({
  beforeLoad: () => {
    throw redirect({ to: "/register" });
  },
});