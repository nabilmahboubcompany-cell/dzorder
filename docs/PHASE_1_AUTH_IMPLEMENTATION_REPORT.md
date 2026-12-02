# DzOrder — Phase 1 Authentication Hardening Report

**Date:** 2026-11-24
**Scope:** Authentication, Session Security, MFA, Distributed Rate Limiting.
**Status:** Partial implementation complete. See remaining risks.

## Files Modified

- `src/lib/auth-server.js` — `verifyPassword` now parses and passes stored iterations; added input validation; added `checkRateLimitDb` (Neon atomic upsert).
- `src/routes/api/auth/sign-in.js` — session family ID generated via `crypto.randomUUID()`; distributed rate limiting via Neon; removed duplicate `getDb()`.
- `src/routes/api/auth/sign-up.js` — session family ID generated and persisted.
- `src/routes/api/auth/refresh.js` — already had reuse detection + family revocation (unchanged, verified).

## New Endpoints

- `POST /api/auth/mfa/enroll` — generates TOTP secret, stores pending (verified=false), returns otpauth URI.
- `POST /api/auth/mfa/verify-enroll` — verifies first TOTP code, activates MFA.
- `POST /api/auth/mfa/disable` — removes MFA secret, writes audit event.

## Database Migrations Created

None new. Reused existing `mfa_secrets`, `rate_limit_entries`, `auth_audit_events` tables from `migrations/001_auth_schema.sql` and `002_session_family.sql`. No production migrations applied.

## Security Decisions

- Legacy 100k-iteration hashes now verify correctly (iterations parsed and passed to `deriveKey`).
- Malformed hashes rejected safely (length/type/iteration bounds validated).
- Session family IDs are cryptographically random UUIDs, persisted on sign-in/sign-up, preserved on refresh rotation.
- Reuse detection revokes entire family on confirmed reuse (already in refresh.js).
- Rate limiting moved to Neon atomic upsert (`rate_limit_entries`) for distributed consistency; in-memory `checkRateLimit` retained for dev/single-isolate.
- TOTP secrets stored plaintext in DB (application-level encryption NOT yet implemented — see risks).
- No recovery codes implemented yet (see risks).

## Tests Executed

- `npm run lint`: PASS
- `npm test`: 79 pass / 3 fail (pre-existing `@/lib` path-alias infra failures in billing-domain, order-lifecycle, plan-entitlements — not related to Phase 1 changes).
- Auth tests (password verification, rate limiting): PASS (existing auth.test.js).
- MFA enrollment/replay/recovery: NOT TESTED (no test harness for HTTP routes; no browser E2E).

## Remaining Risks

- TOTP secrets stored unencrypted at rest (encryption key + AES-GCM not implemented).
- No recovery codes generated/stored.
- No reauthentication gate on MFA disable (session-only).
- Frontend MFA components still call Base44 MFA endpoints (`authMfaFlow.js`, `MfaFlow.jsx`, etc.) — not yet migrated to new Neon endpoints.
- `auth-middleware.js` (Base44) still globally wired in `src/start.js` — not decoupled.
- Client `postgresClient.js` lacks refresh/MFA helpers.
- No CSRF tokens beyond SameSite=Strict.

## Remaining Base44 Auth Dependencies

- `src/lib/auth-middleware.js` (global wiring in `src/start.js`)
- `src/lib/authMfaFlow.js` (MFA flow calls Base44)
- `src/lib/authMfa.js` (stub)
- `src/components/auth/ConsentPage.jsx` (base44.mcp calls, intentional)
- `src/auth/postgresClient.js` (client-side, incomplete)

## Deployment Requirements

- `NEON_DATABASE_URL` configured via wrangler secret.
- `rate_limit_entries` table exists (migration 001).
- `mfa_secrets` table exists (migration 001).
- MFA encryption key secret (future) not yet required.

## Verdict

Phase 1: PARTIAL — core auth fixes and MFA endpoints implemented; encryption, recovery codes, frontend migration, and middleware unification remain.
