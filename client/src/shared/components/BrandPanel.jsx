import Logo from './Logo.jsx';

// Red brand panel shown beside the signup, login and result screens.
// Designs: docs/ui/screens/Create account.png and the driver screens (left side).
// On phones (under 900px) theme.css hides everything except the logo row,
// so it becomes a short red header strip and the form stays near the top.
//
// tagline:  optional small capitals line, e.g. "Ambulance on demand"
// headline: the big text
// text:     optional paragraph under the headline
// features: optional list of { icon, text } shown as rows with an icon tile
// children: optional extra content under the text (e.g. the driver's "Keep these ready" box)
// footer:   optional content at the bottom of the panel
// top:      true puts the text right under the logo instead of in the middle
// dark:     true makes the panel black (admin login, driver banned) and the tagline a grey chip
export default function BrandPanel({ tagline, headline, text, features = [], children, footer, top = false, dark = false }) {
  const className = ['signup-brand', top && 'signup-brand--top', dark && 'signup-brand--dark'].filter(Boolean).join(' ');
  return (
    <aside className={className}>
      <RouteLines />

      <div className="signup-brand-logo">
        <Logo />
        <p className="signup-wordmark">
          Sehat <span className="signup-wordmark-pill">Ride</span>
        </p>
      </div>

      <div className="signup-brand-middle">
        {tagline && <p className="signup-brand-tagline">{tagline}</p>}
        <h2 className="signup-brand-headline">{headline}</h2>
        {text && <p className="signup-brand-text">{text}</p>}

        {features.length > 0 && (
          <ul className="signup-features">
            {features.map(({ icon: Icon, text: featureText }) => (
              <li key={featureText}>
                <span className="signup-feature-icon"><Icon aria-hidden="true" /></span>
                {featureText}
              </li>
            ))}
          </ul>
        )}

        {children}
      </div>

      {/* Always present (even empty) so the middle part stays in the middle. */}
      <div className="signup-brand-footer">{footer}</div>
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
