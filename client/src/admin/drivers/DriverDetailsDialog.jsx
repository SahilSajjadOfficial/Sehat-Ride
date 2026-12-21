import { useEffect, useRef, useState } from 'react';
import { Check, FileText, X } from 'lucide-react';
import { getDriver, getDriverFile } from '../../shared/services/api.js';
import { equipmentLabel } from '../../shared/equipment.js';
import { displayPhone, formatDate } from '../dashboard/adminFormat.js';

// approval in the database → badge text + colour.
const STATUS = {
  pending: { text: 'Pending', className: 'admin-status--pending' },
  approved: { text: 'Active', className: 'admin-status--active' },
  inactive: { text: 'Suspended', className: 'admin-status--banned' },
  rejected: { text: 'Rejected', className: 'admin-status--banned' },
};

// Everything the admin needs to know about one driver: status, details, ambulance, documents and photos.
// Opened by "Documents" on Driver approvals and by the name / "Details" on the Drivers page.
// No PNG for this one, so it uses the same white card + theme.css styles as the other admin pop-ups.
// driverId: whose details to show, or null for closed.
export default function DriverDetailsDialog({ driverId, onClose }) {
  const dialogRef = useRef(null);
  const [driver, setDriver] = useState(null);
  const [files, setFiles] = useState([]); // [{ label, url, isPdf }]
  const [error, setError] = useState('');

  // Open/close the <dialog> with driverId.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (driverId && !dialog.open) dialog.showModal();
    if (!driverId && dialog.open) dialog.close();
  }, [driverId]);

  // Load the details, then every file. Each file becomes a temporary local URL (freed on close).
  useEffect(() => {
    if (!driverId) return undefined;
    let cancelled = false;
    const urls = [];

    async function load() {
      setDriver(null);
      setFiles([]);
      setError('');
      try {
        const details = await getDriver(driverId);
        if (cancelled) return;
        setDriver(details);

        const list = [
          { label: 'CNIC (front)', name: details.files.cnicFront },
          { label: 'CNIC (back)', name: details.files.cnicBack },
          { label: 'Driving licence', name: details.files.licence },
          ...details.files.photos.map((name, i) => ({ label: `Ambulance photo ${i + 1}`, name })),
        ];
        const loaded = await Promise.all(
          list.map(async ({ label, name }) => {
            const url = await getDriverFile(driverId, name);
            urls.push(url);
            return { label, url, isPdf: name.endsWith('.pdf') };
          }),
        );
        if (!cancelled) setFiles(loaded);
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }

    load();
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [driverId]);

  const status = driver && STATUS[driver.approval];

  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog admin-dialog--wide"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      aria-labelledby="driver-details-title"
    >
      <div className="admin-dialog-top">
        <h2 id="driver-details-title" className="admin-dialog-title">{driver ? driver.fullName : 'Driver details'}</h2>
        <button type="button" className="admin-dialog-close" onClick={onClose} aria-label="Close">
          <X aria-hidden="true" />
        </button>
      </div>

      {error && <p className="signup-alert" role="alert">{error}</p>}
      {!error && !driver && <p className="admin-muted">Loading…</p>}

      {driver && (
        <>
          <p className="details-status">
            {status && <span className={`admin-status ${status.className}`}>{status.text}</span>}
            <span className="admin-row-meta">Registered {formatDate(driver.submittedAt)}</span>
          </p>

          <h3 className="details-heading">Driver</h3>
          <dl className="admin-details">
            <Detail label="Phone" value={displayPhone(driver.phone)} />
            <Detail label="CNIC" value={driver.cnic} />
            <Detail label="Licence no." value={driver.licenceNo} />
            <Detail label="City" value={driver.city} />
          </dl>

          <h3 className="details-heading">
            Ambulance
            <span className={`admin-level admin-level--${driver.level.toLowerCase()}`}>{driver.level}</span>
          </h3>
          <ul className="details-equipment">
            {driver.equipment.map((key) => (
              <li key={key}><Check aria-hidden="true" />{equipmentLabel(key)}</li>
            ))}
          </ul>

          <h3 className="details-heading">Documents and photos</h3>
        </>
      )}

      {driver && !error && files.length === 0 && <p className="admin-muted">Loading files…</p>}

      {files.length > 0 && (
        <ul className="admin-files">
          {files.map(({ label, url, isPdf }) => (
            <li key={label} className="admin-file">
              {/* Opens full size in a new tab; a PDF can only be viewed that way. */}
              <a href={url} target="_blank" rel="noreferrer" className="admin-file-preview">
                {isPdf ? <FileText aria-hidden="true" /> : <img src={url} alt={label} />}
              </a>
              <p className="admin-file-label">{isPdf ? `${label} (PDF)` : label}</p>
            </li>
          ))}
        </ul>
      )}
    </dialog>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
