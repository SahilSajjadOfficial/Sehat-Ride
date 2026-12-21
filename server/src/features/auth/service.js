import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import path from 'node:path';
import { unlink } from 'node:fs/promises';
import { pool } from '../../db.js';
import { httpError } from '../../middleware/errorHandler.js';

const SALT_ROUNDS = 10; // how slow bcrypt is; 10 is the common safe default
const TOKEN_LIFETIME = '7d'; // caller stays logged in for a week

// Only these fields ever leave the server (never password_hash).
export function toPublicUser(row) {
  return { id: row.id, fullName: row.full_name, phone: row.phone, role: row.role };
}

export function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

// The token proves who the user is and what role they have.
export function createToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_LIFETIME,
  });
}

// Inserts one account with the given role. Used by signup and by scripts/createAdmin.js.
// db = the pool, or one connection inside a transaction (driver signup).
export async function createUser({ fullName, phone, password, role }, db = pool) {
  const passwordHash = await hashPassword(password);
  try {
    const { rows } = await db.query(
      `INSERT INTO users (full_name, phone, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, phone, role`,
      [fullName, phone, passwordHash, role],
    );
    return toPublicUser(rows[0]);
  } catch (err) {
    // 23505 = Postgres "unique value already exists" (phone is UNIQUE).
    if (err.code === '23505') throw httpError(409, 'This phone number is already registered');
    throw err;
  }
}

// Public signup always creates a caller. Drivers and admins are made elsewhere.
export async function registerCaller({ fullName, phone, password }) {
  const user = await createUser({ fullName, phone, password, role: 'caller' });
  return { token: createToken(user), user };
}

// A defibrillator AND a trained paramedic make it Advanced Life Support, else Basic.
// Same rule as the client (driverSignupRules.js); worked out again here so it can't be faked.
export function ambulanceLevel(equipment) {
  return equipment.includes('defibrillator') && equipment.includes('paramedic') ? 'ALS' : 'BLS';
}

// Stored file paths ("uploads/drivers/<name>") are relative to the server folder.
const SERVER_DIR = path.join(import.meta.dirname, '../../..');

const PHONE_TAKEN = 'This phone number is already registered. '
  + 'If your application was rejected, use the same password to resubmit.';

// Creates the driver's account and their driver_profiles row together.
// A transaction means both are saved or neither is (no account without a profile).
// files = paths of the saved uploads. The driver gets no token: approval is 'pending'.
//
// Resubmitting after a rejection: if this phone belongs to a REJECTED driver and the password
// matches, their application is replaced with the new details and files and goes back to 'pending'.
export async function registerDriver(data, files) {
  const db = await pool.connect();
  let oldFiles = [];
  try {
    await db.query('BEGIN');
    const { rows } = await db.query(
      `SELECT u.id, u.password_hash, d.approval,
              d.cnic_front_path, d.cnic_back_path, d.licence_path, d.photo_paths
       FROM users u LEFT JOIN driver_profiles d ON d.user_id = u.id
       WHERE u.phone = $1`,
      [data.phone],
    );
    const existing = rows[0];
    const level = ambulanceLevel(data.equipment);
    const profileValues = [
      data.cnic, data.licenceNo, data.city, data.equipment, level,
      files.cnicFront, files.cnicBack, files.licence, files.photos,
    ];

    if (!existing) {
      const user = await createUser({ ...data, role: 'driver' }, db);
      await db.query(
        `INSERT INTO driver_profiles
           (user_id, cnic, licence_no, city, equipment, level,
            cnic_front_path, cnic_back_path, licence_path, photo_paths)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [user.id, ...profileValues],
      );
    } else {
      const canResubmit = existing.approval === 'rejected'
        && (await bcrypt.compare(data.password, existing.password_hash));
      if (!canResubmit) throw httpError(409, PHONE_TAKEN);

      await db.query('UPDATE users SET full_name = $2 WHERE id = $1', [existing.id, data.fullName]);
      await db.query(
        `UPDATE driver_profiles
         SET cnic = $2, licence_no = $3, city = $4, equipment = $5, level = $6,
             cnic_front_path = $7, cnic_back_path = $8, licence_path = $9, photo_paths = $10,
             approval = 'pending', rejection_reasons = NULL, rejection_note = NULL, created_at = now()
         WHERE user_id = $1`,
        [existing.id, ...profileValues],
      );
      oldFiles = [existing.cnic_front_path, existing.cnic_back_path, existing.licence_path, ...existing.photo_paths];
    }

    await db.query('COMMIT');
    // Only after the new application is saved: remove the files of the rejected one.
    await Promise.all(oldFiles.map((p) => unlink(path.join(SERVER_DIR, p)).catch(() => {})));
    return { approval: 'pending' };
  } catch (err) {
    await db.query('ROLLBACK');
    // cnic is UNIQUE: the same person cannot apply twice.
    if (err.code === '23505' && err.constraint === 'driver_profiles_cnic_key') {
      throw httpError(409, 'This CNIC is already registered');
    }
    throw err;
  } finally {
    db.release(); // give the connection back to the pool
  }
}

// Banned = a caller with is_banned, or a driver whose approval is 'inactive'.
// Returns the error to send (403 with code 'banned', so the client shows the banned screen), or null.
// Used at login and on every logged-in request (middleware/requireAuth.js).
export function bannedError(row) {
  if (row.role === 'caller' && row.is_banned) {
    return httpError(403, 'Your account is suspended', 'banned');
  }
  if (row.role === 'driver' && row.approval === 'inactive') {
    return httpError(403, 'Your driver account is suspended', 'banned');
  }
  return null;
}

// allowedRoles = which roles may log in through this door
// (public login: caller + driver; admin login: admin only).
export async function login({ phone, password }, allowedRoles) {
  // LEFT JOIN: callers and admins have no driver_profiles row, so their approval is null.
  const { rows } = await pool.query(
    `SELECT u.id, u.full_name, u.phone, u.role, u.password_hash, u.is_banned,
            d.approval, d.rejection_reasons, d.rejection_note
     FROM users u LEFT JOIN driver_profiles d ON d.user_id = u.id
     WHERE u.phone = $1`,
    [phone],
  );
  const row = rows[0];
  const passwordMatches = row && (await bcrypt.compare(password, row.password_hash));

  // Same message for "no such phone", "wrong password" and "wrong login page",
  // so nobody can test which phones exist or which accounts are admins.
  if (!passwordMatches || !allowedRoles.includes(row.role)) {
    throw httpError(401, 'Wrong phone number or password');
  }

  // Checked after the password, so only the real owner learns their account status.
  const banned = bannedError(row);
  if (banned) throw banned;

  // Rejected: send the reasons, so the driver can fix them and submit again.
  if (row.role === 'driver' && row.approval === 'rejected') {
    throw httpError(403, 'Your application needs changes', 'rejected', {
      reasons: row.rejection_reasons ?? [],
      note: row.rejection_note ?? '',
    });
  }

  // A driver may only log in once an admin has approved them (FR-5.1).
  if (row.role === 'driver' && row.approval !== 'approved') {
    throw httpError(403, 'Your application is still under review. You can log in once it is approved.');
  }

  const user = toPublicUser(row);
  return { token: createToken(user), user };
}
