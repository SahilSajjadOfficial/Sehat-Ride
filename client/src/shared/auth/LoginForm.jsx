import { useState } from 'react';
import Button from '../components/Button.jsx';
import PasswordInput from '../components/PasswordInput.jsx';

// The phone + password form used by every login page (caller, driver, admin).
// loginFn: which server call to make, e.g. (data) => login('caller', data).
// onSuccess: what the page does with the new session.
export default function LoginForm({ loginFn, onSuccess }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser reloading the page
    setError('');
    setBusy(true);
    try {
      const session = await loginFn({ phone, password });
      onSuccess(session);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="field">
        <span className="field-label">Phone number</span>
        <input
          className="field-input"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="03001234567"
          maxLength={11}
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>

      <label className="field">
        <span className="field-label">Password</span>
        <PasswordInput
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>

      {error && <p className="message message--error" role="alert">{error}</p>}

      <Button type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</Button>
    </form>
  );
}
