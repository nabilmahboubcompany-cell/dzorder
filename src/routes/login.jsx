import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/auth/LoginPage";

// The form is static markup, so it is server-rendered: the page shows its fields in the
// very first response and can never come back as an empty document.
export const Route = createFileRoute("/login")({ component: LoginPage });