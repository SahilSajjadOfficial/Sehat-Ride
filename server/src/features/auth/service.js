import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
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

// Creates the driver's account and their driver_profiles row together.
// A transaction means both are saved or neither is (no account without a profile).
// files = paths of the saved uploads. The driver gets no token: approval is 'pending'.
export async function registerDriver(data, files) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const user = await createUser({ ...data, role: 'driver' }, db);
    await db.query(
      `INSERT INTO driver_profiles
         (user_id, cnic, licence_no, city, equipment, level,
          cnic_front_path, cnic_back_path, licence_path, photo_paths)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        user.id, data.cnic, data.licenceNo, data.city, data.equipment,
        ambulanceLevel(data.equipment),
        files.cnicFront, files.cnicBack, files.licence, files.photos,
      ],
    );
    await db.query('COMMIT');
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

// allowedRoles = which roles may log in through this door
// (public login: caller + driver; admin login: admin only).
export async function login({ phone, password }, allowedRoles) {
  // LEFT JOIN: callers and admins have no driver_profiles row, so their approval is null.
  const { rows } = await pool.query(
    `SELECT u.id, u.full_name, u.phone, u.role, u.password_hash, d.approval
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

  // A driver may only log in once an admin has approved them (FR-5.1).
  // Checked after the password, so only the real owner learns their approval status.
  if (row.role === 'driver' && row.approval !== 'approved') {
    throw httpError(403, row.approval === 'inactive'
      ? 'Your driver account has been deactivated. Please contact support.'
      : 'Your application is still under review. You can log in once it is approved.');
  }

  const user = toPublicUser(row);
  return { token: createToken(user), user };
}
