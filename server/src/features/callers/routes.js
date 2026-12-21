import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireRole } from '../../middleware/requireRole.js';
import { listCallers, countCallers, setBanned } from './service.js';

const idSchema = z.coerce.number({ error: 'Invalid caller id' }).int().positive('Invalid caller id');

export const callerRoutes = Router();

// Admins only (NFR-7).
callerRoutes.use(requireAuth, requireRole('admin'));

callerRoutes.get('/', async (req, res) => {
  res.json(await listCallers());
});

callerRoutes.get('/counts', async (req, res) => {
  res.json(await countCallers());
});

// A banned caller is signed out and cannot log in (see middleware/requireAuth.js).
callerRoutes.patch('/:id/ban', async (req, res) => {
  res.json(await setBanned(idSchema.parse(req.params.id), true));
});

callerRoutes.patch('/:id/reinstate', async (req, res) => {
  res.json(await setBanned(idSchema.parse(req.params.id), false));
});
