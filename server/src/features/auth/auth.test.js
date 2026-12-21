import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { app } from '../../app.js';
import { pool } from '../../db.js';
import { unlink } from 'node:fs/promises';
import path from 'node:path';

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

// approval only matters for drivers (callers and admins have no driver_profiles row).
async function mockUserInDatabase(role = 'caller', approval = role === 'driver' ? 'approved' : null) {
  const passwordHash = await bcrypt.hash('secret123', 10);
  vi.spyOn(pool, 'query').mockResolvedValue({
    rows: [{ ...savedRow, role, password_hash: passwordHash, approval }],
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

// FR-5.1: a driver can only log in after an admin approves them.
describe('driver approval at login', () => {
  it('refuses a pending driver with 403', async () => {
    await mockUserInDatabase('driver', 'pending');

    const res = await loginAt('driver');

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Your application is still under review. You can log in once it is approved.');
    expect(res.body.token).toBeUndefined();
  });

  it('refuses a deactivated driver with 403', async () => {
    await mockUserInDatabase('driver', 'inactive');

    const res = await loginAt('driver');

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Your driver account is suspended', code: 'banned' });
  });

  it('refuses a banned caller with 403 + code banned (client shows the banned screen)', async () => {
    const passwordHash = await bcrypt.hash('secret123', 10);
    vi.spyOn(pool, 'query').mockResolvedValue({
      rows: [{ ...savedRow, role: 'caller', password_hash: passwordHash, is_banned: true, approval: null }],
    });

    const res = await loginAt('caller');

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Your account is suspended', code: 'banned' });
  });

  it('gives a pending driver with a wrong password the usual 401 (status stays hidden)', async () => {
    await mockUserInDatabase('driver', 'pending');

    const res = await loginAt('driver', 'wrongpass');

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Wrong phone number or password');
  });
});

// ---------- Driver signup ----------

// Tiny fake files: only the type matters to the server.
const jpg = Buffer.from('fake image');
const pdf = Buffer.from('%PDF-fake');

// A complete, valid application. skip = field names to leave out.
function driverApplication({ skip = [], fields = {}, photoCount = 2 } = {}) {
  const values = {
    fullName: 'Imran Shah',
    phone: '03111234567',
    password: 'Secret@123',
    cnic: '1730112345671',
    licenceNo: 'PSH-12345',
    city: 'Peshawar',
    ...fields,
  };
  let req = request(app).post('/api/auth/driver/register');
  for (const [name, value] of Object.entries(values)) {
    if (!skip.includes(name)) req = req.field(name, value);
  }
  if (!skip.includes('equipment')) {
    req = req.field('equipment', 'oxygen').field('equipment', 'defibrillator').field('equipment', 'paramedic');
  }
  if (!skip.includes('cnicFront')) req = req.attach('cnicFront', jpg, { filename: 'front.jpg', contentType: 'image/jpeg' });
  if (!skip.includes('cnicBack')) req = req.attach('cnicBack', jpg, { filename: 'back.jpg', contentType: 'image/jpeg' });
  if (!skip.includes('licence')) req = req.attach('licence', pdf, { filename: 'licence.pdf', contentType: 'application/pdf' });
  for (let i = 0; i < photoCount; i++) {
    req = req.attach('photos', jpg, { filename: `photo${i}.jpg`, contentType: 'image/jpeg' });
  }
  return req;
}

// Fakes the one database connection the transaction uses. failOn = SQL text that should throw.
// existing = the account already using this phone (for resubmitting), or none.
function mockTransaction(failOn, error, existing = null) {
  const query = vi.fn(async (sql) => {
    if (failOn && sql.includes(failOn)) throw error;
    if (sql.includes('WHERE u.phone = $1')) return { rows: existing ? [existing] : [] };
    if (sql.includes('INSERT INTO users')) return { rows: [{ ...savedRow, id: 7, role: 'driver' }] };
    return { rows: [] };
  });
  vi.spyOn(pool, 'connect').mockResolvedValue({ query, release: vi.fn() });
  lastTransaction = query;
  return query;
}

// A successful signup really saves its files. Delete them so tests leave nothing behind.
// (Failed signups are cleaned up by the route itself.)
const SERVER_DIR = path.join(import.meta.dirname, '../../..');
let lastTransaction = null;

async function deleteSavedTestFiles() {
  // New application (INSERT) or resubmitted one (UPDATE): both have the file paths at positions 6–9.
  const profileInsert = lastTransaction?.mock.calls.find(
    ([sql]) => sql.includes('INSERT INTO driver_profiles') || sql.includes('UPDATE driver_profiles'),
  );
  lastTransaction = null;
  if (!profileInsert) return;
  const [, , , , , , front, back, licence, photos] = profileInsert[1];
  const paths = [front, back, licence, ...photos];
  await Promise.all(paths.map((p) => unlink(path.join(SERVER_DIR, p)).catch(() => {})));
}

const sqlOf = (query) => query.mock.calls.map(([sql]) => sql.trim().split(/\s+/).slice(0, 3).join(' '));

// The values sent with the first query containing this SQL text.
const valuesOf = (query, text) => query.mock.calls.find(([sql]) => sql.includes(text))[1];

describe('POST /api/auth/driver/register', () => {
  afterEach(deleteSavedTestFiles);

  it('saves the user and profile in one transaction, as pending, with no token', async () => {
    const query = mockTransaction();

    const res = await driverApplication();

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ approval: 'pending' });
    expect(sqlOf(query)).toEqual([
      'BEGIN', 'SELECT u.id, u.password_hash,', 'INSERT INTO users', 'INSERT INTO driver_profiles', 'COMMIT',
    ]);
    expect(valuesOf(query, 'INSERT INTO users')[3]).toBe('driver'); // role
  });

  it('works out ALS on the server from defibrillator + paramedic', async () => {
    const query = mockTransaction();

    await driverApplication();

    const profileValues = valuesOf(query, 'INSERT INTO driver_profiles');
    expect(profileValues[4]).toEqual(['oxygen', 'defibrillator', 'paramedic']);
    expect(profileValues[5]).toBe('ALS');
    expect(profileValues[9]).toHaveLength(2); // photo paths
    expect(profileValues[6]).toMatch(/^uploads\/drivers\/.+\.jpg$/);
  });

  it('accepts a single equipment item and makes it BLS', async () => {
    const query = mockTransaction();

    const res = await request(app)
      .post('/api/auth/driver/register')
      .field('fullName', 'Imran Shah').field('phone', '03111234567').field('password', 'Secret@123')
      .field('cnic', '1730112345671').field('licenceNo', 'PSH-12345').field('city', 'Peshawar')
      .field('equipment', 'oxygen')
      .attach('cnicFront', jpg, { filename: 'f.jpg', contentType: 'image/jpeg' })
      .attach('cnicBack', jpg, { filename: 'b.jpg', contentType: 'image/jpeg' })
      .attach('licence', jpg, { filename: 'l.jpg', contentType: 'image/jpeg' })
      .attach('photos', jpg, { filename: 'p1.jpg', contentType: 'image/jpeg' })
      .attach('photos', jpg, { filename: 'p2.jpg', contentType: 'image/jpeg' });

    expect(res.status).toBe(201);
    expect(valuesOf(query, 'INSERT INTO driver_profiles')[4]).toEqual(['oxygen']);
    expect(valuesOf(query, 'INSERT INTO driver_profiles')[5]).toBe('BLS');
  });

  it.each([
    [{ cnic: '12345' }, 'CNIC must be 13 digits'],
    [{ city: 'London' }, 'Select your city'],
    [{ phone: '123' }, 'Phone must be 11 digits, like 03001234567'],
  ])('rejects bad input %o with 400', async (fields, message) => {
    const res = await driverApplication({ fields });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });

  it('rejects an application with no equipment ticked', async () => {
    const res = await driverApplication({ skip: ['equipment'] });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Tick at least one item');
  });

  it('rejects a missing document', async () => {
    const res = await driverApplication({ skip: ['licence'] });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please upload your driving licence');
  });

  it('rejects fewer than 2 ambulance photos', async () => {
    const res = await driverApplication({ photoCount: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Add at least 2 ambulance photos');
  });

  it('rejects a PDF as an ambulance photo', async () => {
    const res = await driverApplication({ photoCount: 1 })
      .attach('photos', pdf, { filename: 'photo.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('This file type is not allowed');
  });

  it('rolls back and returns 409 for a CNIC that is already registered', async () => {
    const duplicate = Object.assign(new Error('duplicate key'), {
      code: '23505',
      constraint: 'driver_profiles_cnic_key',
    });
    const query = mockTransaction('INSERT INTO driver_profiles', duplicate);

    const res = await driverApplication();

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('This CNIC is already registered');
    expect(sqlOf(query)).toContain('ROLLBACK');
  });
});

// After a rejection the driver fills the form again with the same phone + password.
describe('resubmitting a rejected application', () => {
  afterEach(deleteSavedTestFiles);

  async function existingDriver(approval) {
    return {
      id: 7, approval, password_hash: await bcrypt.hash('Secret@123', 10),
      cnic_front_path: 'uploads/drivers/old-front.jpg', cnic_back_path: 'uploads/drivers/old-back.jpg',
      licence_path: 'uploads/drivers/old-licence.pdf', photo_paths: ['uploads/drivers/old-1.jpg'],
    };
  }

  it('replaces the rejected application and sends it back to pending', async () => {
    const query = mockTransaction(null, null, await existingDriver('rejected'));

    const res = await driverApplication();

    expect(res.status).toBe(201);
    expect(sqlOf(query)).not.toContain('INSERT INTO users'); // same account, no new one
    const sql = query.mock.calls.find(([text]) => text.includes('UPDATE driver_profiles'))[0];
    expect(sql).toContain("approval = 'pending'");
    expect(sql).toContain('rejection_reasons = NULL');
    expect(valuesOf(query, 'UPDATE driver_profiles')[0]).toBe(7);
  });

  it('refuses a wrong password with 409 (someone else cannot take over the application)', async () => {
    const query = mockTransaction(null, null, await existingDriver('rejected'));

    const res = await driverApplication({ fields: { password: 'Other@1234' } });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('use the same password to resubmit');
    expect(sqlOf(query)).toContain('ROLLBACK');
  });

  it('refuses a phone whose application is not rejected', async () => {
    mockTransaction(null, null, await existingDriver('pending'));

    const res = await driverApplication();

    expect(res.status).toBe(409);
  });
});

describe('rejected driver at login', () => {
  it('gets 403 with code rejected and the reasons to fix', async () => {
    const passwordHash = await bcrypt.hash('secret123', 10);
    vi.spyOn(pool, 'query').mockResolvedValue({
      rows: [{
        ...savedRow, role: 'driver', password_hash: passwordHash, approval: 'rejected',
        rejection_reasons: ['CNIC photo is unclear or cut off'], rejection_note: 'Retake in daylight',
      }],
    });

    const res = await loginAt('driver');

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: 'Your application needs changes',
      code: 'rejected',
      reasons: ['CNIC photo is unclear or cut off'],
      note: 'Retake in daylight',
    });
  });
});
