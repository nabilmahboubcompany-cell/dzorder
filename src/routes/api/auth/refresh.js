import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { generateSessionToken, hashToken, parseCookies, buildSetCookie, jsonResponse, errorResponse } from "@/lib/auth-server";

export const Route = createFileRoute("/api/auth/refresh")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cookies = parseCookies(request);
        const token = cookies["dzorder_session"];
        if (!token) return errorResponse("Not authenticated", 401, "AUTHENTICATION");

        const sql = getDb();
        const tokenHash = await hashToken(token);

        const sessions = await sql`
          SELECT s.id, s.user_id, s.expires_at, s.revoked_at, s.token_family_id
          FROM sessions s WHERE s.token_hash = ${tokenHash}
        `;

        if (sessions.length === 0) return errorResponse("Invalid session", 401, "AUTHENTICATION");

        const session = sessions[0];

        // Reuse detection: if token already revoked, revoke entire family
        if (session.revoked_at) {
          if (session.token_family_id) {
            await sql`UPDATE sessions SET revoked_at = NOW() WHERE token_family_id = ${session.token_family_id}`;
          }
          return errorResponse("Token reuse detected. Session revoked.", 401, "AUTHENTICATION");
        }

        if (new Date(session.expires_at) < new Date()) {
          return errorResponse("Session expired", 401, "AUTHENTICATION");
        }

        // Rotate: revoke old, create new
        const newToken = generateSessionToken();
        const newTokenHash = await hashToken(newToken);
        const familyId = session.token_family_id || session.id;
        const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        // Transactional: revoke old + insert new
        await sql`UPDATE sessions SET revoked_at = NOW() WHERE id = ${session.id}`;
        await sql`
          INSERT INTO sessions (user_id, token_hash, expires_at, created_at, ip_address, user_agent, token_family_id)
          VALUES (${session.user_id}, ${newTokenHash}, ${newExpiresAt.toISOString()}, NOW(), ${request.headers.get("cf-connecting-ip") || "unknown"}, ${request.headers.get("user-agent") || null}, ${familyId})
        `;

        const cookie = buildSetCookie("dzorder_session", newToken, {
          maxAge: 7 * 24 * 60 * 60,
          httpOnly: true,
          secure: true,
          sameSite: "Strict",
          path: "/",
        });

        return jsonResponse({ success: true }, 200, { "Set-Cookie": cookie });
      },
    },
  },
});
