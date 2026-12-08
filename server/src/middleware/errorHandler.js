import { ZodError } from 'zod';

// Creates an "expected" error with an HTTP status, e.g. httpError(409, 'Phone already registered').
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Last stop for any error a route did not handle itself.
export function errorHandler(err, req, res, next) {
  // Bad input caught by a zod schema: tell the user what is wrong.
  if (err instanceof ZodError) {
    return res.status(400).json({ error: err.issues[0].message });
  }

  // Expected errors (400-499) are safe to show the user.
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  // Anything else is a bug: log it for us, send a plain message (no stack trace).
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
}
