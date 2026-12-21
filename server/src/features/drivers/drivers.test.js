import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import request from 'supertest';
import { app } from '../../app.js';
import { mockDatabase, tokenFor } from '../../testUtils.js';

// The database is faked (see testUtils.js), so these tests never touch Neon.
beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret';
});

afterEach(() => {
  vi.restoreAllMocks();
});

const admin = { role: 'admin', is_banned: false, approval: null };
const asAdmin = (req) => req.set('Authorization', tokenFor('admin'));

const driverRow = {
  id: 7, full_name: 'Imran Ali', phone: '03111234567', city: 'Peshawar', level: 'ALS',
  approval: 'pending', created_at: '2026-12-19T10:00:00.000Z',
  cnic: '1730112345671', licence_no: 'PSH-1', equipment: ['oxygen', 'defibrillator', 'paramedic'],
  cnic_front_path: 'uploads/drivers/front.jpg', cnic_back_path: 'uploads/drivers/back.jpg',
  licence_path: 'uploads/drivers/licence.pdf', photo_paths: ['uploads/drivers/p1.jpg', 'uploads/drivers/p2.jpg'],
};

describe('drivers role checks (NFR-7)', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/drivers');
    expect(res.status).toBe(401);
  });

  it.each([
    ['caller', { role: 'caller', is_banned: false, approval: null }],
    ['driver', { role: 'driver', is_banned: false, approval: 'approved' }],
  ])('returns 403 for a %s', async (role, account) => {
    mockDatabase({ account });
    const res = await request(app).get('/api/drivers').set('Authorization', tokenFor(role));
    expect(res.status).toBe(403);
  });
});

describe('GET /api/drivers', () => {
  it('lists pending applications in the shape the client uses', async () => {
    const queries = mockDatabase({ account: admin, results: [{ rows: [driverRow] }] });

    const res = await asAdmin(request(app).get('/api/drivers?approval=pending'));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{
      id: 7, fullName: 'Imran Ali', phone: '03111234567', city: 'Peshawar', level: 'ALS',
      approval: 'pending', submittedAt: '2026-12-19T10:00:00.000Z',
    }]);
    expect(queries[0][1]).toEqual(['pending']);
  });

  it('without approval lists every approved or suspended driver', async () => {
    const queries = mockDatabase({ account: admin });

    await asAdmin(request(app).get('/api/drivers'));

    expect(queries[0][0]).toContain("approval IN ('approved', 'inactive')");
  });

  it('rejects an unknown approval with 400', async () => {
    mockDatabase({ account: admin });
    const res = await asAdmin(request(app).get('/api/drivers?approval=deleted'));
    expect(res.status).toBe(400);
  });
});

describe('GET /api/drivers/counts', () => {
  it('returns numbers (Postgres sends counts as text)', async () => {
    mockDatabase({ account: admin, results: [{ rows: [{ pending: '3', active: '2' }] }] });

    const res = await asAdmin(request(app).get('/api/drivers/counts'));

    expect(res.body).toEqual({ pending: 3, active: 2 });
  });
});

describe('GET /api/drivers/:id', () => {
  it('sends details with bare file names, never server paths', async () => {
    mockDatabase({ account: admin, results: [{ rows: [driverRow] }] });

    const res = await asAdmin(request(app).get('/api/drivers/7'));

    expect(res.body.cnic).toBe('1730112345671');
    expect(res.body.equipment).toEqual(['oxygen', 'defibrillator', 'paramedic']);
    expect(res.body.files).toEqual({
      cnicFront: 'front.jpg', cnicBack: 'back.jpg', licence: 'licence.pdf', photos: ['p1.jpg', 'p2.jpg'],
    });
  });

  it('returns 404 for an unknown driver', async () => {
    mockDatabase({ account: admin, results: [{ rows: [] }] });
    const res = await asAdmin(request(app).get('/api/drivers/99'));
    expect(res.status).toBe(404);
  });

  it('returns 400 for an id that is not a number', async () => {
    mockDatabase({ account: admin });
    const res = await asAdmin(request(app).get('/api/drivers/abc'));
    expect(res.status).toBe(400);
  });
});

describe('GET /api/drivers/:id/files/:name', () => {
  it("refuses a file that is not this driver's", async () => {
    mockDatabase({ account: admin, results: [{ rows: [driverRow] }] });

    const res = await asAdmin(request(app).get(`/api/drivers/7/files/${encodeURIComponent('../../.env')}`));

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('File not found');
  });

  it('sends a plain 404 when the file is missing on disk', async () => {
    mockDatabase({ account: admin, results: [{ rows: [{ ...driverRow, cnic_front_path: 'uploads/drivers/gone.jpg' }] }] });

    const res = await asAdmin(request(app).get('/api/drivers/7/files/gone.jpg'));

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('File not found');
  });
});

describe('approve / ban / reinstate', () => {
  it.each([
    ['approve', 'pending', 'approved'],
    ['ban', 'approved', 'inactive'],
    ['reinstate', 'inactive', 'approved'],
  ])('%s moves %s → %s', async (action, from, to) => {
    const queries = mockDatabase({ account: admin, results: [{ rows: [{ approval: to }] }] });

    const res = await asAdmin(request(app).patch(`/api/drivers/7/${action}`));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ approval: to });
    expect(queries[0][1]).toEqual([7, from, to]);
  });

  it('returns 409 when the driver is not in the expected state (e.g. approving twice)', async () => {
    mockDatabase({ account: admin, results: [{ rows: [] }, { rows: [{ ...driverRow, approval: 'approved' }] }] });

    const res = await asAdmin(request(app).patch('/api/drivers/7/approve'));

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('This driver is not pending');
  });

  it('returns 404 for an unknown driver', async () => {
    mockDatabase({ account: admin, results: [{ rows: [] }, { rows: [] }] });
    const res = await asAdmin(request(app).patch('/api/drivers/99/ban'));
    expect(res.status).toBe(404);
  });
});

describe('PATCH /api/drivers/:id/reject', () => {
  const reject = (body) => asAdmin(request(app).patch('/api/drivers/7/reject').send(body));

  it('saves the reasons and keeps the application (nothing deleted)', async () => {
    const queries = mockDatabase({ account: admin, results: [{ rows: [{ approval: 'rejected' }] }] });

    const res = await reject({ reasons: ['CNIC photo is unclear or cut off'], note: 'Retake in daylight' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ approval: 'rejected' });
    expect(queries[0][1]).toEqual([7, ['CNIC photo is unclear or cut off'], 'Retake in daylight']);
    expect(queries.some(([sql]) => sql.includes('DELETE'))).toBe(false);
  });

  it('accepts a note without ticked reasons', async () => {
    mockDatabase({ account: admin, results: [{ rows: [{ approval: 'rejected' }] }] });
    const res = await reject({ note: 'Photos are of a different vehicle' });
    expect(res.status).toBe(200);
  });

  it('needs at least one reason or a note', async () => {
    mockDatabase({ account: admin });

    const res = await reject({ reasons: [], note: '   ' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Pick at least one reason or write a note');
  });

  it('refuses a reason that is not on the list', async () => {
    mockDatabase({ account: admin });
    const res = await reject({ reasons: ['I do not like them'] });
    expect(res.status).toBe(400);
  });

  it('refuses to reject a driver who is not pending', async () => {
    mockDatabase({ account: admin, results: [{ rows: [] }, { rows: [{ ...driverRow, approval: 'approved' }] }] });

    const res = await reject({ reasons: ['Details do not match the documents'] });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Only a pending application can be rejected');
  });
});
