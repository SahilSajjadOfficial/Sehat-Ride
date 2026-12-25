import { useCallback, useEffect, useState } from 'react';
import { CircleAlert, Hospital, Plus, Settings } from 'lucide-react';
import { deactivateHospital, listHospitals, reactivateHospital } from '../../shared/services/api.js';
import AdminHeader from '../dashboard/AdminHeader.jsx';
import ConfirmDialog from '../dashboard/ConfirmDialog.jsx';
import Toast from '../dashboard/Toast.jsx';
import { matchesFilters } from './hospitalRules.js';
import UnitFilter from './UnitFilter.jsx';
import HospitalFormDialog from './HospitalFormDialog.jsx';
import HospitalDetailsDialog from './HospitalDetailsDialog.jsx';
import UnitTypesDialog from './UnitTypesDialog.jsx';

const STATUS_CHIPS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

// /admin/hospitals: the regional hospital directory the AI matcher reads (FR-5.3).
// Design: docs/ui/screens/Admin hospitals.png and Hospitals — all states.png (sections 02–04, 08, 09).
// Deactivate asks first (the hospital stops being suggested); Reactivate happens at once.
export default function HospitalsPage() {
  const [hospitals, setHospitals] = useState(null); // null = loading
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState('');
  const [filters, setFilters] = useState({ search: '', status: 'all', unit: '' });
  const [busyId, setBusyId] = useState(null);
  const [deactivating, setDeactivating] = useState(null); // hospital in the confirm pop-up
  const [form, setForm] = useState({ open: false, hospital: null }); // Add / Edit pop-up (null = add)
  const [details, setDetails] = useState(null); // hospital whose details pop-up is open
  const [unitTypesOpen, setUnitTypesOpen] = useState(false);
  const [toast, setToast] = useState('');
  const closeToast = useCallback(() => setToast(''), []);

  const reload = useCallback(async () => {
    setLoadError(false);
    try {
      setHospitals(await listHospitals());
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const setFilter = (name, value) => setFilters((old) => ({ ...old, [name]: value }));

  // Runs deactivate or reactivate, reloads the list and shows the toast.
  async function act(hospital, action, message) {
    setBusyId(hospital.id);
    setActionError('');
    try {
      await action(hospital.id);
      await reload();
      setToast(message);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
      setDeactivating(null);
    }
  }

  const openForm = (hospital = null) => setForm({ open: true, hospital });
  const closeForm = () => setForm({ open: false, hospital: null });

  async function handleSaved(saved) {
    closeForm();
    setToast(`${saved.name} saved`);
    await reload();
  }

  // Buttons in the details pop-up: close it first, then open the next step.
  const editFromDetails = () => { openForm(details); setDetails(null); };
  const deactivateFromDetails = () => { setDeactivating(details); setDetails(null); };
  const reactivateFromDetails = () => {
    act(details, reactivateHospital, `${details.name} reactivated`);
    setDetails(null);
  };

  const addButton = (
    <button type="button" className="hospital-add-button" onClick={() => openForm()}>
      <Plus aria-hidden="true" /> Add hospital
    </button>
  );

  const headerButtons = (
    <>
      <button type="button" className="hospital-header-button" onClick={() => setUnitTypesOpen(true)}>
        <Settings aria-hidden="true" /> Manage unit types
      </button>
      {addButton}
    </>
  );

  const shown = (hospitals ?? []).filter((h) => matchesFilters(h, filters));

  return (
    <>
      <AdminHeader
        title="Hospitals"
        subtitle="The regional directory used to route patients"
        search={filters.search}
        onSearch={(text) => setFilter('search', text)}
        searchLabel="Search name"
        actions={headerButtons}
      />

      <div className="hospital-filters" role="group" aria-label="Filter hospitals">
        {STATUS_CHIPS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className="hospital-chip"
            aria-pressed={filters.status === value}
            onClick={() => setFilter('status', value)}
          >
            {label}
          </button>
        ))}
        <span className="hospital-filters-divider" aria-hidden="true" />
        <UnitFilter hospitals={hospitals ?? []} value={filters.unit} onChange={(name) => setFilter('unit', name)} />
      </div>

      {actionError && <p className="signup-alert" role="alert">{actionError}</p>}

      {loadError && (
        <div className="hospital-state">
          <span className="hospital-state-icon hospital-state-icon--error" aria-hidden="true"><CircleAlert /></span>
          <p className="admin-empty-title">Could not load hospitals</p>
          <p className="admin-muted">Check your connection and try again.</p>
          <button type="button" className="admin-button admin-button--danger" onClick={reload}>Try again</button>
        </div>
      )}

      {!loadError && hospitals === null && (
        <div aria-label="Loading hospitals" role="status">
          {[1, 2].map((n) => (
            <div key={n} className="hospital-card hospital-skeleton" aria-hidden="true">
              <span className="hospital-skeleton-line" />
              <span className="hospital-skeleton-line hospital-skeleton-line--short" />
            </div>
          ))}
        </div>
      )}

      {hospitals?.length === 0 && (
        <div className="hospital-state">
          <span className="hospital-state-icon" aria-hidden="true"><Hospital /></span>
          <p className="admin-empty-title">No hospitals yet</p>
          <p className="admin-muted">Add the first one to start routing patients.</p>
          {addButton}
        </div>
      )}

      {hospitals?.length > 0 && shown.length === 0 && (
        <div className="hospital-state">
          <p className="admin-empty-title">No hospitals match</p>
          <p className="admin-muted">Try a different search or clear the filters.</p>
        </div>
      )}

      {shown.length > 0 && (
        <ul className="hospital-list">
          {shown.map((hospital) => (
            <li key={hospital.id} className="hospital-card">
              <div className="hospital-card-text">
                <p className="hospital-name">
                  <button type="button" className="admin-name-button" onClick={() => setDetails(hospital)}>
                    {hospital.name}
                  </button>
                  <span className={`hospital-tier hospital-tier--${hospital.edTier}`}>Tier {hospital.edTier}</span>
                </p>
                {hospital.units.length > 0 && (
                  <ul className="hospital-units" aria-label="Specialist units">
                    {hospital.units.map((unit) => (
                      // A switched-off unit is struck through; the hidden text says so to screen readers.
                      <li key={unit.id} className={unit.isActive ? 'hospital-unit' : 'hospital-unit hospital-unit--off'}>
                        {unit.name}
                        {!unit.isActive && <span className="visually-hidden"> (switched off)</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="admin-row-actions">
                <span className={hospital.isActive ? 'admin-status admin-status--active' : 'admin-status admin-status--inactive'}>
                  {hospital.isActive ? 'Active' : 'Inactive'}
                </span>
                <button type="button" className="admin-button" onClick={() => openForm(hospital)}>Edit</button>
                {hospital.isActive ? (
                  <button
                    type="button"
                    className="admin-button admin-button--danger"
                    onClick={() => setDeactivating(hospital)}
                    disabled={busyId === hospital.id}
                  >
                    Deactivate
                  </button>
                ) : (
                  <button
                    type="button"
                    className="admin-button"
                    onClick={() => act(hospital, reactivateHospital, `${hospital.name} reactivated`)}
                    disabled={busyId === hospital.id}
                    aria-busy={busyId === hospital.id}
                  >
                    Reactivate
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deactivating)}
        title={`Deactivate ${deactivating?.name}?`}
        text="It will no longer be suggested for emergencies. You can reactivate it later."
        confirmLabel="Deactivate"
        busy={Boolean(deactivating) && busyId === deactivating.id}
        onConfirm={() => act(deactivating, deactivateHospital, `${deactivating.name} deactivated`)}
        onCancel={() => setDeactivating(null)}
      />
      <HospitalDetailsDialog
        hospital={details}
        onClose={() => setDetails(null)}
        onEdit={editFromDetails}
        onDeactivate={deactivateFromDetails}
        onReactivate={reactivateFromDetails}
      />
      <UnitTypesDialog open={unitTypesOpen} onChanged={reload} onClose={() => setUnitTypesOpen(false)} />
      <HospitalFormDialog open={form.open} hospital={form.hospital} onSaved={handleSaved} onCancel={closeForm} />
      <Toast message={toast} onClose={closeToast} />
    </>
  );
}
