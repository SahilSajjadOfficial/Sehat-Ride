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

    const res = await request(app).post('/api/auth/caller/register').send(newCaller);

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

    await request(app).post('/api/auth/caller/register').send({ ...newCaller, role: 'admin' });

    expect(query.mock.calls[0][1][3]).toBe('caller');
  });

  it('rejects a bad phone number with 400', async () => {
    const res = await request(app).post('/api/auth/caller/register').send({ ...newCaller, phone: '12345' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Phone must be 11 digits, like 03001234567');
  });

  it('rejects a short password with 400', async () => {
    const res = await request(app).post('/api/auth/caller/register').send({ ...newCaller, password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Password must be at least 8 characters');
  });

  // Weak/Fair = 8+ characters but fewer than 2 of: upper & lowercase, number, symbol.
  it.each(['secretpass', 'SecretPass', 'secret1234', 'secret@pass'])(
    'rejects the too-weak password %s with 400',
    async (password) => {
      const res = await request(app).post('/api/auth/caller/register').send({ ...newCaller, password });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Password is too weak. Meet at least 3 of the rules, including 8+ characters');
    },
  );

  // Good = 8+ characters and 2 of the 3 extra rules; Strong = all of them.
  it.each(['Secret1234', 'Secret@pass', 'secret@123', 'Secret@123'])(
    'accepts the good or strong password %s',
    async (password) => {
      vi.spyOn(pool, 'query').mockResolvedValue({ rows: [savedRow] });

      const res = await request(app).post('/api/auth/caller/register').send({ ...newCaller, password });

      expect(res.status).toBe(201);
    },
  );

  it.each([
    ['', 'Enter your full name'],
    ['   ', 'Enter your full name'],
    ['Ayesha123', 'Use letters and spaces only'],
    ['Ali-Khan', 'Use letters and spaces only'],
    ['Al', 'Name is too short'],
  ])('rejects the full name "%s" with 400', async (fullName, message) => {
    const res = await request(app).post('/api/auth/caller/register').send({ ...newCaller, fullName });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });

  it('rejects an already registered phone with 409', async () => {
    const duplicate = Object.assign(new Error('duplicate key'), { code: '23505' });
    vi.spyOn(pool, 'query').mockRejectedValue(duplicate);

    const res = await request(app).post('/api/auth/caller/register').send(newCaller);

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

function loginAt(door, password = 'secret123') {
  return request(app).post(`/api/auth/${door}/login`).send({ phone: '03001234567', password });
}

describe('POST /api/auth/caller/login', () => {
  it('returns a token and the user for the right password', async () => {
    await mockUserInDatabase('caller');

    const res = await loginAt('caller');

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('caller');
    expect(res.body.user.password_hash).toBeUndefined();
    expect(jwt.verify(res.body.token, 'test-secret')).toMatchObject({ id: 1, role: 'caller' });
  });

  it('returns 401 for a wrong password', async () => {
    await mockUserInDatabase('caller');

    const res = await loginAt('caller', 'wrongpass');

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Wrong phone number or password');
  });

  it('returns the same 401 for a phone that is not registered', async () => {
    vi.spyOn(pool, 'query').mockResolvedValue({ rows: [] });

    const res = await loginAt('caller');

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Wrong phone number or password');
  });
});

// Each role may only use its own door; any other role gets the same vague 401.
describe('one login door per role', () => {
  it.each(['caller', 'driver', 'admin'])('lets a %s in through its own door', async (role) => {
    await mockUserInDatabase(role);

    const res = await loginAt(role);

    expect(res.status).toBe(200);
    expect(jwt.verify(res.body.token, 'test-secret')).toMatchObject({ role });
  });

  it.each([
    ['caller', 'driver'],
    ['caller', 'admin'],
    ['driver', 'caller'],
    ['driver', 'admin'],
    ['admin', 'caller'],
    ['admin', 'driver'],
  ])('refuses a %s at the %s door with the same 401', async (role, door) => {
    await mockUserInDatabase(role);

    const res = await loginAt(door);

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Wrong phone number or password');
  });
});
