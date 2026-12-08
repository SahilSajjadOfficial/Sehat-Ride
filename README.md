# SehatRide

Ambulance dispatch web app with AI triage and capability-aware hospital routing.

## Server (Node 22)

1. Install packages:
   ```
   cd server
   npm install
   ```
2. Copy `server/.env.example` to `server/.env` and fill in `DATABASE_URL`
   (Neon dashboard → Connect). Never commit `.env`.
3. Database migrations live in `database/migrations/`. Run each new file once, in number
   order, in the Neon SQL editor.
4. Start the server (restarts on save):
   ```
   npm run dev
   ```
   Check it: open `http://localhost:4000/api/health` →
   `{"status":"ok","db":"connected"}`
5. Run the tests:
   ```
   npm test
   ```
