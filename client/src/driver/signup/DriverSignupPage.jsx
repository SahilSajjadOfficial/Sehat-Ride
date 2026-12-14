import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import BrandPanel from '../../shared/components/BrandPanel.jsx';

// Driver registration. For now only says the form is coming;
// Feature 3 replaces this with the form from docs/ui/screens/Register as a driver.png.
export default function DriverSignupPage() {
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
          <h1 className="login-title">Register as an ambulance driver</h1>
          <p className="signup-subtitle">Driver registration opens soon.</p>
          <p className="login-footer">
            Already a driver? <Link to="/driver/login">Log in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
