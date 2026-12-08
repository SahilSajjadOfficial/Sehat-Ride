import jwt from 'jsonwebtoken';
import { httpError } from './errorHandler.js';

// Lets the request through only if it carries a valid login token.
// The client sends it as:  Authorization: Bearer <token>
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(httpError(401, 'Please log in'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, role: payload.role }; // later middleware and routes read this
    next();
  } catch {
    // Wrong signature, edited token or expired token.
    next(httpError(401, 'Your session has expired, please log in again'));
  }
}
