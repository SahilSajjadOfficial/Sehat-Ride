import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import request from 'supertest';
import { app } from '../../app.js';
import { pool } from '../../db.js';
import { mockDatabase, tokenFor } from '../../testUtils.js';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret';
});

afterEach(() => {
  vi.restoreAllMocks();
});

const admin = { role: 'admin', is_banned: false, approval: null };
const asAdmin = (req) => req.set('Authorization', tokenFor('admin'));

// A hospital row as Postgres returns it from HOSPITAL_SELECT.
const lrhRow = {
  id: 1, name: 'Lady Reading Hospital', ed_tier: 1, is_active: true, lat: 34.0089, lng: 71.5785,
  units: [{ id: 2, name: 'Cardiac Cath Lab', isActive: true }],
};

// A valid add/edit form.
const form = { name: 'Lady Reading Hospital', edTier: 1, lat: 34.0089, lng: 71.5785, unitIds: [2, 2] };

// Fakes the one connection a save transaction uses. failOn = SQL text that should throw `error`.
// The login check (requireAuth) still goes through pool.query, faked by mockDatabase.
function mockTransaction({ failOn, error, savedId = 1 } = {}) {
  mockDatabase({ account: admin });
  const query = vi.fn(async (sql) => {
    if (failOn && sql.includes(failOn)) throw error;
    if (sql.includes('RETURNING id')) return { rows: savedId ? [{ id: savedId }] : [] };
    if (sql.includes('WHERE h.id = $1')) return { rows: [lrhRow] };
    return { rows: [] };
  });
  const release = vi.fn();
  vi.spyOn(pool, 'connect').mockResolvedValue({ query, release });
  return { query, release };
}

// First word(s) of each SQL sent, to check the order of a transaction.
const sqlOf = (query) => query.mock.calls.map(([sql]) => sql.trim().split(/\s+/).slice(0, 2).join(' '));

describe('hospitals role checks (NFR-7)', () => {
  it.each(['caller', 'driver'])('returns 403 for a %s', async (role) => {
    mockDatabase({ account: { role, is_banned: false, approval: role === 'driver' ? 'approved' : null } });
    const res = await request(app).get('/api/hospitals').set('Authorization', tokenFor(role));
    expect(res.status).toBe(403);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/hospitals');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/hospitals', () => {
  it('lists hospitals in the shape the client uses', async () => {
    mockDatabase({ account: admin, results: [{ rows: [lrhRow] }] });

    const res = await asAdmin(request(app).get('/api/hospitals'));

    expect(res.body).toEqual([{
      id: 1, name: 'Lady Reading Hospital', edTier: 1, isActive: true, lat: 34.0089, lng: 71.5785,
      units: [{ id: 2, name: 'Cardiac Cath Lab', isActive: true }],
    }]);
  });
});

describe('POST /api/hospitals', () => {
  it('saves the hospital and its units in one transaction', async () => {
    const { query, release } = mockTransaction();

    const res = await asAdmin(request(app).post('/api/hospitals').send(form));

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Lady Reading Hospital');
    expect(sqlOf(query)).toEqual(['BEGIN', 'INSERT INTO', 'UPDATE hospital_units', 'INSERT INTO', 'SELECT h.id,', 'COMMIT']);
    // Longitude goes first into ST_MakePoint; the repeated unit id is sent once.
    expect(query.mock.calls[1][1]).toEqual(['Lady Reading Hospital', 71.5785, 34.0089, 1]);
    expect(query.mock.calls[2][1]).toEqual([1, [2]]);
    expect(release).toHaveBeenCalled();
  });

  it.each([
    [{ ...form, name: '  ' }, 'Enter the hospital name'],
    [{ ...form, edTier: 4 }, 'Choose an ED tier'],
    [{ ...form, edTier: undefined }, 'Choose an ED tier'],
    [{ ...form, lat: undefined, lng: undefined }, 'Click the map to set the location'],
    [{ ...form, lat: 31.52, lng: 74.36 }, 'Those coordinates are outside Peshawar'],
  ])('rejects a bad form with 400 (%#)', async (body, message) => {
    mockDatabase({ account: admin });

    const res = await asAdmin(request(app).post('/api/hospitals').send(body));

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });

  it('returns 409 for a name that is already used, and rolls back', async () => {
    const duplicate = Object.assign(new Error('duplicate key'), { code: '23505', constraint: 'hospitals_name_key' });
    const { query } = mockTransaction({ failOn: 'INSERT INTO hospitals', error: duplicate });

    const res = await asAdmin(request(app).post('/api/hospitals').send(form));

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('A hospital with this name already exists');
    expect(sqlOf(query).at(-1)).toBe('ROLLBACK');
  });

  it('returns 400 for a unit id that does not exist', async () => {
    const missing = Object.assign(new Error('foreign key'), { code: '23503' });
    mockTransaction({ failOn: 'INSERT INTO hospital_units', error: missing });

    const res = await asAdmin(request(app).post('/api/hospitals').send(form));

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Unknown unit type');
  });
});

describe('PUT /api/hospitals/:id', () => {
  it('updates the hospital', async () => {
    const { query } = mockTransaction();

    const res = await asAdmin(request(app).put('/api/hospitals/1').send(form));

    expect(res.status).toBe(200);
    expect(sqlOf(query)[1]).toBe('UPDATE hospitals');
    expect(query.mock.calls[1][1].at(-1)).toBe(1); // WHERE id = 1
  });

  it('returns 404 for a hospital that does not exist', async () => {
    mockTransaction({ savedId: null });
    const res = await asAdmin(request(app).put('/api/hospitals/99').send(form));
    expect(res.status).toBe(404);
  });
});

describe('deactivate / reactivate', () => {
  it.each([['deactivate', false], ['reactivate', true]])('%s sets is_active to %s', async (action, active) => {
    const queries = mockDatabase({ account: admin, results: [{ rows: [{ is_active: active }] }] });

    const res = await asAdmin(request(app).patch(`/api/hospitals/1/${action}`));

    expect(res.body).toEqual({ isActive: active });
    expect(queries[0][1]).toEqual([1, active]);
  });

  it('returns 404 for a hospital that does not exist', async () => {
    mockDatabase({ account: admin, results: [{ rows: [] }] });
    const res = await asAdmin(request(app).patch('/api/hospitals/99/deactivate'));
    expect(res.status).toBe(404);
  });
});

describe('unit types', () => {
  it('lists unit types with how many hospitals list each', async () => {
    mockDatabase({ account: admin, results: [{ rows: [{ id: 1, name: 'Burn Centre', hospital_count: '3' }] }] });
    const res = await asAdmin(request(app).get('/api/hospitals/units'));
    expect(res.body).toEqual([{ id: 1, name: 'Burn Centre', hospitalCount: 3 }]);
  });

  it('adds a unit type', async () => {
    mockDatabase({ account: admin, results: [{ rows: [{ id: 7, name: 'Neurosurgery' }] }] });
    const res = await asAdmin(request(app).post('/api/hospitals/units').send({ name: ' Neurosurgery ' }));
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 7, name: 'Neurosurgery', hospitalCount: 0 });
  });

  it('returns 409 for a unit name that already exists', async () => {
    const duplicate = Object.assign(new Error('duplicate key'), { code: '23505', constraint: 'specialty_units_name_key' });
    mockDatabase({ account: admin, results: [duplicate] });
    const res = await asAdmin(request(app).post('/api/hospitals/units').send({ name: 'burn centre' }));
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('That unit type already exists');
  });

  it('rejects an empty unit name', async () => {
    mockDatabase({ account: admin });
    const res = await asAdmin(request(app).post('/api/hospitals/units').send({ name: '' }));
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Enter the unit name');
  });

  it('renames a unit type', async () => {
    const queries = mockDatabase({ account: admin, results: [{ rows: [{ id: 1, name: 'Burns Unit' }] }] });
    const res = await asAdmin(request(app).put('/api/hospitals/units/1').send({ name: 'Burns Unit' }));
    expect(res.body).toEqual({ id: 1, name: 'Burns Unit' });
    expect(queries[0][1]).toEqual([1, 'Burns Unit']);
  });

  it('returns 404 when renaming a unit type that does not exist', async () => {
    mockDatabase({ account: admin, results: [{ rows: [] }] });
    const res = await asAdmin(request(app).put('/api/hospitals/units/99').send({ name: 'X' }));
    expect(res.status).toBe(404);
  });
});
