import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { httpError } from './errorHandler.js';
import { bannedError } from '../features/auth/service.js';

// Lets the request through only if it carries a valid login token
// AND the account still exists and is not banned.
// The client sends it as:  Authorization: Bearer <token>
export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(httpError(401, 'Please log in'));
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    // Wrong signature, edited token or expired token.
    return next(httpError(401, 'Your session has expired, please log in again'));
  }

  // A token stays valid for 7 days, so check the account again on every request:
  // this is what signs out someone an admin banned (or deleted) a moment ago.
  try {
    const { rows } = await pool.query(
      `SELECT u.role, u.is_banned, d.approval
       FROM users u LEFT JOIN driver_profiles d ON d.user_id = u.id
       WHERE u.id = $1`,
      [payload.id],
    );
    if (!rows[0]) return next(httpError(401, 'Your session has expired, please log in again'));
    const banned = bannedError(rows[0]);
    if (banned) return next(banned);

    req.user = { id: payload.id, role: rows[0].role }; // later middleware and routes read this
    next();
  } catch (err) {
    next(err); // database problem → 500
  }
}
