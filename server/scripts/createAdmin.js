// The only way to create an admin account (the signup page only makes callers).
// Usage (from the server folder):
//   npm run create-admin -- "Full Name" 03001234567 password123
import { z } from 'zod';
import { pool } from '../src/db.js';
import { createUser } from '../src/features/auth/service.js';
import { fullNameSchema, phoneSchema, passwordSchema } from '../src/features/auth/routes.js';

const argsSchema = z.object({
  fullName: fullNameSchema,
  phone: phoneSchema,
  password: passwordSchema,
});

async function main() {
  const [fullName, phone, password] = process.argv.slice(2);
  const result = argsSchema.safeParse({ fullName, phone, password });
  if (!result.success) {
    console.error(`Error: ${result.error.issues[0].message}`);
    console.error('Usage: npm run create-admin -- "Full Name" 03001234567 password123');
    process.exitCode = 1;
    return;
  }

  try {
    const admin = await createUser({ ...result.data, role: 'admin' });
    console.log(`Admin created: ${admin.fullName} (${admin.phone}), id ${admin.id}`);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exitCode = 1;
  }
}

await main();
await pool.end(); // close the database connections so the script can exit
