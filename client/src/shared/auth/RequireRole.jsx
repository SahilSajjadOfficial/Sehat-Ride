import { Navigate } from 'react-router';
import { getSession } from '../services/api.js';

// Wraps a page so only the given roles can open it (NFR-7).
// Example: <RequireRole allowedRoles={['caller']}><ProfilePage /></RequireRole>
// This only hides pages; the server still checks the role on every request.
export default function RequireRole({ allowedRoles, children }) {
  const session = getSession();

  // Not logged in → the login page for this kind of user, e.g. /caller/login.
  if (!session) return <Navigate to={`/${allowedRoles[0]}/login`} replace />;

  // Logged in, but the wrong role.
  if (!allowedRoles.includes(session.user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
