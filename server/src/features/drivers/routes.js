import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireRole } from '../../middleware/requireRole.js';
import { httpError } from '../../middleware/errorHandler.js';
import {
  listDrivers, countDrivers, getDriver, driverFilePath, changeApproval, rejectDriver,
} from './service.js';

const listQuerySchema = z.object({
  approval: z.enum(['pending', 'approved', 'inactive'], { error: 'Unknown approval state' }).optional(),
});

// The reasons an admin can tick. Same list as client/src/admin/drivers/RejectDialog.jsx.
export const REJECTION_REASONS = [
  'CNIC photo is unclear or cut off',
  'Driving licence is unreadable or expired',
  'Ambulance photos are missing or unclear',
  'Details do not match the documents',
];

// At least one ticked reason or a note, so the driver always learns what to fix.
const rejectSchema = z
  .object({
    reasons: z.array(z.enum(REJECTION_REASONS, { error: 'Unknown reason' })).default([]),
    note: z.string().trim().max(300, 'Note must be at most 300 characters').default(''),
  })
  .refine((data) => data.reasons.length > 0 || data.note, {
    message: 'Pick at least one reason or write a note',
  });

// ":id" in the URL must be a whole positive number.
const idSchema = z.coerce.number({ error: 'Invalid driver id' }).int().positive('Invalid driver id');

export const driverRoutes = Router();

// Every route here is for admins only (FR-5.1, NFR-7).
driverRoutes.use(requireAuth, requireRole('admin'));

driverRoutes.get('/', async (req, res) => {
  const { approval } = listQuerySchema.parse(req.query);
  res.json(await listDrivers(approval));
});

// Must come before "/:id", or "counts" would be read as an id.
driverRoutes.get('/counts', async (req, res) => {
  res.json(await countDrivers());
});

driverRoutes.get('/:id', async (req, res) => {
  res.json(await getDriver(idSchema.parse(req.params.id)));
});

// One uploaded document or photo, sent as the file itself.
// If the file is missing on disk, send a plain 404 (the default error would show the server's folders).
driverRoutes.get('/:id/files/:name', async (req, res, next) => {
  const filePath = await driverFilePath(idSchema.parse(req.params.id), req.params.name);
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) next(httpError(404, 'File not found'));
  });
});

driverRoutes.patch('/:id/approve', async (req, res) => {
  res.json(await changeApproval(idSchema.parse(req.params.id), 'pending', 'approved'));
});

// Ban = 'inactive': the driver is signed out and cannot log in (see middleware/requireAuth.js).
driverRoutes.patch('/:id/ban', async (req, res) => {
  res.json(await changeApproval(idSchema.parse(req.params.id), 'approved', 'inactive'));
});

driverRoutes.patch('/:id/reinstate', async (req, res) => {
  res.json(await changeApproval(idSchema.parse(req.params.id), 'inactive', 'approved'));
});

// Reject a pending application with reasons. The driver can fix them and apply again.
driverRoutes.patch('/:id/reject', async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const data = rejectSchema.parse(req.body ?? {});
  res.json(await rejectDriver(id, data));
});
