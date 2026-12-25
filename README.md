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
   order, in the Neon SQL editor. Then run the files in `database/seeds/` the same way
   (starting data, e.g. real Peshawar hospitals).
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

## Client (React + Vite)

1. Install packages:
   ```
   cd client
   npm install
   ```
2. Start the client (the server must also be running; `/api` calls are forwarded to it):
   ```
   npm run dev
   ```
   Open the address Vite prints, e.g. `http://localhost:5173`.
3. Run the tests:
   ```
   npm test
   ```
