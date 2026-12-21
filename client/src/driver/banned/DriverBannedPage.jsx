import BrandPanel from '../../shared/components/BrandPanel.jsx';
import BannedMessage from '../../shared/components/BannedMessage.jsx';

// Shown when an admin has suspended this driver: at login, or on their next action while logged in.
// Design: docs/ui/screens/Driver banned.png (black panel).
export default function DriverBannedPage() {
  return (
    <div className="signup-page">
      <BrandPanel
        dark
        tagline="Driver account"
        headline="Access paused"
        text="Your account is under review and can't take ride requests right now."
        footer={<p className="driver-brand-footer">If you think this is a mistake, our team can look into it.</p>}
      />

      <BannedMessage
        role="driver"
        title="Your driver account is suspended"
        text="An admin has suspended your account, so you can't receive or accept ride requests. This usually follows reports from patients or a problem with your documents."
      />
    </div>
  );
}
