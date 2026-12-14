import { Phone } from 'lucide-react';
import Logo from './Logo.jsx';

// Red brand panel shown beside the signup, login and result screens.
// Design: docs/ui/screens/Create account.png (left side).
// On phones (under 900px) theme.css hides everything except the logo row,
// so it becomes a short red header strip and the form stays near the top.
//
// tagline:  small capitals line, e.g. "Ambulance on demand"
// headline: the big text
// features: list of { icon, text } shown as rows with an icon tile
export default function BrandPanel({ tagline, headline, features = [] }) {
  return (
    <aside className="signup-brand">
      <RouteLines />

      <div className="signup-brand-logo">
        <Logo />
        <p className="signup-wordmark">
          Sehat <span className="signup-wordmark-pill">Ride</span>
        </p>
      </div>

      <div className="signup-brand-middle">
        <p className="signup-brand-tagline">{tagline}</p>
        <h2 className="signup-brand-headline">{headline}</h2>

        <ul className="signup-features">
          {features.map(({ icon: Icon, text }) => (
            <li key={text}><span className="signup-feature-icon"><Icon aria-hidden="true" /></span>{text}</li>
          ))}
        </ul>
      </div>

      {/* A slogan, not a button (same as the start page). */}
      <p className="signup-brand-slogan">
        <Phone aria-hidden="true" />
        Emergency? Book Us
      </p>
    </aside>
  );
}

// Decorative dotted "route" lines in the lower part of the panel.
function RouteLines() {
  return (
    <svg className="signup-route-lines" viewBox="0 0 480 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M40 720 C 120 740, 200 690, 280 680 S 420 720, 480 750" />
      <path d="M0 990 C 80 960, 160 960, 240 990 S 380 900, 480 860" />
      <circle cx="360" cy="700" r="8" />
      <circle cx="340" cy="955" r="8" />
    </svg>
  );
}
