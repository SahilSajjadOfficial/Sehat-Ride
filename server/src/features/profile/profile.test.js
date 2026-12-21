import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { app } from '../../app.js';
import { mockDatabase, tokenFor } from '../../testUtils.js';

// We fake pool.query so tests run without a real database.
beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret';
});

afterEach(() => {
  vi.restoreAllMocks();
});

const callerRow = { id: 1, full_name: 'Ali Khan', phone: '03001234567', role: 'caller' };

describe('profile role checks (NFR-7)', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/profile');

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Please log in');
  });

  it('returns 401 for a fake token', async () => {
    const fake = `Bearer ${jwt.sign({ id: 1, role: 'caller' }, 'wrong-secret')}`;

    const res = await request(app).get('/api/profile').set('Authorization', fake);

    expect(res.status).toBe(401);
  });

  it('returns 403 for a driver', async () => {
    mockDatabase({ account: { role: 'driver', is_banned: false, approval: 'approved' } });

    const res = await request(app).get('/api/profile').set('Authorization', tokenFor('driver'));

    expect(res.status).toBe(403);
  });

  it('returns 403 for an admin', async () => {
    mockDatabase({ account: { role: 'admin', is_banned: false, approval: null } });

    const res = await request(app).get('/api/profile').set('Authorization', tokenFor('admin'));

    expect(res.status).toBe(403);
  });
});

describe('GET /api/profile', () => {
  it('returns the caller profile without the password hash', async () => {
    mockDatabase({ results: [{ rows: [callerRow] }] });

    const res = await request(app).get('/api/profile').set('Authorization', tokenFor('caller'));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 1, fullName: 'Ali Khan', phone: '03001234567', role: 'caller' });
  });
});

describe('PUT /api/profile', () => {
  it('updates name and phone', async () => {
    const updated = { ...callerRow, full_name: 'Ali Ahmad', phone: '03111234567' };
    mockDatabase({ results: [{ rows: [updated] }] });

    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', tokenFor('caller'))
      .send({ fullName: 'Ali Ahmad', phone: '03111234567' });

    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('Ali Ahmad');
    expect(res.body.phone).toBe('03111234567');
  });

  it('rejects a bad phone with 400', async () => {
    mockDatabase();

    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', tokenFor('caller'))
      .send({ fullName: 'Ali Ahmad', phone: '123' });

    expect(res.status).toBe(400);
  });

  it('rejects a phone used by another account with 409', async () => {
    const duplicate = Object.assign(new Error('duplicate key'), { code: '23505' });
    mockDatabase({ results: [duplicate] });

    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', tokenFor('caller'))
      .send({ fullName: 'Ali Ahmad', phone: '03111234567' });

    expect(res.status).toBe(409);
  });
});

describe('PUT /api/profile/password', () => {
  it('changes the password when the current one is right', async () => {
    const oldHash = await bcrypt.hash('secret123', 10);
    const queries = mockDatabase({
      results: [{ rows: [{ password_hash: oldHash }] }, { rows: [] }], // SELECT, then UPDATE
    });

    const res = await request(app)
      .put('/api/profile/password')
      .set('Authorization', tokenFor('caller'))
      .send({ currentPassword: 'secret123', newPassword: 'NewSecret@456' });

    expect(res.status).toBe(200);
    const savedHash = queries[1][1][0];
    expect(await bcrypt.compare('NewSecret@456', savedHash)).toBe(true);
  });

  it('returns 400 when the current password is wrong', async () => {
    const oldHash = await bcrypt.hash('secret123', 10);
    mockDatabase({ results: [{ rows: [{ password_hash: oldHash }] }] });

    const res = await request(app)
      .put('/api/profile/password')
      .set('Authorization', tokenFor('caller'))
      .send({ currentPassword: 'wrongpass', newPassword: 'NewSecret@456' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Current password is wrong');
  });

  it('rejects a new password that is the same as the current one with 400', async () => {
    const queries = mockDatabase();

    const res = await request(app)
      .put('/api/profile/password')
      .set('Authorization', tokenFor('caller'))
      .send({ currentPassword: 'Secret@123', newPassword: 'Secret@123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('New password must be different from the current password');
    expect(queries).toEqual([]); // nothing was changed in the database
  });

  it('rejects a short new password with 400', async () => {
    mockDatabase();

    const res = await request(app)
      .put('/api/profile/password')
      .set('Authorization', tokenFor('caller'))
      .send({ currentPassword: 'secret123', newPassword: 'short' });

    expect(res.status).toBe(400);
  });
});
