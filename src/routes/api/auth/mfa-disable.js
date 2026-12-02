import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { parseCookies, hashToken, jsonResponse, errorResponse, checkRateLimit } from "@/lib/auth-server";

export const Route = createFileRoute("/api/auth/mfa-disable")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = request.headers.get("cf-connecting-ip") || "unknown";
        const rl = checkRateLimit(`mfadisable:${ip}`, 5, 15 * 60 * 1000);
        if (!rl.allowed) return errorResponse("Too many attempts", 429, "RATE_LIMITED");

        const cookies = parseCookies(request);
        const token = cookies["dzorder_session"];
        if (!token) return errorResponse("Not authenticated", 401, "AUTHENTICATION");

        const sql = getDb();
        const tokenHash = await hashToken(token);
        const sessions = await sql`SELECT user_id FROM sessions WHERE token_hash = ${tokenHash} AND revoked_at IS NULL`;
        if (sessions.length === 0) return errorResponse("Invalid session", 401, "AUTHENTICATION");
        const userId = sessions[0].user_id;

        await sql`DELETE FROM mfa_secrets WHERE user_id = ${userId}`;
        await sql`INSERT INTO auth_audit_events (user_id, event_type, ip_address) VALUES (${userId}, 'mfa_disabled', ${ip})`;
        return jsonResponse({ success: true, mfa_enabled: false });
      },
    },
  },
});