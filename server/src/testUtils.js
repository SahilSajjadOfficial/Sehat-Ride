// Helpers shared by the server tests (not used by the app itself).
import { vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';

// "Authorization" header value for a logged-in user with this role.
export function tokenFor(role, id = 1) {
  return `Bearer ${jwt.sign({ id, role }, process.env.JWT_SECRET)}`;
}

// Fakes the database for a logged-in request.
// requireAuth first checks the account (not deleted, not banned): that query gets `account`.
// Every other query gets the next item of `results` in order: { rows } to return, or an Error to throw.
// Returns the list of those other queries, as [sql, values] pairs, for the test to check.
export function mockDatabase({ account = { role: 'caller', is_banned: false, approval: null }, results = [] } = {}) {
  const queue = [...results];
  const queries = [];
  vi.spyOn(pool, 'query').mockImplementation(async (sql, values) => {
    if (sql.startsWith('SELECT u.role, u.is_banned')) return { rows: account ? [account] : [] };
    queries.push([sql, values]);
    const next = queue.length ? queue.shift() : { rows: [] };
    if (next instanceof Error) throw next;
    return next;
  });
  return queries;
}
