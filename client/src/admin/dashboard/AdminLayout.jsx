import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import {
  Landmark, LayoutGrid, LogOut, Menu, PanelLeftClose, PanelLeftOpen, SquareCheck, SteeringWheel, Users, X,
} from 'lucide-react';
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

// Same 900px as theme.css: wider = laptop/desktop, narrower = phone/small tablet.
const WIDE_SCREEN = '(min-width: 900px)';
const SIDEBAR_KEY = 'sehatride.adminSidebar'; // remembers "closed" on desktop

const isWideScreen = () => window.matchMedia(WIDE_SCREEN).matches;
// Desktop: open unless the admin closed it last time. Phone: always starts closed.
const sidebarStartsOpen = () => isWideScreen() && localStorage.getItem(SIDEBAR_KEY) !== 'closed';

// Opening and closing the sidebar.
// Desktop: a button inside the sidebar shrinks it to a slim icon-only rail and back.
// Phone: ☰ above the page slides it in over the page (dimmed behind);
//        tapping outside, ✕, Esc or a section closes it.
function useSidebar() {
  const [wide, setWide] = useState(isWideScreen);
  const [open, setOpen] = useState(sidebarStartsOpen);

  // Turning a tablet or resizing the window across 900px: start fresh for that size.
  useEffect(() => {
    const query = window.matchMedia(WIDE_SCREEN);
    const onChange = () => {
      setWide(query.matches);
      setOpen(sidebarStartsOpen());
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const toggle = () => setOpen((isOpen) => {
    if (isWideScreen()) localStorage.setItem(SIDEBAR_KEY, isOpen ? 'closed' : 'open');
    return !isOpen;
  });
  const closeOnPhone = useCallback(() => { if (!isWideScreen()) setOpen(false); }, []);

  return { wide, open, toggle, closeOnPhone };
}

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

  const { wide, open, toggle, closeOnPhone } = useSidebar();
  const drawer = open && !wide; // the phone sidebar is showing over the page
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const wasDrawerOpen = useRef(false);

  // Phone: keyboard focus moves into the sidebar when it opens, and back to ☰ when it closes.
  useEffect(() => {
    if (drawer) closeButtonRef.current.focus();
    else if (wasDrawerOpen.current) menuButtonRef.current.focus();
    wasDrawerOpen.current = drawer;
  }, [drawer]);

  // Phone: Esc closes the sidebar.
  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') closeOnPhone(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer, closeOnPhone]);

  function handleLogout() {
    logout();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className={open ? 'admin-page is-sidebar-open' : 'admin-page is-sidebar-closed'}>
      {/* inert = the closed phone sidebar (off-screen) can't be clicked or reached with Tab.
          The desktop rail stays usable. */}
      <aside id="admin-sidebar" className="admin-sidebar" aria-label="Admin menu" inert={!open && !wide}>
        <div className="admin-brand">
          <Logo />
          <span className="admin-brand-label">Admin</span>
          {/* Desktop only (theme.css): shrink to the icon rail / expand again */}
          <button
            type="button"
            className="admin-sidebar-toggle"
            onClick={toggle}
            aria-expanded={open}
            aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
            title={open ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {open ? <PanelLeftClose aria-hidden="true" /> : <PanelLeftOpen aria-hidden="true" />}
          </button>
          {/* Phone only (theme.css): close the slide-in sidebar */}
          <button
            ref={closeButtonRef}
            type="button"
            className="admin-sidebar-close"
            onClick={closeOnPhone}
            aria-label="Close menu"
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin sections">
          {SECTIONS.map(({ to, label, icon: Icon, end }) => (
            // NavLink adds "active" to the item for the page we are on.
            // title = the name pops up on hover when only the icon shows (desktop rail).
            <NavLink key={to} to={to} end={end} className="admin-nav-item" onClick={closeOnPhone} title={label}>
              <Icon aria-hidden="true" />
              <span className="admin-nav-label">{label}</span>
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

      {/* Phone: dimmed page behind the open sidebar; tapping it closes the sidebar */}
      {drawer && <div className="admin-backdrop" onClick={closeOnPhone} aria-hidden="true" />}

      {/* While the phone sidebar is open, the page behind can't be reached */}
      <main className="admin-main" inert={drawer}>
        {/* ☰ phone only (theme.css hides it on desktop, where the toggle is inside the sidebar) */}
        <button
          ref={menuButtonRef}
          type="button"
          className="admin-menu-button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="admin-sidebar"
          aria-label="Open menu"
        >
          <Menu aria-hidden="true" />
        </button>
        <Outlet context={{ counts, countsError, refreshCounts }} />
      </main>
    </div>
  );
}
