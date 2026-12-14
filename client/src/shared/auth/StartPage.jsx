import { Link, Navigate } from 'react-router';
import {
  ArrowRight,
  ChevronRight,
  MapPin,
  Phone,
  ShieldCheck,
  SteeringWheel,
  Zap,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { getSession, homePathFor } from '../services/api.js';

// First page a visitor sees. Design: docs/ui/screens/signup.png
// (Admins use /admin/login, which is not shown here.)
export default function StartPage() {
  const session = getSession();

  // Already logged in: go straight to that user's own page.
  if (session) return <Navigate to={homePathFor(session.user.role)} replace />;

  return (
    <main className="start-page">
      {/* ---------- Red top part ---------- */}
      <header className="start-hero">
        <RouteLines />

        {/* A slogan, not a button. */}
        <p className="start-slogan">
          <Phone aria-hidden="true" />
          Emergency? Book Us
        </p>

        <Logo />

        <p className="start-wordmark">
          Sehat <span className="start-wordmark-pill">Ride</span>
        </p>
        <p className="start-tagline">Ambulance on demand</p>

        <ul className="start-chips">
          <li className="start-chip"><MapPin aria-hidden="true" />Live tracking</li>
          <li className="start-chip"><ShieldCheck aria-hidden="true" />Verified</li>
          <li className="start-chip"><Zap aria-hidden="true" />Fast pickup</li>
        </ul>
      </header>

      {/* ---------- White bottom sheet ---------- */}
      <section className="start-sheet">
        <div className="start-sheet-handle" aria-hidden="true" />

        {/* Keeps the content a readable width on tablets and desktops. */}
        <div className="start-sheet-content">
          <h1 className="start-title">Need an ambulance?</h1>
          <p className="start-subtitle">
            Create an account to book an ambulance and follow it live to your door.
          </p>

          <Link className="start-signup" to="/caller/signup">
            Sign up <ArrowRight aria-hidden="true" />
          </Link>

          <p className="start-login">
            Already have an account? <Link to="/caller/login">Log in</Link>
          </p>

          <div className="start-divider"><span>OR</span></div>

          {/* Driver card: the whole card is one link to driver registration. */}
          <Link className="start-driver-card" to="/driver/signup">
            <span className="start-driver-icon"><SteeringWheel aria-hidden="true" /></span>
            <span className="start-driver-text">
              <span className="start-driver-label">For drivers</span>
              <span className="start-driver-title">Register as an ambulance driver</span>
            </span>
            <ChevronRight className="start-driver-chevron" aria-hidden="true" />
          </Link>

          {/* Returning drivers: the only way to their login page from here. */}
          <p className="start-login">
            Already a driver? <Link to="/driver/login">Log in</Link>
          </p>
        </div>
      </section>
    </main>
  );
}

// Decorative dotted "route" lines and dots behind the logo.
function RouteLines() {
  return (
    <svg className="start-route-lines" viewBox="0 0 390 376" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M0 128 C 60 136, 110 92, 170 96 S 260 140, 300 126 S 370 96, 390 116" />
      <path d="M0 286 C 40 276, 90 262, 140 290 S 230 300, 260 280" />
      <path d="M300 224 C 330 220, 360 222, 390 232" />
      <circle cx="340" cy="112" r="6" />
      <circle cx="200" cy="279" r="7" />
    </svg>
  );
}
