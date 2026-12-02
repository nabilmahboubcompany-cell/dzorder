import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { hashToken, parseCookies, buildSetCookie, jsonResponse, errorResponse, checkRateLimit } from "@/lib/auth-server";

export const Route = createFileRoute("/api/auth/verify-mfa")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = request.headers.get("cf-connecting-ip") || "unknown";
        const rl = checkRateLimit(`mfa:${ip}`, 5, 15 * 60 * 1000);
        if (!rl.allowed) return errorResponse("Too many MFA attempts", 429, "RATE_LIMITED");

        let body;
        try { body = await request.json(); } catch {
          return errorResponse("Invalid JSON", 400, "VALIDATION");
        }

        const { code } = body || {};
        if (!code || typeof code !== "string" || !/^\d{6}$/.test(code)) {
          return errorResponse("Invalid MFA code", 400, "VALIDATION");
        }

        const cookies = parseCookies(request);
        const token = cookies["dzorder_session"];
        if (!token) return errorResponse("Not authenticated", 401, "AUTHENTICATION");

        const sql = getDb();
        const tokenHash = await hashToken(token);

        const sessions = await sql`
          SELECT s.user_id FROM sessions s WHERE s.token_hash = ${tokenHash} AND s.revoked_at IS NULL
        `;
        if (sessions.length === 0) return errorResponse("Invalid session", 401, "AUTHENTICATION");

        const userId = sessions[0].user_id;

        const mfa = await sql`SELECT secret, method, verified FROM mfa_secrets WHERE user_id = ${userId}`;
        if (mfa.length === 0 || !mfa[0].verified) {
          return errorResponse("MFA not configured", 400, "VALIDATION");
        }

        // TOTP verification using otplib
        const { authenticator } = await import("otplib");
        const valid = authenticator.verify({ token: code, secret: mfa[0].secret });

        if (!valid) return errorResponse("Invalid MFA code", 401, "AUTHENTICATION");

        return jsonResponse({ success: true, mfa_verified: true });
      },
    },
  },
});
