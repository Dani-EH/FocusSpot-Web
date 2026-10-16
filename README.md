# FocusSpot

The website version of the existing Focus Spot mobile app, built with the stack from `Desktop/ACS/nest`.

FocusSpot helps people find places suitable for studying and working, with venue conditions for noise, crowding, and availability.

## Product direction

- Guests browse and filter places.
- Signed-in users save favorites and suggest new places.
- Assigned staff confirm conditions for their venues.
- Admins manage places, review suggestions, and assign staff.
- Staff/admin access is assigned; users cannot select these roles during registration.
- Conditions need an explicit confirmation time; stale or unconfirmed reports must not appear current. The mobile app expires confirmations after one hour.

Current implementation: a React starter screen and a working NestJS API health endpoint. Venue browsing, accounts, favorites, suggestions, role screens and persistence are planned. PostgreSQL is configured but disabled by default. The website does not yet share data or accounts with the mobile app.

The mobile app uses Flutter and has a separate Firebase integration path. This website uses React, NestJS and PostgreSQL; any shared-data integration needs an explicit design before implementation.

## Stack

- Frontend: React 19, TypeScript 6, Vite 8, Material UI 9, Emotion, MUI Data Grid, Bootstrap 5, Axios.
- Backend: NestJS 12, TypeScript 6, Express, TypeORM 0.3, PostgreSQL driver, class-validator and class-transformer.
- Checks: ESLint, Oxlint and Vitest.

Dependency ranges and initial lockfiles come from the reference project. Bootstrap and Data Grid are installed for future use; the initial screen uses Material UI.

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

Open http://localhost:5173 and click **Check API connection**. The frontend development server proxies `/api` to http://localhost:3000. The API exposes `GET /api/health`; it checks API availability only, not database connectivity.

## PostgreSQL

The starter boots without a database while `DB_ENABLED=false`. To use PostgreSQL, either create a local database named `focusspot` or run:

```powershell
docker compose up -d database
```

Set `DB_ENABLED=true` in `backend/.env`, check the connection settings, and restart the backend. The Compose defaults match the example environment file. If port 5432 is already occupied, use your existing PostgreSQL instance or adjust both the Compose host port and `DB_PORT`.

No entities or tables are included yet. Add feature modules and register entities using `TypeOrmModule.forFeature`. Schema synchronization is off by default; enable it only for local development or introduce migrations before adding persistent features. Never use the example password for production.

## Checks

```powershell
npm run build
npm run lint
npm test
```

Tests exercise HTTP routing without a database. PostgreSQL integration requires a running database and is not covered by these checks.

For a production frontend, set `VITE_API_URL` to the API origin before building, or configure your web server to proxy `/api`; Vite's development proxy does not apply to built assets. Set `FRONTEND_ORIGIN` on the backend to the deployed frontend origin.
