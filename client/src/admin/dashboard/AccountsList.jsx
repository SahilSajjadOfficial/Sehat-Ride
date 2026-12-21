import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router';
import AdminHeader from './AdminHeader.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import Toast from './Toast.jsx';
import { initial, matchesSearch } from './adminFormat.js';

// The Drivers page and the Callers page: same list, same Ban / Reinstate, different data.
// Design: docs/ui/screens/Admin dashboard — all states.png (sections 04, 05 and 06).
// Ban asks first (it signs the person out); Reinstate happens at once.
//
// load():         fetches the people
// ban(id), reinstate(id): server calls
// isBanned(p):    true if this person is banned/suspended
// meta(p):        grey line under the name
// bannedLabel:    'Suspended' (drivers) or 'Banned' (callers)
// emptyText:      shown when the list is empty
// onOpen(p):      optional; makes the name clickable and adds a "Details" button (opens a pop-up)
export default function AccountsList({
  title, subtitle, load, ban, reinstate, isBanned, meta, bannedLabel, emptyText, onOpen,
}) {
  const { refreshCounts } = useOutletContext();
  const [people, setPeople] = useState(null); // null = loading
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [banning, setBanning] = useState(null); // person in the Ban pop-up
  const [toast, setToast] = useState('');
  const closeToast = useCallback(() => setToast(''), []);

  const reload = useCallback(async () => {
    setLoadError(false);
    try {
      setPeople(await load());
    } catch {
      setLoadError(true);
    }
  }, [load]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Runs ban or reinstate, then reloads the list (new badge) and the counts, and shows the toast.
  async function act(person, action, message) {
    setBusyId(person.id);
    setActionError('');
    try {
      await action(person.id);
      await reload();
      refreshCounts();
      setToast(message);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
      setBanning(null);
    }
  }

  const shown = (people ?? []).filter((person) => matchesSearch(person, search));

  return (
    <>
      <AdminHeader title={title} subtitle={subtitle} search={search} onSearch={setSearch} />

      <section className="admin-panel">
        {loadError && (
          <div className="signup-alert signup-alert--network" role="alert">
            <p>We could not load this list. Check your internet connection and try again.</p>
            <button type="button" className="signup-retry" onClick={reload}>Try again</button>
          </div>
        )}
        {actionError && <p className="signup-alert" role="alert">{actionError}</p>}

        {!loadError && people === null && <p className="admin-muted">Loading…</p>}
        {people?.length === 0 && <p className="admin-muted">{emptyText}</p>}
        {people?.length > 0 && shown.length === 0 && <p className="admin-muted">No one matches “{search}”.</p>}

        {shown.length > 0 && (
          <ul className="admin-list">
            {shown.map((person) => {
              const banned = isBanned(person);
              return (
                <li key={person.id} className="admin-row admin-row--wrap">
                  <span className="admin-row-avatar" aria-hidden="true">{initial(person.fullName)}</span>
                  <div className="admin-row-text">
                    <p className="admin-row-name">
                      {onOpen ? (
                        <button type="button" className="admin-name-button" onClick={() => onOpen(person)}>
                          {person.fullName}
                        </button>
                      ) : person.fullName}
                    </p>
                    <p className="admin-row-meta">{meta(person)}</p>
                  </div>
                  <div className="admin-row-actions">
                    <span className={banned ? 'admin-status admin-status--banned' : 'admin-status admin-status--active'}>
                      {banned ? bannedLabel : 'Active'}
                    </span>
                    {onOpen && (
                      <button type="button" className="admin-button" onClick={() => onOpen(person)}>Details</button>
                    )}
                    {banned ? (
                      <button
                        type="button"
                        className="admin-button"
                        onClick={() => act(person, reinstate, `${person.fullName} reinstated`)}
                        disabled={busyId === person.id}
                        aria-busy={busyId === person.id}
                      >
                        Reinstate
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="admin-button admin-button--danger"
                        onClick={() => setBanning(person)}
                        disabled={busyId === person.id}
                      >
                        Ban
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(banning)}
        title={`Ban ${banning?.fullName}?`}
        text="They will be signed out and blocked from using Sehat Ride. You can reinstate them later."
        confirmLabel="Ban"
        busy={Boolean(banning) && busyId === banning.id}
        onConfirm={() => act(banning, ban, `${banning.fullName} banned`)}
        onCancel={() => setBanning(null)}
      />
      <Toast message={toast} onClose={closeToast} />
    </>
  );
}
