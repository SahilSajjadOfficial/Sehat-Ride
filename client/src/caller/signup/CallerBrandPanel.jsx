import { MapPin, Phone, ShieldCheck, Zap } from 'lucide-react';
import BrandPanel from '../../shared/components/BrandPanel.jsx';

// The red panel with the caller's text, used by caller signup and caller login.
// Design: docs/ui/screens/Create account.png (left side).
const FEATURES = [
  { icon: MapPin, text: 'Track your ambulance live on the map' },
  { icon: ShieldCheck, text: 'Verified, trained ambulance drivers' },
  { icon: Zap, text: 'Fast pickup from wherever you are' },
];

export default function CallerBrandPanel() {
  return (
    <BrandPanel
      tagline="Ambulance on demand"
      headline="Help that comes to you, the moment you need it."
      features={FEATURES}
      footer={
        // A slogan, not a button (same as the start page).
        <p className="signup-brand-slogan">
          <Phone aria-hidden="true" />
          Emergency? Book Us
        </p>
      }
    />
  );
}
