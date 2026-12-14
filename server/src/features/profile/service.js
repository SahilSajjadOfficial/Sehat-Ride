import bcrypt from 'bcrypt';
import { pool } from '../../db.js';
import { httpError } from '../../middleware/errorHandler.js';
import { hashPassword, toPublicUser } from '../auth/service.js';

export async function getProfile(userId) {
  const { rows } = await pool.query(
    'SELECT id, full_name, phone, role FROM users WHERE id = $1',
    [userId],
  );
  if (!rows[0]) throw httpError(404, 'Account not found');
  return toPublicUser(rows[0]);
}

export async function updateProfile(userId, { fullName, phone }) {
  try {
    const { rows } = await pool.query(
      `UPDATE users SET full_name = $1, phone = $2
       WHERE id = $3
       RETURNING id, full_name, phone, role`,
      [fullName, phone, userId],
    );
    if (!rows[0]) throw httpError(404, 'Account not found');
    return toPublicUser(rows[0]);
  } catch (err) {
    // 23505 = another account already uses this phone.
    if (err.code === '23505') throw httpError(409, 'This phone number is already registered');
    throw err;
  }
}

// The current password must be given, so someone using an unlocked phone cannot take over the account.
export async function changePassword(userId, { currentPassword, newPassword }) {
  const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  if (!rows[0]) throw httpError(404, 'Account not found');

  const matches = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!matches) throw httpError(400, 'Current password is wrong');

  const newHash = await hashPassword(newPassword);
  await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, userId]);
}
