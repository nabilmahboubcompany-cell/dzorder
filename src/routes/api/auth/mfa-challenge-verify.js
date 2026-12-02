import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { hashToken, generateSessionToken, buildSetCookie, jsonResponse, errorResponse, checkRateLimitDb } from "@/lib/auth-server";
import { decryptMfaSecret } from "@/lib/mfa-crypto";

export const Route = createFileRoute("/api/auth/mfa-challenge-verify")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = request.headers.get("cf-connecting-ip") || "unknown";
        const sql = getDb();
        const rl = await checkRateLimitDb(sql, `mfachallenge:${ip}`, 10, 15 * 60 * 1000);
        if (!rl.allowed) return errorResponse("Too many attempts", 429, "RATE_LIMITED");

        let body;
        try { body = await request.json(); } catch { return errorResponse("Invalid JSON", 400, "VALIDATION"); }
        const { challenge_token, code } = body || {};
        if (!challenge_token || !code || !/^\d{6}$/.test(code)) return errorResponse("Invalid input", 400, "VALIDATION");

        const challengeHash = await hashToken(challenge_token);
        const challenges = await sql`SELECT id, user_id, expires_at, used_at FROM mfa_challenges WHERE challenge_token_hash = ${challengeHash}`;
        if (challenges.length === 0) return errorResponse("Invalid challenge", 401, "AUTHENTICATION");
        const ch = challenges[0];
        if (ch.used_at) return errorResponse("Challenge already used", 401, "AUTHENTICATION");
        if (new Date(ch.expires_at) < new Date()) return errorResponse("Challenge expired", 401, "AUTHENTICATION");

        const mfa = await sql`SELECT secret, last_totp_step FROM mfa_secrets WHERE user_id = ${ch.user_id} AND verified = TRUE`;
        if (mfa.length === 0) return errorResponse("MFA not configured", 400, "VALIDATION");

        const secret = await decryptMfaSecret(mfa[0].secret);
        const { authenticator } = await import("otplib");
        // Replay protection: check time step
        const step = Math.floor(Date.now() / 1000 / 30);
        if (mfa[0].last_totp_step === step) return errorResponse("Code already used", 401, "AUTHENTICATION");

        const valid = authenticator.verify({ token: code, secret });
        if (!valid) return errorResponse("Invalid code", 401, "AUTHENTICATION");

        // Atomic: mark challenge used + update last totp step
        const updated = await sql`UPDATE mfa_challenges SET used_at = NOW() WHERE id = ${ch.id} AND used_at IS NULL RETURNING id`;
        if (updated.length === 0) return errorResponse("Challenge already used", 401, "AUTHENTICATION");
        await sql`UPDATE mfa_secrets SET last_totp_step = ${step} WHERE user_id = ${ch.user_id}`;

        // Now establish full session
        const familyId = crypto.randomUUID();
        const token = generateSessionToken();
        const tokenHash = await hashToken(token);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await sql`INSERT INTO sessions (user_id, token_hash, expires_at, created_at, ip_address, user_agent, token_family_id)
          VALUES (${ch.user_id}, ${tokenHash}, ${expiresAt.toISOString()}, NOW(), ${ip}, ${request.headers.get("user-agent") || null}, ${familyId})`;

        const cookie = buildSetCookie("dzorder_session", token, { maxAge: 7 * 24 * 60 * 60, httpOnly: true, secure: true, sameSite: "Strict", path: "/" });

        // fetch user
        const users = await sql`SELECT id, email, name, role FROM users WHERE id = ${ch.user_id}`;
        return jsonResponse({ user: users[0] }, 200, { "Set-Cookie": cookie });
      },
    },
  },
});