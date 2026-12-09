import { useState } from 'react';
import { Navigate } from 'react-router';
import Button from '../../shared/components/Button.jsx';
import Card from '../../shared/components/Card.jsx';
import LoginForm from '../../shared/auth/LoginForm.jsx';
import { getSession, homePathFor, login, logout } from '../../shared/services/api.js';

// Separate login page for admins only. Not linked from the public pages.
export default function AdminLoginPage() {
  const [session, setSession] = useState(getSession());

  function handleLogout() {
    logout();
    setSession(null);
  }

  // Someone logged in with another role belongs on their own page.
  if (session && session.user.role !== 'admin') {
    return <Navigate to={homePathFor(session.user.role)} replace />;
  }

  // Admin: the admin panel is built in later features.
  if (session) {
    return (
      <main className="page">
        <h1 className="page-title">SehatRide Admin</h1>
        <Card>
          <p>
            You are logged in as <strong>{session.user.fullName}</strong> (admin).
            The admin panel comes in a later feature.
          </p>
          <Button variant="secondary" onClick={handleLogout}>Log out</Button>
        </Card>
      </main>
    );
  }

  return (
    <main className="page">
      <h1 className="page-title">SehatRide Admin — Log in</h1>
      <Card>
        <LoginForm loginFn={(data) => login('admin', data)} onSuccess={setSession} />
      </Card>
    </main>
  );
}
