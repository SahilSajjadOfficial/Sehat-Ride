import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireRole } from '../../middleware/requireRole.js';
import {
  listHospitals, saveHospital, setActive, listUnits, createUnit, renameUnit,
} from './service.js';

// The area a hospital must be inside. Same box as client/src/admin/hospitals/hospitalRules.js.
// The server checks again because anyone can send a request without our form.
export const PESHAWAR_BOUNDS = { minLat: 33.8, maxLat: 34.2, minLng: 71.3, maxLng: 71.8 };

const inPeshawar = ({ lat, lng }) => lat >= PESHAWAR_BOUNDS.minLat && lat <= PESHAWAR_BOUNDS.maxLat
  && lng >= PESHAWAR_BOUNDS.minLng && lng <= PESHAWAR_BOUNDS.maxLng;

const hospitalSchema = z
  .object({
    name: z.string({ error: 'Enter the hospital name' }).trim()
      .min(1, 'Enter the hospital name').max(120, 'Name must be at most 120 characters'),
    edTier: z.number({ error: 'Choose an ED tier' }).int('Choose an ED tier')
      .min(1, 'Choose an ED tier').max(3, 'Choose an ED tier'),
    lat: z.number({ error: 'Click the map to set the location' }),
    lng: z.number({ error: 'Click the map to set the location' }),
    // The units switched on. Repeated ids are removed.
    unitIds: z.array(z.number().int().positive(), { error: 'Unknown unit type' })
      .default([]).transform((ids) => [...new Set(ids)]),
  })
  .refine(inPeshawar, { message: 'Those coordinates are outside Peshawar' });

const unitSchema = z.object({
  name: z.string({ error: 'Enter the unit name' }).trim()
    .min(1, 'Enter the unit name').max(60, 'Name must be at most 60 characters'),
});

const idSchema = z.coerce.number({ error: 'Invalid id' }).int().positive('Invalid id');

export const hospitalRoutes = Router();

// Admins only (FR-5.3, NFR-7).
hospitalRoutes.use(requireAuth, requireRole('admin'));

hospitalRoutes.get('/', async (req, res) => {
  res.json(await listHospitals());
});

// Unit types. Must come before "/:id", or "units" would be read as an id.
hospitalRoutes.get('/units', async (req, res) => {
  res.json(await listUnits());
});

hospitalRoutes.post('/units', async (req, res) => {
  res.status(201).json(await createUnit(unitSchema.parse(req.body).name));
});

hospitalRoutes.put('/units/:id', async (req, res) => {
  res.json(await renameUnit(idSchema.parse(req.params.id), unitSchema.parse(req.body).name));
});

// Hospitals.
hospitalRoutes.post('/', async (req, res) => {
  res.status(201).json(await saveHospital(null, hospitalSchema.parse(req.body)));
});

hospitalRoutes.put('/:id', async (req, res) => {
  res.json(await saveHospital(idSchema.parse(req.params.id), hospitalSchema.parse(req.body)));
});

hospitalRoutes.patch('/:id/deactivate', async (req, res) => {
  res.json(await setActive(idSchema.parse(req.params.id), false));
});

hospitalRoutes.patch('/:id/reactivate', async (req, res) => {
  res.json(await setActive(idSchema.parse(req.params.id), true));
});
