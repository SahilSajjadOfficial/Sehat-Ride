import { Phone } from 'lucide-react';
import BrandPanel from '../../shared/components/BrandPanel.jsx';
import BannedMessage from '../../shared/components/BannedMessage.jsx';

// Shown when an admin has banned this caller: at login, or on their next action while logged in.
// Design: docs/ui/screens/Caller banned.png
export default function CallerBannedPage() {
  return (
    <div className="signup-page">
      <BrandPanel
        headline="A real emergency?"
        text="You can always call emergency services directly, even without an account."
        footer={
          // A slogan, not a button (same as the other red panels).
          <p className="signup-brand-slogan">
            <Phone aria-hidden="true" />
            Emergency? Book Us
          </p>
        }
      />

      <BannedMessage
        role="caller"
        title="Your account is suspended"
        text="You can't book ambulances through Sehat Ride right now. Accounts are suspended when bookings look fake or break our rules, so real emergencies always get through."
      />
    </div>
  );
}
