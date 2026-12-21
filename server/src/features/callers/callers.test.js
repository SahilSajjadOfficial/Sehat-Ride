import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import request from 'supertest';
import { app } from '../../app.js';
import { mockDatabase, tokenFor } from '../../testUtils.js';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret';
});

afterEach(() => {
  vi.restoreAllMocks();
});

const admin = { role: 'admin', is_banned: false, approval: null };
const asAdmin = (req) => req.set('Authorization', tokenFor('admin'));

describe('callers role checks (NFR-7)', () => {
  it('returns 403 for a caller', async () => {
    mockDatabase();
    const res = await request(app).get('/api/callers').set('Authorization', tokenFor('caller'));
    expect(res.status).toBe(403);
  });
});

describe('GET /api/callers', () => {
  it('lists callers in the shape the client uses', async () => {
    mockDatabase({
      account: admin,
      results: [{ rows: [{ id: 2, full_name: 'Ayesha Khan', phone: '03001234567', is_banned: false, created_at: '2026-12-01' }] }],
    });

    const res = await asAdmin(request(app).get('/api/callers'));

    expect(res.body).toEqual([
      { id: 2, fullName: 'Ayesha Khan', phone: '03001234567', isBanned: false, joinedAt: '2026-12-01' },
    ]);
  });
});

describe('GET /api/callers/counts', () => {
  it('counts callers who are not banned', async () => {
    mockDatabase({ account: admin, results: [{ rows: [{ active: '3' }] }] });
    const res = await asAdmin(request(app).get('/api/callers/counts'));
    expect(res.body).toEqual({ active: 3 });
  });
});

describe('ban / reinstate', () => {
  it.each([['ban', true], ['reinstate', false]])('%s sets is_banned to %s', async (action, banned) => {
    const queries = mockDatabase({ account: admin, results: [{ rows: [{ is_banned: banned }] }] });

    const res = await asAdmin(request(app).patch(`/api/callers/2/${action}`));

    expect(res.body).toEqual({ isBanned: banned });
    expect(queries[0][1]).toEqual([2, banned]);
    expect(queries[0][0]).toContain("role = 'caller'"); // an admin or driver can't be banned here
  });

  it('returns 404 when the id is not a caller', async () => {
    mockDatabase({ account: admin, results: [{ rows: [] }] });
    const res = await asAdmin(request(app).patch('/api/callers/1/ban'));
    expect(res.status).toBe(404);
  });
});

// The ban takes effect on the very next request, even with a token that is still valid.
describe('a banned account is signed out (requireAuth)', () => {
  it('stops a banned caller with 403 + code banned', async () => {
    mockDatabase({ account: { role: 'caller', is_banned: true, approval: null } });

    const res = await request(app).get('/api/profile').set('Authorization', tokenFor('caller'));

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Your account is suspended', code: 'banned' });
  });

  it('stops a suspended driver with 403 + code banned', async () => {
    mockDatabase({ account: { role: 'driver', is_banned: false, approval: 'inactive' } });

    const res = await request(app).get('/api/profile').set('Authorization', tokenFor('driver'));

    expect(res.body.code).toBe('banned');
  });

  it('returns 401 when the account was deleted', async () => {
    mockDatabase({ account: null });
    const res = await request(app).get('/api/profile').set('Authorization', tokenFor('caller'));
    expect(res.status).toBe(401);
  });
});
