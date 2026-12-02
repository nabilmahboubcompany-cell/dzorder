import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { hashToken, parseCookies, jsonResponse, errorResponse } from "@/lib/auth-server";

export const Route = createFileRoute("/api/auth/me")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const cookies = parseCookies(request);
        const token = cookies["dzorder_session"];
        if (!token) {
          return errorResponse("Not authenticated", 401, "AUTHENTICATION");
        }

        const sql = getDb();
        const tokenHash = await hashToken(token);

        const sessions = await sql`
          SELECT s.id, s.user_id, s.expires_at, s.revoked_at,
                 u.id as uid, u.email, u.name, u.role
          FROM sessions s
          JOIN users u ON u.id = s.user_id
          WHERE s.token_hash = ${tokenHash}
        `;

        if (sessions.length === 0) {
          return errorResponse("Invalid session", 401, "AUTHENTICATION");
        }

        const session = sessions[0];
        if (session.revoked_at) {
          return errorResponse("Session revoked", 401, "AUTHENTICATION");
        }
        if (new Date(session.expires_at) < new Date()) {
          return errorResponse("Session expired", 401, "AUTHENTICATION");
        }

        return jsonResponse({
          user: {
            id: session.uid,
            email: session.email,
            name: session.name,
            role: session.role,
          },
        });
      },
    },
  },
});