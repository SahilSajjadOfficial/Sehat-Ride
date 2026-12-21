import BrandPanel from '../../shared/components/BrandPanel.jsx';

// The red panel on the two driver result screens: "FOR DRIVERS" + a headline + a short text.
export default function DriverResultPanel({ headline, text }) {
  return <BrandPanel tagline="For drivers" headline={headline} text={text} />;
}
