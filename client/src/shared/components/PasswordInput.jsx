import { useState } from 'react';

// A password box with a Show / Hide button, so the user can check what they typed.
// Takes the same props as a normal <input> (name, value, onChange, autoComplete, ...).
export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);

  return (
    <span className="password-input">
      <input {...props} className="field-input password-input-field" type={visible ? 'text' : 'password'} />
      <button
        type="button"
        className="password-input-toggle"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </span>
  );
}
