import { useEffect } from 'react';
import { Check, X } from 'lucide-react';

const SHOW_FOR_MS = 4000; // hides itself after 4 seconds

// Black "Imran Ali approved as a driver" bar at the bottom of the page.
// Design: docs/ui/screens/Admin dashboard — all states.png (section 06, Success toast).
// message: the text, or '' for no toast. onClose: clears the message.
export default function Toast({ message, onClose }) {
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(onClose, SHOW_FOR_MS);
    return () => clearTimeout(timer); // a new message restarts the 4 seconds
  }, [message, onClose]);

  if (!message) return null;

  return (
    <div className="admin-toast" role="status">
      <Check className="admin-toast-tick" aria-hidden="true" />
      <span>{message}</span>
      <button type="button" className="admin-toast-close" onClick={onClose} aria-label="Close">
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
