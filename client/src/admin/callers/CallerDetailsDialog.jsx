import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { displayPhone, formatDate } from '../dashboard/adminFormat.js';

// Pop-up with one caller's account details, opened from the Callers page (name or "Details").
// A caller only has a name, phone, join date and status, and the list already loaded all of it,
// so nothing is fetched here. Their emergency requests are added once that feature exists.
// No PNG: same white card + theme.css styles as the driver details pop-up.
// caller: the caller to show ({ id, fullName, phone, isBanned, joinedAt }), or null for closed.
export default function CallerDetailsDialog({ caller, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (caller && !dialog.open) dialog.showModal();
    if (!caller && dialog.open) dialog.close();
  }, [caller]);

  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog admin-dialog--wide"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      aria-labelledby="caller-details-title"
    >
      <div className="admin-dialog-top">
        <h2 id="caller-details-title" className="admin-dialog-title">{caller?.fullName ?? 'Caller details'}</h2>
        <button type="button" className="admin-dialog-close" onClick={onClose} aria-label="Close">
          <X aria-hidden="true" />
        </button>
      </div>

      {caller && (
        <>
          <p className="details-status">
            <span className={caller.isBanned ? 'admin-status admin-status--banned' : 'admin-status admin-status--active'}>
              {caller.isBanned ? 'Banned' : 'Active'}
            </span>
            <span className="admin-row-meta">Joined {formatDate(caller.joinedAt)}</span>
          </p>

          <h3 className="details-heading">Caller</h3>
          <dl className="admin-details">
            <div>
              <dt>Phone</dt>
              <dd>{displayPhone(caller.phone)}</dd>
            </div>
            <div>
              <dt>Account no.</dt>
              <dd>{caller.id}</dd>
            </div>
          </dl>
        </>
      )}
    </dialog>
  );
}
