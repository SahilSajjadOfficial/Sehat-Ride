-- 002: every account (caller, driver, admin). Login is phone + password.
-- Run once, by hand, in the Neon SQL editor.
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  full_name     TEXT        NOT NULL,
  phone         TEXT        NOT NULL UNIQUE,  -- Pakistani mobile, 03XXXXXXXXX
  password_hash TEXT        NOT NULL,         -- bcrypt hash, never the real password
  role          TEXT        NOT NULL CHECK (role IN ('caller', 'driver', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
