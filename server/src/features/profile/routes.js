import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireRole } from '../../middleware/requireRole.js';
import { fullNameSchema, phoneSchema, passwordSchema } from '../auth/routes.js';
import { getProfile, updateProfile, changePassword } from './service.js';

const updateSchema = z.object({
  fullName: fullNameSchema,
  phone: phoneSchema,
});

const passwordChangeSchema = z
  .object({
    currentPassword: z
      .string({ error: 'Current password is required' })
      .min(1, 'Current password is required'),
    newPassword: passwordSchema,
  })
  // Re-using the old password is not a real change.
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New password must be different from the current password',
  });

export const profileRoutes = Router();

// Every profile route: must be logged in AND be a caller (FR-1.1, NFR-7).
profileRoutes.use(requireAuth, requireRole('caller'));

profileRoutes.get('/', async (req, res) => {
  res.json(await getProfile(req.user.id));
});

profileRoutes.put('/', async (req, res) => {
  const data = updateSchema.parse(req.body ?? {});
  res.json(await updateProfile(req.user.id, data));
});

profileRoutes.put('/password', async (req, res) => {
  const data = passwordChangeSchema.parse(req.body ?? {});
  await changePassword(req.user.id, data);
  res.json({ message: 'Password changed' });
});
