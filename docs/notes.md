## Feature 1 — Server running + database connection
- The server is Node 22 + Express. app.js builds the app; index.js only starts it, so tests can use the app without opening a port.
- db.js creates one shared pg Pool to Neon Postgres; every feature reuses it instead of opening new connections.
- GET /api/health runs SELECT 1: 200 "connected" if the database answers, 503 "disconnected" if not.
- Migration 001 turns on PostGIS so later tables can store and search locations (pickup, hospitals, drivers).
- errorHandler catches any unhandled error, logs it, and returns a plain JSON message so internal details never reach the user.

## Feature 2 — Login / signup / roles
- Every account is one row in `users` with a role (caller / driver / admin). Passwords are stored only as bcrypt hashes, never as plain text.
- Public signup always creates a caller; the server ignores any role sent by the user. Admins are made only by `scripts/createAdmin.js`.
- Each role has its own login door (`/api/auth/caller|driver|admin/login`) that only lets that role in, with one vague error so nobody can find out which phones or admins exist.
- After login the server returns a JWT holding the user's id and role. `requireAuth` checks the token and `requireRole` returns 403 to the wrong role (NFR-7). `RequireRole.jsx` only hides pages; the server is the real guard.
- The same signup rules (name, phone, password strength) are checked in the browser for quick feedback and again on the server with zod, because the browser can be bypassed.
