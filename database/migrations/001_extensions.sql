-- 001: turn on PostGIS so tables can store and search locations (pickup, hospitals, drivers).
-- Run once, by hand, in the Neon SQL editor.
CREATE EXTENSION IF NOT EXISTS postgis;
