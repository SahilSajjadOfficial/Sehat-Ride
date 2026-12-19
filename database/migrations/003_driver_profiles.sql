-- 003: one row per driver = the driver + their ambulance. Created by driver signup.
-- A new driver starts as 'pending' and cannot log in until an admin approves them.
-- Run once, by hand, in the Neon SQL editor (after 002_users.sql).
CREATE TABLE IF NOT EXISTS driver_profiles (
  user_id          INTEGER     PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, -- one profile per driver
  cnic             TEXT        NOT NULL UNIQUE CHECK (cnic ~ '^[0-9]{13}$'),      -- 13 digits, no dashes
  licence_no       TEXT        NOT NULL,
  city             TEXT        NOT NULL,
  equipment        TEXT[]      NOT NULL,                                           -- e.g. {oxygen,stretcher}
  level            TEXT        NOT NULL CHECK (level IN ('BLS', 'ALS')),          -- worked out from equipment
  cnic_front_path  TEXT        NOT NULL,                                           -- uploaded file paths
  cnic_back_path   TEXT        NOT NULL,
  licence_path     TEXT        NOT NULL,
  photo_paths      TEXT[]      NOT NULL,                                           -- 2–4 ambulance photos
  approval         TEXT        NOT NULL DEFAULT 'pending'
                               CHECK (approval IN ('pending', 'approved', 'inactive')),
  duty             TEXT        NOT NULL DEFAULT 'offline'
                               CHECK (duty IN ('available', 'en_route', 'offline')),
  location         GEOGRAPHY(Point, 4326),                                         -- empty until the driver goes on duty
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
