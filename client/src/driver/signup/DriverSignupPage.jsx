import { useId, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Check, ChevronDown, CircleAlert, CircleCheck, CreditCard, IdCard, User } from 'lucide-react';
import BrandPanel from '../../shared/components/BrandPanel.jsx';
import SignupField from '../../shared/components/SignupField.jsx';
import EquipmentChecklist from './EquipmentChecklist.jsx';
import DocumentUpload from './DocumentUpload.jsx';
import AmbulancePhotos from './AmbulancePhotos.jsx';
import {
  cleanPhone,
  formatPhone,
  phoneStartError,
  validateFullName,
  validatePhone,
} from '../../shared/auth/signupRules.js';
import {
  CITIES,
  DOCUMENT_TYPES,
  cleanCnic,
  formatCnic,
  validateCity,
  validateCnic,
  validateLicence,
} from './driverSignupRules.js';

const EMPTY = { fullName: '', phone: '', cnic: '', licence: '', city: '' };

// The three required documents. label = what the page shows above each box.
const DOCUMENTS = [
  { key: 'cnicFront', label: 'CNIC (front)' },
  { key: 'cnicBack', label: 'CNIC (back)' },
  { key: 'licence', label: 'Driving licence' },
];

// Driver registration. Design: docs/ui/screens/Register as a driver.png (form + every state).
// Errors wait until you leave a field; "valid" shows straight away (same as caller signup).
export default function DriverSignupPage() {
  const [form, setForm] = useState(EMPTY); // phone and cnic are kept as digits only
  const [touched, setTouched] = useState({}); // fields the user has left at least once
  const [equipment, setEquipment] = useState([]); // ticked keys, e.g. ['oxygen', 'paramedic']
  const [documents, setDocuments] = useState({ cnicFront: null, cnicBack: null, licence: null }); // Files
  const [photos, setPhotos] = useState([]); // ambulance photo Files

  // Current error for each field ('' = fine).
  const errors = {
    fullName: validateFullName(form.fullName),
    phone: validatePhone(form.phone),
    cnic: validateCnic(form.cnic),
    licence: validateLicence(form.licence),
    city: validateCity(form.city),
  };

  // 'valid' as soon as the value is fine, 'error' once the user has left the field.
  function statusOf(field, showNow = false) {
    if (!errors[field]) return 'valid';
    return touched[field] || showNow ? 'error' : '';
  }

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  function leave(field) {
    setTouched({ ...touched, [field]: true });
  }

  const nameStatus = statusOf('fullName');
  const phoneStatus = statusOf('phone', Boolean(phoneStartError(form.phone)));
  const cnicStatus = statusOf('cnic');
  const licenceStatus = statusOf('licence');
  const cityStatus = statusOf('city');

  return (
    <div className="signup-page">
      <DriverPanel />

      <main className="signup-main">
        <nav className="signup-topbar">
          <Link className="signup-back" to="/"><ArrowLeft aria-hidden="true" />Back</Link>
          <span>Already a driver? <Link to="/driver/login">Log in</Link></span>
        </nav>

        <div className="signup-content driver-content">
          <h1 className="signup-title">Register as an ambulance driver</h1>
          <p className="signup-subtitle">
            Fill in your details and upload your documents. We review every application before you go live.
          </p>

          <form className="signup-form" noValidate onSubmit={(e) => e.preventDefault()}>
            <FormSection title="Your details" hint="How we and patients reach you">
              <SignupField
                label="Full name"
                icon={User}
                name="fullName"
                autoComplete="name"
                placeholder="e.g. Imran Ali"
                value={form.fullName}
                onChange={(e) => update('fullName', e.target.value)}
                onBlur={() => leave('fullName')}
                status={nameStatus}
                message={messageFor(nameStatus, errors.fullName, 'Looks good', '')}
              />

              <SignupField
                label="Phone number"
                prefix={<><small>PK</small>+92</>}
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="300 1234567"
                value={formatPhone(form.phone)}
                onChange={(e) => update('phone', cleanPhone(e.target.value))}
                onBlur={() => leave('phone')}
                status={phoneStatus}
                message={messageFor(phoneStatus, errors.phone, 'Looks good', '')}
              />

              <SignupField
                label="CNIC number"
                icon={IdCard}
                name="cnic"
                inputMode="numeric"
                placeholder="35202-1234567-1"
                value={formatCnic(form.cnic)}
                onChange={(e) => update('cnic', cleanCnic(e.target.value))}
                onBlur={() => leave('cnic')}
                status={cnicStatus}
                message={messageFor(cnicStatus, errors.cnic, 'Looks good', 'As printed on your CNIC')}
              />
            </FormSection>

            <FormSection title="Licence & ambulance" hint="What you drive and where">
              <SignupField
                label="Driving licence number"
                icon={CreditCard}
                name="licence"
                placeholder="As printed on your licence"
                value={form.licence}
                onChange={(e) => update('licence', e.target.value)}
                onBlur={() => leave('licence')}
                status={licenceStatus}
                message={messageFor(licenceStatus, errors.licence, '', '')}
              />

              <CityField
                value={form.city}
                onChange={(e) => update('city', e.target.value)}
                onBlur={() => leave('city')}
                status={cityStatus}
                message={cityStatus === 'error' ? errors.city : ''}
              />

              <EquipmentChecklist
                selected={equipment}
                onChange={setEquipment}
                // Only shown after Submit (the Submit button comes in a later step).
                error=""
              />
            </FormSection>

            <FormSection title="Documents" hint="Clear photos or scans, so we can verify you">
              {DOCUMENTS.map(({ key, label }) => (
                <DocumentUpload
                  key={key}
                  label={label}
                  file={documents[key]}
                  onChange={(file) => setDocuments({ ...documents, [key]: file })}
                  allowedTypes={DOCUMENT_TYPES}
                  hint="JPG, PNG or PDF · up to 5 MB"
                />
              ))}

              <AmbulancePhotos photos={photos} onChange={setPhotos} />
            </FormSection>
          </form>
        </div>
      </main>
    </div>
  );
}

// The red panel for driver registration (left side of the design).
function DriverPanel() {
  return (
    <BrandPanel
      top
      headline="Drive with Sehat Ride"
      text="Join as a verified ambulance driver and get emergency ride requests near you."
      footer={
        <p className="driver-brand-footer">
          Every driver is checked before going live, so patients ride with someone they can trust.
        </p>
      }
    >
      <div className="driver-ready">
        <p className="driver-ready-title">Keep these ready</p>
        <ul className="driver-ready-list">
          <li><Check aria-hidden="true" />CNIC number + front &amp; back photos</li>
          <li><Check aria-hidden="true" />Valid driving licence</li>
          <li><Check aria-hidden="true" />Photos of your ambulance (outside + inside)</li>
        </ul>
      </div>
    </BrandPanel>
  );
}

// A group of fields with a red heading, e.g. "YOUR DETAILS".
function FormSection({ title, hint, children }) {
  return (
    <section className="driver-section">
      <div>
        <h2 className="driver-section-title">{title}</h2>
        <p className="driver-section-hint">{hint}</p>
      </div>
      {children}
    </section>
  );
}

// "City you serve" drop-down. Looks like the other inputs (same box, status icon and message).
function CityField({ value, onChange, onBlur, status, message }) {
  const id = useId();
  return (
    <div className="signup-field">
      <label className="signup-label" htmlFor={id}>City you serve</label>
      <div className={`signup-input-box ${status ? `signup-input-box--${status}` : ''}`}>
        <select
          id={id}
          className={`signup-input driver-select ${value ? '' : 'driver-select--empty'}`}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          aria-invalid={status === 'error'}
        >
          <option value="" disabled>Select your city</option>
          {CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
        </select>
        {status === 'error' && <CircleAlert className="signup-status-icon signup-status-icon--error" aria-hidden="true" />}
        {status === 'valid' && <CircleCheck className="signup-status-icon signup-status-icon--valid" aria-hidden="true" />}
        <ChevronDown className="signup-input-icon" aria-hidden="true" />
      </div>
      {message && <p className="signup-message signup-message--error">{message}</p>}
    </div>
  );
}

// The line under a field: the error, the "valid" text, or the normal hint.
function messageFor(status, error, validText, hint) {
  if (status === 'error') return error;
  if (status === 'valid') return validText;
  return hint;
}
