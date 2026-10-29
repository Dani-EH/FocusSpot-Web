# FocusSpot

A standalone website built with the stack from `Desktop/ACS/nest`. This project is independent of the Focus Spot mobile app, with no planned connection or shared accounts or data. Its requirements are defined separately.

FocusSpot helps people find places suitable for studying and working, with venue conditions for noise, crowding, and availability.

## Product direction

- Guests browse and filter places.
- Signed-in users save favorites and suggest new places.
- Assigned staff confirm conditions for their venues.
- Admins manage places, review suggestions, and assign staff.
- Staff/admin access is assigned; users cannot select these roles during registration.
- Conditions retain their explicit staff confirmation time and show elapsed labels such as “Updated 15 mins ago” or “Updated 2 hours ago”. Unconfirmed reports remain unverified.

Current implementation: a responsive React frontend for guests, signed-in users, assigned staff and administrators, connected to the Nest backend. Screens cover venue browsing/details, account registration/sign-in/profile/password changes, saved places, venue suggestions and reviews, staff condition confirmations, venue management, account roles and staff assignments. Security includes password hashing, JWT authentication, current-account role/ownership checks and account endpoint rate limits. Local PostgreSQL setup and live API/persistence checks are verified. Reviewed schema migrations remain. PostgreSQL is disabled in the example configuration; the current ignored local configuration enables it.

This website uses its own React frontend, NestJS API and PostgreSQL database. Mobile-app features and architecture are not requirements for this project.

## Stack

- Frontend: React 19, TypeScript 6, Vite 8, Material UI 9, Emotion, MUI Data Grid, Bootstrap 5, Axios.
- Backend: NestJS 12, TypeScript 6, Express, TypeORM 0.3, PostgreSQL driver, class-validator and class-transformer.
- Checks: ESLint, Oxlint and Vitest.

Dependency ranges and initial lockfiles come from the reference project. Bootstrap and Data Grid are installed for future use; the browsing screen uses Material UI.

## Run locally

Use Node.js 24.15 or newer within Node 24, or Node 26+. Some Nest CLI dependencies require this version. From this folder:

```powershell
npm run setup
Copy-Item backend/.env.example backend/.env
npm run dev:backend
```

In a second terminal in this folder:

```powershell
npm run dev:frontend
```

Open http://localhost:5173 to browse places. The frontend development server proxies `/api` to http://localhost:3000. Browsing requires the database-enabled feature API. If there are no venues, the page shows an empty state; it does not insert sample data. The API also exposes `GET /api/health`; it checks API availability only, not database connectivity.

## Frontend: guest browsing

- Search by venue name and exact city, ignoring case through the API. Choose a venue type and optionally require Wi-Fi or power outlets. Filter by noise level (quiet/moderate/loud), crowding level (low/moderate/high) and availability (available/limited/full). All filters combine; changing any filter returns to the first page, and Clear filters resets them all. Each page requests up to nine venues.
- Condition filters match the latest stored report; check each place’s last update time. Missing values do not match a selected condition. Confirmation timestamps are preserved. The admin venue list supports the same filters.
- Open a venue's details to load its address, description, amenities and latest staff conditions. Missing photos have a venue-type placeholder; failed image loads also fall back to it.
- Confirmed conditions display elapsed update time without stale/overdue labels or age-based warning colors. Labels advance at minute/hour boundaries while the page stays open. Cards, saved places, venue details and staff workspaces share this display. Unverified reports show unknown values; the original confirmation timestamp and last reported values are preserved.
- Loading, empty results, unavailable venues and request errors have explicit states. Failed requests can be retried. New requests cancel superseded ones.
- The layout supports desktop, tablet and mobile widths. Form labels, keyboard focus, an accessible details dialog and a skip link support keyboard navigation.

## Frontend: accounts and workspaces

- **Accounts:** register an ordinary user, sign in, update name/email/phone, change password and sign out. The registration form never asks for a role. Password and phone validation match the API limits; service errors and rate limits are displayed in the form.
- **Saved places:** save/remove a venue from its details and browse a paginated personal list. Saved-place state is loaded from the API, including accounts with more than one page of favorites.
- **Suggestions:** submit full venue details, inspect review notes/status, filter by status, and edit or withdraw pending suggestions. Reviewed suggestions are read-only.
- **Staff workspace:** see current active assignments and explicitly choose noise, crowding and seat availability for a new confirmation. The API supplies the author and timestamp; editing venue details does not renew confirmations.
- **Admin places:** search/filter all venues, create/edit details, hide and reactivate venues. Public details remain available only for active venues.
- **Admin suggestions:** inspect submitted details, enter an optional review note, and approve or reject. Approval creates an unverified venue; the screen explains that reviews are final.
- **Admin people and assignments:** filter users by role, confirm role changes, assign current staff to visible venues, and revoke assignments. Self-demotion and staff-assignment consequences are explained; API protection of the last admin is surfaced in the dialog.

Navigation and direct workspace routes use the current server-returned role. Unauthorized pages show an access message, and the backend remains the authority for every protected request. Protected data is cleared when switching accounts or signing out. A server role change is checked when the window regains focus or an action returns a permission error.

The access token and its expiration are stored in this tab's `sessionStorage`; passwords and user roles are not persisted there. Reload restores the account through `/users/me`. Sessions expire automatically after the API's 15-minute lifetime, and expired API requests return the frontend to a signed-out state. If session restoration fails because the service is unavailable, the screen offers a retry. Sign out clears the browser session; the backend does not revoke the already-issued token. Password reset, email verification and refresh tokens have no backend workflows and therefore have no frontend controls.

Hash-based routes support direct links and browser Back/Forward without additional production-server rewrite rules. Examples: `/#/explore`, `/#/login`, `/#/account`, `/#/favorites`, `/#/suggestions`, `/#/staff`, and `/#/admin/venues`. Staff/admin links appear only for the corresponding role. Admins do not automatically receive staff confirmation access.

`frontend/src/features` contains the venue, auth, favorites, suggestions, staff and admin screens. Shared API/session/request helpers live in `frontend/src/lib`, and reusable form/dialog/list components in `frontend/src/components`. `App.tsx` composes navigation and route access; workspace screens are loaded on demand. `theme.ts` and `styles.css` define the shared visual styles.

## PostgreSQL

### Real Lebanese venue catalogue

For presentation data, run `npm --prefix backend run seed:conditions` to randomize Wi-Fi and power outlet flags on all active venues and add example noise, crowding and seat availability values. Sample update times range from 1 minute to 4 hours ago. Condition notes explicitly label the values and amenities as randomized demo data; no staff identity is assigned. Existing staff reports and their timestamps are preserved. Rerunning reshuffles amenities and replaces only unconfirmed or previously generated demo reports. This command intentionally replaces researched amenity flags with fictional values for the demo.

Run `npm --prefix backend run seed:lebanon` from the project folder after database setup to add 18 real cafés, libraries and coworking spaces in Lebanon. `seed:demo` remains an alias. Listings include researched descriptions, branch-specific addresses and externally hosted venue photographs. Sources and photo provenance are recorded in `backend/scripts/lebanon-venues.mjs` (researched October 24, 2026). Existing matching names/cities are skipped, preserving administrator edits and condition timestamps. The previous fictional seed entries are hidden without deleting their IDs or references. Conditions remain unverified until assigned staff confirm them. Amenities are only marked available where supported by sources; an unset flag means not listed. External photos may change or become unavailable; the frontend falls back to its venue placeholder. The command uses the database configured in the ignored `backend/.env`.

The starter boots without a database while `DB_ENABLED=false`. To use PostgreSQL, either create a local database named `focusspot` or run:

```powershell
docker compose up -d database
```

Set the connection settings and a private `JWT_SECRET` in `backend/.env`. For an initial empty development database, run `npm run database:setup` from `backend`; it creates the database if missing and initializes the five tables from the entities. It refuses nonempty public schemas and never updates existing tables automatically. Then set `DB_ENABLED=true`, keep `DB_SYNCHRONIZE=false`, and restart the backend. The Compose defaults match the example file. If port 5432 is occupied, use your existing PostgreSQL instance or adjust both the Compose host port and `DB_PORT`.

The current local PostgreSQL 18 instance has a prepared `focusspot` database and one administrator. See [PostgreSQL verification](docs/postgres-verification.md) for the tested workflows and repeatable commands.

The five entities are `User`, `Venue`, `Favorite`, `VenueSuggestion`, and `StaffAssignment`. IDs are auto-incrementing integers (`1, 2, 3, ...`) with a separate sequence per table. API IDs and foreign-key inputs are JSON numbers. Sequences can have gaps after deletions or failed transactions. The latest noise, crowding, availability, notes, confirming staff ID and confirmation timestamp are stored directly on `Venue`; there is no separate confirmation entity or condition history. The API retains its internal one-hour freshness classification; the website presents elapsed time from `confirmedAt` instead of current/stale labels. Ordinary venue edits do not refresh `confirmedAt`.

### Updating an existing UUID database

Stop the backend before migrating. From `backend`, run `npm run database:migrate-ids` with a compatible PostgreSQL `pg_dump` on PATH (or set `PG_DUMP_PATH` to its executable). The command uses the ignored `.env`, makes a private database backup in ignored `.local-backups/`, then converts all five tables and their references in a single transaction. It verifies every saved field and timestamp before commit and saves a private old-to-new ID map beside the backup. Any conversion or verification error rolls back the migration. A repeated run detects an already migrated database. Restart the backend and sign in again; previous UUID tokens and IDs no longer apply. For recovery, restore the dump into a separate empty database with `pg_restore` and use the matching previous application version. Keep backups private because they include account data and password hashes.

Entities are registered in the database connection through `backend/src/entities/index.ts`. All feature modules use `TypeOrmModule.forFeature([Entity])` for repository injection and load only when `DB_ENABLED=true`. Schema synchronization is off by default; enable it only against a disposable local development database or introduce migrations before using persistent features. No tables are created while `DB_ENABLED=false`. Never use the example password for production.

See [the backend guide](docs/backend-data-model.md) for fields, relationships and services, [all feature routes and workflows](docs/backend-api.md), and [the reference comparison](docs/backend-reference-alignment.md) for how the core files match `Desktop/ACS/nest/nest-users-exercise`. Feature routes are available when the database API is enabled and the tables exist.

## User API

| Method | Route | Access | Result |
| --- | --- | --- | --- |
| POST | `/api/users` | Public; 5 requests/minute per IP | Register an ordinary `USER`; 201, or 409 for duplicate email. |
| POST | `/api/auth/login` | Public; 5 requests/minute per IP | Return a bearer access token and safe user details; 200, or 401 for invalid credentials. |
| GET | `/api/users/me` | Bearer token | Read the current account. |
| PATCH | `/api/users/me` | Bearer token | Update the current account's name, email or phone. |
| PATCH | `/api/users/me/password` | Bearer token; 5 requests/minute per IP | Verify current password and replace it; 204. |

Request validation rejects extra properties, including roles, IDs, password hashes and ownership fields. Profile routes derive the account from the verified token and current database record. There is no public user list or route to read/update an arbitrary account by ID. Password hashes are never included in responses.

Set `JWT_SECRET` in the ignored `backend/.env` to a private random value of at least 32 bytes. You can generate one locally with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into `JWT_SECRET=...`; do not commit it. Tokens expire after 15 minutes and use HS256 with a fixed issuer/audience. Login again after expiration. Refresh tokens, logout/revocation, password reset and email verification are not implemented. Password changes require the original password and do not revoke already-issued access tokens, which retain their remaining lifetime. Registration/login/password-change limits are held in memory for one backend process; shared deployment limits require a shared store. Proxy trust is not enabled.

Import [the Postman collection](docs/FocusSpot-Users.postman_collection.json). It contains synthetic demo credentials and no saved token. Run registration, then login (which saves the token), then the profile requests. For admin requests use the local administrator login. Repeated attempts can return 429; wait one minute before retrying. Routine API tests use mocks; `npm run test:postgres` from `backend` runs the separate live database suite.

For a focused presentation, import [the demo collection](docs/FocusSpot-Demo.postman_collection.json) and follow [the short Postman demo guide](docs/postman-demo.md). It covers guest browsing, login, favorites and suggestion approval, with optional staff and security demonstrations. Tokens and response IDs are saved automatically; real admin credentials are supplied privately in Postman.

## Venue API

| Method | Route | Access | Result |
| --- | --- | --- | --- |
| GET | `/api/venues` | Public | Active venues, filters and pagination. |
| GET | `/api/venues/:id` | Public | One active venue; missing/hidden venues return 404. |
| GET | `/api/venues/manage` | Admin bearer token | All venues, including hidden ones, with filters/pagination. |
| POST | `/api/venues` | Admin bearer token | Create an unverified venue. |
| PATCH | `/api/venues/:id` | Admin bearer token | Update venue details; `isActive=false` hides and `true` reactivates. |

Lists return `{ items, total, page, limit }`, ordered by name then ID. Filters are `search` (name contains), `city` (exact match), `type`, `hasWifi`, `hasPowerOutlets`, `noiseLevel` (`QUIET`, `MODERATE`, `LOUD`), `crowdingLevel` (`LOW`, `MODERATE`, `HIGH`), `availability` (`AVAILABLE`, `LIMITED`, `FULL`), `page` and `limit`. Condition filters use exact enum values and combine with all other filters before pagination and counting. Omit a condition parameter for any value; invalid or repeated condition values return 400. They match the latest stored values, including stale reports, and exclude missing values for the selected condition. Name/city matching ignores case. Example: `/api/venues?city=Beirut&hasWifi=true&noiseLevel=QUIET&crowdingLevel=LOW&availability=AVAILABLE&page=1&limit=20`. Locations use address and city; coordinate input is rejected.

Responses include a `conditions` object with the latest values, `confirmedAt` and calculated freshness. Ordinary venue creation/edits cannot set condition values, actors or timestamps, or change staff assignments. Assigned staff use `PATCH /api/venues/:id/conditions`; the server supplies the confirming account and time.

Admin access uses the role from the current database account, not a role claim supplied in a token. Public registration always creates `USER`. Admins grant roles through `PATCH /api/admin/users/:id/role`. The last admin cannot be demoted. Changing a staff account to another role removes its assignments; re-promotion requires new assignments. There is no public role picker.

## First administrator

After database/schema setup, set `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in the ignored `backend/.env` to a new account's details. From `backend`, run:

```powershell
npm run admin:bootstrap
```

This local command hashes the password and creates the first admin only if no admin exists. It has no HTTP endpoint, never promotes an existing account implicitly, and refuses subsequent attempts. Remove the three bootstrap values afterward. All later role changes use the authenticated admin route. The initial local administrator has been provisioned; its login details are in ignored `backend/.env.admin.local`. The bootstrap values were cleared from `backend/.env`.

## Checks

```powershell
npm run build
npm run lint
npm test
```

`npm test` runs the backend suite and the frontend's Node-based freshness/session tests. Backend tests exercise HTTP routing, validation, safe responses, condition freshness and entity metadata with mocked repositories/transactions. They cover the core account, venue, favorites, suggestions, staff and admin rules. Their configuration keeps `DB_ENABLED=false` even when the local API uses PostgreSQL. Frontend tests cover the exact expiry boundary, invalid/future timestamps, server freshness, unknown values, confirmation labels, session restoration/clearing and unavailable browser storage.

Frontend acceptance checks on October 24, 2026 used Chrome/Playwright with the real Nest API and a newly generated temporary PostgreSQL database. They exercised registration/session restore, profile and password changes, owner suggestion workflows, admin venue/role/assignment/review workflows, staff confirmations, favorites persistence, access denial and last-admin protection. The temporary database was removed afterward. Additional isolated browser scenarios covered rate limits, session expiry, failed session restoration/retry, changed permissions, API 401 handling, password confirmation and favorites beyond 100 records. Desktop, 768px tablet and 390/320px mobile widths were checked. These are development checks, not production deployment or multi-browser verification.

From `backend`, `npm run test:postgres` runs 13 live integration tests in a newly generated temporary database, then removes that database. It verifies SQL filters, real uniqueness/foreign-key/check constraints, transactional rollback, concurrent review/role/favorite operations, staff revocation, account deletion actions and persistence across API restarts. It requires local PostgreSQL credentials with CREATE DATABASE privileges. The application database is not used for test records. Reviewed migrations are not yet implemented or tested.

For a production frontend, set `VITE_API_URL` to the API origin before building, or configure your web server to proxy `/api`; Vite's development proxy does not apply to built assets. Set `FRONTEND_ORIGIN` on the backend to the deployed frontend origin.
