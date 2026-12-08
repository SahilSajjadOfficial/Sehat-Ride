import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Button from '../../shared/components/Button.jsx';
import Card from '../../shared/components/Card.jsx';
import PasswordInput from '../../shared/components/PasswordInput.jsx';
import { register } from '../../shared/services/api.js';

// Caller signup. The server always creates a 'caller' account and logs them in.
export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', phone: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // One change handler for all inputs: uses the input's name to pick the field.
  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    // Only this check is done here; the server checks everything else.
    if (form.password !== form.confirmPassword) {
      setError('The two passwords do not match');
      return;
    }

    setBusy(true);
    try {
      await register(form);
      navigate('/profile');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <h1 className="page-title">Create your account</h1>
      <Card>
        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Full name</span>
            <input
              className="field-input"
              name="fullName"
              autoComplete="name"
              required
              value={form.fullName}
              onChange={handleChange}
            />
          </label>

          <label className="field">
            <span className="field-label">Phone number</span>
            <input
              className="field-input"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="03001234567"
              maxLength={11}
              required
              value={form.phone}
              onChange={handleChange}
            />
            <span className="field-hint">11 digits, starting with 03</span>
          </label>

          <label className="field">
            <span className="field-label">Password</span>
            <PasswordInput
              name="password"
              autoComplete="new-password"
              required
              value={form.password}
              onChange={handleChange}
            />
            <span className="field-hint">
              At least 8 characters, with a capital letter, a small letter, a number and a symbol
            </span>
          </label>

          <label className="field">
            <span className="field-label">Confirm password</span>
            <PasswordInput
              name="confirmPassword"
              autoComplete="new-password"
              required
              value={form.confirmPassword}
              onChange={handleChange}
            />
          </label>

          {error && <p className="message message--error" role="alert">{error}</p>}

          <Button type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</Button>
        </form>
      </Card>
      <p className="page-footer">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </main>
  );
}
