import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { ArrowLeft, CircleAlert, LoaderCircle, Lock, User } from 'lucide-react';
import { getSession, homePathFor, register } from '../../shared/services/api.js';
import CallerBrandPanel from './CallerBrandPanel.jsx';
import SignupField from '../../shared/components/SignupField.jsx';
import PasswordStrength from '../../shared/components/PasswordStrength.jsx';
import SignupSuccess from './SignupSuccess.jsx';
import {
  cleanPhone,
  formatPhone,
  phoneStartError,
  toServerPhone,
  validateConfirm,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../../shared/auth/signupRules.js';

const EMPTY = { fullName: '', phone: '', password: '', confirmPassword: '' };

// Caller signup. Designs: docs/ui/screens/Create account.png,
// Create account — all states.png and Success.png.
// Errors wait until you leave a field; "valid" shows straight away.
export default function SignupPage() {
  // Read once when the page opens. (Signing up also logs you in, so checking on every
  // render would jump away before the success screen could show.)
  const [startSession] = useState(getSession);
  const [form, setForm] = useState(EMPTY); // phone is kept as digits only, e.g. "3001234567"
  const [touched, setTouched] = useState({}); // fields the user has left at least once
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [phoneTaken, setPhoneTaken] = useState(false); // server said 409
  const [networkError, setNetworkError] = useState(false);
  const [serverError, setServerError] = useState(''); // any other server message
  const [submitted, setSubmitted] = useState(false); // pressed Create Account at least once
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // Current error for each field ('' = fine).
  const errors = {
    fullName: validateFullName(form.fullName),
    phone: phoneTaken ? 'taken' : validatePhone(form.phone),
    password: validatePassword(form.password),
    confirmPassword: validateConfirm(form.password, form.confirmPassword),
  };
  const errorCount = Object.values(errors).filter(Boolean).length;

  // Confirm is checked live once it is as long as the password.
  const confirmReady = form.confirmPassword && form.confirmPassword.length >= form.password.length;

  // 'valid' as soon as the value is fine, 'error' once the user has left the field.
  function statusOf(field, showNow = false) {
    if (!errors[field]) return 'valid';
    return touched[field] || showNow ? 'error' : '';
  }

  function update(field, value) {
    setForm({ ...form, [field]: value });
    if (field === 'phone') setPhoneTaken(false); // a new number may not be taken
  }

  function leave(field) {
    setTouched({ ...touched, [field]: true });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
    setTouched({ fullName: true, phone: true, password: true, confirmPassword: true });
    setNetworkError(false);
    setServerError('');
    if (errorCount > 0) return; // the summary at the top says how many fields to fix

    setBusy(true);
    try {
      await register({ ...form, phone: toServerPhone(form.phone) });
      setDone(true);
    } catch (err) {
      if (err.status === 409) setPhoneTaken(true);
      // No status = never reached the server; 500+ = the server failed. Both are temporary: offer Try again.
      else if (!err.status || err.status >= 500) setNetworkError(true);
      else setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Already logged in when the page opened: go to that user's own page (same as the start page).
  if (startSession) return <Navigate to={homePathFor(startSession.user.role)} replace />;

  const phoneStatus = statusOf('phone', Boolean(phoneStartError(form.phone)) || phoneTaken);
  const nameStatus = statusOf('fullName');
  const passwordStatus = statusOf('password');
  const confirmStatus = statusOf('confirmPassword', confirmReady);

  return (
    <div className="signup-page">
      <CallerBrandPanel />

      <main className="signup-main">
        {done ? (
          <SignupSuccess />
        ) : (
          <>
            <nav className="signup-topbar">
              <Link className="signup-back" to="/"><ArrowLeft aria-hidden="true" />Back</Link>
              <span>Already have an account? <Link to="/caller/login">Log in</Link></span>
            </nav>

            <div className="signup-content">
              <h1 className="signup-title">Create your account</h1>
              <p className="signup-subtitle">
                It takes less than a minute. We use your number only to send ride updates.
              </p>

              {submitted && errorCount > 0 && (
                <p className="signup-alert" role="alert">
                  <CircleAlert aria-hidden="true" />
                  {errorCount === 1 ? '1 field needs your attention' : `${errorCount} fields need your attention`}
                </p>
              )}

              <form className="signup-form" onSubmit={handleSubmit} noValidate>
                <SignupField
                  label="Full name"
                  icon={User}
                  name="fullName"
                  autoComplete="name"
                  placeholder="e.g. Ayesha Khan"
                  value={form.fullName}
                  onChange={(e) => update('fullName', e.target.value)}
                  onBlur={() => leave('fullName')}
                  status={nameStatus}
                  message={messageFor(nameStatus, errors.fullName, 'Looks good', 'As written on your CNIC')}
                />

                <SignupField
                  label="Phone number"
                  prefix={<><small>PK</small>+92</>}
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="300 1234567"
                  value={formatPhone(form.phone)}
                  onChange={(e) => update('phone', cleanPhone(e.target.value))}
                  onBlur={() => leave('phone')}
                  status={phoneStatus}
                  message={
                    phoneTaken ? (
                      <>This number already has an account. <Link to="/caller/login">Log in instead</Link></>
                    ) : (
                      messageFor(phoneStatus, errors.phone, 'Looks good', "We'll send ride updates to this number")
                    )
                  }
                />

                <SignupField
                  label="Create password"
                  icon={Lock}
                  password
                  name="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => { setPasswordFocused(false); leave('password'); }}
                  status={passwordStatus}
                  message={passwordStatus === 'error' ? errors.password : ''}
                >
                  {/* Rules shown as soon as the field is focused, so nobody has to guess. */}
                  {(passwordFocused || form.password) && <PasswordStrength password={form.password} />}
                </SignupField>

                <SignupField
                  label="Confirm password"
                  icon={Lock}
                  password
                  name="confirmPassword"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={(e) => update('confirmPassword', e.target.value)}
                  onBlur={() => leave('confirmPassword')}
                  status={confirmStatus}
                  message={messageFor(confirmStatus, errors.confirmPassword, 'Passwords match', '')}
                />

                <p className="signup-terms">
                  By creating an account, you agree to our <span>Terms of Service</span> and{' '}
                  <span>Privacy Policy</span>.
                </p>

                {networkError && (
                  <div className="signup-alert signup-alert--network" role="alert">
                    <p>We couldn't create your account. Check your internet connection and try again.</p>
                    <button type="submit" className="signup-retry">Try again</button>
                  </div>
                )}

                {serverError && <p className="signup-alert" role="alert">{serverError}</p>}

                {/* Never greyed out: pressing it with mistakes shows what is missing. */}
                <button type="submit" className="signup-button" disabled={busy} aria-busy={busy}>
                  {busy ? (
                    <><LoaderCircle className="signup-spinner" aria-hidden="true" />Creating account…</>
                  ) : (
                    'Create Account'
                  )}
                </button>
              </form>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

// The line under a field: the error, the "valid" text, or the normal hint.
function messageFor(status, error, validText, hint) {
  if (status === 'error') return error;
  if (status === 'valid') return validText;
  return hint;
}
