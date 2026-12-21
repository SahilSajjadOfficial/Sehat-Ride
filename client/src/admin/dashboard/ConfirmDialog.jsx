import { useEffect, useRef } from 'react';
import { Ban } from 'lucide-react';

// "Ban Asif Mehmood?" / "Reject Imran Ali?" pop-up, shown before anything that can't be undone easily.
// Design: docs/ui/screens/Admin dashboard — all states.png (section 06).
// Uses the browser's own <dialog>: it dims the page, keeps keyboard focus inside, and Esc closes it.
//
// open:         show or hide
// title, text:  the question and the explanation under it
// confirmLabel: the red button, e.g. "Ban" or "Reject"
// busy:         true while the server is working (buttons locked)
export default function ConfirmDialog({ open, title, text, confirmLabel, busy = false, onConfirm, onCancel }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // onCancel = the Esc key; preventDefault so React state stays the one that decides.
    <dialog
      ref={dialogRef}
      className="admin-dialog"
      onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }}
      aria-labelledby="confirm-title"
    >
      <span className="admin-dialog-icon" aria-hidden="true"><Ban /></span>
      <h2 id="confirm-title" className="admin-dialog-title">{title}</h2>
      <p className="admin-dialog-text">{text}</p>
      <div className="admin-dialog-actions">
        <button type="button" className="admin-dialog-button" onClick={onCancel} disabled={busy}>Cancel</button>
        <button
          type="button"
          className="admin-dialog-button admin-dialog-button--danger"
          onClick={onConfirm}
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? 'Please wait…' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
