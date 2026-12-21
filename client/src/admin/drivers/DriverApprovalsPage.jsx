import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router';
import { approveDriver, listDrivers, rejectDriver } from '../../shared/services/api.js';
import AdminHeader from '../dashboard/AdminHeader.jsx';
import Toast from '../dashboard/Toast.jsx';
import { AllCaughtUp } from '../dashboard/OverviewPage.jsx';
import { initial, matchesSearch, timeAgo } from '../dashboard/adminFormat.js';
import DriverDetailsDialog from './DriverDetailsDialog.jsx';
import RejectDialog from './RejectDialog.jsx';

// /admin/driver-approvals: every pending application with Documents / Reject / Approve (FR-5.1).
// Design: docs/ui/screens/Admin dashboard — all states.png (section 03 + 06).
// Approve happens at once (easy to undo with Ban); Reject asks for the reasons the driver will see.
export default function DriverApprovalsPage() {
  const { refreshCounts } = useOutletContext();
  const [drivers, setDrivers] = useState(null); // null = loading
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null); // the driver whose button is working
  const [rejecting, setRejecting] = useState(null); // driver in the Reject pop-up
  const [documentsId, setDocumentsId] = useState(null); // driver in the Documents pop-up
  const [toast, setToast] = useState('');
  const closeToast = useCallback(() => setToast(''), []);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      setDrivers(await listDrivers('pending'));
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Runs approve or reject (the server call is passed in), then removes the row,
  // updates the counts and shows the toast.
  async function act(driver, serverCall, message) {
    setBusyId(driver.id);
    setActionError('');
    try {
      await serverCall();
      setDrivers((list) => list.filter((d) => d.id !== driver.id));
      refreshCounts();
      setToast(message);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
      setRejecting(null);
    }
  }

  const shown = (drivers ?? []).filter((driver) => matchesSearch(driver, search));

  return (
    <>
      <AdminHeader
        title="Driver approvals"
        subtitle="Check each applicant's documents, then approve or reject"
        search={search}
        onSearch={setSearch}
      />

      <section className="admin-panel">
        {loadError && (
          <div className="signup-alert signup-alert--network" role="alert">
            <p>We could not load the applications. Check your internet connection and try again.</p>
            <button type="button" className="signup-retry" onClick={load}>Try again</button>
          </div>
        )}
        {actionError && <p className="signup-alert" role="alert">{actionError}</p>}

        {!loadError && drivers === null && <p className="admin-muted">Loading…</p>}
        {drivers?.length === 0 && <AllCaughtUp />}
        {drivers?.length > 0 && shown.length === 0 && <p className="admin-muted">No one matches “{search}”.</p>}

        {shown.length > 0 && (
          <ul className="admin-list">
            {shown.map((driver) => (
              <li key={driver.id} className="admin-row admin-row--wrap">
                <span className="admin-row-avatar" aria-hidden="true">{initial(driver.fullName)}</span>
                <div className="admin-row-text">
                  <p className="admin-row-name">
                    {driver.fullName}
                    <span className={`admin-level admin-level--${driver.level.toLowerCase()}`}>{driver.level}</span>
                  </p>
                  <p className="admin-row-meta">{driver.city} · submitted {timeAgo(driver.submittedAt)}</p>
                </div>
                <div className="admin-row-actions">
                  <button type="button" className="admin-button" onClick={() => setDocumentsId(driver.id)}>
                    Documents
                  </button>
                  <button
                    type="button"
                    className="admin-button admin-button--danger"
                    onClick={() => setRejecting(driver)}
                    disabled={busyId === driver.id}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    className="admin-button admin-button--approve"
                    onClick={() => act(driver, () => approveDriver(driver.id), `${driver.fullName} approved as a driver`)}
                    disabled={busyId === driver.id}
                    aria-busy={busyId === driver.id}
                  >
                    Approve
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <RejectDialog
        driver={rejecting}
        busy={Boolean(rejecting) && busyId === rejecting.id}
        onConfirm={(why) => act(rejecting, () => rejectDriver(rejecting.id, why), `${rejecting.fullName}'s application rejected`)}
        onCancel={() => setRejecting(null)}
      />

      <DriverDetailsDialog driverId={documentsId} onClose={() => setDocumentsId(null)} />
      <Toast message={toast} onClose={closeToast} />
    </>
  );
}
