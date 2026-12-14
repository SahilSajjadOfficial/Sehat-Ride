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
export async function createUser({ fullName, phone, password, role }) {
  const passwordHash = await hashPassword(password);
  try {
    const { rows } = await pool.query(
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

// allowedRoles = which roles may log in through this door
// (public login: caller + driver; admin login: admin only).
export async function login({ phone, password }, allowedRoles) {
  const { rows } = await pool.query(
    'SELECT id, full_name, phone, role, password_hash FROM users WHERE phone = $1',
    [phone],
  );
  const row = rows[0];
  const passwordMatches = row && (await bcrypt.compare(password, row.password_hash));

  // Same message for "no such phone", "wrong password" and "wrong login page",
  // so nobody can test which phones exist or which accounts are admins.
  if (!passwordMatches || !allowedRoles.includes(row.role)) {
    throw httpError(401, 'Wrong phone number or password');
  }

  const user = toPublicUser(row);
  return { token: createToken(user), user };
}
