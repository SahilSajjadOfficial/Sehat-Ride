import { useNavigate } from 'react-router';
import { Ban, MessageSquare } from 'lucide-react';
import { logout } from '../services/api.js';

// Right side of the "account suspended" screens (caller and driver).
// Designs: docs/ui/screens/Caller banned.png and Driver banned.png
// role: 'caller' or 'driver' (where Log out goes). title, text: what the screen says.
export default function BannedMessage({ role, title, text }) {
  const navigate = useNavigate();
  const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL; // from client/.env

  // The session is already cleared when the ban is found; this makes sure and goes to the login page.
  function handleLogout() {
    logout();
    navigate(`/${role}/login`, { replace: true });
  }

  return (
    <main className="signup-main">
      <div className="signup-content login-content">
        <span className="banned-icon" aria-hidden="true"><Ban /></span>
        <h1 className="banned-title">{title}</h1>
        <p className="signup-subtitle">{text}</p>

        <div className="banned-box">
          <span className="banned-box-icon" aria-hidden="true"><MessageSquare /></span>
          <div>
            <p className="banned-box-title">Think this is a mistake?</p>
            <p className="banned-box-text">Contact our team and we'll review your account.</p>
          </div>
        </div>

        {/* Opens the user's email app with the subject filled in. */}
        <a
          className="signup-button signup-button--dark"
          href={`mailto:${supportEmail}?subject=${encodeURIComponent('Suspended account review')}`}
        >
          Contact support
        </a>
        <button type="button" className="banned-logout" onClick={handleLogout}>Log out</button>
      </div>
    </main>
  );
}
