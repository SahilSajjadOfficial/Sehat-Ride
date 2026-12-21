import { Link } from 'react-router';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import DriverResultPanel from './DriverResultPanel.jsx';

// Shown once an admin has approved the driver. Design: docs/ui/screens/Driver approved.png
// The green circle reuses the caller "Account created!" style (same look in both designs).
// The driver dashboard is a later feature, so the button goes to the driver login page for now.
export default function DriverApproved() {
  return (
    <div className="signup-page">
      <DriverResultPanel
        headline="Welcome aboard"
        text="You are now part of the Sehat Ride network, helping people reach care when minutes matter."
      />

      <main className="signup-main">
        <section className="signup-success" aria-live="polite">
          <div className="signup-success-circle" aria-hidden="true">
            <span className="signup-success-dot"><Check strokeWidth={3} /></span>
          </div>

          <p className="driver-verified"><ShieldCheck aria-hidden="true" />Verified driver</p>

          <h1 className="signup-success-title">You're approved!</h1>
          <p className="signup-subtitle">
            Your documents are verified and your ambulance is listed. You can now receive emergency
            ride requests near you.
          </p>

          <Link className="signup-button" to="/driver/login">
            Go to driver dashboard <ArrowRight aria-hidden="true" />
          </Link>
        </section>
      </main>
    </div>
  );
}
