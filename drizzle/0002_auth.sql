-- Credentials are intentionally separate from the widely selected users table.
CREATE TABLE IF NOT EXISTS auth_accounts (
  user_id integer PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL CHECK (email = lower(email)),
  password_hash text NOT NULL,
  avatar text,
  mfa_secret text,
  pending_secret text,
  recovery_hashes text[] NOT NULL DEFAULT '{}',
  last_otp bigint,
  verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS auth_sessions (
  id uuid PRIMARY KEY,
  user_id integer NOT NULL REFERENCES auth_accounts(user_id) ON DELETE CASCADE,
  token_hash text UNIQUE NOT NULL,
  device text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_sessions_owner ON auth_sessions(user_id);
CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions(expires_at);
CREATE TABLE IF NOT EXISTS auth_challenges (
  email text NOT NULL,
  purpose text NOT NULL,
  owner_id integer REFERENCES users(id) ON DELETE CASCADE,
  digest text NOT NULL,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (email, purpose)
);
CREATE TABLE IF NOT EXISTS auth_attempts (
  bucket text PRIMARY KEY,
  hits integer NOT NULL,
  expires_at timestamptz NOT NULL
);
