import { Check, CircleAlert } from 'lucide-react';
import { ambulanceLevel } from './driverSignupRules.js';
import { EQUIPMENT } from '../../shared/equipment.js';

const LEVEL_NAMES = {
  BLS: 'Basic Life Support (BLS)',
  ALS: 'Advanced Life Support (ALS)',
};

// "What does your ambulance have?" — 5 tick boxes and a badge that changes live.
// Design: docs/ui/screens/Register as a driver.png, section 02.
//
// selected: list of ticked keys, e.g. ['oxygen', 'paramedic']
// onChange: called with the new list
// error:    'Tick at least one item' after Submit with nothing ticked, else ''
export default function EquipmentChecklist({ selected, onChange, error }) {
  const level = ambulanceLevel(selected);

  function toggle(key) {
    onChange(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]);
  }

  return (
    <fieldset className="driver-equipment">
      <legend className="signup-label">What does your ambulance have?</legend>

      {EQUIPMENT.map(({ key, label }) => {
        const checked = selected.includes(key);
        return (
          // The real checkbox is hidden; the whole row is its label, so tapping anywhere ticks it.
          <label key={key} className={`driver-option ${checked ? 'driver-option--checked' : ''}`}>
            <input
              type="checkbox"
              className="driver-hidden-input"
              checked={checked}
              onChange={() => toggle(key)}
            />
            <span className="driver-option-box" aria-hidden="true">{checked && <Check strokeWidth={3} />}</span>
            {label}
          </label>
        );
      })}

      {/* Hidden while there is an error, as in the design */}
      {error ? (
        <p className="driver-equipment-error" role="alert"><CircleAlert aria-hidden="true" />{error}</p>
      ) : (
        <>
          <p className={`driver-level driver-level--${level.toLowerCase()}`} aria-live="polite">
            Your ambulance qualifies as: {LEVEL_NAMES[level]}
          </p>
          <p className="signup-message">Our team will confirm this from your ambulance photos.</p>
        </>
      )}
    </fieldset>
  );
}
