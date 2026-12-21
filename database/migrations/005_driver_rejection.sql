-- 005: an admin can reject a driver application WITH reasons, instead of deleting it.
-- The driver sees the reasons at login, fixes them and submits the form again (back to 'pending').
-- Run once, by hand, in the Neon SQL editor (after 004_users_banned.sql).

-- Allow the new 'rejected' state. (The old rule only allowed pending / approved / inactive.)
ALTER TABLE driver_profiles DROP CONSTRAINT IF EXISTS driver_profiles_approval_check;
ALTER TABLE driver_profiles ADD CONSTRAINT driver_profiles_approval_check
  CHECK (approval IN ('pending', 'approved', 'inactive', 'rejected'));

-- Why it was rejected: ticked reasons + the admin's own note. Empty unless rejected.
ALTER TABLE driver_profiles ADD COLUMN IF NOT EXISTS rejection_reasons TEXT[];
ALTER TABLE driver_profiles ADD COLUMN IF NOT EXISTS rejection_note TEXT;
