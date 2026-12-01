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

Current implementation: a responsive React frontend for guests, signed-in users, assigned staff and administrators, connected to the Nest backend. Screens cover venue browsing/details, account registration/sign-in/profile/password changes, saved places, venue suggestions and reviews, staff condition confirmations, venue management, account roles and staff assignments. Security includes password hashing, JWT authentication, current-account role/ownership checks and account endpoint rate limits. Local PostgreSQL setup and live API/persistence checks are verified. Development startup synchronizes tables from the entities. PostgreSQL is disabled in the example configuration; the current ignored local configuration enables it.

This website uses its own React frontend, NestJS API and PostgreSQL database. Mobile-app features and architecture are not requirements for this project.

## Stack

- Frontend: React 19, TypeScript 6, Vite 8, Material UI 9, Emotion, MUI Data Grid, Bootstrap 5, Axios, Redux Toolkit and React Redux.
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

## Google sign-in setup

1. Create a Google Identity Services OAuth client of type **Web application**. Add `http://localhost` and `http://localhost:5173` as authorized JavaScript origins for local development. Add the website's HTTPS origin for deployment. [Google client setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
2. Set `GOOGLE_CLIENT_ID` in `backend/.env` and the same public value as `VITE_GOOGLE_CLIENT_ID` in `frontend/.env`. Restart both servers. The Google button appears on the sign-in and registration pages when the frontend setting is present.
3. For existing databases with `DB_SYNCHRONIZE=false`, apply the registered TypeORM migrations before starting the API. With development synchronization enabled, Nest creates the columns and constraint at startup.

A first Google sign-in creates a regular FocusSpot user with a verified Gmail or Google Workspace address. If its email is already used in FocusSpot, sign in through the existing account's method. Returning Google users are identified by Google's account ID. Password sign-in is available independently.

## Frontend: guest browsing

Redux keeps the applied Explore filters and page selection in memory while navigating. It also shares the current account’s saved venue IDs across the app and clears them when the session ends. PostgreSQL stores the saved places, and GraphQL loads and updates them.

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
- **Staff workspace:** see active assignments and report noise, crowding and seat availability. **Measure noise** takes a four-second microphone sample on HTTPS or localhost and suggests a noise level staff can override. Audio stays in the browser. The optional history value is relative to the device’s input, measured in dBFS. The API supplies the author and timestamp.
- **Admin places:** search/filter all venues, create/edit details, hide and reactivate venues. Public details remain available only for active venues.
- **Admin suggestions:** inspect submitted details, enter an optional review note, and approve or reject. Approval creates an unverified venue; the screen explains that reviews are final.
- **Admin people and assignments:** filter users by role, confirm role changes, assign current staff to visible venues, and revoke assignments. Self-demotion and staff-assignment consequences are explained; API protection of the last admin is surfaced in the dialog.

Navigation and direct workspace routes use the current server-returned role. Unauthorized pages show an access message, and the backend remains the authority for every protected request. Protected data is cleared when switching accounts or signing out. A server role change is checked when the window regains focus or an action returns a permission error.

The access token and its expiration are stored in this tab's `sessionStorage`; passwords and user roles are not persisted there. Reload restores the account through `/users/me`. Sessions expire automatically after the API's 15-minute lifetime, and expired API requests return the frontend to a signed-out state. If session restoration fails because the service is unavailable, the screen offers a retry. Sign out clears the browser session; the backend does not revoke the already-issued token. Password reset, email verification and refresh tokens have no backend workflows and therefore have no frontend controls.

Hash-based routes support direct links and browser Back/Forward without additional production-server rewrite rules. Examples: `/#/explore`, `/#/login`, `/#/account`, `/#/favorites`, `/#/suggestions`, `/#/staff`, and `/#/admin/venues`. Staff/admin links appear only for the corresponding role. Admins do not automatically receive staff confirmation access.

`frontend/src/features` contains the venue, auth, favorites, suggestions, staff and admin screens. Shared API/session/request helpers live in `frontend/src/lib`, and reusable form/dialog/list components in `frontend/src/components`. `App.tsx` composes navigation and route access; workspace screens are loaded on demand. `theme.ts` and `styles.css` define the shared visual styles.

## PostgreSQL

### Busy-time prediction demo

Open any venue and look for **Typical busy times**. Pick a weekday to see the percentage and count of reports that indicated high crowding. The estimate uses the last eight weeks in Beirut time and counts at most one report per date and hour. A slot needs reports from at least three dates before it shows a percentage.

To add labeled samples to up to three eligible venues on the regular local site, run `npm --prefix backend run seed:busy-times:local`. This writes history only and leaves the venues' latest conditions alone. When a venue receives real history within the eight-week window, the chart uses only that history.

For the presentation, run these in separate PowerShell terminals from the project folder:

```powershell
npm --prefix backend run demo:busy-times
```

```powershell
$env:VITE_API_URL = 'http://localhost:3001'
npm --prefix frontend run dev -- --port 5177 --strictPort
```

Open http://localhost:5177, view **Cedar Study Café (Demo)**, and select **Friday**. The chart labels the reports as simulated. The demo command creates the separate `focusspot_busy_times_demo` database and seeds six past weeks for three fictional venues. Re-running it skips existing reports at the same timestamps and adds any missing demo weeks. It uses the database credentials in `backend/.env`, which need permission to create the demo database the first time. Run `npm --prefix backend run seed:busy-times` if you only want to seed.

For normal browsing, use the regular API and frontend commands in a terminal without the demo `VITE_API_URL` override.

### Real Lebanese venue catalogue

For presentation data, run `npm --prefix backend run seed:conditions` to randomize Wi-Fi and power outlet flags on all active venues and add example noise, crowding and seat availability values. Sample update times range from 1 minute to 4 hours ago. Condition notes explicitly label the values and amenities as randomized demo data; no staff identity is assigned. Existing staff reports and their timestamps are preserved. Rerunning reshuffles amenities and replaces only unconfirmed or previously generated demo reports. This command intentionally replaces researched amenity flags with fictional values for the demo.

Run `npm --prefix backend run seed:lebanon` from the project folder after database setup to add 18 real cafés, libraries and coworking spaces in Lebanon. `seed:demo` remains an alias. Listings include researched descriptions, branch-specific addresses and externally hosted venue photographs. Sources and photo provenance are recorded in `backend/scripts/lebanon-venues.mjs` (researched October 24, 2026). Existing matching names/cities are skipped, preserving administrator edits and condition timestamps. The previous fictional seed entries are hidden without deleting their IDs or references. Conditions remain unverified until assigned staff confirm them. Amenities are only marked available where supported by sources; an unset flag means not listed. External photos may change or become unavailable; the frontend falls back to its venue placeholder. The command uses the database configured in the ignored `backend/.env`.

The starter boots without a database while `DB_ENABLED=false`. To use PostgreSQL, either create a local database named `focusspot` or run:

```powershell
docker compose up -d database
```

Create the PostgreSQL database first (for example, `CREATE DATABASE focusspot;` in pgAdmin, or use Docker Compose above). Set connection settings and a private `JWT_SECRET` in `backend/.env`, set `DB_ENABLED=true` and `DB_SYNCHRONIZE=true`, then start the backend. TypeORM creates or updates tables from the entities during development startup. Synchronization is disabled when `NODE_ENV=production`. It does not create the PostgreSQL database itself.

The current local PostgreSQL 18 instance has a prepared `focusspot` database and one administrator. See [PostgreSQL verification](docs/postgres-verification.md) for the tested workflows and repeatable commands.

The six entities are `User`, `Venue`, `Favorite`, `VenueSuggestion`, `StaffAssignment` and `VenueConditionObservation`. IDs are auto-incrementing integers with a separate sequence per table. API IDs and foreign-key inputs are JSON numbers. Staff confirmations update the latest values on `Venue` and append a historical observation with the same timestamp in one transaction. Ordinary venue edits leave history and `confirmedAt` alone. The website continues to display elapsed time from the latest confirmation.

For an existing FocusSpot database managed with migrations, keep `DB_SYNCHRONIZE=false` and run `npm --prefix backend run migration:run` before starting the updated API. The migrations add the history table and its optional microphone reading. Previous or demo conditions are not backfilled. If development synchronization already created the same schema, verify it before baselining the migration history.

Entities are registered in the database connection through `backend/src/entities/index.ts`. All feature modules use `TypeOrmModule.forFeature([Entity])` for repository injection and load only when `DB_ENABLED=true`. Schema synchronization defaults to enabled for development and is disabled in production. No tables are created while `DB_ENABLED=false`. Never use the example password for production.

See [the backend guide](docs/backend-data-model.md) for fields, relationships and services, [all feature routes and workflows](docs/backend-api.md), and [the reference comparison](docs/backend-reference-alignment.md) for how the core files match `Desktop/ACS/nest/nest-users-exercise`. Feature routes are available when the database API is enabled and the tables exist.

## Interactive API docs

The [method reference](docs/method-reference.md) lists application methods, parameters and return types. See the [backend data model](docs/backend-data-model.md) for schemas, and the [presentation walkthrough](docs/presentation-demo.md) for the live demo.

Open [Swagger UI](http://localhost:3000/api/docs) while the backend is running in development. For example, expand `GET /api/venues`, click **Try it out**, enter any filters, then click **Execute**.

For protected routes, run `POST /api/auth/login` with a local account and copy the response's `accessToken` into **Authorize**. Swagger supplies the `Bearer` prefix. Access depends on the account’s current role and, where applicable, ownership or staff assignment. The token lasts 15 minutes and Swagger clears it when the page reloads.

Download the [OpenAPI JSON](http://localhost:3000/api/docs/openapi.json) for a machine-readable copy. Use [GraphiQL](http://localhost:3000/api/graphql) for the separate GraphQL API. Live database routes require `DB_ENABLED=true`. The interactive docs are available outside production.

## User API

| Method | Route | Access | Result |
| --- | --- | --- | --- |
| POST | `/api/users` | Public; 5 requests/minute per IP | Register an ordinary `USER`; 201, or 409 for duplicate email. |
| POST | `/api/auth/login` | Public; 5 requests/minute per IP | Return a bearer access token and safe user details; 200, or 401 for invalid credentials. |
| POST | `/api/auth/google` | Public; 5 requests/minute per IP | Verify a Google ID token and return the same FocusSpot session shape as password login. |
| GET | `/api/users/me` | Bearer token | Read the current account. |
| PATCH | `/api/users/me` | Bearer token | Update the current account's name, email or phone. |
| PATCH | `/api/users/me/password` | Bearer token; 5 requests/minute per IP | Verify current password and replace it; 204. |

Request validation rejects extra properties, including roles, IDs, password hashes and ownership fields. Profile routes derive the account from the verified token and current database record. There is no public user list or route to read/update an arbitrary account by ID. Password hashes are never included in responses.

Set `JWT_SECRET` in the ignored `backend/.env` to a private random value of at least 32 bytes. You can generate one locally with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into `JWT_SECRET=...`; do not commit it. Tokens expire after 15 minutes and use HS256 with a fixed issuer/audience. Login again after expiration. Refresh tokens, logout/revocation, password reset and email verification are not implemented. Password changes require the original password and do not revoke already-issued access tokens, which retain their remaining lifetime. Registration/login/password-change limits are held in memory for one backend process; shared deployment limits require a shared store. Proxy trust is not enabled.

Import [the Postman collection](docs/FocusSpot-Users.postman_collection.json). It contains synthetic demo credentials and no saved token. Run registration, then login (which saves the token), then the profile requests. For admin requests use the local administrator login. Repeated attempts can return 429; wait one minute before retrying. Routine API tests use mocked repositories.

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

`backend/test/` and `frontend/test/` are local-only and ignored by Git. `npm test` runs the tests when those files are present. A fresh checkout has no local tests to run.

Frontend acceptance checks on October 24, 2026 used Chrome/Playwright with the real Nest API and a newly generated temporary PostgreSQL database. They exercised registration/session restore, profile and password changes, owner suggestion workflows, admin venue/role/assignment/review workflows, staff confirmations, favorites persistence, access denial and last-admin protection. The temporary database was removed afterward. Additional isolated browser scenarios covered rate limits, session expiry, failed session restoration/retry, changed permissions, API 401 handling, password confirmation and favorites beyond 100 records. Desktop, 768px tablet and 390/320px mobile widths were checked. These are development checks, not production deployment or multi-browser verification.

The former PostgreSQL integration runner and UUID migration tooling have been removed. Routine tests use mocks and do not verify live database synchronization.

For a production frontend, set `VITE_API_URL` to the API origin before building, or configure your web server to proxy `/api`; Vite's development proxy does not apply to built assets. Set `FRONTEND_ORIGIN` on the backend to the deployed frontend origin.
