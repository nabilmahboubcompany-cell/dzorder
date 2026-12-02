import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { hashPassword, generateSessionToken, hashToken, validateEmail, validatePassword, checkRateLimit, buildSetCookie, jsonResponse, errorResponse } from "@/lib/auth-server";

export const Route = createFileRoute("/api/auth/sign-up")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown";
        const rl = checkRateLimit(`signup:${ip}`, 5, 60 * 60 * 1000);
        if (!rl.allowed) {
          return errorResponse("Too many signup attempts. Try again later.", 429, "RATE_LIMITED");
        }

        let body;
        try { body = await request.json(); } catch {
          return errorResponse("Invalid JSON body", 400, "VALIDATION");
        }

        const { email, password, name } = body || {};
        if (!validateEmail(email)) {
          return errorResponse("Invalid email address", 400, "VALIDATION");
        }
        const pwCheck = validatePassword(password);
        if (!pwCheck.valid) {
          return errorResponse(pwCheck.reason, 400, "VALIDATION");
        }

        const sql = getDb();
        const normalizedEmail = email.trim().toLowerCase();

        // Check duplicate
        const existing = await sql`SELECT id FROM users WHERE email = ${normalizedEmail}`;
        if (existing.length > 0) {
          // Generic error to prevent enumeration
          return errorResponse("Registration failed. Please try again.", 400, "VALIDATION");
        }

        const passwordHash = await hashPassword(password);
        const [user] = await sql`
          INSERT INTO users (email, password_hash, name, role, metadata, created_at, updated_at)
          VALUES (${normalizedEmail}, ${passwordHash}, ${name || null}, 'customer', '{}', NOW(), NOW())
          RETURNING id, email, name, role, created_at
        `;

        // Create session family + session
        const familyId = crypto.randomUUID();
        const token = generateSessionToken();
        const tokenHash = await hashToken(token);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await sql`
          INSERT INTO sessions (user_id, token_hash, expires_at, created_at, ip_address, user_agent, token_family_id)
          VALUES (${user.id}, ${tokenHash}, ${expiresAt.toISOString()}, NOW(), ${ip}, ${request.headers.get("user-agent") || null}, ${familyId})
        `;

        const cookie = buildSetCookie("dzorder_session", token, {
          maxAge: 7 * 24 * 60 * 60,
          httpOnly: true,
          secure: true,
          sameSite: "Strict",
          path: "/",
        });

        return jsonResponse({ user }, 201, { "Set-Cookie": cookie });
      },
    },
  },
});