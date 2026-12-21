# SehatRide — Progress

Only the feature marked CURRENT may be worked on.

| # | Feature | Requirements | Status |
|---|---|---|---|
| 1 | Server running + database connection | — | done |
| 2 | Login / signup / roles | FR-1.1, NFR-7 | done |
| 3 | Driver signup + admin approval | FR-5.1 | done |
| 4 | Hospitals + specialist units (+ seed data) | FR-5.3 | CURRENT |
| 5 | Text emergency request + location | FR-1.3, FR-1.5 | todo |
| 6 | AI service: triage + hospital matching | FR-2.1–2.4, NFR-1 | todo |
| 7 | Dispatch + driver alert (accept/reject) | FR-3.1–3.3, FR-4.1, FR-4.2 | todo |
| 8 | Live tracking + trip status + reconnect | FR-1.6, FR-4.4, NFR-2, NFR-5 | todo |
| 9 | Voice input + spoken feedback | FR-1.2, FR-1.4, NFR-4 | todo |
| 10 | Turn-by-turn navigation | FR-4.3 | todo |
| 11 | Scheduled transport | FR-1.7 | todo |
| 12 | Live fleet map | FR-5.2 | todo |
| 13 | Dispatch logs search | FR-5.4 | todo |
| 14 | UI polish pass (apply docs/ui/ideas.md) | NFR-3 | todo |

## Future work (when the app is deployed for real, not part of the FYP build)

Decided on 2026-12-21. Today the login (token + user) is kept in the browser's localStorage: one
login per browser, shared by all its tabs, and other tabs reload when it changes.

1. **Admin on its own address** (e.g. `admin.sehatride.pk`, public app on `sehatride.pk`).
   Each address has its own storage, so an admin login and a driver/caller login on the same
   computer never overwrite each other, and the admin panel can be limited to office networks.
   Hosting setting only; no code change.
2. **Login token in an httpOnly cookie** instead of localStorage, so page scripts can never read
   (or steal) it. Add a short-lived access token (~15 min) + refresh token, so a stolen token
   expires quickly. Changes login, logout and every request on server and client; may need a
   cookie package (ask before adding to the stack).
