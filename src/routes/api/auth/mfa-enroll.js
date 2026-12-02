import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { parseCookies, hashToken, jsonResponse, errorResponse, checkRateLimitDb } from "@/lib/auth-server";
import { encryptMfaSecret } from "@/lib/mfa-crypto";

export const Route = createFileRoute("/api/auth/mfa-enroll")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = request.headers.get("cf-connecting-ip") || "unknown";
        const sql = getDb();
        const rl = await checkRateLimitDb(sql, `mfaenroll:${ip}`, 5, 15 * 60 * 1000);
        if (!rl.allowed) return errorResponse("Too many attempts", 429, "RATE_LIMITED");

        const cookies = parseCookies(request);
        const token = cookies["dzorder_session"];
        if (!token) return errorResponse("Not authenticated", 401, "AUTHENTICATION");
        const tokenHash = await hashToken(token);
        const sessions = await sql`SELECT user_id FROM sessions WHERE token_hash = ${tokenHash} AND revoked_at IS NULL`;
        if (sessions.length === 0) return errorResponse("Invalid session", 401, "AUTHENTICATION");
        const userId = sessions[0].user_id;

        const { authenticator } = await import("otplib");
        const secret = authenticator.generateSecret();
        const encrypted = await encryptMfaSecret(secret);

        // pending enrollment expires implicitly via re-enroll overwrite
        await sql`INSERT INTO mfa_secrets (user_id, secret, method, verified, encryption_version)
          VALUES (${userId}, ${encrypted}, 'totp', FALSE, 'v1')
          ON CONFLICT (user_id) DO UPDATE SET secret = EXCLUDED.secret, method='totp', verified=FALSE, encryption_version='v1', created_at=NOW(), last_totp_step=NULL`;

        const otpauth = authenticator.keyuri(userId, "DzOrder", secret);
        return jsonResponse({ otpauth }, 200);
      },
    },
  },
});