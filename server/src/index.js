import { app } from './app.js';

// The only file that starts the server. Tests import app.js instead.
const port = process.env.PORT || 4000;

app.listen(port, () => {
  console.log(`SehatRide server running on http://localhost:${port}`);
});
