import { Router } from 'express';
import { z } from 'zod';
import { registerCaller, login } from './service.js';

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

const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

export const authRoutes = Router();

// Anyone may sign up as a caller. (Driver signup is a separate feature.)
authRoutes.post('/caller/register', async (req, res) => {
  const data = registerSchema.parse(req.body ?? {});
  const result = await registerCaller(data);
  res.status(201).json(result);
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
