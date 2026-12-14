import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import BrandPanel from '../../shared/components/BrandPanel.jsx';
import Button from '../../shared/components/Button.jsx';
import Logo from '../../shared/components/Logo.jsx';
import LoginForm from '../../shared/auth/LoginForm.jsx';
import { getSession, homePathFor, logout } from '../../shared/services/api.js';

// Login page for ambulance drivers only.
// Design: docs/ui/screens/Login.png (form), with the driver text from
// docs/ui/screens/Register as a driver.png on the red panel.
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

  return (
    <div className="signup-page">
      <BrandPanel
        tagline="For drivers"
        headline="Drive with Sehat Ride"
        text="Join as a verified ambulance driver and get emergency ride requests near you."
      />

      <main className="signup-main">
        <nav className="signup-topbar">
          <Link className="signup-back" to="/"><ArrowLeft aria-hidden="true" />Back</Link>
        </nav>

        <div className="signup-content login-content">
          <div className="login-header">
            <span className="login-logo"><Logo /></span>
            <h1 className="login-title">{session ? 'You are logged in' : 'Welcome back, driver'}</h1>
            <p className="signup-subtitle">
              {session
                ? // The driver dashboard is built in a later feature.
                  `Logged in as ${session.user.fullName}. Your driver dashboard comes in a later feature.`
                : 'Log in to receive emergency ride requests.'}
            </p>
          </div>

          {session ? (
            <Button variant="secondary" onClick={handleLogout}>Log out</Button>
          ) : (
            <>
              <LoginForm role="driver" onSuccess={setSession} />
              <p className="login-footer">
                New driver? <Link to="/driver/signup">Register as a driver</Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
