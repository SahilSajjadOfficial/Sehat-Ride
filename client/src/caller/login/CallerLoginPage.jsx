import { Link, Navigate, useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import Logo from '../../shared/components/Logo.jsx';
import LoginForm from '../../shared/auth/LoginForm.jsx';
import { getSession, homePathFor } from '../../shared/services/api.js';
import CallerBrandPanel from '../signup/CallerBrandPanel.jsx';

// Login page for callers only. Drivers and admins have their own login pages.
// Design: docs/ui/screens/Login.png, placed beside the red brand panel like signup.
export default function CallerLoginPage() {
  const navigate = useNavigate();

  // Already logged in (any role): go to that user's own page.
  const session = getSession();
  if (session) return <Navigate to={homePathFor(session.user.role)} replace />;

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

          <LoginForm role="caller" onSuccess={() => navigate(homePathFor('caller'))} />

          <p className="login-footer">
            New to Sehat Ride? <Link to="/caller/signup">Create an account</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
