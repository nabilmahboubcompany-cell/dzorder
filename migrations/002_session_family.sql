-- Add token_family_id for refresh token rotation tracking
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS token_family_id UUID;
CREATE INDEX IF NOT EXISTS idx_sessions_token_family ON sessions(token_family_id);
