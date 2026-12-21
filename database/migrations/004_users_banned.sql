-- 004: lets an admin ban a caller. Banned callers cannot log in or use the app.
-- (A driver is banned with driver_profiles.approval = 'inactive' instead.)
-- Run once, by hand, in the Neon SQL editor (after 003_driver_profiles.sql).
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_banned BOOLEAN NOT NULL DEFAULT false;
