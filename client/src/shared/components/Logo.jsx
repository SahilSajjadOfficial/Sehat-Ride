// SehatRide logo: a heartbeat line running into an ambulance with a cross.
// Drawn by hand to match docs/ui/screens/signup.png (no icon library has this exact logo).
// Colours come from theme.css: .logo-fg (white parts) and .logo-bg (red parts).
export default function Logo() {
  return (
    <svg className="logo" viewBox="0 0 204 80" role="img" aria-label="SehatRide">
      {/* Heartbeat line with a ring at the start */}
      <circle className="logo-line" cx="9" cy="47" r="5" />
      <path className="logo-line" d="M14 47 H38 L45 20 L53 74 L60 40 L65 47 H84" />

      {/* Light bar on the roof */}
      <rect className="logo-fg" x="96" y="0" width="19" height="14" rx="3" />

      {/* Ambulance body: back box + sloped cab */}
      <path
        className="logo-fg"
        d="M87 11 H160 Q165 11 168 15 L181 32 H196 Q202 32 202 38 V60 Q202 66 196 66 H87 Q81 66 81 60 V17 Q81 11 87 11 Z"
      />

      {/* Cab window and front light */}
      <polygon className="logo-bg" points="162,17 168,17 178,30 162,30" />
      <rect className="logo-bg" x="195" y="40" width="5" height="7" rx="1.5" />

      {/* Red cross */}
      <rect className="logo-bg" x="114" y="21" width="12" height="32" rx="2" />
      <rect className="logo-bg" x="104" y="31" width="32" height="12" rx="2" />

      {/* Wheels: red gap, white tyre, red rim, white hub */}
      {[105, 179].map((x) => (
        <g key={x}>
          <circle className="logo-bg" cx={x} cy="64" r="15" />
          <circle className="logo-fg" cx={x} cy="64" r="12" />
          <circle className="logo-bg" cx={x} cy="64" r="7" />
          <circle className="logo-fg" cx={x} cy="64" r="3.5" />
        </g>
      ))}
    </svg>
  );
}
