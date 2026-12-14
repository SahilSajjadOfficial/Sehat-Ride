import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { ArrowLeft, CircleAlert, LoaderCircle, Lock } from 'lucide-react';
import Logo from '../../shared/components/Logo.jsx';
import { getSession, homePathFor, login } from '../../shared/services/api.js';
import CallerBrandPanel from '../signup/CallerBrandPanel.jsx';
import SignupField from '../../shared/components/SignupField.jsx';
import { cleanPhone, formatPhone, toServerPhone } from '../../shared/auth/signupRules.js';
import { validateLoginPassword, validateLoginPhone } from '../../shared/auth/loginRules.js';

// Login page for callers only. Drivers and admins have their own login pages.
// Design: docs/ui/screens/Login.png, placed beside the red brand panel like signup.
// Errors wait until Log in is pressed; a wrong first digit shows at once.
export default function CallerLoginPage() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState(''); // digits only, e.g. "3001234567"
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false); // pressed Log in at least once
  const [wrongLogin, setWrongLogin] = useState(false); // server said 401
  const [networkError, setNetworkError] = useState(false);
  const [serverError, setServerError] = useState(''); // any other server message
  const [busy, setBusy] = useState(false);

  // Already logged in (any role): go to that user's own page.
  const session = getSession();
  if (session) return <Navigate to={homePathFor(session.user.role)} replace />;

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
      await login('caller', { phone: toServerPhone(phone), password });
      navigate(homePathFor('caller'));
    } catch (err) {
      if (err.status === 401) setWrongLogin(true);
      // No status = never reached the server; 500+ = the server failed. Both are temporary: offer Try again.
      else if (!err.status || err.status >= 500) setNetworkError(true);
      else setServerError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="signup-page">
      <CallerBrandPanel />

      <main className="signup-main">
        <nav className="signup-topbar">
          <Link className="signup-back" to="/"><ArrowLeft aria-hidden="true" />Back</Link>
        </nav>

        <div className="signup-content login-content">
          <div className="login-header">
            <span className="login-logo"><Logo /></span>
            <h1 className="login-title">Welcome back</h1>
            <p className="signup-subtitle">Log in to book an ambulance and track it live.</p>
          </div>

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
              labelAction={<span className="login-forgot">Forgot password?</span>}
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
            <button type="submit" className="signup-button" disabled={busy} aria-busy={busy}>
              {busy ? <><LoaderCircle className="signup-spinner" aria-hidden="true" />Logging in…</> : 'Log in'}
            </button>
          </form>

          <p className="login-footer">
            New to Sehat Ride? <Link to="/caller/signup">Create an account</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
