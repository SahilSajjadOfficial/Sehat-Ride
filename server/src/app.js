import express from 'express';
import { pool } from './db.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRoutes } from './features/auth/routes.js';
import { profileRoutes } from './features/profile/routes.js';
import { driverRoutes } from './features/drivers/routes.js';
import { callerRoutes } from './features/callers/routes.js';
import { hospitalRoutes } from './features/hospitals/routes.js';

// Builds the Express app but does not start it, so tests can use it directly.
export const app = express();

app.use(express.json());

// Is the server up, and can it reach the database?
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    console.error('Database check failed:', err.message);
    res.status(503).json({ status: 'error', db: 'disconnected' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/callers', callerRoutes);
app.use('/api/hospitals', hospitalRoutes);

// Must be added after all routes.
app.use(errorHandler);
