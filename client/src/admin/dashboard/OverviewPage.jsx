import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { Check } from 'lucide-react';
import { listDrivers } from '../../shared/services/api.js';
import AdminHeader from './AdminHeader.jsx';
import { initial, matchesSearch, timeAgo } from './adminFormat.js';

// How many waiting applications the Overview shows; "View all" opens the full list.
const PREVIEW_COUNT = 5;

// Admin home (/admin). Design: docs/ui/screens/Admin dashboard (interactive).png
// "Flagged callers" from the design is left out until callers can be reported (a later feature).
export default function OverviewPage() {
  const { counts, countsError, refreshCounts } = useOutletContext(); // loaded by AdminLayout
  const [waiting, setWaiting] = useState(null); // null = loading
  const [error, setError] = useState(false);
  const [search, setSearch] = useState('');

  const loadWaiting = useCallback(async () => {
    setError(false);
    try {
      setWaiting(await listDrivers('pending'));
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    loadWaiting();
  }, [loadWaiting]);

  function retry() {
    loadWaiting();
    refreshCounts();
  }

  const shown = (waiting ?? []).filter((driver) => matchesSearch(driver, search)).slice(0, PREVIEW_COUNT);

  return (
    <>
      <AdminHeader
        title="Overview"
        subtitle="A quick read on Sehat Ride right now"
        search={search}
        onSearch={setSearch}
      />

      <section className="admin-stats" aria-label="Live counts">
        <Stat label="Pending approvals" value={counts?.pending} highlight />
        <Stat label="Active drivers" value={counts?.activeDrivers} />
        <Stat label="Active callers" value={counts?.activeCallers} />
      </section>

      <section className="admin-panel">
        <div className="admin-panel-header">
          <h2 className="admin-panel-title">Waiting for approval</h2>
          <Link className="admin-panel-link" to="/admin/driver-approvals">View all</Link>
        </div>

        {(error || countsError) && (
          <div className="signup-alert signup-alert--network" role="alert">
            <p>We could not load the dashboard. Check your internet connection and try again.</p>
            <button type="button" className="signup-retry" onClick={retry}>Try again</button>
          </div>
        )}

        {!error && waiting === null && <p className="admin-muted">Loading…</p>}

        {waiting?.length === 0 && <AllCaughtUp />}

        {waiting?.length > 0 && shown.length === 0 && (
          <p className="admin-muted">No one matches “{search}”.</p>
        )}

        {shown.length > 0 && (
          <ul className="admin-list">
            {shown.map((driver) => (
              <li key={driver.id} className="admin-row">
                <span className="admin-row-avatar" aria-hidden="true">{initial(driver.fullName)}</span>
                <div className="admin-row-text">
                  <p className="admin-row-name">{driver.fullName}</p>
                  <p className="admin-row-meta">{driver.city} · submitted {timeAgo(driver.submittedAt)}</p>
                </div>
                <Link className="admin-button" to="/admin/driver-approvals">Review</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

// One white stat card. value undefined = still loading (shows a dash).
function Stat({ label, value, highlight = false }) {
  return (
    <div className="admin-stat">
      <p className="admin-stat-label">{label}</p>
      <p className={highlight && value > 0 ? 'admin-stat-value admin-stat-value--red' : 'admin-stat-value'}>
        {value ?? '–'}
      </p>
    </div>
  );
}

// Empty state from "Admin dashboard — all states.png" (section 03).
export function AllCaughtUp() {
  return (
    <div className="admin-empty">
      <span className="admin-empty-icon" aria-hidden="true"><Check /></span>
      <p className="admin-empty-title">All caught up</p>
      <p className="admin-muted">No applications waiting for review.</p>
    </div>
  );
}
