# Backend routes and workflows

Use [Swagger UI](http://localhost:3000/api/docs) to inspect and run REST requests or download the [OpenAPI JSON](http://localhost:3000/api/docs/openapi.json). Open [GraphiQL](http://localhost:3000/api/graphql) for GraphQL. Both interfaces are available locally outside production, and feature routes require an enabled database.

All routes use `/api`. The health route works with `DB_ENABLED=false`; the feature routes require `DB_ENABLED=true` and an existing PostgreSQL database. The local PostgreSQL database/schema and first administrator are prepared. Routine tests use mocked persistence; development startup synchronizes tables from the entities. See [verification details](postgres-verification.md).

Protected requests send `Authorization: Bearer <accessToken>` from `POST /api/auth/login`. Registration always creates `USER`. Administrators grant `STAFF`/`ADMIN`; public requests never choose their role or ownership IDs. IDs are auto-incrementing integers (1 to 2147483647). Responses and request bodies use JSON numbers, for example `{ "venueId": 1 }`; route parameters use decimal integers, for example `/venues/1`. Invalid IDs return 400. Request/response classes remain separate from TypeORM entity classes.

Lists return `{ items, total, page, limit }`; defaults are page 1 and limit 20, with limit at most 100. Public venue lists sort by name then ID, favorites/suggestions by newest creation then ID, assignments by newest assignment then ID, and admin user lists by name then ID. Private user, favorites, suggestion and assignment responses use `Cache-Control: no-store`.

## Users and authentication

| Method/route | Access | Purpose |
| --- | --- | --- |
| `POST /users` | Public | Register name/email/password and optional international-format phone. |
| `POST /auth/login` | Public | Return a 15-minute access token and safe user details. |
| `POST /auth/google` | Public | Send `{ "credential": "<Google ID token>" }`. Returns the same session as password login. An invalid credential returns 401, an email already in use returns 409, and missing Google configuration returns 503. |
| `GET /users/me` | Signed in | Read the current account. |
| `PATCH /users/me` | Signed in | Update own name/email/phone; `phone: null` clears it. |
| `PATCH /users/me/password` | Signed in | Send `currentPassword` and `newPassword`; returns 204. |

Google sign-in allows five requests per minute per IP. Account responses include `signInMethod` (`password` or `google`). Google accounts can edit their name and phone in FocusSpot and use Google for password management. Their Google account ID stays private.

Registration, login and password changes each allow five requests per minute per IP per backend process. Wrong current passwords return 401; simultaneous password changes use the previous hash in the update condition and return 409 on a conflict. Passwords/hashes never appear in API responses. Already-issued tokens remain valid until expiration after a password change. Refresh/logout/revocation, forgotten-password reset and email verification remain outside this implementation.

## Venues and conditions

The browse screen uses the public GraphQL queries `venues(filters)`, `venue(id)` and `busyTimes(venueId)` at `POST /api/graphql`. They share the same Nest service as the REST routes below. Existing REST clients can continue using those routes. Open the local GraphiQL interface at `http://localhost:3000/api/graphql` with the database API enabled.

```graphql
query Explore {
  venues(filters: { city: "Beirut", limit: 9 }) {
    total
    items { id name city }
  }
}

query Place($id: Int!) {
  venue(id: $id) {
    name
    conditions { noiseLevel crowdingLevel confirmedAt }
  }
  busyTimes(venueId: $id) {
    isDemo
    slots { weekday hour sampleCount crowdedPercent }
  }
}
```

For `Place`, pass an active venue ID in the variables, for example `{"id": 1}`. A missing or hidden venue returns `extensions.code: NOT_FOUND`. Pass an operation name when a request document contains both of these queries.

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

All three enum values are required. Omitted or null notes clear previous notes. Only a current `STAFF` account assigned to the active venue can confirm its conditions. Unassigned staff return 403 and hidden or missing venues return 404. The server records the staff ID and timestamp, updates the venue’s latest report, and saves a history observation in the same transaction. An optional integer `noiseSampleDbfs` from −100 to 0 is stored on the observation. Ordinary venue edits and assignment or role changes preserve previous confirmations.

### Typical busy times

`GET /api/venues/:id/busy-times` is public for active venues. It returns `venueId`, `timeZone`, `lookbackDays`, `minimumSamples`, `isDemo` and `slots`. Each slot contains an ISO weekday (Monday = 1), local hour (0–23), `sampleCount`, `crowdedCount` and `crowdedPercent`. The estimate is the rounded percentage of dated hourly reports marked `HIGH` in the last 56 days in Beirut time. It counts only the latest report per local date and hour and returns a null percentage below three samples. Hours with zero observations are omitted. Hidden or missing venues return 404.

When a venue has real reports in the window, the endpoint uses those exclusively. If it has only simulated reports, the endpoint returns their aggregates with `isDemo: true`. The endpoint returns aggregated counts without staff details or report notes.

## Favorites

Signed-in browser requests use GraphQL at `POST /api/graphql` with the same bearer token as REST. The server reads the account from the token and never accepts a user ID for these operations.

```graphql
query SavedPlaces {
  favorites(pagination: { page: 1, limit: 9 }) {
    total
    items { id venue { id name } }
  }
}

mutation SavePlace($id: Int!) {
  addFavorite(venueId: $id) { id }
}

mutation UnsavePlace($id: Int!) {
  removeFavorite(venueId: $id)
}
```

Removing a missing favorite succeeds. A duplicate save returns `CONFLICT`.

| Method/route | Access | Purpose |
| --- | --- | --- |
| `GET /favorites` | Signed in | Own favorites with active venue details and pagination. |
| `POST /favorites` | Signed in | Body `{ "venueId": 1 }`; duplicate returns 409. |
| `DELETE /favorites/:venueId` | Signed in | Remove own favorite by venue ID, returning 204 even if absent. |

The account comes from authentication. Hidden/missing venues cannot be added. Favorites for hidden venues are omitted from lists but can still be removed; hiding does not destroy them. Responses explicitly map venue details and conditions, excluding user/staff relations.

## Venue suggestions

The personal suggestion screens use `mySuggestions(filters)`, `mySuggestion(id)`, `submitSuggestion(input)`, `updateMySuggestion(id, input)`, and `withdrawMySuggestion(id)`. Owner operations on another person's suggestion return `NOT_FOUND`. Editing or withdrawing a reviewed suggestion returns `CONFLICT`. Admin review uses REST.

```graphql
query MyPendingSuggestions {
  mySuggestions(filters: { status: PENDING }) {
    total
    items { id name status createdAt }
  }
}

mutation SuggestPlace {
  submitSuggestion(input: { name: "Study Room", address: "Main Street", city: "Beirut" }) {
    id
    status
  }
}

mutation UpdateSuggestion($id: Int!) {
  updateMySuggestion(id: $id, input: { name: "Beirut Study Room" }) {
    id
    name
    status
  }
}

mutation WithdrawSuggestion($id: Int!) {
  withdrawMySuggestion(id: $id)
}
```

For `UpdateSuggestion`, use the ID of your own pending suggestion. Omitted fields keep their current values. Explicit `null` clears `description` or `imageUrl`.

Withdrawal returns `true` after deleting the caller’s pending suggestion. An unknown or already withdrawn ID returns `NOT_FOUND`.

The frontend uses **11 GraphQL operations** across venue browsing (3), favorites (3), and personal suggestions (5). With all 32 REST operations counted separately, including health and compatibility routes, GraphQL supplies **11 of 43 operations (25.6%)**.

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

1. On a fresh installation, create the PostgreSQL database, enable `DB_ENABLED=true` and `DB_SYNCHRONIZE=true`, and start the backend to synchronize tables. The current local setup is already prepared.
2. Provision the first admin locally, then log in as that admin.
3. Register normal/staff candidates; promote one through the admin role route.
4. Create a venue, assign staff, then log in as that staff member and confirm conditions.
5. Browse publicly and check the confirmation timestamp/freshness. Revoke the assignment and verify that another condition write is denied.
6. Log in as a normal user, add a favorite and submit a suggestion. Approve it as admin and check the resulting venue. Repeat review to verify 409.

Mocked HTTP/transaction tests cover application rules, safe responses and transaction boundaries. The former live PostgreSQL runner has been removed; routine tests do not verify live database behavior.
