-- Seed 001: the starting list of specialist unit types. Admins can add more in the app.
-- Run once, by hand, in the Neon SQL editor (after migration 006). Safe to run again.
INSERT INTO specialty_units (name) VALUES
  ('Burn Centre'),
  ('Cardiac Cath Lab'),
  ('Trauma ICU'),
  ('Stroke Unit'),
  ('Dialysis'),
  ('Maternity')
ON CONFLICT DO NOTHING;
