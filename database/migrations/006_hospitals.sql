-- 006: the regional hospital directory (FR-5.3) that the AI matcher reads to pick a hospital.
-- Run once, by hand, in the Neon SQL editor (after 005_driver_rejection.sql).

-- Catalogue of specialist unit types, e.g. Burn Centre, Stroke Unit. Admins can add and rename them.
CREATE TABLE IF NOT EXISTS specialty_units (
  id   SERIAL PRIMARY KEY,
  name TEXT   NOT NULL
);
-- "Burn Centre" and "burn centre" count as the same name.
CREATE UNIQUE INDEX IF NOT EXISTS specialty_units_name_key ON specialty_units (lower(name));

-- One row per hospital.
-- ed_tier = how strong the emergency department is overall:
--   1 = full emergency (tertiary/teaching, 24/7, all specialists)
--   2 = general emergency (secondary/DHQ, 24/7)
--   3 = stabilise only (primary/clinic, then transfer)
-- A hospital is never deleted, only deactivated (is_active = false), so old emergencies keep their hospital.
CREATE TABLE IF NOT EXISTS hospitals (
  id         SERIAL PRIMARY KEY,
  name       TEXT                   NOT NULL,
  location   GEOGRAPHY(Point, 4326) NOT NULL,                    -- lat/lng, so PostGIS can measure distance
  ed_tier    SMALLINT               NOT NULL CHECK (ed_tier BETWEEN 1 AND 3),
  is_active  BOOLEAN                NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ            NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS hospitals_name_key ON hospitals (lower(name));

-- Which hospital has which unit. is_active = false: the unit exists but is switched off for now
-- (e.g. Stroke Unit closed for repairs), so the matcher skips it.
CREATE TABLE IF NOT EXISTS hospital_units (
  hospital_id INTEGER NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  unit_id     INTEGER NOT NULL REFERENCES specialty_units(id) ON DELETE CASCADE,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  PRIMARY KEY (hospital_id, unit_id)                             -- a unit is listed once per hospital
);
