import { httpError } from './errorHandler.js';

// Use after requireAuth. Example: requireRole('caller') or requireRole('admin', 'driver').
// Logged in but wrong role → 403 Forbidden (NFR-7).
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user?.role)) {
      return next(httpError(403, 'You are not allowed to do this'));
    }
    next();
  };
}
