# Local PostgreSQL verification

Verified on 2026-10-22 using local PostgreSQL 18 on `localhost:5432`; integer-ID migration and integration checks verified again on 2026-10-25.

The `focusspot` database contains `users`, `venues`, `favorites`, `venue_suggestions` and `staff_assignments`. Initial tables were created from the existing TypeORM entities in an empty database. `DB_ENABLED=true` and `DB_SYNCHRONIZE=false` are set in ignored `backend/.env`, so ordinary API startup does not alter the schema.

One initial administrator was created through the local bootstrap command. Its generated development login is stored in ignored `backend/.env.admin.local`; no credentials belong in Git, documentation, screenshots or shared Postman exports. The bootstrap variables have been cleared from `.env`. Log in through `POST /api/auth/login`; profile/password endpoints can change the development account's email/password. The private login file is a record of the initial login and does not update itself after account changes.

## Repeatable commands

From `backend`:

```powershell
# Initial empty database only; refuses an existing populated public schema.
npm run database:setup

# Live checks in a newly created temporary database, removed after the run.
npm run test:postgres

# Normal development API, using the configured application database.
npm run start:dev
```

The setup/test commands read the ignored `.env` directly. The integration runner generates a `focusspot_test_<random hex>` database, passes its name to the test process, and only removes that generated database. Tests refuse a database name outside that pattern. CREATE DATABASE privileges are required for this development test runner. The local application database receives no integration-test records.

## Verified with real PostgreSQL

- Password hashing, normalized duplicate-email rejection and safe account responses.
- Case-insensitive city/name filtering, false amenity filters and literal `%`, `_`, backslash escaping in SQL LIKE patterns.
- Noise, crowding and availability filters alone and combined with city/name/amenities, with correct totals and pagination. Stale confirmations retain their timestamps; missing condition values do not match a selected condition, and hidden venues remain admin-only.
- Concurrent favorite insertion: one succeeds, one returns 409; reads stay owner-scoped and omit hidden venues.
- Staff assignments and direct condition updates, trusted actor/time, freshness, and unchanged confirmation times during detail edits.
- Concurrent suggestion approval: one review succeeds, one returns 409, and exactly one venue is created.
- Actual transaction rollback: a forced review check-constraint failure also rolls back its newly created venue.
- Assignment revocation competing with confirmation; later writes are denied.
- Concurrent administrator demotions, current-role access checks and last-admin protection.
- Foreign-key rejection, condition-state constraints and restriction on deleting approved venues.
- Staff demotion removes assignments; re-promotion does not restore them. Recorded condition fields remain.
- Account deletion cascades favorites/assignments and nulls the suggestion/confirming actor while preserving the venue's confirmation time.
- Stored data survives a complete API shutdown and a new database connection.

The live suite has 16 integration tests: 13 API/persistence checks and three UUID-to-integer migration checks. The migration tests reproduce the previous schema in the disposable database and verify populated and empty tables, all relationships, unchanged account fields/timestamps, sequence continuation, constraints, schema agreement with TypeORM, repeat execution and transaction rollback. Ordinary `npm test` keeps the database disabled and skips the live suite; `npm run test:postgres` opts in explicitly.

On 2026-10-25, `npm run database:migrate-ids` converted the local application's three users and 43 venues to auto-incrementing integer IDs. All five tables were checked field-by-field before commit. The command saved a private database dump and old-to-new ID map in ignored `.local-backups/`. See the README for migration and recovery instructions. General schema migration management, production deployment/capacity and exhaustive concurrency behavior remain unverified.
