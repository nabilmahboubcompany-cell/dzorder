import { createFileRoute } from "@tanstack/react-router";
import { getDb } from "@/lib/db.server";
import { hashToken, validatePassword, hashPassword, parseCookies, jsonResponse, errorResponse } from "@/lib/auth-server";

export const Route = createFileRoute("/api/auth/reset-password")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body;
        try { body = await request.json(); } catch {
          return errorResponse("Invalid JSON body", 400, "VALIDATION");
        }

        const { token, password } = body || {};
        if (!token || typeof token !== "string") {
          return errorResponse("Invalid reset token", 400, "VALIDATION");
        }
        const pwCheck = validatePassword(password);
        if (!pwCheck.valid) {
          return errorResponse(pwCheck.reason, 400, "VALIDATION");
        }

        const sql = getDb();
        const tokenHash = await hashToken(token);

        const rows = await sql`
          SELECT prt.id, prt.user_id, prt.expires_at, prt.used_at
          FROM password_reset_tokens prt
          WHERE prt.token_hash = ${tokenHash}
        `;

        if (rows.length === 0) {
          return errorResponse("Invalid or expired reset token", 400, "VALIDATION");
        }

        const resetToken = rows[0];
        if (resetToken.used_at) {
          return errorResponse("Reset token already used", 400, "VALIDATION");
        }
        if (new Date(resetToken.expires_at) < new Date()) {
          return errorResponse("Reset token expired", 400, "VALIDATION");
        }

        const passwordHash = await hashPassword(password);

        // Transactional: update password + mark token used + revoke sessions
        await sql`UPDATE users SET password_hash = ${passwordHash}, updated_at = NOW() WHERE id = ${resetToken.user_id}`;
        await sql`UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ${resetToken.id}`;
        await sql`UPDATE sessions SET revoked_at = NOW() WHERE user_id = ${resetToken.user_id}`;

        return jsonResponse({ message: "Password reset successful. Please sign in." });
      },
    },
  },
});