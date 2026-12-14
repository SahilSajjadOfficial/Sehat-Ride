import { Circle, CircleCheck } from 'lucide-react';
import { passwordChecks, passwordStrength } from '../auth/signupRules.js';

// How many of the 4 bars are coloured for each strength.
const FILLED_BARS = { '': 0, Weak: 1, Fair: 2, Good: 3, Strong: 4 };

const RULES = [
  { key: 'length', text: 'At least 8 characters' },
  { key: 'cases', text: 'Upper & lowercase letters' },
  { key: 'number', text: 'At least one number' },
  { key: 'symbol', text: 'At least one symbol' },
];

// 4-bar meter, "Strength: X" label and the 4-rule checklist under the password field.
// Design: docs/ui/screens/Create account — all states.png, section 03.
export default function PasswordStrength({ password }) {
  const strength = passwordStrength(password);
  const checks = passwordChecks(password);
  const level = strength.toLowerCase(); // used in class names, e.g. signup-strength--weak

  return (
    <div className={`signup-strength ${level ? `signup-strength--${level}` : ''}`}>
      <div className="signup-strength-row">
        <div className="signup-strength-bars" aria-hidden="true">
          {[1, 2, 3, 4].map((bar) => (
            <span key={bar} className={bar <= FILLED_BARS[strength] ? 'is-filled' : ''} />
          ))}
        </div>
        {/* aria-live: screen readers announce the new strength as the user types */}
        <span className="signup-strength-label" aria-live="polite">
          {strength ? `Strength: ${strength}` : 'Strength'}
        </span>
      </div>

      <ul className="signup-checklist">
        {RULES.map(({ key, text }) => (
          <li key={key} className={checks[key] ? 'is-met' : ''}>
            {checks[key] ? <CircleCheck aria-hidden="true" /> : <Circle aria-hidden="true" />}
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
