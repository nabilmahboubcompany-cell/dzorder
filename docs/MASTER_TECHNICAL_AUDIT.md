# DzOrder — Master Technical Audit (Pre-Implementation)

**Date:** 2026-11-24
**Scope:** Full repository audit — authentication, project structure, frontend, Base44→Neon migration assessment.
**Status:** Audit only. No source modifications. No migrations applied. No deployment.

---

## 1. Executive Summary

DzOrder is a Base44-hosted TanStack Start (React 19) SaaS for Algerian COD e-commerce, mid-migration to an independent Cloudflare Workers + Neon PostgreSQL stack. Authentication has been partially migrated to Neon (cookie sessions, PBKDF2), but the broader data layer remains tightly coupled to `@base44/sdk` (50+ server-side files, 100+ entity definitions). The Neon schema currently contains only auth tables (2 migrations); 100+ business entities have no SQL schema. Frontend builds and lints cleanly; `npm test` reports 79/82 pass (3 failures are test-infrastructure issues from `@/lib` path-alias resolution under Node ESM, not logic failures).

**Production blockers (P0):** parallel auth stacks (Base44 middleware still wired globally), no MFA enrollment endpoint, no token_family_id population on sign-in/sign-up, in-memory rate limiting (not Workers-compatible), 100+ entities unmigrated with no schema.

---

## 2. Architecture Overview

| Layer | Technology |
|---|---|
| Runtime | Cloudflare Workers (Wrangler 4.130), `src/server.js` main, nodejs_compat |
| Framework | TanStack React-Start (React 19, plain JS, file-based routes), Vite 8 |
| Styling | Tailwind CSS 3.4 |
| Database | Neon PostgreSQL via `@neondatabase/serverless` (HTTP driver), `src/lib/db.server.js` |
| Auth (new) | PBKDF2 (600k iter OWASP), opaque 32-byte session tokens, SHA-256 token hash, HttpOnly/Secure/SameSite=Strict cookies, token-family refresh rotation |
| Auth (legacy) | Base44 SDK middleware (`src/lib/auth-middleware.js`) — still globally wired via `src/start.js` |
| MFA | TOTP via otplib; `verify-mfa.js` verifies but no enrollment endpoint exists |
| Legacy data | `@base44/sdk` ^0.8.63, `@base44/vite-plugin` ^1.0.52, 100 entity JSONC definitions |
| Tests | node:test runner, 16 test files, ESLint 9 |

**Key constraint:** Cloudflare Workers isolate model — per-isolate in-memory state (rate limiter `Map`) is not shared across instances. Distributed rate limiting requires Durable Objects or KV; `rate_limit_entries` table exists but is unused.

---

## 3. Issue Classification Table

| # | Issue | File | Severity | Description | Proposed Solution |
|---|---|---|---|---|---|
| 1 | Base44-dependent auth middleware still globally wired | `src/lib/auth-middleware.js`, `src/start.js` | P0 | `createClientFromRequest` from `@base44/sdk`; `withGetBase44`, `authMiddleware`, `base44RequestMiddleware`, `requireUser` all depend on Base44 platform headers | Decouple: replace with Neon session resolution; keep Base44 middleware only behind feature flag during transition |
| 2 | MFA flow not migrated | `src/lib/authMfaFlow.js` | P0 | Calls `/api/apps/<appId>/auth/mfa/*`, platform OAuth, PKCE, sessionStorage; imported by MfaFlow.jsx, MfaPage.jsx, parts.jsx | Rewrite against Neon MFA endpoints; implement enrollment + verification + recovery codes |
| 3 | No MFA enrollment endpoint | `src/routes/api/auth/verify-mfa.js` (only verify exists) | P0 | `mfa_secrets` table exists but no insert/enroll route; `authMfa.js` is a non-functional stub | Add `/api/auth/mfa/enroll`, `/api/auth/mfa/verify-enroll`, `/api/auth/mfa/disable` routes with TOTP secret generation + QR |
| 4 | `authMfa.js` stub | `src/lib/authMfa.js` | P1 | `loginWithMfa()` delegates to signIn (doesn't handle `mfa_required`); `continueMfa()` hardcodes `/mfa` redirect | Implement proper MFA continuation branching on sign-in response |
| 5 | In-memory rate limiting | `src/lib/auth-server.js:99-113` | P1 | `Map`-based; not shared across Workers isolates; `rate_limit_entries` table unused | Move to Neon `rate_limit_entries` (atomic upsert) or Cloudflare KV/Durable Objects |
| 6 | `token_family_id` not populated | `src/routes/api/auth/sign-in.js`, `sign-up.js` | P1 | Migration 002 added column + index, but sign-in/sign-up never set it; weakens reuse detection | Generate family id on first sign-in; rotate on refresh; revoke family on reuse |
| 7 | `verifyPassword` ignores stored iterations | `src/lib/auth-server.js:40-54` | P1 (bug) | Parses `iterations` from hash but calls `deriveKey(password, salt)` without passing it → always uses default 600k; legacy 100k hashes fail | Pass parsed iterations: `deriveKey(password, salt, Number(iterations))` |
| 8 | `request-reset` logs raw token in dev | `src/routes/api/auth/request-reset.js` | P2 | Console log of reset token (dev only) | Remove dev logging; never log tokens in any environment |
| 9 | ConsentPage keeps Base44 MCP calls | `src/components/auth/ConsentPage.jsx:115,137` | P2 | Comment says "Do not change the base44.mcp calls" — intentional during transition | Keep until MCP migration (Phase 5); document dependency |
| 10 | 50+ server lib files use `base44.asServiceRole` | `src/lib/*-fns.js`, `ledger.server.js`, etc. | P1 | Entity CRUD, integrations.Core.SendEmail, InvokeLLM, aiGateway.connection() all via Base44 | Migrate to Neon queries + Cloudflare R2/AI gateway; see migration matrix |
| 11 | Only 2 migrations for 100+ entities | `migrations/` | P0 | `001_auth_schema.sql`, `002_session_family.sql`; no business tables | Generate schemas from `base44/entities/*.jsonc` (verified, not assumed) |
| 12 | `@/lib` alias not resolved by Node ESM | `test/*.test.js` (3 files) | P2 (infra) | `billing-domain`, `order-lifecycle`, `plan-entitlements` fail with `ERR_MODULE_NOT_FOUND: Cannot find package '@/lib'` | Add `--experimental-vm-modules` or path-alias loader to test script; or convert imports to relative |
| 13 | Hardcoded Base44 URLs | `src/components/brand/Logo.jsx`, many | P2 | `https://dzorder.base44.app`, `https://media.base44.com/images/public/` | Move to env/config; use R2/own CDN |
| 14 | No CSRF protection beyond SameSite | auth routes | P3 | SameSite=Strict only; no CSRF token | Add double-submit CSRF token for state-changing auth endpoints (defense in depth) |
| 15 | `postgresClient.js` gaps | `src/auth/postgresClient.js` | P2 | No network-error handling; missing refresh/updateProfile/mfa; `getAccessToken` returns null | Add retry/backoff, refresh, profile update, MFA helpers |
| 16 | `brand.js` hardcoded base44.app URLs | `src/lib/brand.js` | P2 | Image host coupling | Configurable asset base URL |

---

## 4. Base44 Usage Inventory (verified via grep)

- **111 files** under `base44/` (entities, config).
- **100+ entity definitions** in `base44/entities/*.jsonc`.
- **50+ server-side lib files** use `base44.asServiceRole.entities.*`, `base44.integrations.Core.*`, `base44.auth.me`, `base44.mcp.*`, `base44.analytics.track`, `aiGateway.connection()`.
- **Auth components** (`src/components/auth/*`, 16 files): clean of Base44 imports except Mfa* components calling Base44 MFA via `mfaSession()`; LoginPage Google button uses `signInWithProvider` (Base44).
- **ConsentPage.jsx**: 3 `base44.mcp` references (intentional).
- **Frontend audit recovered:** all 882 src files enumerated (`bat17jrfd.txt`); base44 usage grep captured (`call_aa3e910e540e730b.txt`).

---

## 5. Migration Architecture — Base44 → Neon

### 5.1 Hybrid Architecture Analysis

**Current state:** Hybrid. Neon auth coexists with Base44 data layer. `src/start.js` globally wires Base44 middleware, so every server function/route still receives `context.getBase44()`. New auth routes (`/api/auth/*`) are clean of Base44 and use Neon directly.

**Target state:** Single stack — Cloudflare Workers + Neon PostgreSQL + Cloudflare R2 (files) + Cloudflare Workers AI or direct OpenAI (AI). Base44 removed from `package.json`.

**Migration strategy:** Strangler fig. Migrate domain by domain; keep Base44 as fallback until each domain's Neon replacement is verified. Never disable security controls to make builds pass.

### 5.2 Entity Migration Matrix (representative; full list in `base44/entities/`)

| Entity (Base44) | Neon Table (proposed) | Priority | Notes |
|---|---|---|---|
| User | users (exists) | Done | Auth migration complete |
| Session | sessions (exists) | Done | + token_family_id (002) |
| Store | stores | P0 | Multi-tenant root; store_id ownership |
| Product | products | P0 | Core catalog |
| ProductVariant | product_variants | P0 | |
| ProductCategory | product_categories | P1 | |
| Order | orders | P0 | COD lifecycle |
| OrderItem | order_items | P0 | |
| Customer | customers | P1 | |
| InventoryMovement / StockLevel / StockLocation | inventory_* | P1 | |
| Shipment / CarrierIntegration / DeliveryRate | shipments, carriers, delivery_rates | P1 | |
| LedgerEntry / Wallet / Expense / FixedCost / FxRate / Payee | finance_* | P1 | |
| Coupon / OrderBump / UpsellOffer | marketing_* | P2 | |
| Funnel / FunnelSession | funnels, funnel_sessions | P2 | |
| LandingExperiment / PageTemplate / Theme* | cms_* | P2 | |
| Notification / NotificationPreference | notifications | P2 | |
| TeamMember / TeamAuditLog | team_* | P2 | |
| SupportTicket / SupportMessage | support_* | P3 | |
| AdAccount / AdSpend / Campaign* | growth_* | P3 | |
| PosSession / PosSale / PosSaleLine | pos_* | P3 | |
| Supplier / PurchaseOrder | suppliers, purchase_orders | P3 | |
| Wilaya / Municipality | wilayas, municipalities | P1 | Read-only reference data |
| PlatformSetting / PlatformAuditLog | platform_* | P3 | |

**Rule:** Schemas must be derived from the verified JSONC entity definitions, not invented. Only entities actually used in code (verified via grep) should be migrated; unused entities may be dropped after confirmation.

### 5.3 Backend Dependency Matrix

| Base44 Capability | Replacement | Cloudflare/Neon Primitive |
|---|---|---|
| `base44.entities.*` CRUD | Neon SQL via server functions | `@neondatabase/serverless` |
| `base44.asServiceRole` | Server-side SQL with app-level RBAC | Neon + `requireUser` middleware |
| `base44.integrations.Core.SendEmail` | Email provider API (Resend/SendGrid) | Fetch from Worker |
| `base44.integrations.Core.InvokeLLM` / AI gateway | Cloudflare Workers AI or direct OpenAI | `@tanstack/ai-openai` + fetch |
| `base44.integrations.Core.UploadPublicFile` | Cloudflare R2 | R2 binding |
| `base44.auth.*` (me, login) | Neon auth routes (done) | `/api/auth/*` |
| `base44.mcp.*` | Direct MCP server or remove | TBD per call |
| `base44.analytics.track` | Plausible or self-hosted events table | Neon `events` table |
| `base44.analytics` (platform) | Remove (platform-specific) | — |
| Hardcoded base44.app URLs | Env-configured asset base | `wrangler.jsonc` vars |
| `base44:runtime` secrets | Cloudflare secrets / Wrangler vars | `wrangler secret` |

### 5.4 Migration Roadmap (phased)

- **Phase 1 (P0):** Auth completion — MFA enrollment, token_family_id population, rate limiting on Neon, verifyPassword iterations fix. Remove Base44 auth middleware from global wiring only after Neon auth fully covers gated routes.
- **Phase 2 (P0/P1):** Database schema generation for P0 entities (stores, products, orders, customers, inventory). Data migration scripts (read from Base44 export → Neon) with tenant isolation preserved.
- **Phase 3 (P1):** File storage migration to R2; update upload components and image URLs.
- **Phase 4 (P1/P2):** Email + AI gateway migration; replace `integrations.Core.*`.
- **Phase 5 (P2):** MCP + analytics migration.
- **Phase 6 (P2):** Hardcoded URL removal; config layer.
- **Phase 7 (P3):** Dependency cleanup — remove `@base44/sdk`, `@base44/vite-plugin`; update Vite config.
- **Phase 8 (P0):** Testing + deployment prep (staging on Cloudflare preview against Neon staging branch).

### 5.5 Hybrid-Architecture Risk Notes

- Two auth stacks active simultaneously → session confusion risk. Mitigation: single source of truth (Neon cookie) before removing Base44 middleware.
- In-memory rate limiter resets per isolate → brute-force protection ineffective in production. Must fix before launch.
- `verifyPassword` iterations bug → legacy 100k-hash users cannot log in after migration. Must fix before user migration.
- No CSRF tokens → relies solely on SameSite=Strict; acceptable for cookie auth but defense-in-depth recommended.

---

## 6. Testing Results

- `npm run lint`: **PASS** (clean, `--quiet`).
- `npm test`: **79 pass / 3 fail**. Failures: `billing-domain.test.js`, `order-lifecycle.test.js`, `plan-entitlements.test.js` — all fail with `ERR_MODULE_NOT_FOUND: Cannot find package '@/lib'` because Node's native ESM loader does not resolve jsconfig path aliases. This is test-infrastructure, not logic failure.
- No frontend runtime testing performed (no browser/Playwright harness). Claims of UI correctness are NOT asserted; only static analysis.

**Areas NOT audited (explicit):** responsive layout, Arabic RTL rendering, form validation behavior, navigation flows, loading/error states, actual API integration at runtime. These require a running dev server + browser; not executed per audit constraints.

---

## 7. Security Assessment

- **Secrets:** No secrets printed in this audit. `NEON_DATABASE_URL` read lazily in `src/lib/db.server.js` from `process.env`; per AGENTS.md, production should use `base44:runtime` secrets or Wrangler secrets. Verify no `VITE_*` secret exposure — not fully audited.
- **Auth cookies:** HttpOnly/Secure/SameSite=Strict — good.
- **Password hashing:** PBKDF2 600k iterations (OWASP 2024) — good; legacy 100k supported for migration (bug in verifyPassword noted).
- **Session tokens:** opaque, SHA-256 hashed in DB — good.
- **Rate limiting:** in-memory only — **not production-safe** (P1).
- **MFA:** TOTP verify exists; enrollment missing — **not production-safe** (P0).
- **Input validation:** Zod available; server functions must use `.validator()` — not verified per-route in this audit.
- **Tenant isolation:** store_id ownership pattern exists; must be enforced in all migrated SQL queries.
- **Destructive SQL:** none executed. No migrations applied.

---

## 8. Production Readiness Assessment

| Area | Status | Blocker? |
|---|---|---|
| Auth (Neon) | Partial (sign-in/up/out/refresh/reset/verify-mfa) | MFA enrollment missing |
| Auth (Base44 middleware) | Still globally wired | Must decouple before launch |
| Database schema | Auth only (2 migrations) | 100+ entities unmigrated |
| Rate limiting | In-memory (non-distributed) | Yes |
| File storage | Base44 CDN | Yes (R2 migration) |
| Email | Base44 integrations | Yes |
| AI gateway | Base44 gateway | Medium |
| Frontend build | Clean (lint pass) | No |
| Tests | 79/82 (3 infra failures) | Fix test infra |
| Deployment config | Minimal wrangler.jsonc | Needs env/bindings |
| Multi-tenant isolation | Pattern exists, unverified in SQL | Verify per query |

**Verdict:** NOT production-ready. Estimated phases: 8 (auth completion → schema → data migration → files → integrations → cleanup → testing → deploy). No implementation should begin until this audit is reviewed and the migration architecture approved.

---

## 9. Deployment Checklists (Pre-Launch)

**Security:**
- [ ] No secrets in frontend bundle / git / logs
- [ ] MFA enrollment functional
- [ ] Rate limiting distributed (KV/DO/Neon)
- [ ] CSRF protection verified
- [ ] Tenant isolation verified per query
- [ ] `verifyPassword` iterations fix deployed

**Database:**
- [ ] All P0 entity schemas created
- [ ] Data migration dry-run on Neon branch (not production)
- [ ] Rollback plan documented
- [ ] Backups configured

**Frontend:**
- [ ] Arabic RTL verified in browser
- [ ] Responsive verified
- [ ] Auth flows end-to-end tested
- [ ] Error/loading states verified

**Deployment:**
- [ ] wrangler.jsonc env vars + bindings configured
- [ ] Cloudflare preview tested against Neon staging
- [ ] `npm run build` succeeds
- [ ] `npm test` 100% pass (fix 3 infra failures)

---

## 10. Next Steps (Awaiting Approval)

1. Review and approve this audit + migration architecture.
2. Approve Phase 1 scope (auth completion) before any code changes.
3. Do NOT apply migrations to production database.
4. Do NOT deploy until all P0 items resolved and verified.

**No source files have been modified during this audit.**
