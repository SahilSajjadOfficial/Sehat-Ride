import { ZodError } from 'zod';

// Creates an "expected" error with an HTTP status, e.g. httpError(409, 'Phone already registered').
// code (optional) is a fixed word the client can check, e.g. 'banned' → show the banned screen.
// extra (optional) is more data for the client, e.g. { reasons } for a rejected driver.
export function httpError(status, message, code, extra) {
  const err = new Error(message);
  err.status = status;
  if (code) err.code = code;
  if (extra) err.extra = extra;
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
    const body = { error: err.message, ...err.extra };
    if (err.code) body.code = err.code;
    return res.status(err.status).json(body);
  }

  // Anything else is a bug: log it for us, send a plain message (no stack trace).
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
}
