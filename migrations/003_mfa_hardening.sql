-- MFA Hardening Migration (Phase 1 completion)
-- Adds recovery codes table and encryption version column.

CREATE TABLE IF NOT EXISTS mfa_recovery_codes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash     TEXT NOT NULL,
  used_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mfa_recovery_user ON mfa_recovery_codes(user_id);

-- Add encryption metadata to mfa_secrets (secrets stored as encrypted blob: version:iv:ciphertext)
ALTER TABLE mfa_secrets ADD COLUMN IF NOT EXISTS encryption_version TEXT DEFAULT 'v1';

-- MFA login challenges (short-lived, restricted)
CREATE TABLE IF NOT EXISTS mfa_challenges (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  challenge_token_hash TEXT NOT NULL UNIQUE,
  expires_at    TIMESTAMPTZ NOT NULL,
  used_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mfa_challenges_hash ON mfa_challenges(challenge_token_hash);

-- Replay prevention: track last accepted TOTP time step
ALTER TABLE mfa_secrets ADD COLUMN IF NOT EXISTS last_totp_step BIGINT;