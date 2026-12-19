import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { z } from 'zod';
import { registerCaller, registerDriver, login } from './service.js';
import { httpError } from '../../middleware/errorHandler.js';

// Shared rules, also used by the profile feature.
export const fullNameSchema = z
  .string({ error: 'Full name is required' })
  .trim()
  .min(2, 'Full name must be at least 2 characters')
  .max(100, 'Full name must be at most 100 characters');

export const phoneSchema = z
  .string({ error: 'Phone number is required' })
  .trim()
  .regex(/^03\d{9}$/, 'Phone must be 11 digits, like 03001234567');

// Strong password: 8+ characters with a capital, a small letter, a number and a symbol.
// bcrypt only uses the first 72 bytes of a password, so we cap it there.
export const passwordSchema = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Z]/, 'Password must contain a capital letter (A-Z)')
  .regex(/[a-z]/, 'Password must contain a small letter (a-z)')
  .regex(/[0-9]/, 'Password must contain a number (0-9)')
  .regex(/[^A-Za-z0-9]/, 'Password must contain a symbol, like ! @ # $');

// ---------- Signup-only rules (docs/ui/screens/Create account — all states.png) ----------
// The profile feature still uses the older rules above.

// Letters and spaces only, at least 3 characters. Checks run in order; the first failure is shown.
const signupFullNameSchema = z
  .string({ error: 'Enter your full name' })
  .trim()
  .min(1, 'Enter your full name')
  .regex(/^[A-Za-z ]+$/, 'Use letters and spaces only')
  .min(3, 'Name is too short')
  .max(100, 'Name is too long');

// The 3 extra rules a password can meet (besides 8+ characters).
const passwordExtraRules = [
  (p) => /[A-Z]/.test(p) && /[a-z]/.test(p), // upper and lowercase letters
  (p) => /[0-9]/.test(p),                     // a number
  (p) => /[^A-Za-z0-9]/.test(p),              // a symbol
];

// "Good" or better: 8+ characters and at least 2 of the 3 extra rules.
const signupPasswordSchema = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .refine(
    (p) => passwordExtraRules.filter((rule) => rule(p)).length >= 2,
    'Password is too weak. Meet at least 3 of the rules, including 8+ characters',
  );

const registerSchema = z.object({
  fullName: signupFullNameSchema,
  phone: phoneSchema,
  password: signupPasswordSchema,
});

// ---------- Driver signup (docs/ui/screens/Register as a driver.png) ----------
// Same lists as client/src/driver/signup/driverSignupRules.js.

const CITIES = ['Peshawar', 'Mardan', 'Islamabad', 'Rawalpindi', 'Lahore', 'Karachi'];
const EQUIPMENT = ['oxygen', 'stretcher', 'defibrillator', 'iv_medicines', 'paramedic'];

const driverRegisterSchema = z.object({
  fullName: signupFullNameSchema,
  phone: phoneSchema,
  password: signupPasswordSchema,
  cnic: z.string({ error: 'Enter your CNIC number' }).regex(/^\d{13}$/, 'CNIC must be 13 digits'),
  licenceNo: z
    .string({ error: 'Enter your driving licence number' })
    .trim()
    .min(1, 'Enter your driving licence number')
    .max(50, 'Licence number is too long'),
  city: z.enum(CITIES, { error: 'Select your city' }),
  // A form sends one ticked item as a string and several as a list: always make it a list.
  equipment: z.preprocess(
    (value) => (value === undefined ? [] : [value].flat()),
    z.array(z.enum(EQUIPMENT, { error: 'Unknown equipment item' })).min(1, 'Tick at least one item'),
  ),
});

// Uploaded files are saved in server/uploads/drivers/ (not committed to git).
const UPLOAD_DIR = path.join(import.meta.dirname, '../../../uploads/drivers');
const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'application/pdf': '.pdf' };
const DOCUMENT_FIELDS = ['cnicFront', 'cnicBack', 'licence'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB, same as the client
const MIN_PHOTOS = 2;

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // Random name, so two drivers' "cnic.jpg" never overwrite each other.
    filename: (req, file, done) => done(null, `${randomUUID()}${EXTENSIONS[file.mimetype]}`),
  }),
  limits: { fileSize: MAX_FILE_SIZE },
  // Documents may be JPG, PNG or PDF; ambulance photos only JPG or PNG.
  fileFilter: (req, file, done) => {
    const allowed = file.fieldname === 'photos' ? ['image/jpeg', 'image/png'] : Object.keys(EXTENSIONS);
    if (allowed.includes(file.mimetype)) return done(null, true);
    done(httpError(400, 'This file type is not allowed'));
  },
}).fields([
  { name: 'cnicFront', maxCount: 1 },
  { name: 'cnicBack', maxCount: 1 },
  { name: 'licence', maxCount: 1 },
  { name: 'photos', maxCount: 4 },
]);

// Runs multer and turns its errors (file too big, too many files) into a clear 400.
function uploadDriverFiles(req, res, next) {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE'
        ? 'File is too large. Maximum size is 5 MB'
        : 'Too many files uploaded';
      return next(httpError(400, message));
    }
    next(err);
  });
}

// Checks every document and enough photos arrived; returns the paths to store.
// Paths are relative to the server folder, e.g. "uploads/drivers/<id>.jpg".
function driverFilePaths(files = {}) {
  const stored = (file) => `uploads/drivers/${file.filename}`;
  const labels = { cnicFront: 'CNIC (front)', cnicBack: 'CNIC (back)', licence: 'driving licence' };
  for (const field of DOCUMENT_FIELDS) {
    if (!files[field]) throw httpError(400, `Please upload your ${labels[field]}`);
  }
  const photos = files.photos ?? [];
  if (photos.length < MIN_PHOTOS) throw httpError(400, `Add at least ${MIN_PHOTOS} ambulance photos`);
  return {
    cnicFront: stored(files.cnicFront[0]),
    cnicBack: stored(files.cnicBack[0]),
    licence: stored(files.licence[0]),
    photos: photos.map(stored),
  };
}

// If signup fails, delete the files that were already saved, so none are left orphaned.
async function deleteUploads(files = {}) {
  const all = Object.values(files).flat();
  await Promise.all(all.map((file) => unlink(file.path).catch(() => {})));
}

const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

export const authRoutes = Router();

// Anyone may sign up as a caller.
authRoutes.post('/caller/register', async (req, res) => {
  const data = registerSchema.parse(req.body ?? {});
  const result = await registerCaller(data);
  res.status(201).json(result);
});

// Anyone may apply as a driver. Sent as multipart/form-data (text fields + files).
// The account starts 'pending': no token is given until an admin approves it.
authRoutes.post('/driver/register', uploadDriverFiles, async (req, res) => {
  try {
    const data = driverRegisterSchema.parse(req.body ?? {});
    const files = driverFilePaths(req.files);
    const result = await registerDriver(data, files);
    res.status(201).json(result);
  } catch (err) {
    await deleteUploads(req.files);
    throw err; // errorHandler sends the message
  }
});

// One login door per role: /caller/login, /driver/login, /admin/login.
// Each door only lets its own role in, e.g. a caller cannot use the driver door.
for (const role of ['caller', 'driver', 'admin']) {
  authRoutes.post(`/${role}/login`, async (req, res) => {
    const data = loginSchema.parse(req.body ?? {});
    const result = await login(data, [role]);
    res.json(result);
  });
}
