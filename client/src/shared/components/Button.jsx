// Large, high-contrast button used on every screen.
// variant: 'primary' (main action, red) or 'secondary' (other actions, black).
export default function Button({ variant = 'primary', type = 'button', ...props }) {
  return <button type={type} className={`button button--${variant}`} {...props} />;
}
