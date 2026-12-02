import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { parseCookies, hashToken, jsonResponse, errorResponse, checkRateLimitDb } from "@/lib/auth-server";
import { decryptMfaSecret } from "@/lib/mfa-crypto";
import { createHash } from "node:crypto";

export const Route = createFileRoute("/api/auth/mfa-verify-enroll")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = request.headers.get("cf-connecting-ip") || "unknown";
        const sql = getDb();
        const rl = await checkRateLimitDb(sql, `mfaenrollverify:${ip}`, 5, 15 * 60 * 1000);
        if (!rl.allowed) return errorResponse("Too many attempts", 429, "RATE_LIMITED");

        let body;
        try { body = await request.json(); } catch { return errorResponse("Invalid JSON", 400, "VALIDATION"); }
        const { code } = body || {};
        if (!code || !/^\d{6}$/.test(code)) return errorResponse("Invalid code", 400, "VALIDATION");

        const cookies = parseCookies(request);
        const token = cookies["dzorder_session"];
        if (!token) return errorResponse("Not authenticated", 401, "AUTHENTICATION");
        const tokenHash = await hashToken(token);
        const sessions = await sql`SELECT user_id FROM sessions WHERE token_hash = ${tokenHash} AND revoked_at IS NULL`;
        if (sessions.length === 0) return errorResponse("Invalid session", 401, "AUTHENTICATION");
        const userId = sessions[0].user_id;

        const mfa = await sql`SELECT secret, verified FROM mfa_secrets WHERE user_id = ${userId}`;
        if (mfa.length === 0) return errorResponse("No pending enrollment", 400, "VALIDATION");
        if (mfa[0].verified) return errorResponse("Already enrolled", 400, "VALIDATION");

        const secret = await decryptMfaSecret(mfa[0].secret);
        const { authenticator } = await import("otplib");
        const valid = authenticator.verify({ token: code, secret });
        if (!valid) return errorResponse("Invalid code", 401, "AUTHENTICATION");

        // Atomic activation: only if not already verified
        const updated = await sql`UPDATE mfa_secrets SET verified = TRUE WHERE user_id = ${userId} AND verified = FALSE RETURNING id`;
        if (updated.length === 0) return errorResponse("Already enrolled", 400, "VALIDATION");

        // Generate recovery codes (shown once)
        const codes = [];
        const hashes = [];
        for (let i = 0; i < 10; i++) {
          const bytes = crypto.getRandomValues(new Uint8Array(10));
          const code = Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase().match(/.{1,4}/g).join("-");
          codes.push(code);
          hashes.push(createHash("sha256").update(code).digest("hex"));
        }
        for (const h of hashes) {
          await sql`INSERT INTO mfa_recovery_codes (user_id, code_hash) VALUES (${userId}, ${h})`;
        }

        await sql`INSERT INTO auth_audit_events (user_id, event_type, ip_address) VALUES (${userId}, 'mfa_enrolled', ${ip})`;

        return jsonResponse({ success: true, mfa_enabled: true, recovery_codes: codes }, 200);
      },
    },
  },
});