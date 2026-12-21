import { Link, useLocation } from 'react-router';
import { CircleAlert, X } from 'lucide-react';
import DriverResultPanel from './DriverResultPanel.jsx';

// Shown when a rejected driver logs in: why the admin rejected the application, and a way to fix it.
// No PNG: same layout as docs/ui/screens/Driver application submitted.png.
// The reasons come from the login answer (LoginForm passes them in the page state), so after a
// page refresh they are gone and the driver is asked to log in again.
export default function ApplicationRejected() {
  const { state } = useLocation();
  const reasons = state?.reasons ?? [];
  const note = state?.note ?? '';
  const hasReasons = reasons.length > 0 || note;

  return (
    <div className="signup-page">
      <DriverResultPanel
        headline="Almost there"
        text="Fix the items below and send your application again. Our team will review it as soon as it comes in."
      />

      <main className="signup-main">
        <section className="driver-result" aria-live="polite">
          <span className="driver-result-icon driver-result-icon--rejected" aria-hidden="true"><X /></span>

          <h1 className="signup-success-title">Your application needs changes</h1>
          <p className="signup-subtitle">An admin checked your application and found something to fix.</p>

          {hasReasons ? (
            <div className="rejected-box">
              <p className="rejected-box-title">What to fix</p>
              {reasons.length > 0 && (
                <ul className="rejected-list">
                  {reasons.map((reason) => (
                    <li key={reason}><CircleAlert aria-hidden="true" />{reason}</li>
                  ))}
                </ul>
              )}
              {note && <p className="rejected-note">“{note}”</p>}
            </div>
          ) : (
            <p className="signup-subtitle">
              <Link to="/driver/login">Log in</Link> to see what needs fixing.
            </p>
          )}

          <Link className="signup-button" to="/driver/signup">Fix and resubmit</Link>
          <p className="login-footer">Use the same phone number and password as before.</p>
        </section>
      </main>
    </div>
  );
}
