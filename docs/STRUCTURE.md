# SehatRide — Project Structure

Based on the SRS (Oct 2026) and the Mid Report architecture (Figure 3.3).
Folders are created only when the feature that needs them is built.

## 1. Top level — one folder per architecture layer

```
sehat-ride/
├── client/        Layer 1  Presentation (React)
├── server/        Layer 2  Core backend + real-time (Node.js / Express / Socket.IO)
├── ai-service/    Layer 3  AI microservice (Python / FastAPI)
├── database/      Layer 4  Data (Neon Postgres + PostGIS)
├── docs/          SRS, mid report, UI screens, notes
├── .gitignore
└── README.md      How to run each part
```

Layer 5 (microphone, speaker, GPS, map tiles, routing) has no folder: these are
browser features and external services that we call, not code we own.

## 2. client/ — split by ROLE, then by FEATURE

```
client/
├── src/
│   ├── shared/                      used by more than one role
│   │   ├── auth/
│   │   │   ├── StartPage.jsx        "/" — choose caller or ambulance driver
│   │   │   ├── LoginForm.jsx        phone + password form used by every login page
│   │   │   ├── RequireRole.jsx      blocks pages a role may not open
│   │   │   └── UnauthorizedPage.jsx
│   │   ├── styles/
│   │   │   └── theme.css            ALL colours, fonts, sizes, spacing (one place to restyle)
│   │   ├── components/              Button, Card, PasswordInput, Logo, MapView, SeverityBadge
│   │   ├── equipment.js             ambulance equipment list (driver signup + admin driver details)
│   │   └── services/
│   │       ├── api.js               all REST calls to server
│   │       ├── socket.js            one Socket.IO connection + auto-reconnect (NFR-5)
│   │       ├── maps.js              address search + routes (OpenStreetMap)
│   │       └── speech.js            speech-to-text + text-to-speech (browser)
│   ├── caller/
│   │   ├── login/                   caller login (/caller/login), callers only
│   │   ├── signup/
│   │   ├── dashboard/               caller home after signup/login (/caller/dashboard)
│   │   ├── profile/
│   │   ├── banned/                  "your account is suspended" (shown at login or next request)
│   │   ├── emergency/               voice/text intake, GPS, manual address fallback
│   │   ├── tracking/                live ambulance map + ETA
│   │   └── booking/                 scheduled transport
│   ├── driver/
│   │   ├── login/                   driver login (/driver/login), drivers only
│   │   ├── signup/                  CNIC, licence, city, equipment → BLS/ALS, documents
│   │   ├── banned/                  "your driver account is suspended"
│   │   ├── dashboard/               availability toggle, alert pop-up, chime, 20 s timer
│   │   └── trip/                    incident details, navigation, status buttons
│   ├── admin/
│   │   ├── login/                   separate admin login (/admin/login), admins only
│   │   ├── dashboard/               sidebar layout + Overview (/admin)
│   │   ├── drivers/                 approve / reject (with reasons) applications, ban / reinstate drivers
│   │   ├── callers/                 ban / reinstate callers
│   │   ├── hospitals/               hospital directory + units
│   │   ├── fleet-map/               live drivers map
│   │   └── logs/                    search dispatch history
│   ├── App.jsx                      page routes
│   └── main.jsx                     entry point
├── .env.example
└── package.json
```

Rule: a file used by one role lives in that role's folder. Used by two or more → `shared/`.

## 3. server/ — split by FEATURE (data), role is checked by middleware

```
server/
├── src/
│   ├── features/
│   │   ├── auth/            register, login, JWT
│   │   ├── profile/         caller profile view/update
│   │   ├── drivers/         driver details, approval, availability
│   │   ├── callers/         admin list of callers, ban / reinstate
│   │   ├── hospitals/       hospital + specialist unit CRUD
│   │   ├── emergencies/     create request, trip status, history search
│   │   │   └── aiClient.js  calls ai-service /api/v1/triage
│   │   ├── dispatch/        nearest suitable ambulance, reject/timeout → next, radius expansion
│   │   └── bookings/        scheduled transport
│   ├── realtime/
│   │   └── socket.js        dispatch alerts, live GPS, status pushes
│   ├── middleware/
│   │   ├── requireAuth.js   valid JWT?
│   │   ├── requireRole.js   right role? else 403 (NFR-7)
│   │   └── errorHandler.js
│   ├── db.js                one database connection pool
│   ├── app.js               builds the Express app (tests use this)
│   └── index.js             starts HTTP + Socket.IO
├── scripts/
│   └── createAdmin.js       the only way to create an admin
├── uploads/drivers/         driver documents + ambulance photos (multer; not committed)
├── .env.example
└── package.json
```

Each feature folder has at most three files:
- `routes.js`  — which URLs exist and which role may call them
- `service.js` — the logic and SQL
- `<feature>.test.js`

`dispatch/` has no `routes.js`: nobody calls it by URL, emergencies call it.

Why the server is NOT split by role: one emergency is touched by the caller (creates it),
the driver (updates it) and the admin (searches it). Splitting by role would copy the same
SQL three times. Instead, `requireRole` decides who may call each route.

## 4. ai-service/

```
ai-service/
├── app/
│   ├── main.py          FastAPI app: POST /api/v1/triage, GET /health
│   ├── schemas.py       request/response shapes
│   ├── triage.py        severity (R/Y/G), BLS/ALS, case type; unclear input → Yellow
│   ├── matcher.py       nearest hospital with the needed unit; fallbacks
│   └── db.py            reads hospital registry
├── tests/
│   ├── test_triage.py
│   └── test_matcher.py
├── .env.example
└── requirements.txt
```

Speech-to-text runs in the browser (Web Speech API), so ai-service always receives text.
This keeps the 2-second budget (NFR-1) easy to meet.

Triage starts rule-based (keywords → severity, level, case type). It can be swapped for a
trained model later without touching anything outside `triage.py`.

## 5. database/

```
database/
├── migrations/                  run in number order
│   ├── 001_extensions.sql       PostGIS
│   ├── 002_users.sql
│   ├── 003_driver_profiles.sql
│   ├── 004_users_banned.sql     users.is_banned (admin bans a caller)
│   ├── 005_driver_rejection.sql approval 'rejected' + rejection_reasons, rejection_note
│   ├── 006_hospitals.sql        specialty_units, hospitals, hospital_units
│   ├── 007_emergencies.sql
│   ├── 008_dispatch_attempts.sql
│   └── 009_bookings.sql
└── seeds/
    ├── 001_specialty_units.sql  Burn Centre, Cardiac Cath Lab, Trauma ICU, Stroke Unit, ...
    └── 002_hospitals.sql        real Peshawar hospitals + their units
```

| Table | Holds | Key columns |
|---|---|---|
| users | every account | role: caller / driver / admin, is_banned (callers) |
| driver_profiles | driver + their ambulance (one each) | cnic, licence_no, city, equipment, level BLS/ALS, cnic_front / cnic_back / licence document paths, ambulance photo paths, approval: pending/approved/inactive/rejected (inactive = banned by admin), rejection_reasons + rejection_note, duty: available/en_route/offline, location |
| specialty_units | catalogue of units | name |
| hospitals | registry | name, location, ed_tier, is_active |
| hospital_units | which hospital has which unit | hospital_id, unit_id, is_active |
| emergencies | each request + trip | caller, description, pickup, severity, level, case_type, hospital, driver, status, advisory_note, time of each milestone |
| dispatch_attempts | every offer to a driver | emergency, driver, result: accepted/rejected/timeout |
| bookings | scheduled transfers | caller, pickup facility, destination, date/time, status |

Emergency status flow: `searching → en_route → picked_up → arrived` (or `cancelled`).

## 6. docs/

```
docs/
├── SRS.docx
├── Mid-Report.docx
├── ui/screens/        PNG designs, added per feature when it becomes CURRENT
├── ui/ideas.md        design improvements to apply in the final polish pass
├── STRUCTURE.md       this file
└── notes.md           what each feature does + why, in your own words
```

## 7. One name per concept, everywhere

| Concept | client | server | table |
|---|---|---|---|
| Emergency | caller/emergency, caller/tracking | features/emergencies | emergencies |
| Driver | driver/*, admin/drivers | features/drivers | driver_profiles |
| Hospital | admin/hospitals | features/hospitals | hospitals, hospital_units |
| Booking | caller/booking | features/bookings | bookings |

## 8. Requirement → where it lives

| Req | Where |
|---|---|
| FR-1.1 Register/login/profile | shared/auth, caller/signup, caller/profile · auth, profile |
| FR-1.2 Voice intake | caller/emergency + shared/services/speech.js |
| FR-1.3 Text intake | caller/emergency |
| FR-1.4 Spoken feedback | shared/services/speech.js |
| FR-1.5 Location (+ manual address) | caller/emergency + shared/services/maps.js |
| FR-1.6 Live tracking + ETA | caller/tracking · realtime/socket.js |
| FR-1.7 Scheduled transport | caller/booking · bookings |
| FR-2.1–2.3 Triage, R/Y/G, BLS/ALS | ai-service/triage.py |
| FR-2.4 Hospital matching | ai-service/matcher.py |
| FR-3.1–3.3 Dispatch | server/features/dispatch · realtime/socket.js |
| FR-4.1 Accept/Reject pop-up | driver/dashboard |
| FR-4.2–4.4 Details, navigation, status | driver/trip · emergencies |
| FR-5.1 Driver verification | driver/signup, admin/drivers · drivers |
| FR-5.2 Fleet map | admin/fleet-map · realtime/socket.js |
| FR-5.3 Hospital directory | admin/hospitals · hospitals |
| FR-5.4 Dispatch logs | admin/logs · emergencies + dispatch_attempts |
| NFR-5 Auto-reconnect | shared/services/socket.js |
| NFR-7 Role-based access | middleware/requireRole.js, shared/auth/RequireRole.jsx |

## 9. Build order

1. server runs + connects to database
2. Login / signup / roles (FR-1.1, NFR-7)
3. Driver signup + admin approval (FR-5.1)
4. Hospitals + units (FR-5.3) + seed data
5. Text emergency + location (FR-1.3, FR-1.5)
6. ai-service: triage + matching (FR-2.x)
7. Dispatch + driver pop-up (FR-3.x, FR-4.1, FR-4.2)
8. Live tracking + trip status + reconnect (FR-1.6, FR-4.4, NFR-5)
9. Voice in + spoken feedback (FR-1.2, FR-1.4)
10. Turn-by-turn navigation (FR-4.3)
11. Scheduled transport, fleet map, logs (FR-1.7, FR-5.2, FR-5.4)
