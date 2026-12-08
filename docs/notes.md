## Feature 1 — Server running + database connection
- The server is Node 22 + Express. app.js builds the app; index.js only starts it, so tests can use the app without opening a port.
- db.js creates one shared pg Pool to Neon Postgres; every feature reuses it instead of opening new connections.
- GET /api/health runs SELECT 1: 200 "connected" if the database answers, 503 "disconnected" if not.
- Migration 001 turns on PostGIS so later tables can store and search locations (pickup, hospitals, drivers).
- errorHandler catches any unhandled error, logs it, and returns a plain JSON message so internal details never reach the user.
