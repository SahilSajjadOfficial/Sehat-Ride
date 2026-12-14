import { useId, useState } from 'react';
import { CircleAlert, CircleCheck, Eye, EyeOff } from 'lucide-react';

// One signup input: label, icon (or prefix like "PK +92"), the input, a status icon,
// and one line under it (hint, "Looks good", or the error).
// Design: docs/ui/screens/Create account — all states.png
//
// status:  ''  (normal) | 'valid' (green) | 'error' (red)
// message: the line under the input; it is grey, green or red depending on status.
// password: true adds the eye button that shows/hides what was typed.
// children: extra content under the input (the password strength meter).
// labelAction: optional extra on the right of the label row (login's "Forgot password?").
export default function SignupField({
  label,
  labelAction,
  icon: Icon,
  prefix,
  status = '',
  message,
  password = false,
  children,
  ...inputProps
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const messageId = `${id}-message`;

  return (
    <div className="signup-field">
      <div className="signup-label-row">
        <label className="signup-label" htmlFor={id}>{label}</label>
        {labelAction}
      </div>

      <div className={`signup-input-box ${status ? `signup-input-box--${status}` : ''}`}>
        {Icon && <Icon className="signup-input-icon" aria-hidden="true" />}
        {prefix && <span className="signup-input-prefix">{prefix}</span>}

        <input
          {...inputProps}
          id={id}
          className="signup-input"
          type={password && !visible ? 'password' : inputProps.type || 'text'}
          aria-invalid={status === 'error'}
          aria-describedby={message ? messageId : undefined}
        />

        {status === 'valid' && <CircleCheck className="signup-status-icon signup-status-icon--valid" aria-hidden="true" />}
        {status === 'error' && <CircleAlert className="signup-status-icon signup-status-icon--error" aria-hidden="true" />}

        {password && (
          <button
            type="button"
            className="signup-eye"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
          >
            {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        )}
      </div>

      {children}

      {message && (
        <p id={messageId} className={`signup-message ${status ? `signup-message--${status}` : ''}`}>
          {message}
        </p>
      )}
    </div>
  );
}
