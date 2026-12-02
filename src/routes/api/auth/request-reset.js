import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { generateSessionToken, hashToken, validateEmail, checkRateLimit, jsonResponse, errorResponse } from "@/lib/auth-server";

export const Route = createFileRoute("/api/auth/request-reset")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown";
        const rl = checkRateLimit(`reset:ip:${ip}`, 5, 60 * 60 * 1000);
        if (!rl.allowed) {
          return errorResponse("Too many requests. Try again later.", 429, "RATE_LIMITED");
        }

        let body;
        try { body = await request.json(); } catch {
          return errorResponse("Invalid JSON body", 400, "VALIDATION");
        }

        const { email } = body || {};
        if (!validateEmail(email)) {
          // Generic response regardless
          return jsonResponse({ message: "If an account exists, a reset link has been sent." });
        }

        const sql = getDb();
        const normalizedEmail = email.trim().toLowerCase();

        // Account-based rate limit
        const acctRl = checkRateLimit(`reset:acct:${normalizedEmail}`, 3, 60 * 60 * 1000);
        if (!acctRl.allowed) {
          return jsonResponse({ message: "If an account exists, a reset link has been sent." });
        }

        const users = await sql`SELECT id FROM users WHERE email = ${normalizedEmail}`;
        if (users.length > 0) {
          const userId = users[0].id;
          const token = generateSessionToken();
          const tokenHash = await hashToken(token);
          const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min

          await sql`
            INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, created_at)
            VALUES (${userId}, ${tokenHash}, ${expiresAt.toISOString()}, NOW())
          `;

          // TODO: Send email via configured email provider
          // For now, log token in dev only (NEVER in production)
          if (process.env.NODE_ENV === "development") {
            console.log(`[DEV] Password reset token for ${normalizedEmail}: ${token}`);
          }
        }

        // Generic response regardless
        return jsonResponse({ message: "If an account exists, a reset link has been sent." });
      },
    },
  },
});
