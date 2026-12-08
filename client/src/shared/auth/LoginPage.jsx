import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoginForm from './LoginForm.jsx';
import { getSession, login, logout } from '../services/api.js';

// Public login page for callers and drivers. Admins use /admin/login.
export default function LoginPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState(getSession());

  function handleSuccess(newSession) {
    if (newSession.user.role === 'caller') navigate('/profile');
    else setSession(newSession);
  }

  function handleLogout() {
    logout();
    setSession(null);
  }

  // Already logged in: send each role to its own place.
  if (session?.user.role === 'caller') return <Navigate to="/profile" replace />;
  if (session?.user.role === 'admin') return <Navigate to="/admin/login" replace />;

  // Drivers: their dashboard is built in a later feature.
  if (session) {
    return (
      <main className="page">
        <h1 className="page-title">SehatRide</h1>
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
      <h1 className="page-title">SehatRide — Log in</h1>
      <Card>
        <LoginForm loginFn={login} onSuccess={handleSuccess} />
      </Card>
      <p className="page-footer">
        New to SehatRide? <Link to="/signup">Create an account</Link>
      </p>
    </main>
  );
}
