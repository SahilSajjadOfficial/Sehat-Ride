import { Link } from 'react-router';
import { Check, Clock } from 'lucide-react';
import DriverResultPanel from './DriverResultPanel.jsx';

// The three steps of a driver application. state = done | current | waiting.
const STEPS = [
  { title: 'Submitted', text: 'We received your application', state: 'done' },
  { title: 'Under review', text: 'Usually 1 to 2 days', state: 'current' },
  { title: 'Approved', text: 'You can then go online and get ride requests', state: 'waiting' },
];

// Shown after a driver submits the registration form.
// Design: docs/ui/screens/Driver application submitted.png
// Not "logged in": the account waits until an admin approves the documents.
export default function ApplicationSubmitted() {
  return (
    <div className="signup-page">
      <DriverResultPanel
        headline="Application received"
        text="We check every driver before they go live, so patients always ride with someone they can trust."
      />

      <main className="signup-main">
        <section className="driver-result" aria-live="polite">
          <span className="driver-result-icon" aria-hidden="true"><Clock /></span>

          <h1 className="signup-success-title">Application submitted</h1>
          <p className="signup-subtitle">
            Thanks! We have your details and documents. Our team is verifying them now.
          </p>

          <ol className="driver-steps">
            {STEPS.map(({ title, text, state }) => (
              <li key={title} className={`driver-step driver-step--${state}`}>
                <span className="driver-step-dot" aria-hidden="true">
                  {state === 'done' && <Check strokeWidth={3} />}
                </span>
                <div>
                  <strong>{title}</strong>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>

          <Link className="signup-button" to="/driver/login">Log in to check status</Link>
          <p className="login-footer"><Link to="/">Back to home</Link></p>
        </section>
      </main>
    </div>
  );
}
