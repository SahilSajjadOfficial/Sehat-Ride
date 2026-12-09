import { Link } from 'react-router';
import { ArrowRight, Check, Lock } from 'lucide-react';

// Shown after the account is created. Design: docs/ui/screens/Success.png (right side).
export default function SignupSuccess() {
  return (
    <section className="signup-success" aria-live="polite">
      <div className="signup-success-circle" aria-hidden="true">
        <span className="signup-success-dot"><Check strokeWidth={3} /></span>
      </div>

      <h1 className="signup-success-title">Account created!</h1>
      <p className="signup-subtitle">
        Welcome to Sehat Ride. You're all set to book an ambulance whenever you need one.
      </p>

      <div className="signup-success-card">
        <span className="signup-success-card-icon"><Lock aria-hidden="true" /></span>
        <div>
          <strong>Logging in next time</strong>
          <p>Use your phone number and the password you just created.</p>
        </div>
      </div>

      <Link className="signup-button" to="/caller/dashboard">
        Go to my dashboard <ArrowRight aria-hidden="true" />
      </Link>
    </section>
  );
}
