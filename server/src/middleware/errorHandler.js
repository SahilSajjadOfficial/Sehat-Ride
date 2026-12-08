// Last stop for any error a route did not handle itself.
// Logs the real error for us, sends a plain JSON message to the client (no stack trace).
export function errorHandler(err, req, res, next) {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
}
