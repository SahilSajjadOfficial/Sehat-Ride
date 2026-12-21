import { pool } from '../../db.js';
import { httpError } from '../../middleware/errorHandler.js';

function toListItem(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    isBanned: row.is_banned,
    joinedAt: row.created_at,
  };
}

// Every caller, newest first (the Callers page).
export async function listCallers() {
  const { rows } = await pool.query(
    `SELECT id, full_name, phone, is_banned, created_at FROM users
     WHERE role = 'caller' ORDER BY created_at DESC`,
  );
  return rows.map(toListItem);
}

// Overview card "Active callers" = callers who are not banned.
export async function countCallers() {
  const { rows } = await pool.query(
    `SELECT count(*) AS active FROM users WHERE role = 'caller' AND NOT is_banned`,
  );
  return { active: Number(rows[0].active) };
}

// Ban (true) or reinstate (false). Only callers: an admin or driver id is "not found" here.
export async function setBanned(id, banned) {
  const { rows } = await pool.query(
    `UPDATE users SET is_banned = $2 WHERE id = $1 AND role = 'caller' RETURNING is_banned`,
    [id, banned],
  );
  if (!rows[0]) throw httpError(404, 'Caller not found');
  return { isBanned: rows[0].is_banned };
}
