import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { hashPassword, verifyPassword, generateSessionToken, hashToken, validateEmail, validatePassword, checkRateLimit, checkRateLimitDb, buildSetCookie, jsonResponse, errorResponse, parseCookies } from "@/lib/auth-server";

export const Route = createFileRoute("/api/auth/sign-in")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown";
        const sql = getDb();
        const rl = await checkRateLimitDb(sql, `signin:ip:${ip}`, 10, 15 * 60 * 1000);
        if (!rl.allowed) {
          return errorResponse("Too many login attempts. Try again later.", 429, "RATE_LIMITED");
        }

        let body;
        try { body = await request.json(); } catch {
          return errorResponse("Invalid JSON body", 400, "VALIDATION");
        }

        const { email, password } = body || {};
        if (!validateEmail(email)) {
          return errorResponse("Invalid credentials", 401, "AUTHENTICATION");
        }
        const pwCheck = validatePassword(password);
        if (!pwCheck.valid) {
          return errorResponse("Invalid credentials", 401, "AUTHENTICATION");
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Account-based rate limit (distributed)
        const acctRl = await checkRateLimitDb(sql, `signin:acct:${normalizedEmail}`, 5, 15 * 60 * 1000);
        if (!acctRl.allowed) {
          return errorResponse("Too many login attempts. Try again later.", 429, "RATE_LIMITED");
        }

        const rows = await sql`SELECT id, email, name, role, password_hash FROM users WHERE email = ${normalizedEmail}`;

        // Generic error to prevent enumeration
        const genericError = errorResponse("Invalid email or password", 401, "AUTHENTICATION");

        if (rows.length === 0) {
          // Still hash to prevent timing attacks
          await hashPassword(password);
          return genericError;
        }

        const user = rows[0];
        const valid = await verifyPassword(password, user.password_hash);
        if (!valid) {
          return genericError;
        }

        // Check MFA
        const mfa = await sql`SELECT verified FROM mfa_secrets WHERE user_id = ${user.id}`;
        if (mfa.length > 0 && mfa[0].verified) {
          // Issue short-lived MFA challenge instead of full session
          const challengeToken = generateSessionToken();
          const challengeHash = await hashToken(challengeToken);
          const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
          await sql`INSERT INTO mfa_challenges (user_id, challenge_token_hash, expires_at) VALUES (${user.id}, ${challengeHash}, ${expiresAt.toISOString()})`;
          return jsonResponse({ mfa_required: true, challenge_token: challengeToken }, 200);
        }

        // Create session family + session
        const familyId = crypto.randomUUID();
        const token = generateSessionToken();
        const tokenHash = await hashToken(token);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await sql`
          INSERT INTO sessions (user_id, token_hash, expires_at, created_at, ip_address, user_agent, token_family_id)
          VALUES (${user.id}, ${tokenHash}, ${expiresAt.toISOString()}, NOW(), ${ip}, ${request.headers.get("user-agent") || null}, ${familyId})
        `;

        // Update last sign in
        await sql`UPDATE users SET last_sign_in_at = NOW(), last_ip = ${ip}, user_agent = ${request.headers.get("user-agent") || null} WHERE id = ${user.id}`;

        const cookie = buildSetCookie("dzorder_session", token, {
          maxAge: 7 * 24 * 60 * 60,
          httpOnly: true,
          secure: true,
          sameSite: "Strict",
          path: "/",
        });

        return jsonResponse({
          user: { id: user.id, email: user.email, name: user.name, role: user.role },
        }, 200, { "Set-Cookie": cookie });
      },
    },
  },
});