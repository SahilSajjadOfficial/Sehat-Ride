import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import Button from '../../shared/components/Button.jsx';
import Card from '../../shared/components/Card.jsx';
import LoginForm from '../../shared/auth/LoginForm.jsx';
import { getSession, homePathFor, login, logout } from '../../shared/services/api.js';

// Login page for ambulance drivers only.
export default function DriverLoginPage() {
  const [session, setSession] = useState(getSession());

  function handleLogout() {
    logout();
    setSession(null);
  }

  // Someone logged in with another role belongs on their own page.
  if (session && session.user.role !== 'driver') {
    return <Navigate to={homePathFor(session.user.role)} replace />;
  }

  // Driver: the driver dashboard is built in a later feature.
  if (session) {
    return (
      <main className="page">
        <h1 className="page-title">SehatRide Driver</h1>
        <Card>
          <p>
            You are logged in as <strong>{session.user.fullName}</strong> (driver).
            Your dashboard comes in a later feature.
          </p>
          <Button variant="secondary" onClick={handleLogout}>Log out</Button>
        </Card>
      </main>
    );
  }

  return (
    <main className="page">
      <h1 className="page-title">Ambulance driver — Log in</h1>
      <Card>
        <LoginForm loginFn={(data) => login('driver', data)} onSuccess={setSession} />
      </Card>
      <p className="page-footer">
        <Link to="/">Back to start</Link>
      </p>
    </main>
  );
}
