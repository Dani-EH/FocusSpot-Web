# Backend routes and workflows

All routes use `/api`. The health route works with `DB_ENABLED=false`; the feature routes require `DB_ENABLED=true` and an existing PostgreSQL schema. The local PostgreSQL database/schema and first administrator are prepared. Routine tests use mocked persistence; a separate live PostgreSQL suite verifies the database workflows. See [verification details](postgres-verification.md).

Protected requests send `Authorization: Bearer <accessToken>` from `POST /api/auth/login`. Registration always creates `USER`. Administrators grant `STAFF`/`ADMIN`; public requests never choose their role or ownership IDs. IDs are auto-incrementing integers (1 to 2147483647). Responses and request bodies use JSON numbers, for example `{ "venueId": 1 }`; route parameters use decimal integers, for example `/venues/1`. Invalid IDs return 400. Request/response classes remain separate from TypeORM entity classes.

Lists return `{ items, total, page, limit }`; defaults are page 1 and limit 20, with limit at most 100. Public venue lists sort by name then ID, favorites/suggestions by newest creation then ID, assignments by newest assignment then ID, and admin user lists by name then ID. Private user, favorites, suggestion and assignment responses use `Cache-Control: no-store`.

## Users and authentication

| Method/route | Access | Purpose |
| --- | --- | --- |
| `POST /users` | Public | Register name/email/password and optional international-format phone. |
| `POST /auth/login` | Public | Return a 15-minute access token and safe user details. |
| `GET /users/me` | Signed in | Read the current account. |
| `PATCH /users/me` | Signed in | Update own name/email/phone; `phone: null` clears it. |
| `PATCH /users/me/password` | Signed in | Send `currentPassword` and `newPassword`; returns 204. |

Registration, login and password changes each allow five requests per minute per IP per backend process. Wrong current passwords return 401; simultaneous password changes use the previous hash in the update condition and return 409 on a conflict. Passwords/hashes never appear in API responses. Already-issued tokens remain valid until expiration after a password change. Refresh/logout/revocation, forgotten-password reset and email verification remain outside this implementation.

## Venues and conditions

| Method/route | Access | Purpose |
| --- | --- | --- |
| `GET /venues` | Public | Active venues; name search, city, type, Wi-Fi/outlet and condition filters, and pagination. |
| `GET /venues/:id` | Public | Active venue with latest conditions/freshness; hidden/missing returns 404. |
| `GET /venues/manage` | Admin | Includes hidden venues; same filters/pagination. |
| `POST /venues` | Admin | Create an active or hidden venue with unverified conditions. |
| `PATCH /venues/:id` | Admin | Edit details; `isActive` hides/reactivates. |
| `PATCH /venues/:id/conditions` | Assigned staff | Replace all latest condition values on the venue. |

List condition filters are optional exact enum matches: `noiseLevel=QUIET|MODERATE|LOUD`, `crowdingLevel=LOW|MODERATE|HIGH`, and `availability=AVAILABLE|LIMITED|FULL` (choose one value per parameter). They combine with each other and the other venue filters before counting and pagination. Omit a parameter for any value; invalid, empty or repeated condition values return 400. Matching uses the latest stored report, including stale reports; missing condition values do not match. Filtering preserves confirmation timestamps and freshness labels.

Condition request:

```json
{
  "noiseLevel": "QUIET",
  "crowdingLevel": "LOW",
  "availability": "AVAILABLE",
  "notes": "Quiet upstairs"
}
```

All three enum values are required; omitted/null notes clear previous notes. The server supplies `confirmedById` and `confirmedAt` together. Only a current `STAFF` account assigned to that active venue can confirm it; admins do not automatically act as staff. Unassigned staff return 403, hidden/missing venues 404. Conditions are current for less than one hour, stale at one hour, and unverified without a valid confirmation time. Ordinary venue edits and assignment/role changes preserve previous confirmation values and timestamps. There is no confirmation history entity.

## Favorites

| Method/route | Access | Purpose |
| --- | --- | --- |
| `GET /favorites` | Signed in | Own favorites with active venue details and pagination. |
| `POST /favorites` | Signed in | Body `{ "venueId": 1 }`; duplicate returns 409. |
| `DELETE /favorites/:venueId` | Signed in | Remove own favorite by venue ID, returning 204 even if absent. |

The account comes from authentication. Hidden/missing venues cannot be added. Favorites for hidden venues are omitted from lists but can still be removed; hiding does not destroy them. Responses explicitly map venue details and conditions, excluding user/staff relations.

## Venue suggestions

| Method/route | Access | Purpose |
| --- | --- | --- |
| `GET /suggestions` | Signed in | Own suggestions; optional `status` filter and pagination. |
| `GET /suggestions/:id` | Owner | Read own suggestion. |
| `POST /suggestions` | Signed in | Submit name/address/city and optional venue details; server sets owner and `PENDING`. |
| `PATCH /suggestions/:id` | Owner, pending only | Edit proposed venue details. |
| `DELETE /suggestions/:id` | Owner, pending only | Withdraw, returning 204. |
| `GET /suggestions/manage` | Admin | All suggestions; optional status/pagination. |
| `GET /suggestions/manage/:id` | Admin | Read any suggestion for review. |
| `PATCH /suggestions/:id/review` | Admin | Body `{ "status": "APPROVED", "reviewNote": "Optional note" }`, or `REJECTED`. |

Suggestions cannot set visibility, ownership, review metadata or condition values. Venues/suggestions use address and city; coordinates are rejected. Another account's owner routes return 404. Reviewed suggestions cannot be edited, withdrawn or reviewed again (409). Approval creates an active unverified venue and links it to the reviewed suggestion in one TypeORM transaction; rejection records the review without creating a venue. The authenticated admin and server time supply review metadata. A row lock coordinates review/edit/withdraw operations on the same suggestion.

## Staff assignments

| Method/route | Access | Purpose |
| --- | --- | --- |
| `GET /staff-assignments` | Admin | All assignments, including hidden venues, with pagination. |
| `GET /staff-assignments/me` | Staff | Own assignments for active venues, with pagination. |
| `POST /staff-assignments` | Admin | Body `{ "staffId": 2, "venueId": 1 }`. |
| `DELETE /staff-assignments/:id` | Admin | Revoke an assignment by assignment ID, returning 204; missing returns 404. |

Promote an account to `STAFF` before assigning it. Assigning other roles or repeating the same staff/venue pair returns 409; hidden/missing venues and missing accounts return 404. The server records the assigning admin and timestamp. Staff assignments have no editable details; reassign by revoking and creating. Confirmation and revocation use the same venue row lock so they commit in a defined order.

## Administrative accounts

| Method/route | Access | Purpose |
| --- | --- | --- |
| `GET /admin/users` | Admin | Safe user details with optional `role` filter and pagination. |
| `GET /admin/users/:id` | Admin | Safe details for the selected account. |
| `PATCH /admin/users/:id/role` | Admin | Body `{ "role": "STAFF" }`, `USER` or `ADMIN`. |

The guard reloads the account's current role, so a token belonging to a demoted admin loses admin access immediately. Privileged transactional writes recheck/lock the actor's role. Role changes are serialized with a PostgreSQL transaction advisory lock; the last admin cannot be demoted (409). Removing the staff role also removes the account's assignments in the same transaction. Re-promotion does not restore them. No public role-changing endpoint exists.

Create the first admin using `npm run admin:bootstrap` from `backend`, after configuring `DB_ENABLED=true`, a prepared schema, `JWT_SECRET`, and private `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` values. This local command validates the input, hashes the password, creates a new admin account only if none exists and refuses existing emails. It has no HTTP route and never resets/promotes an existing account. Clear those environment values afterward. Later grants use the authenticated endpoint.

## Suggested verification sequence

1. On a fresh installation, prepare PostgreSQL and run `npm run database:setup` from `backend` for an empty database. The current local setup is already prepared.
2. Provision the first admin locally, then log in as that admin.
3. Register normal/staff candidates; promote one through the admin role route.
4. Create a venue, assign staff, then log in as that staff member and confirm conditions.
5. Browse publicly and check the confirmation timestamp/freshness. Revoke the assignment and verify that another condition write is denied.
6. Log in as a normal user, add a favorite and submit a suggestion. Approve it as admin and check the resulting venue. Repeat review to verify 409.

Mocked HTTP/transaction tests cover application rules, safe responses and transaction boundaries. `npm run test:postgres` additionally verifies SQL, uniqueness/foreign-key/check constraints, rollback, competing requests and API-restart persistence against a separate temporary PostgreSQL database. It does not run reviewed migrations or establish production capacity/behavior under every possible concurrent workload.
