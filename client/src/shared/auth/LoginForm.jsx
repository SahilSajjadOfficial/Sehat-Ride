import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CircleAlert, LoaderCircle, Lock } from 'lucide-react';
import SignupField from '../components/SignupField.jsx';
import { login } from '../services/api.js';
import { cleanPhone, formatPhone, toServerPhone } from './signupRules.js';
import { validateLoginPassword, validateLoginPhone } from './loginRules.js';

// The phone + password form used by every login page (caller, driver, admin).
// Design: docs/ui/screens/Login.png — every field and result state.
// Errors wait until Log in is pressed; a wrong first digit shows at once.
//
// role:      which login door to use: 'caller', 'driver' or 'admin'
// onSuccess: what the page does with the new session (go to a page, show "logged in", ...)
// passwordHint: small text right of the Password label (admin: "Reset via super admin")
// dark:      true makes the Log in button black (admin login design)
export default function LoginForm({ role, onSuccess, passwordHint = 'Forgot password?', dark = false }) {
  const navigate = useNavigate();
  const [phone, setPhone] = useState(''); // digits only, e.g. "3001234567"
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false); // pressed Log in at least once
  const [wrongLogin, setWrongLogin] = useState(false); // server said 401
  const [networkError, setNetworkError] = useState(false);
  const [serverError, setServerError] = useState(''); // any other server message
  const [busy, setBusy] = useState(false);

  const phoneError = validateLoginPhone(phone);
  const passwordError = validateLoginPassword(password);
  const errorCount = [phoneError, passwordError].filter(Boolean).length;

  // Phone: green as soon as it is right; red at once for a wrong first digit, otherwise after Log in.
  const wrongStart = phone && phone[0] !== '3';
  const phoneStatus = !phoneError ? 'valid' : submitted || wrongStart ? 'error' : '';
  const passwordStatus = submitted && passwordError ? 'error' : '';

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
    setWrongLogin(false);
    setNetworkError(false);
    setServerError('');
    if (errorCount > 0) return; // the summary above the button says how many fields to fix

    setBusy(true);
    try {
      const session = await login(role, { phone: toServerPhone(phone), password });
      onSuccess(session);
    } catch (err) {
      if (err.status === 401) setWrongLogin(true);
      // Banned by an admin (right password): show the "account suspended" screen instead.
      else if (err.code === 'banned') navigate(`/${role}/banned`);
      // Driver application rejected: show why, so they can fix it and submit again.
      else if (err.code === 'rejected') {
        navigate('/driver/rejected', { state: { reasons: err.details.reasons, note: err.details.note } });
      }
      // No status = never reached the server; 500+ = the server failed. Both are temporary: offer Try again.
      else if (!err.status || err.status >= 500) setNetworkError(true);
      else setServerError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="signup-form login-form" onSubmit={handleSubmit} noValidate>
      <SignupField
        label="Phone number"
        prefix={<><small>PK</small>+92</>}
        name="phone"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="300 1234567"
        value={formatPhone(phone)}
        onChange={(e) => { setPhone(cleanPhone(e.target.value)); setWrongLogin(false); }}
        status={phoneStatus}
        message={
          phoneStatus === 'error' ? phoneError : phoneStatus === 'valid' ? 'Looks good' : 'The number on your account'
        }
      />

      <SignupField
        label="Password"
        // Not clickable yet: password reset is built later.
        labelAction={<span className={dark ? 'login-forgot login-forgot--muted' : 'login-forgot'}>{passwordHint}</span>}
        icon={Lock}
        password
        name="password"
        autoComplete="current-password"
        placeholder="Your password"
        value={password}
        onChange={(e) => { setPassword(e.target.value); setWrongLogin(false); }}
        status={passwordStatus}
        message={passwordStatus === 'error' ? passwordError : ''}
      />

      {/* Results, shown just above the button */}
      {wrongLogin && (
        // One message for both cases, so attackers can't tell which part was wrong.
        <p className="signup-alert" role="alert">
          <CircleAlert aria-hidden="true" />Incorrect phone number or password
        </p>
      )}

      {submitted && errorCount > 0 && (
        <p className="signup-alert" role="alert">
          <CircleAlert aria-hidden="true" />
          {errorCount === 1 ? '1 field needs your attention' : `${errorCount} fields need your attention`}
        </p>
      )}

      {networkError && (
        <div className="signup-alert signup-alert--network" role="alert">
          <p>We could not reach the server. Check your internet connection and try again.</p>
          <button type="submit" className="signup-retry">Try again</button>
        </div>
      )}

      {serverError && <p className="signup-alert" role="alert">{serverError}</p>}

      {/* Never greyed out: pressing it with mistakes shows what is missing. */}
      <button type="submit" className={dark ? 'signup-button signup-button--dark' : 'signup-button'} disabled={busy} aria-busy={busy}>
        {busy ? <><LoaderCircle className="signup-spinner" aria-hidden="true" />Logging in…</> : 'Log in'}
      </button>
    </form>
  );
}
