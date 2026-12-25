import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { Landmark, LayoutGrid, LogOut, SquareCheck, SteeringWheel, Users } from 'lucide-react';
import Logo from '../../shared/components/Logo.jsx';
import { getCallerCounts, getDriverCounts, getSession, logout } from '../../shared/services/api.js';

// The sections in the dark sidebar. Design: docs/ui/screens/Admin dashboard (interactive).png
const SECTIONS = [
  { to: '/admin', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/admin/driver-approvals', label: 'Driver approvals', icon: SquareCheck },
  { to: '/admin/drivers', label: 'Drivers', icon: SteeringWheel },
  { to: '/admin/callers', label: 'Callers', icon: Users },
  { to: '/admin/hospitals', label: 'Hospitals', icon: Landmark }, // building icon from Admin hospitals.png
];

// Frame around every admin page: sidebar on the left, the current page on the right (<Outlet />).
// It also loads the counts (sidebar badge + Overview cards) and shares them with the pages,
// which call refreshCounts() after approving, rejecting or banning someone.
export default function AdminLayout() {
  const navigate = useNavigate();
  const admin = getSession()?.user;
  const [counts, setCounts] = useState(null); // null = loading; { pending, activeDrivers, activeCallers }
  const [countsError, setCountsError] = useState(false);

  const refreshCounts = useCallback(async () => {
    try {
      const [drivers, callers] = await Promise.all([getDriverCounts(), getCallerCounts()]);
      setCounts({ pending: drivers.pending, activeDrivers: drivers.active, activeCallers: callers.active });
      setCountsError(false);
    } catch {
      setCountsError(true);
    }
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  function handleLogout() {
    logout();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="admin-page">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <Logo />
          <span className="admin-brand-label">Admin</span>
        </div>

        <nav className="admin-nav" aria-label="Admin sections">
          {SECTIONS.map(({ to, label, icon: Icon, end }) => (
            // NavLink adds "active" to the item for the page we are on.
            <NavLink key={to} to={to} end={end} className="admin-nav-item">
              <Icon aria-hidden="true" />
              {label}
              {/* Red badge: how many applications are waiting (hidden when none) */}
              {to === '/admin/driver-approvals' && counts?.pending > 0 && (
                <span className="admin-nav-badge" aria-label={`${counts.pending} waiting`}>{counts.pending}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="admin-user">
          <span className="admin-avatar" aria-hidden="true">{admin?.fullName?.[0] ?? 'A'}</span>
          <div className="admin-user-text">
            <p className="admin-user-name">{admin?.fullName}</p>
            <p className="admin-user-role">Admin</p>
          </div>
          <button type="button" className="admin-logout" onClick={handleLogout} aria-label="Log out">
            <LogOut aria-hidden="true" />
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet context={{ counts, countsError, refreshCounts }} />
      </main>
    </div>
  );
}
