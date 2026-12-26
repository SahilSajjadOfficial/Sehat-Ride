import { useEffect, useRef, useState } from 'react';
import { CircleAlert, Plus } from 'lucide-react';
import MapView from '../../shared/components/MapView.jsx';
import {
  createHospital, createUnitType, listUnitTypes, updateHospital,
} from '../../shared/services/api.js';
import {
  TIER_LABELS, parsePosition, positionToText, splitCoordinatePair, validateHospital,
} from './hospitalRules.js';

// "Add hospital" / "Edit hospital" pop-up.
// Design: docs/ui/screens/Hospitals — all states.png (section 05 = form, 06 = its error states).
//
// open:     show or hide
// hospital: the hospital being edited, or null to add a new one
// onSaved(hospital): after the server saved it (the page reloads and shows the toast)
// onCancel: Cancel button or Esc
export default function HospitalFormDialog({ open, hospital, onSaved, onCancel }) {
  const dialogRef = useRef(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog admin-dialog--wide"
      onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }}
      aria-labelledby="hospital-form-title"
    >
      {/* Built fresh every time it opens, so it always starts from the hospital's saved values. */}
      {open && (
        <HospitalForm hospital={hospital} busy={busy} setBusy={setBusy} onSaved={onSaved} onCancel={onCancel} />
      )}
    </dialog>
  );
}

// The form's starting values: the hospital's saved ones, or empty for a new hospital.
function startingForm(hospital) {
  if (!hospital) return { name: '', edTier: '', lat: '', lng: '', unitIds: [] };
  return {
    name: hospital.name,
    edTier: String(hospital.edTier),
    ...positionToText(hospital),
    unitIds: hospital.units.filter((u) => u.isActive).map((u) => u.id), // switched-on units
  };
}

function HospitalForm({ hospital, busy, setBusy, onSaved, onCancel }) {
  const formRef = useRef(null);
  const [form, setForm] = useState(() => startingForm(hospital));
  const [triedToSave, setTriedToSave] = useState(false); // show field errors only after the first Save
  const [serverError, setServerError] = useState('');
  const [unitTypes, setUnitTypes] = useState(null); // null = loading
  const [unitsError, setUnitsError] = useState(false);

  async function loadUnitTypes() {
    setUnitsError(false);
    try {
      setUnitTypes(await listUnitTypes());
    } catch {
      setUnitsError(true);
    }
  }

  useEffect(() => {
    loadUnitTypes();
  }, []);

  const errors = triedToSave ? validateHospital(form) : {};
  const position = parsePosition(form); // where the pin is, or null

  const change = (field, value) => {
    setServerError('');
    setForm((old) => ({ ...old, [field]: value }));
  };

  // Lat/lng box: a pair PASTED from Google Maps ("34.00888, 71.57850") fills both boxes.
  // Only on paste, so typing by hand is never split halfway through a number.
  const pasteCoordinates = (event) => {
    const pair = splitCoordinatePair(event.clipboardData.getData('text'));
    if (!pair) return; // not a pair: paste normally
    event.preventDefault();
    setServerError('');
    setForm((old) => ({ ...old, ...pair }));
  };

  // After a failed Save: scroll the pop-up to the first problem (the server's message at the top,
  // or the first red field) and put the cursor in that field. Without this the message could be
  // out of sight, above the Save button, and it would look as if nothing happened.
  // requestAnimationFrame waits until React has drawn the messages.
  const showFirstProblem = () => requestAnimationFrame(() => {
    const problem = formRef.current?.querySelector('[role="alert"], [aria-invalid="true"]');
    problem?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus({ preventScroll: true });
  });

  const pick = (point) => {
    setServerError('');
    setForm((old) => ({ ...old, ...positionToText(point) }));
  };

  const toggleUnit = (id) => setForm((old) => ({
    ...old,
    unitIds: old.unitIds.includes(id) ? old.unitIds.filter((u) => u !== id) : [...old.unitIds, id],
  }));

  // A unit type added from this form is switched on straight away.
  const addUnitType = (unit) => {
    setUnitTypes((list) => [...list, unit].sort((a, b) => a.name.localeCompare(b.name)));
    setForm((old) => ({ ...old, unitIds: [...old.unitIds, unit.id] }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setTriedToSave(true);
    if (Object.keys(validateHospital(form)).length > 0) {
      showFirstProblem();
      return;
    }

    const body = {
      name: form.name.trim(),
      edTier: Number(form.edTier),
      lat: position.lat,
      lng: position.lng,
      unitIds: form.unitIds,
    };
    setBusy(true);
    try {
      const saved = hospital ? await updateHospital(hospital.id, body) : await createHospital(body);
      onSaved(saved);
    } catch (err) {
      setServerError(err.message); // e.g. "A hospital with this name already exists"
      showFirstProblem();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} className="hospital-form" onSubmit={handleSubmit} noValidate>
      <h2 id="hospital-form-title" className="admin-dialog-title hospital-form-title">
        {hospital ? 'Edit hospital' : 'Add hospital'}
      </h2>

      {serverError && <p className="signup-alert" role="alert">{serverError}</p>}

      <div className="hospital-form-row">
        <FormField label="Name" error={errors.name}>
          {(props) => (
            <input
              {...props}
              className="hospital-input"
              placeholder="e.g. Lady Reading Hospital"
              maxLength={120}
              value={form.name}
              onChange={(e) => change('name', e.target.value)}
            />
          )}
        </FormField>
        <FormField label="ED tier" error={errors.edTier}>
          {(props) => (
            <select {...props} className="hospital-input" value={form.edTier} onChange={(e) => change('edTier', e.target.value)}>
              <option value="">Select a tier</option>
              {Object.entries(TIER_LABELS).map(([tier, label]) => (
                <option key={tier} value={tier}>{label}</option>
              ))}
            </select>
          )}
        </FormField>
      </div>

      <p className="hospital-form-label">Location</p>
      <div className={errors.location ? 'hospital-map hospital-map--error' : 'hospital-map'}>
        <MapView position={position} onPick={pick} label="Hospital location: click to drop the pin, drag to move it" />
        {!position && <span className="hospital-map-hint" aria-hidden="true">Click the map to drop a pin</span>}
      </div>
      <p className="hospital-map-help">
        Click the map or drag the red pin, or paste coordinates from Google Maps into either box.
      </p>

      <div className="hospital-form-row">
        <FormField label="Latitude" error={errors.location ? ' ' : ''}>
          {(props) => (
            <input
              {...props}
              className="hospital-input"
              inputMode="decimal"
              value={form.lat}
              placeholder="e.g. 34.00888"
              onChange={(e) => change('lat', e.target.value)}
              onPaste={pasteCoordinates}
            />
          )}
        </FormField>
        <FormField label="Longitude" error={errors.location ? ' ' : ''}>
          {(props) => (
            <input
              {...props}
              className="hospital-input"
              inputMode="decimal"
              value={form.lng}
              placeholder="e.g. 71.57850"
              onChange={(e) => change('lng', e.target.value)}
              onPaste={pasteCoordinates}
            />
          )}
        </FormField>
      </div>
      {errors.location && (
        <p className="hospital-field-error" role="alert">
          <CircleAlert aria-hidden="true" />
          {errors.location}
        </p>
      )}

      <p className="hospital-form-label">Specialist units</p>
      {unitsError && (
        <p className="signup-alert" role="alert">
          Could not load the unit types.
          <button type="button" className="signup-retry" onClick={loadUnitTypes}>Try again</button>
        </p>
      )}
      {!unitsError && unitTypes === null && <p className="admin-muted">Loading units…</p>}
      {unitTypes && (
        <ul className="hospital-switches">
          {unitTypes.map((unit) => (
            <li key={unit.id}>
              <label className="hospital-switch-row">
                <span>{unit.name}</span>
                {/* A checkbox that looks and is announced like an on/off switch */}
                <input
                  type="checkbox"
                  role="switch"
                  className="hospital-switch"
                  checked={form.unitIds.includes(unit.id)}
                  onChange={() => toggleUnit(unit.id)}
                />
              </label>
            </li>
          ))}
        </ul>
      )}
      {unitTypes && <AddUnitType onAdded={addUnitType} />}

      <div className="admin-dialog-actions">
        <button type="button" className="admin-dialog-button" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" className="admin-dialog-button admin-dialog-button--danger" disabled={busy} aria-busy={busy}>
          {busy ? 'Saving…' : 'Save hospital'}
        </button>
      </div>
    </form>
  );
}

// Label + input + red message under it. children is a function that gets the input's
// id and error attributes, so the label and message are linked to the input for screen readers.
// error = ' ' (one space) colours the box red without a message (lat/lng share one message).
function FormField({ label, error, children }) {
  const id = `hospital-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const message = error?.trim();
  return (
    <div className="hospital-field">
      <label className="hospital-form-label" htmlFor={id}>{label}</label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': message ? `${id}-error` : undefined,
      })}
      {message && (
        <p id={`${id}-error`} className="hospital-field-error">
          <CircleAlert aria-hidden="true" />
          {message}
        </p>
      )}
    </div>
  );
}

// "+ Add unit type" link that opens a small box to type a new unit name.
function AddUnitType({ onAdded }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function add() {
    if (!name.trim()) {
      setError('Enter the unit name');
      return;
    }
    setSaving(true);
    try {
      onAdded(await createUnitType(name.trim()));
      setName('');
      setAdding(false);
    } catch (err) {
      setError(err.message); // e.g. "That unit type already exists"
    } finally {
      setSaving(false);
    }
  }

  if (!adding) {
    return (
      <button type="button" className="hospital-add-unit" onClick={() => setAdding(true)}>
        <Plus aria-hidden="true" /> Add unit type
      </button>
    );
  }

  return (
    <div className="hospital-new-unit">
      <div className="hospital-new-unit-row">
        <input
          className="hospital-input"
          aria-label="New unit type name"
          aria-invalid={Boolean(error)}
          placeholder="e.g. Neurosurgery"
          maxLength={60}
          autoFocus
          value={name}
          onChange={(e) => { setName(e.target.value); setError(''); }}
          // Enter adds the unit instead of submitting the whole hospital form.
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
        />
        <button type="button" className="admin-button" onClick={add} disabled={saving} aria-busy={saving}>
          {saving ? 'Adding…' : 'Add'}
        </button>
        <button type="button" className="admin-button" onClick={() => { setAdding(false); setName(''); setError(''); }}>
          Cancel
        </button>
      </div>
      {error && (
        <p className="hospital-field-error" role="alert">
          <CircleAlert aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
