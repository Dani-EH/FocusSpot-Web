# Local PostgreSQL setup and historical verification

Create the `focusspot` PostgreSQL database first. Set connection settings, a private `JWT_SECRET`, `DB_ENABLED=true` and `DB_SYNCHRONIZE=true` in ignored `backend/.env`. Run `npm run start:dev` from `backend`. Development startup creates or updates entity tables through TypeORM; synchronization is disabled in production.

The setup, UUID migration and PostgreSQL integration scripts and their associated tests have been removed. Routine tests use mocked repositories. The following checks were recorded on October 22–25, 2026, and do not verify the current synchronization configuration.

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
