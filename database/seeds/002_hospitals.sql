-- Seed 002: real Peshawar hospitals, their ED tier and their specialist units.
-- Run once, by hand, in the Neon SQL editor (after 001_specialty_units.sql). Safe to run again.
-- Coordinates are approximate: fix them later by dragging the pin in Admin → Hospitals.
-- ST_MakePoint takes LONGITUDE first, then latitude.

INSERT INTO hospitals (name, location, ed_tier) VALUES
  ('Lady Reading Hospital',            ST_SetSRID(ST_MakePoint(71.5785, 34.0089), 4326)::geography, 1),
  ('Hayatabad Medical Complex',        ST_SetSRID(ST_MakePoint(71.4383, 33.9871), 4326)::geography, 1),
  ('Khyber Teaching Hospital',         ST_SetSRID(ST_MakePoint(71.4893, 34.0016), 4326)::geography, 1),
  ('Rehman Medical Institute',         ST_SetSRID(ST_MakePoint(71.4705, 33.9984), 4326)::geography, 1),
  ('Northwest General Hospital',       ST_SetSRID(ST_MakePoint(71.4664, 33.9962), 4326)::geography, 2),
  ('Peshawar Institute of Cardiology', ST_SetSRID(ST_MakePoint(71.4420, 33.9902), 4326)::geography, 2),
  ('Burns and Plastic Surgery Centre', ST_SetSRID(ST_MakePoint(71.4365, 33.9878), 4326)::geography, 2),
  ('Police and Services Hospital',     ST_SetSRID(ST_MakePoint(71.5420, 34.0030), 4326)::geography, 3)
ON CONFLICT DO NOTHING;

-- Which hospital has which unit, written as (hospital name, unit name) pairs.
INSERT INTO hospital_units (hospital_id, unit_id)
SELECT h.id, u.id
FROM (VALUES
  ('Lady Reading Hospital',            'Cardiac Cath Lab'),
  ('Lady Reading Hospital',            'Trauma ICU'),
  ('Lady Reading Hospital',            'Stroke Unit'),
  ('Lady Reading Hospital',            'Dialysis'),
  ('Lady Reading Hospital',            'Maternity'),
  ('Hayatabad Medical Complex',        'Trauma ICU'),
  ('Hayatabad Medical Complex',        'Dialysis'),
  ('Hayatabad Medical Complex',        'Maternity'),
  ('Khyber Teaching Hospital',         'Cardiac Cath Lab'),
  ('Khyber Teaching Hospital',         'Trauma ICU'),
  ('Khyber Teaching Hospital',         'Dialysis'),
  ('Khyber Teaching Hospital',         'Maternity'),
  ('Rehman Medical Institute',         'Cardiac Cath Lab'),
  ('Rehman Medical Institute',         'Trauma ICU'),
  ('Rehman Medical Institute',         'Stroke Unit'),
  ('Rehman Medical Institute',         'Dialysis'),
  ('Rehman Medical Institute',         'Maternity'),
  ('Northwest General Hospital',       'Cardiac Cath Lab'),
  ('Northwest General Hospital',       'Dialysis'),
  ('Northwest General Hospital',       'Maternity'),
  ('Peshawar Institute of Cardiology', 'Cardiac Cath Lab'),
  ('Burns and Plastic Surgery Centre', 'Burn Centre'),
  ('Police and Services Hospital',     'Maternity')
) AS pair(hospital, unit)
JOIN hospitals h       ON h.name = pair.hospital
JOIN specialty_units u ON u.name = pair.unit
ON CONFLICT DO NOTHING;
