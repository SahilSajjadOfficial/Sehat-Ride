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

## Feature 3 — Driver signup + admin approval
- A driver signs up with their details, equipment, CNIC/licence documents and 2–4 ambulance photos (multer saves the files in `server/uploads/drivers/`, not in git). The server works out BLS/ALS again itself, and saves the account and `driver_profiles` row in one transaction, so there is never an account without a profile.
- A new driver starts as `pending` and cannot log in. An admin reviews the documents and either approves them or rejects them with reasons; a rejected driver sees the reasons at login and resubmits the form with the same phone and password, which sends the application back to `pending` (FR-5.1).
- Admins can ban a driver (`approval = 'inactive'`) or a caller (`users.is_banned`). Because a login token lasts 7 days, `requireAuth` re-checks the account on every request, so a ban signs the person out on their very next action and shows them the "suspended" screen.
- All `/api/drivers` and `/api/callers` routes are admin-only (`requireRole('admin')`, NFR-7). Documents are only served to admins, and only file names that belong to that driver, so nobody can read other files on the server.
- The login is kept in the browser's localStorage (one login per browser); other tabs reload when it changes. Moving the admin to its own address and the token to an httpOnly cookie is noted as future work in PROGRESS.md.
