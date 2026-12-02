import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { hashToken, parseCookies, buildClearCookie, jsonResponse, errorResponse } from "@/lib/auth-server";

export const Route = createFileRoute("/api/auth/sign-out")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cookies = parseCookies(request);
        const token = cookies["dzorder_session"];
        if (token) {
          try {
            const sql = getDb();
            const tokenHash = await hashToken(token);
            await sql`UPDATE sessions SET revoked_at = NOW() WHERE token_hash = ${tokenHash}`;
          } catch {
            // Ignore DB errors; still clear cookie
          }
        }
        const clearCookie = buildClearCookie("dzorder_session");
        return jsonResponse({ success: true }, 200, { "Set-Cookie": clearCookie });
      },
    },
  },
});
