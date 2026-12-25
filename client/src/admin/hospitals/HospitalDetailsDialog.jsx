import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import MapView from '../../shared/components/MapView.jsx';
import { TIER_LABELS } from './hospitalRules.js';

// Pop-up with one hospital's details, opened by clicking its name on the Hospitals page.
// Design: docs/ui/screens/Hospitals — all states.png (section 07).
// The list already loaded everything shown here, so nothing is fetched.
//
// hospital: the hospital to show, or null for closed
// onEdit / onDeactivate / onReactivate: the page closes this pop-up and does the action
export default function HospitalDetailsDialog({ hospital, onClose, onEdit, onDeactivate, onReactivate }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (hospital && !dialog.open) dialog.showModal();
    if (!hospital && dialog.open) dialog.close();
  }, [hospital]);

  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog admin-dialog--wide"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      aria-labelledby="hospital-details-title"
    >
      <div className="admin-dialog-top">
        <h2 id="hospital-details-title" className="admin-dialog-title">{hospital?.name ?? 'Hospital details'}</h2>
        <button type="button" className="admin-dialog-close" onClick={onClose} aria-label="Close">
          <X aria-hidden="true" />
        </button>
      </div>

      {hospital && (
        <>
          <p className="details-status">
            <span className={hospital.isActive ? 'admin-status admin-status--active' : 'admin-status admin-status--inactive'}>
              {hospital.isActive ? 'Active' : 'Inactive'}
            </span>
            <span className={`hospital-tier hospital-tier--${hospital.edTier}`}>{TIER_LABELS[hospital.edTier]}</span>
          </p>

          {/* No onPick: the map only shows where the hospital is. Change it with Edit. */}
          <div className="hospital-details-map">
            <MapView position={hospital} label={`Location of ${hospital.name}`} />
          </div>

          <h3 className="details-heading">Specialist units</h3>
          {hospital.units.length === 0 ? (
            <p className="admin-muted">No specialist units listed.</p>
          ) : (
            <ul className="hospital-unit-states">
              {hospital.units.map((unit) => (
                <li key={unit.id}>
                  <span>{unit.name}</span>
                  <span className={unit.isActive ? 'hospital-unit-on' : 'hospital-unit-state-off'}>
                    {unit.isActive ? 'On' : 'Off'}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="admin-dialog-actions">
            <button type="button" className="admin-dialog-button" onClick={onEdit}>Edit</button>
            {hospital.isActive ? (
              <button type="button" className="admin-dialog-button hospital-details-deactivate" onClick={onDeactivate}>
                Deactivate
              </button>
            ) : (
              <button type="button" className="admin-dialog-button" onClick={onReactivate}>Reactivate</button>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
