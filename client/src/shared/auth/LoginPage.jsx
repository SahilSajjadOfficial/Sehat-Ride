import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import { getSession, login, logout } from '../services/api.js';

// One login page for every role; after login it sends each role to its own place.
export default function LoginPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState(getSession());
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser reloading the page
    setError('');
    setBusy(true);
    try {
      const newSession = await login({ phone, password });
      if (newSession.user.role === 'caller') navigate('/profile');
      else setSession(newSession);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    logout();
    setSession(null);
  }

  // A caller who is already logged in does not need this page.
  if (session?.user.role === 'caller') return <Navigate to="/profile" replace />;

  // Drivers and admins: their dashboards are built in later features.
  if (session) {
    return (
      <main className="page">
        <h1 className="page-title">SehatRide</h1>
        <Card>
          <p>
            You are logged in as <strong>{session.user.fullName}</strong> ({session.user.role}).
            Your dashboard comes in a later feature.
          </p>
          <Button variant="secondary" onClick={handleLogout}>Log out</Button>
        </Card>
      </main>
    );
  }

  return (
    <main className="page">
      <h1 className="page-title">SehatRide — Log in</h1>
      <Card>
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
            <input
              className="field-input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && <p className="message message--error" role="alert">{error}</p>}

          <Button type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</Button>
        </form>
      </Card>
      <p className="page-footer">
        New to SehatRide? <Link to="/signup">Create an account</Link>
      </p>
    </main>
  );
}
