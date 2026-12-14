// Driver registration rules. Messages come from docs/ui/screens/Register as a driver.png.
// Each validate function returns '' when the value is fine, or the error message to show.
// Name, phone and password use the same rules as caller signup (shared/auth/signupRules.js).

// ---------- CNIC (13 digits, shown as 00000-0000000-0) ----------

// Keeps only digits, at most 13, so letters and extra digits can't be typed.
export function cleanCnic(input) {
  return input.replace(/\D/g, '').slice(0, 13);
}

// "3520212345671" → "35202-1234567-1" (dashes appear as you type).
export function formatCnic(digits) {
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function validateCnic(digits) {
  if (!digits) return 'Enter your CNIC number';
  if (digits.length !== 13) return 'CNIC must be 13 digits';
  return '';
}

// ---------- Licence and city ----------

export function validateLicence(value) {
  if (!value.trim()) return 'Enter your driving licence number';
  return '';
}

// Cities the service runs in. The hospital registry starts with Peshawar.
export const CITIES = ['Peshawar', 'Mardan', 'Islamabad', 'Rawalpindi', 'Lahore', 'Karachi'];

export function validateCity(city) {
  if (!city) return 'Select your city';
  return '';
}

// ---------- Equipment → BLS / ALS ----------

// key = the name stored later; label = what the driver sees.
export const EQUIPMENT = [
  { key: 'oxygen', label: 'Oxygen' },
  { key: 'stretcher', label: 'Stretcher + first-aid kit' },
  { key: 'defibrillator', label: 'Heart monitor / defibrillator' },
  { key: 'iv_medicines', label: 'IV medicines' },
  { key: 'paramedic', label: 'Trained paramedic on board' },
];

// A defibrillator AND a trained paramedic together make it Advanced Life Support.
// Anything else (even nothing ticked) is Basic Life Support.
export function ambulanceLevel(selected) {
  return selected.includes('defibrillator') && selected.includes('paramedic') ? 'ALS' : 'BLS';
}

export function validateEquipment(selected) {
  if (selected.length === 0) return 'Tick at least one item';
  return '';
}

// ---------- Files ----------

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const DOCUMENT_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
export const PHOTO_TYPES = ['image/jpeg', 'image/png'];
export const MIN_PHOTOS = 2;
export const MAX_PHOTOS = 4;

// Checked in the browser before anything is sent. Returns null when the file is fine,
// otherwise { title, detail } for the red error box.
export function checkFile(file, allowedTypes) {
  if (!allowedTypes.includes(file.type)) {
    const names = allowedTypes.includes('application/pdf') ? 'JPG, PNG or PDF' : 'JPG or PNG';
    return { title: 'This file type is not allowed', detail: `Use a ${names} file.` };
  }
  if (file.size > MAX_FILE_SIZE) {
    return { title: 'File is too large', detail: 'Maximum size is 5 MB. Choose a smaller file.' };
  }
  return null;
}

// 1468006 → "1.4 MB", 30720 → "30 KB" (shown under an uploaded file's name).
export function formatFileSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// label is how the page names the document, e.g. "driving licence" or "CNIC (front)".
export function missingDocumentError(label) {
  return `Please upload your ${label}`;
}

export function validatePhotos(count) {
  if (count < MIN_PHOTOS) return `Add at least ${MIN_PHOTOS} ambulance photos`;
  return '';
}

// ---------- Summary above the Submit button ----------

// (3, 1) → "3 fields and 1 document need your attention"
export function attentionSummary(fieldCount, documentCount) {
  const parts = [];
  if (fieldCount) parts.push(fieldCount === 1 ? '1 field' : `${fieldCount} fields`);
  if (documentCount) parts.push(documentCount === 1 ? '1 document' : `${documentCount} documents`);
  if (parts.length === 0) return '';
  const total = fieldCount + documentCount;
  return `${parts.join(' and ')} ${total === 1 ? 'needs' : 'need'} your attention`;
}
