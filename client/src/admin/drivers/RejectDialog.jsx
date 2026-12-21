import { useEffect, useRef, useState } from 'react';
import { Ban } from 'lucide-react';

// The reasons an admin can tick. Same list as server/src/features/drivers/routes.js.
const REASONS = [
  'CNIC photo is unclear or cut off',
  'Driving licence is unreadable or expired',
  'Ambulance photos are missing or unclear',
  'Details do not match the documents',
];

const NOTE_MAX = 300;

// "Reject Imran Ali?" pop-up. Look: the Reject confirmation in
// docs/ui/screens/Admin dashboard — all states.png, plus tick boxes and a note so the driver
// learns what to fix (no PNG for those parts).
// driver: who is being rejected, or null for closed. onConfirm({ reasons, note }).
export default function RejectDialog({ driver, busy = false, onConfirm, onCancel }) {
  const dialogRef = useRef(null);
  const [reasons, setReasons] = useState([]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  // Open/close with driver, and start empty for every new driver.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (driver && !dialog.open) {
      setReasons([]);
      setNote('');
      setError('');
      dialog.showModal();
    }
    if (!driver && dialog.open) dialog.close();
  }, [driver]);

  function toggle(reason) {
    setError('');
    setReasons((list) => (list.includes(reason) ? list.filter((r) => r !== reason) : [...list, reason]));
  }

  function handleConfirm() {
    // Same rule as the server: the driver must always learn what to fix.
    if (reasons.length === 0 && !note.trim()) {
      setError('Pick at least one reason or write a note');
      return;
    }
    onConfirm({ reasons, note: note.trim() });
  }

  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog"
      onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }}
      aria-labelledby="reject-title"
    >
      <span className="admin-dialog-icon" aria-hidden="true"><Ban /></span>
      <h2 id="reject-title" className="admin-dialog-title">Reject {driver?.fullName}?</h2>
      <p className="admin-dialog-text">
        Tell them what to fix. They will see this when they log in and can apply again.
      </p>

      <fieldset className="reject-reasons">
        <legend className="reject-label">Reasons</legend>
        {REASONS.map((reason) => (
          <label key={reason} className="reject-reason">
            <input type="checkbox" checked={reasons.includes(reason)} onChange={() => toggle(reason)} />
            {reason}
          </label>
        ))}
      </fieldset>

      <label className="reject-label" htmlFor="reject-note">Note (optional)</label>
      <textarea
        id="reject-note"
        className="reject-note"
        rows={3}
        maxLength={NOTE_MAX}
        placeholder="e.g. Retake the CNIC photo in daylight"
        value={note}
        onChange={(e) => { setNote(e.target.value); setError(''); }}
      />

      {error && <p className="signup-alert" role="alert">{error}</p>}

      <div className="admin-dialog-actions">
        <button type="button" className="admin-dialog-button" onClick={onCancel} disabled={busy}>Cancel</button>
        <button
          type="button"
          className="admin-dialog-button admin-dialog-button--danger"
          onClick={handleConfirm}
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? 'Please wait…' : 'Reject'}
        </button>
      </div>
    </dialog>
  );
}
