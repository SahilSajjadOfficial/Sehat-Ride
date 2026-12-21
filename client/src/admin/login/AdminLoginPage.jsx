import { Navigate, useNavigate } from 'react-router';
import { ShieldCheck } from 'lucide-react';
import BrandPanel from '../../shared/components/BrandPanel.jsx';
import LoginForm from '../../shared/auth/LoginForm.jsx';
import { getSession, homePathFor } from '../../shared/services/api.js';

// Separate login page for admins only. Not linked from the public pages.
// Design: docs/ui/screens/Admin login.png (black panel, black Log in button).
export default function AdminLoginPage() {
  const navigate = useNavigate();
  const session = getSession();

  // Already logged in → straight to their own home (an admin goes to /admin).
  if (session) return <Navigate to={homePathFor(session.user.role)} replace />;

  return (
    <div className="signup-page">
      <BrandPanel
        dark
        tagline="Admin console"
        headline="Keep Sehat Ride safe"
        text="Approve drivers, watch activity and remove bad actors."
        footer={
          <p className="driver-brand-footer">
            Authorised staff only. Admin accounts are created in the database, not here.
          </p>
        }
      />

      <main className="signup-main">
        <div className="signup-content login-content">
          <div className="admin-login-header">
            <span className="admin-login-icon" aria-hidden="true"><ShieldCheck /></span>
            <h1 className="login-title">Admin login</h1>
            <p className="signup-subtitle">Sign in with your admin credentials.</p>
          </div>

          <LoginForm
            role="admin"
            dark
            // Not a link: an admin's password is reset by running scripts/createAdmin.js.
            passwordHint="Reset via super admin"
            onSuccess={() => navigate('/admin', { replace: true })}
          />

          <p className="login-footer">
            There is no admin sign-up. Accounts are provisioned directly in the database.
          </p>
        </div>
      </main>
    </div>
  );
}
