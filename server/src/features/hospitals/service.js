import { pool } from '../../db.js';
import { httpError } from '../../middleware/errorHandler.js';

// One hospital with its location as lat/lng and its units as a list.
// ST_Y / ST_X read latitude / longitude back out of the PostGIS point.
// json_agg builds the units list inside SQL, so one query gives everything.
const HOSPITAL_SELECT = `
  SELECT h.id, h.name, h.ed_tier, h.is_active,
         ST_Y(h.location::geometry) AS lat, ST_X(h.location::geometry) AS lng,
         COALESCE(
           json_agg(json_build_object('id', u.id, 'name', u.name, 'isActive', hu.is_active) ORDER BY u.name)
             FILTER (WHERE u.id IS NOT NULL),
           '[]'
         ) AS units
  FROM hospitals h
  LEFT JOIN hospital_units hu ON hu.hospital_id = h.id
  LEFT JOIN specialty_units u ON u.id = hu.unit_id`;

function toHospital(row) {
  return {
    id: row.id,
    name: row.name,
    edTier: row.ed_tier,
    isActive: row.is_active,
    lat: row.lat,
    lng: row.lng,
    units: row.units,
  };
}

// Turns Postgres "already exists" / "does not exist" errors into messages the admin can act on.
function friendlyError(err) {
  // 23505 = a unique name is already taken.
  if (err.code === '23505' && err.constraint === 'hospitals_name_key') {
    return httpError(409, 'A hospital with this name already exists');
  }
  if (err.code === '23505' && err.constraint === 'specialty_units_name_key') {
    return httpError(409, 'That unit type already exists');
  }
  // 23503 = a unit id that is not in specialty_units.
  if (err.code === '23503') return httpError(400, 'Unknown unit type');
  return err;
}

// ---------- Hospitals ----------

// Every hospital, A→Z. The list is small, so search and filters run in the browser.
export async function listHospitals() {
  const { rows } = await pool.query(`${HOSPITAL_SELECT} GROUP BY h.id ORDER BY h.name`);
  return rows.map(toHospital);
}

async function findHospital(db, id) {
  const { rows } = await db.query(`${HOSPITAL_SELECT} WHERE h.id = $1 GROUP BY h.id`, [id]);
  return toHospital(rows[0]);
}

// unitIds = the units switched ON in the form.
// A unit the hospital already has but is now switched off stays listed with is_active = false
// (shown struck through, skipped by the matcher). A unit switched on is added or turned back on.
async function saveUnits(db, hospitalId, unitIds) {
  await db.query(
    'UPDATE hospital_units SET is_active = (unit_id = ANY($2::int[])) WHERE hospital_id = $1',
    [hospitalId, unitIds],
  );
  await db.query(
    `INSERT INTO hospital_units (hospital_id, unit_id)
     SELECT $1, unnest($2::int[])
     ON CONFLICT (hospital_id, unit_id) DO UPDATE SET is_active = true`,
    [hospitalId, unitIds],
  );
}

// Add (id = null) or edit a hospital. The hospital row and its units are saved in one transaction:
// either everything is saved or nothing is.
// ST_MakePoint takes LONGITUDE first, then latitude.
export async function saveHospital(id, { name, edTier, lat, lng, unitIds }) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const point = 'ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography';
    const { rows } = id
      ? await db.query(
          `UPDATE hospitals SET name = $1, location = ${point}, ed_tier = $4 WHERE id = $5 RETURNING id`,
          [name, lng, lat, edTier, id],
        )
      : await db.query(
          `INSERT INTO hospitals (name, location, ed_tier) VALUES ($1, ${point}, $4) RETURNING id`,
          [name, lng, lat, edTier],
        );
    if (!rows[0]) throw httpError(404, 'Hospital not found');

    await saveUnits(db, rows[0].id, unitIds);
    const hospital = await findHospital(db, rows[0].id);
    await db.query('COMMIT');
    return hospital;
  } catch (err) {
    await db.query('ROLLBACK');
    throw friendlyError(err);
  } finally {
    db.release();
  }
}

// Deactivate (false) or reactivate (true). Never deleted, so old emergencies keep their hospital.
export async function setActive(id, isActive) {
  const { rows } = await pool.query(
    'UPDATE hospitals SET is_active = $2 WHERE id = $1 RETURNING is_active',
    [id, isActive],
  );
  if (!rows[0]) throw httpError(404, 'Hospital not found');
  return { isActive: rows[0].is_active };
}

// ---------- Unit types (the "Manage unit types" pop-up) ----------

// Each unit type and how many hospitals list it.
export async function listUnits() {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, count(hu.hospital_id) AS hospital_count
     FROM specialty_units u LEFT JOIN hospital_units hu ON hu.unit_id = u.id
     GROUP BY u.id ORDER BY u.name`,
  );
  return rows.map((row) => ({ id: row.id, name: row.name, hospitalCount: Number(row.hospital_count) }));
}

export async function createUnit(name) {
  try {
    const { rows } = await pool.query('INSERT INTO specialty_units (name) VALUES ($1) RETURNING id, name', [name]);
    return { ...rows[0], hospitalCount: 0 };
  } catch (err) {
    throw friendlyError(err);
  }
}

export async function renameUnit(id, name) {
  try {
    const { rows } = await pool.query(
      'UPDATE specialty_units SET name = $2 WHERE id = $1 RETURNING id, name',
      [id, name],
    );
    if (!rows[0]) throw httpError(404, 'Unit type not found');
    return rows[0];
  } catch (err) {
    throw friendlyError(err);
  }
}
