import { useEffect, useRef, useState } from 'react';
import { CircleAlert, X } from 'lucide-react';
import { createUnitType, listUnitTypes, renameUnitType } from '../../shared/services/api.js';

// "Manage unit types" pop-up: the shared list of specialist units, how many hospitals list each,
// rename one, or add a new one. Renaming changes it on every hospital at once (one row in
// specialty_units). Design: docs/ui/screens/Hospitals — all states.png (section 08).
//
// open: show or hide
// onChanged: after a rename or add, so the page reloads its hospital cards
export default function UnitTypesDialog({ open, onChanged, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      aria-labelledby="unit-types-title"
    >
      <div className="admin-dialog-top">
        <h2 id="unit-types-title" className="admin-dialog-title">Manage unit types</h2>
        <button type="button" className="admin-dialog-close" onClick={onClose} aria-label="Close">
          <X aria-hidden="true" />
        </button>
      </div>
      {/* Built fresh every time it opens, so the counts are up to date. */}
      {open && <UnitTypesList onChanged={onChanged} />}
    </dialog>
  );
}

function UnitTypesList({ onChanged }) {
  const [units, setUnits] = useState(null); // null = loading
  const [loadError, setLoadError] = useState(false);

  async function load() {
    setLoadError(false);
    try {
      setUnits(await listUnitTypes());
    } catch {
      setLoadError(true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const sortByName = (list) => [...list].sort((a, b) => a.name.localeCompare(b.name));

  function handleRenamed(renamed) {
    setUnits((list) => sortByName(list.map((u) => (u.id === renamed.id ? { ...u, name: renamed.name } : u))));
    onChanged();
  }

  function handleAdded(unit) {
    setUnits((list) => sortByName([...list, unit]));
    onChanged();
  }

  if (loadError) {
    return (
      <p className="signup-alert" role="alert">
        Could not load the unit types.
        <button type="button" className="signup-retry" onClick={load}>Try again</button>
      </p>
    );
  }
  if (units === null) return <p className="admin-muted">Loading…</p>;

  return (
    <>
      <p className="admin-dialog-text">Units used to match patients to hospitals. Renaming changes it everywhere.</p>
      {units.length === 0 && <p className="admin-muted">No unit types yet.</p>}
      <ul className="unit-types">
        {units.map((unit) => <UnitTypeRow key={unit.id} unit={unit} onRenamed={handleRenamed} />)}
      </ul>
      <UnitNameForm
        label="New unit type"
        placeholder="Add unit type"
        submitLabel="Add"
        busyLabel="Adding…"
        primary
        save={createUnitType}
        onSaved={handleAdded}
      />
    </>
  );
}

// One unit: name + "3 hospitals" + Rename. Rename swaps the row for a small edit box.
function UnitTypeRow({ unit, onRenamed }) {
  const [renaming, setRenaming] = useState(false);

  if (renaming) {
    return (
      <li className="unit-type unit-type--editing">
        <UnitNameForm
          label={`New name for ${unit.name}`}
          startName={unit.name}
          submitLabel="Save"
          busyLabel="Saving…"
          save={(name) => renameUnitType(unit.id, name)}
          onSaved={(renamed) => { setRenaming(false); onRenamed(renamed); }}
          onCancel={() => setRenaming(false)}
          autoFocus
        />
      </li>
    );
  }

  return (
    <li className="unit-type">
      <span className="unit-type-name">{unit.name}</span>
      <span className="unit-type-count">
        {unit.hospitalCount} {unit.hospitalCount === 1 ? 'hospital' : 'hospitals'}
      </span>
      <button type="button" className="admin-button" onClick={() => setRenaming(true)} aria-label={`Rename ${unit.name}`}>
        Rename
      </button>
    </li>
  );
}

// Input + button used for both "Add unit type" and "Rename".
// save(name) calls the server; its 409 "That unit type already exists" shows under the box.
function UnitNameForm({
  label, placeholder, startName = '', submitLabel, busyLabel, primary = false, save, onSaved, onCancel, autoFocus = false,
}) {
  const [name, setName] = useState(startName);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError('Enter the unit name');
      return;
    }
    setBusy(true);
    try {
      const saved = await save(name.trim());
      setName('');
      onSaved(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="unit-name-form" onSubmit={handleSubmit} noValidate>
      <div className="hospital-new-unit-row">
        <input
          className="hospital-input"
          aria-label={label}
          aria-invalid={Boolean(error)}
          placeholder={placeholder}
          maxLength={60}
          autoFocus={autoFocus}
          value={name}
          onChange={(e) => { setName(e.target.value); setError(''); }}
        />
        <button
          type="submit"
          className={primary ? 'admin-button unit-name-add' : 'admin-button'}
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? busyLabel : submitLabel}
        </button>
        {onCancel && <button type="button" className="admin-button" onClick={onCancel}>Cancel</button>}
      </div>
      {error && (
        <p className="hospital-field-error" role="alert">
          <CircleAlert aria-hidden="true" />
          {error}
        </p>
      )}
    </form>
  );
}
