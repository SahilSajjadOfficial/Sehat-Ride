import pg from 'pg';

// One shared pool of database connections for the whole server.
// Every feature imports this instead of opening its own connection.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
