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

const registerSchema = z.object({
  fullName: fullNameSchema,
  phone: phoneSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

export const authRoutes = Router();

// Anyone may sign up; the account is always a caller.
authRoutes.post('/register', async (req, res) => {
  const data = registerSchema.parse(req.body ?? {});
  const result = await registerCaller(data);
  res.status(201).json(result);
});

// Public login page: callers and drivers only.
authRoutes.post('/login', async (req, res) => {
  const data = loginSchema.parse(req.body ?? {});
  const result = await login(data, ['caller', 'driver']);
  res.json(result);
});

// Separate admin login page: admins only.
authRoutes.post('/admin/login', async (req, res) => {
  const data = loginSchema.parse(req.body ?? {});
  const result = await login(data, ['admin']);
  res.json(result);
});
