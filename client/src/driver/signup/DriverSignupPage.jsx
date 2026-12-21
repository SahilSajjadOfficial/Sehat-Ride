import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowLeft, Check, ChevronDown, CircleAlert, CircleCheck, CreditCard, IdCard, LoaderCircle, Lock, User,
} from 'lucide-react';
import { registerDriver } from '../../shared/services/api.js';
import PasswordStrength from '../../shared/components/PasswordStrength.jsx';
import BrandPanel from '../../shared/components/BrandPanel.jsx';
import SignupField from '../../shared/components/SignupField.jsx';
import EquipmentChecklist from './EquipmentChecklist.jsx';
import DocumentUpload from './DocumentUpload.jsx';
import AmbulancePhotos from './AmbulancePhotos.jsx';
import {
  cleanPhone,
  formatPhone,
  phoneStartError,
  toServerPhone,
  validateConfirm,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../../shared/auth/signupRules.js';
import {
  CITIES,
  DOCUMENT_TYPES,
  attentionSummary,
  cleanCnic,
  formatCnic,
  missingDocumentError,
  validateCity,
  validateCnic,
  validateEquipment,
  validateLicence,
  validatePhotos,
} from './driverSignupRules.js';

const EMPTY = { fullName: '', phone: '', cnic: '', licence: '', city: '', password: '', confirmPassword: '' };

// The three required documents. label = shown above the box; missing = used in "Please upload your …".
const DOCUMENTS = [
  { key: 'cnicFront', label: 'CNIC (front)', missing: 'CNIC (front)' },
  { key: 'cnicBack', label: 'CNIC (back)', missing: 'CNIC (back)' },
  { key: 'licence', label: 'Driving licence', missing: 'driving licence' },
];

// Driver registration. Design: docs/ui/screens/Register as a driver.png (form + every state).
// Errors wait until you leave a field; "valid" shows straight away (same as caller signup).
export default function DriverSignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY); // phone and cnic are kept as digits only
  const [touched, setTouched] = useState({}); // fields the user has left at least once
  const [equipment, setEquipment] = useState([]); // ticked keys, e.g. ['oxygen', 'paramedic']
  const [documents, setDocuments] = useState({ cnicFront: null, cnicBack: null, licence: null }); // Files
  const [photos, setPhotos] = useState([]); // ambulance photo Files
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [submitted, setSubmitted] = useState(false); // pressed Submit at least once
  const [progress, setProgress] = useState(null); // 0–100 while sending, otherwise null
  const [networkError, setNetworkError] = useState(false);
  const [serverError, setServerError] = useState(''); // any other server message
  const busy = progress !== null;

  // Current error for each field ('' = fine).
  const errors = {
    fullName: validateFullName(form.fullName),
    phone: validatePhone(form.phone),
    cnic: validateCnic(form.cnic),
    licence: validateLicence(form.licence),
    city: validateCity(form.city),
    password: validatePassword(form.password),
    confirmPassword: validateConfirm(form.password, form.confirmPassword),
  };

  // Shown only after Submit: nothing ticked, a missing document, too few photos.
  const equipmentError = validateEquipment(equipment);
  const photosError = validatePhotos(photos.length);
  const missingDocuments = DOCUMENTS.filter(({ key }) => !documents[key]);

  // For the summary: the equipment list counts as a field, photos count as a document.
  const fieldCount = Object.values(errors).filter(Boolean).length + (equipmentError ? 1 : 0);
  const documentCount = missingDocuments.length + (photosError ? 1 : 0);

  // Confirm is checked live once it is as long as the password (same as caller signup).
  const confirmReady = form.confirmPassword && form.confirmPassword.length >= form.password.length;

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

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    setSubmitted(true);
    setTouched(Object.fromEntries(Object.keys(EMPTY).map((field) => [field, true])));
    setNetworkError(false);
    setServerError('');
    if (fieldCount + documentCount > 0) return; // the summary above Submit says what to fix

    setProgress(0);
    try {
      await registerDriver(
        {
          ...form,
          phone: toServerPhone(form.phone),
          licenceNo: form.licence,
          equipment,
          ...documents,
          photos,
        },
        setProgress,
      );
      navigate('/driver/application-submitted');
    } catch (err) {
      // No status = never reached the server; 500+ = the server failed. Both are temporary:
      // offer Try again. The files stay chosen, so nothing has to be picked again.
      if (!err.status || err.status >= 500) setNetworkError(true);
      else setServerError(err.message);
    } finally {
      setProgress(null);
    }
  }

  const nameStatus = statusOf('fullName');
  const phoneStatus = statusOf('phone', Boolean(phoneStartError(form.phone)));
  const cnicStatus = statusOf('cnic');
  const licenceStatus = statusOf('licence');
  const cityStatus = statusOf('city');
  const passwordStatus = statusOf('password');
  const confirmStatus = statusOf('confirmPassword', confirmReady);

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

          <form className="signup-form" noValidate onSubmit={handleSubmit}>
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
                error={submitted ? equipmentError : ''}
              />
            </FormSection>

            <FormSection title="Documents" hint="Clear photos or scans, so we can verify you">
              {DOCUMENTS.map(({ key, label, missing }) => (
                <DocumentUpload
                  key={key}
                  label={label}
                  file={documents[key]}
                  onChange={(file) => setDocuments({ ...documents, [key]: file })}
                  allowedTypes={DOCUMENT_TYPES}
                  hint="JPG, PNG or PDF · up to 5 MB"
                  progress={progress}
                  error={submitted ? missingDocumentError(missing) : ''}
                />
              ))}

              <AmbulancePhotos
                photos={photos}
                onChange={setPhotos}
                disabled={busy}
                error={submitted ? photosError : ''}
              />
            </FormSection>

            <FormSection title="Create a password" hint="To log in to the driver app">
              <SignupField
                label="Create password"
                icon={Lock}
                password
                name="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => { setPasswordFocused(false); leave('password'); }}
                status={passwordStatus}
                message={passwordStatus === 'error' ? errors.password : ''}
              >
                {(passwordFocused || form.password) && <PasswordStrength password={form.password} />}
              </SignupField>

              <SignupField
                label="Confirm password"
                icon={Lock}
                password
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={(e) => update('confirmPassword', e.target.value)}
                onBlur={() => leave('confirmPassword')}
                status={confirmStatus}
                message={messageFor(confirmStatus, errors.confirmPassword, 'Passwords match', '')}
              />
            </FormSection>

            <p className="signup-terms">
              By submitting, you agree to our <span>Terms</span> and confirm your documents are genuine.
            </p>

            {/* Next to the button, because on this long form the top is far away. */}
            {submitted && fieldCount + documentCount > 0 && (
              <p className="signup-alert" role="alert">
                <CircleAlert aria-hidden="true" />
                {attentionSummary(fieldCount, documentCount)}
              </p>
            )}

            {networkError && (
              <div className="signup-alert signup-alert--network" role="alert">
                <p>We could not submit your application. Check your connection and try again.</p>
                <button type="submit" className="signup-retry">Try again</button>
              </div>
            )}

            {serverError && <p className="signup-alert" role="alert">{serverError}</p>}

            {/* Never greyed out: pressing it with gaps shows what is missing. Locked only while sending. */}
            <button type="submit" className="signup-button" disabled={busy} aria-busy={busy}>
              {busy ? (
                <><LoaderCircle className="signup-spinner" aria-hidden="true" />Submitting…</>
              ) : (
                'Submit application'
              )}
            </button>
          </form>

          <p className="login-footer">
            Here to book instead? <Link to="/caller/signup">Patient sign up</Link>
          </p>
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
