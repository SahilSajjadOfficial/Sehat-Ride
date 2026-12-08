import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { app } from '../../app.js';
import { pool } from '../../db.js';

// We fake pool.query so tests run without a real database.
beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret';
});

afterEach(() => {
  vi.restoreAllMocks();
});

const newCaller = { fullName: 'Ali Khan', phone: '03001234567', password: 'Secret@123' };
const savedRow = { id: 1, full_name: 'Ali Khan', phone: '03001234567', role: 'caller' };

describe('POST /api/auth/register', () => {
  it('creates a caller, stores a hash (not the password) and returns a token', async () => {
    const query = vi.spyOn(pool, 'query').mockResolvedValue({ rows: [savedRow] });

    const res = await request(app).post('/api/auth/register').send(newCaller);

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({ id: 1, fullName: 'Ali Khan', phone: '03001234567', role: 'caller' });
    expect(jwt.verify(res.body.token, 'test-secret')).toMatchObject({ id: 1, role: 'caller' });

    const [, values] = query.mock.calls[0];
    expect(values[2]).not.toBe('Secret@123');
    expect(await bcrypt.compare('Secret@123', values[2])).toBe(true);
    expect(values[3]).toBe('caller');
  });

  it('ignores a role sent by the user and still creates a caller', async () => {
    const query = vi.spyOn(pool, 'query').mockResolvedValue({ rows: [savedRow] });

    await request(app).post('/api/auth/register').send({ ...newCaller, role: 'admin' });

    expect(query.mock.calls[0][1][3]).toBe('caller');
  });

  it('rejects a bad phone number with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...newCaller, phone: '12345' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Phone must be 11 digits, like 03001234567');
  });

  it('rejects a short password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...newCaller, password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Password must be at least 8 characters');
  });

  it.each([
    ['secret@123', 'Password must contain a capital letter (A-Z)'],
    ['SECRET@123', 'Password must contain a small letter (a-z)'],
    ['Secret@abc', 'Password must contain a number (0-9)'],
    ['Secret1234', 'Password must contain a symbol, like ! @ # $'],
  ])('rejects the weak password %s with 400', async (password, message) => {
    const res = await request(app).post('/api/auth/register').send({ ...newCaller, password });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });

  it('rejects an already registered phone with 409', async () => {
    const duplicate = Object.assign(new Error('duplicate key'), { code: '23505' });
    vi.spyOn(pool, 'query').mockRejectedValue(duplicate);

    const res = await request(app).post('/api/auth/register').send(newCaller);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('This phone number is already registered');
  });
});

async function mockUserInDatabase(role = 'caller') {
  const passwordHash = await bcrypt.hash('secret123', 10);
  vi.spyOn(pool, 'query').mockResolvedValue({
    rows: [{ ...savedRow, role, password_hash: passwordHash }],
  });
}

describe('POST /api/auth/login', () => {

  it('returns a token and the user for the right password', async () => {
    await mockUserInDatabase();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ phone: '03001234567', password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('caller');
    expect(res.body.user.password_hash).toBeUndefined();
    expect(jwt.verify(res.body.token, 'test-secret')).toMatchObject({ id: 1, role: 'caller' });
  });

  it('returns 401 for a wrong password', async () => {
    await mockUserInDatabase();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ phone: '03001234567', password: 'wrongpass' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Wrong phone number or password');
  });

  it('returns the same 401 for a phone that is not registered', async () => {
    vi.spyOn(pool, 'query').mockResolvedValue({ rows: [] });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ phone: '03009999999', password: 'secret123' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Wrong phone number or password');
  });

  it('lets a driver log in', async () => {
    await mockUserInDatabase('driver');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ phone: '03001234567', password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('driver');
  });

  it('refuses an admin with the same 401 (admins use /admin/login)', async () => {
    await mockUserInDatabase('admin');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ phone: '03001234567', password: 'secret123' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Wrong phone number or password');
  });
});

describe('POST /api/auth/admin/login', () => {
  it('lets an admin log in', async () => {
    await mockUserInDatabase('admin');

    const res = await request(app)
      .post('/api/auth/admin/login')
      .send({ phone: '03001234567', password: 'secret123' });

    expect(res.status).toBe(200);
    expect(jwt.verify(res.body.token, 'test-secret')).toMatchObject({ role: 'admin' });
  });

  it('refuses a caller with the same 401', async () => {
    await mockUserInDatabase('caller');

    const res = await request(app)
      .post('/api/auth/admin/login')
      .send({ phone: '03001234567', password: 'secret123' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Wrong phone number or password');
  });

  it('refuses a driver with the same 401', async () => {
    await mockUserInDatabase('driver');

    const res = await request(app)
      .post('/api/auth/admin/login')
      .send({ phone: '03001234567', password: 'secret123' });

    expect(res.status).toBe(401);
  });
});
