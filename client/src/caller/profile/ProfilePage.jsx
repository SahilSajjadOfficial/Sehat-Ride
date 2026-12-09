import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import Button from '../../shared/components/Button.jsx';
import Card from '../../shared/components/Card.jsx';
import PasswordInput from '../../shared/components/PasswordInput.jsx';
import { changePassword, getProfile, logout, updateProfile } from '../../shared/services/api.js';

// Caller profile: view/edit name and phone, change password, log out (FR-1.1).
export default function ProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loadError, setLoadError] = useState('');

  // If the server says our session is no longer valid, go back to login.
  function handleError(err, setError) {
    if (err.status === 401) navigate('/caller/login', { replace: true });
    else setError(err.message);
  }

  // Load the profile once when the page opens.
  useEffect(() => {
    let ignore = false; // stops a late answer updating a page we already left
    getProfile()
      .then((data) => !ignore && setProfile(data))
      .catch((err) => !ignore && handleError(err, setLoadError));
    return () => {
      ignore = true;
    };
  }, []);

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <main className="page">
      <h1 className="page-title">My profile</h1>

      {loadError && <p className="message message--error" role="alert">{loadError}</p>}
      {!profile && !loadError && <p>Loading…</p>}

      {profile && (
        <>
          <DetailsForm profile={profile} onSaved={setProfile} onError={handleError} />
          <PasswordForm onError={handleError} />
        </>
      )}

      <Button variant="secondary" onClick={handleLogout}>Log out</Button>
    </main>
  );
}

// Edit full name and phone.
function DetailsForm({ profile, onSaved, onError }) {
  const [form, setForm] = useState({ fullName: profile.fullName, phone: profile.phone });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setSuccess('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      onSaved(await updateProfile(form));
      setSuccess('Your details are saved');
    } catch (err) {
      onError(err, setError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="My details">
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
            maxLength={11}
            required
            value={form.phone}
            onChange={handleChange}
          />
          <span className="field-hint">You log in with this number</span>
        </label>

        {error && <p className="message message--error" role="alert">{error}</p>}
        {success && <p className="message message--success" role="status">{success}</p>}

        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save details'}</Button>
      </form>
    </Card>
  );
}

// Change password: needs the current one first.
function PasswordForm({ onError }) {
  const empty = { currentPassword: '', newPassword: '', confirmNewPassword: '' };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setSuccess('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (form.newPassword !== form.confirmNewPassword) {
      setError('The two new passwords do not match');
      return;
    }

    setBusy(true);
    try {
      await changePassword(form);
      setForm(empty);
      setSuccess('Your password is changed');
    } catch (err) {
      onError(err, setError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Change password">
      <form className="form" onSubmit={handleSubmit}>
        <label className="field">
          <span className="field-label">Current password</span>
          <PasswordInput
            name="currentPassword"
            autoComplete="current-password"
            required
            value={form.currentPassword}
            onChange={handleChange}
          />
        </label>

        <label className="field">
          <span className="field-label">New password</span>
          <PasswordInput
            name="newPassword"
            autoComplete="new-password"
            required
            value={form.newPassword}
            onChange={handleChange}
          />
          <span className="field-hint">
            At least 8 characters, with a capital letter, a small letter, a number and a symbol
          </span>
        </label>

        <label className="field">
          <span className="field-label">Confirm new password</span>
          <PasswordInput
            name="confirmNewPassword"
            autoComplete="new-password"
            required
            value={form.confirmNewPassword}
            onChange={handleChange}
          />
        </label>

        {error && <p className="message message--error" role="alert">{error}</p>}
        {success && <p className="message message--success" role="status">{success}</p>}

        <Button type="submit" disabled={busy}>{busy ? 'Changing…' : 'Change password'}</Button>
      </form>
    </Card>
  );
}
