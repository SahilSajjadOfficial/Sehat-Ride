import pg from 'pg';

// One shared pool of database connections for the whole server.
// Every feature imports this instead of opening its own connection.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

// Neon can close a connection while it sits unused in the pool (e.g. when the database sleeps).
// Without this listener that error would crash the server; the pool simply opens a new one next time.
pool.on('error', (err) => {
  console.error('Database connection closed unexpectedly:', err.message);
});
