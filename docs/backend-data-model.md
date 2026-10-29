# Backend entities and DTOs

The backend uses NestJS, TypeORM and PostgreSQL. Entity classes are in `backend/src/entities`; DTOs are in `backend/src/dtos`. The data model and core services/controllers/modules are implemented for users/auth/password changes, venue browsing/management, favorites, suggestions/reviews, staff assignments/condition updates and admin role grants. The local PostgreSQL schema and first administrator are prepared. Routine tests use mocks and a separate live integration suite exercises PostgreSQL. Reviewed migrations remain pending. See [the reference comparison](backend-reference-alignment.md), [API guide](backend-api.md) and [database verification](postgres-verification.md).

## Entities

All primary keys are auto-incrementing PostgreSQL integers, exposed as JSON numbers. Each table has its own sequence starting at 1; foreign keys use the same integer type. IDs range from 1 to 2147483647 and may have gaps after rolled-back/deleted records. Stored timestamps use PostgreSQL `timestamptz`. `createdAt` records insertion; `updatedAt` is maintained by TypeORM on entity updates. Relation properties use TypeORM's `Relation<T>` type to avoid circular decorator metadata issues with native ES modules.

| Entity/table | Fields and purpose |
| --- | --- |
| `User` / `users` | `id`, `name`, unique normalized `email`, optional `phone`, hidden `passwordHash`, `role` (default `USER`), `createdAt`, `updatedAt`. |
| `Venue` / `venues` | `id`, `name`, `type`, optional `description`, `address`, `city`, `hasWifi`, `hasPowerOutlets`, optional `imageUrl`, `isActive`, latest nullable `noiseLevel`, `crowdingLevel`, `availability`, `notes`, `confirmedById`, `confirmedAt`, `createdAt`, `updatedAt`. |
| `Favorite` / `favorites` | `id`, `userId`, `venueId`, `createdAt`. Each user/venue pair is unique. |
| `VenueSuggestion` / `venue_suggestions` | Proposed venue details, `submittedById`, `status` (default `PENDING`), `reviewedById`, `reviewedAt`, `reviewNote`, `approvedVenueId`, `createdAt`, `updatedAt`. Suggestions are separate from public venues. |
| `StaffAssignment` / `staff_assignments` | `id`, `staffId`, `venueId`, `assignedById`, `assignedAt`. Each staff/venue pair is unique. |

A user has many favorites, suggestions, staff assignments and venues whose latest conditions they confirmed (`confirmedVenues`). A venue has many favorites and staff assignments, and one optional `confirmedBy` user. Multiple staff members can be assigned to a venue, and each staff member can manage multiple venues. A reviewed suggestion links to its reviewer and, when approved, its resulting venue. There are five entities; condition history is not stored separately.

Foreign keys have supporting indexes, including composite unique indexes for favorites/assignments and an index on the venue's `confirmedById`. Email inputs are trimmed/lowercased, and a database check requires normalized email storage so the unique constraint cannot be bypassed with letter casing. Venues and suggestions both use address and city. Neither entity nor its DTOs accepts latitude/longitude, so inputs cannot silently lose coordinate data during persistence.

Plain required strings use `@Column()` and TypeORM infers their PostgreSQL string type. String-length validation lives in the DTOs. Nullable strings retain an explicit database type because `string | null` cannot be inferred reliably. Integer IDs, enums, timestamps, defaults, uniqueness, nullability and password selection remain entity/database concerns and are not replaced by DTO validation.

Use `isActive=false` to hide a venue. Hard-deleting a venue linked to an approved suggestion is restricted. Deleting an account removes its favorites and staff assignments; suggestions remain with nullable actor references. A venue's `confirmedById` also becomes null when that account is deleted, while its condition values and confirmation time remain. Reviewer and assigning-admin references become null when those accounts are deleted.

The suggestion review check allows pending suggestions only without review metadata; approved suggestions require a review time and venue link; rejected suggestions require a review time without a venue link. Approval must create the venue and update the suggestion together in a service transaction.

## Enums

| Enum | Values |
| --- | --- |
| `UserRole` | `USER`, `STAFF`, `ADMIN` |
| `VenueType` | `CAFE`, `LIBRARY`, `COWORKING`, `OTHER` |
| `SuggestionStatus` | `PENDING`, `APPROVED`, `REJECTED` |
| `NoiseLevel` | `QUIET`, `MODERATE`, `LOUD` |
| `CrowdingLevel` | `LOW`, `MODERATE`, `HIGH` |
| `Availability` | `AVAILABLE`, `LIMITED`, `FULL` |
| `ConditionFreshness` | `UNVERIFIED`, `CURRENT`, `STALE` (calculated, not stored) |

## Request DTOs

| DTO | Intended use |
| --- | --- |
| `CreateUserDto` | Public registration: name, email, password and optional phone. No role field. |
| `UpdateUserDto` | Authenticated user's own profile: optional name, email and phone. No role or password changes. |
| `LoginDto` | Email and password. |
| `ChangePasswordDto` | Current password and a new password. |
| `UpdateUserRoleDto` | Separate admin-only role change. |
| `CreateVenueDto` / `UpdateVenueDto` | Admin venue management. Update fields are optional. |
| `ListVenuesDto` | Public search, city, venue type, Wi-Fi and power-outlet filters with pagination. No inactive-venue filter. |
| `CreateFavoriteDto` | Venue ID only; take the user from authentication. Remove by venue ID; favorites have no editable details. |
| `CreateVenueSuggestionDto` / `UpdateVenueSuggestionDto` | Proposed venue details. No visibility, owner, approval or review fields. |
| `ReviewVenueSuggestionDto` | Admin decision (`APPROVED`/`REJECTED`) and optional review note. |
| `ListVenueSuggestionsDto` | Status filter with pagination. Services must scope non-admin reads to the current user's own suggestions. |
| `CreateStaffAssignmentDto` | Admin selects staff ID and venue ID. Take the assigning admin from authentication. Revoke/reassign by deleting/creating assignments. |
| `UpdateVenueConditionsDto` | All three latest condition values and optional notes. The staff endpoint takes the venue ID from the route, checks assignment, then updates that venue with the authenticated staff ID and server time. No client-controlled timestamp or confirming user. |

The global validation pipe enables `whitelist`, `forbidNonWhitelisted` and `transform`. Unknown properties are rejected rather than passed to persistence. Controllers use these classes as actual parameter types so validation runs.

Required strings are trimmed and bounded. Registration passwords are 8–128 characters and are not trimmed or transformed. Phone numbers are optional; when supplied they use international format such as `+96170123456`. Nullable fields can be cleared with `null`. Required fields and non-nullable booleans/enums reject `null`, including in partial updates. Image URLs must use HTTP or HTTPS.

JSON body boolean fields must be JSON booleans. Query filters explicitly parse `"true"` and `"false"` and reject other boolean strings. Pagination defaults to page 1 with 20 results, accepts at most 100 results per page and bounds the page number to 100,000. Public venue lists filter active venues in the service.

Example registration input:

```json
{
  "name": "Maya",
  "email": "maya@example.com",
  "password": "my study password",
  "phone": "+96170123456"
}
```

Example venue suggestion input:

```json
{
  "name": "Study Cafe",
  "type": "CAFE",
  "address": "Hamra Street",
  "city": "Beirut",
  "hasWifi": true,
  "hasPowerOutlets": true
}
```

Example venue condition update input:

```json
{
  "noiseLevel": "QUIET",
  "crowdingLevel": "LOW",
  "availability": "AVAILABLE",
  "notes": "Quiet upstairs"
}
```

These bodies are implemented at `POST /api/users`, `POST /api/suggestions` and `PATCH /api/venues/:id/conditions`. Conditions are updated directly on the selected venue after checking staff assignment.

## Responses and condition freshness

Use `UserResponseDto.fromEntity(user)` for account responses. It explicitly copies safe account fields and omits password hashes and relations even if they were loaded. The entity also uses `select: false` for `passwordHash` and `@Exclude()` for class-transformer serialization. Plain `JSON.stringify(user)` does not apply class-transformer's exclusion decorator; return the response DTO rather than a raw entity. The authentication service explicitly selects the stored hash for password verification.

Use `VenueConditionsResponseDto.fromVenue(venue)` to read the venue's latest condition fields and timestamp. For an unconfirmed venue these fields are null. The helper adds calculated freshness:

- Missing, invalid or future timestamps: `UNVERIFIED`.
- Age below one hour: `CURRENT`.
- Age of exactly one hour or older: `STALE`.

Each staff condition update replaces the latest values on the existing venue, including `confirmedById` and `confirmedAt`; previous condition values are not retained. The service updates all three condition values, notes (null if omitted), staff ID and server time together. `confirmedAt` is a normal nullable timestamp column, not `CreateDateColumn` or `UpdateDateColumn`: venue creation and ordinary detail edits must not count as a condition confirmation. A database check requires either no confirmation data or all three condition values with a confirmation time. Deleting the confirming account may clear its ID without clearing the recorded time.

Ordinary `CreateVenueDto`/`UpdateVenueDto` inputs do not accept condition fields or confirmation metadata. Use the separate staff update DTO to keep assignment checks and timestamp handling in that workflow. The frontend displays elapsed time from `confirmedAt` alongside the latest values, such as “Updated 15 mins ago” or “Updated 2 hours ago”, without stale/overdue labels. Unconfirmed reports remain unverified. The API retains its internal freshness classification. The frontend clock advances labels at minute/hour boundaries without changing the stored timestamp.

## User service

`backend/src/users/users.module.ts` provides `UsersService` and `PasswordService`. `AppModule` loads this module only when `DB_ENABLED=true`, so the database-free health starter still boots. The module registers the user repository through `TypeOrmModule.forFeature([User])`.

| Method | Behavior |
| --- | --- |
| `UsersService.create(dto)` | Normalizes the email, hashes the original password, explicitly assigns `USER` and returns `UserResponseDto`. Duplicate emails produce `ConflictException`, including database uniqueness errors from simultaneous registrations. |
| `UsersService.findById(id)` | Returns a safe user response or throws `NotFoundException`. |
| `UsersService.findByEmail(email)` | Normalizes the email and returns a safe user response, or `null` when no account matches. It does not select or return a password hash. |
| `UsersService.findForAuthentication(email)` | Internal authentication lookup: explicitly selects the password hash using a parameterized query. Only `AuthService` uses it; controllers must not return its entity result. |
| `UsersService.updateProfile(userId, dto)` | Patches only name, email and phone. Supports partial updates and clearing the phone. Missing users produce `NotFoundException`; duplicate emails produce `ConflictException`. An empty patch performs a lookup without a database update. |
| `UsersService.changePassword(userId, dto)` | Verifies the current password, hashes the new one and updates only the password hash. A concurrent password update returns 409 instead of being overwritten. |
| `PasswordService.hash(password)` | Produces a salted scrypt password hash; it does not trim or otherwise change the password. |
| `PasswordService.verify(password, storedHash)` | Verifies supported stored hashes using a constant-time buffer comparison; rejects malformed or unsupported hash formats. Used by the login service. |

Service methods expect DTO-validated input. They explicitly copy permitted fields so role, ID, password hash and relations cannot be assigned through extra input properties. ID lookups and updates reject missing, non-integer, nonpositive or out-of-range IDs before calling TypeORM, preventing an omitted ID from removing the intended query scope. Profile updates issue an update for the supplied profile fields only, avoiding overwriting a concurrent role/password change by saving a stale user entity. The profile controller obtains `userId` from the authenticated user, rather than trust a user ID in the request body.

Password hashing uses Node's asynchronous `crypto.scrypt`, with a random 16-byte salt, a 64-byte derived key and the parameters `N=32768`, `r=8`, `p=3`. The encoded value includes the algorithm, supported parameters, salt and key. These parameters match one of the [OWASP scrypt configurations](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#scrypt); the implementation follows [Node's scrypt API](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback). No extra hashing dependency is required.

`UsersController` exposes registration and the authenticated `/users/me` routes. `AuthController` exposes `/auth/login`. `JwtAuthGuard` checks signature, expiration, issuer, audience and a canonical positive integer subject string, then loads the current account by numeric ID. It takes no role or target account ID from the request body or token role claims. Login uses a fixed-cost dummy hash for unknown accounts and the same error message for unknown email/wrong password. Registration and login each allow five requests per minute per IP through Nest's throttler.

Tokens expire after 15 minutes. Password changes are implemented and rate limited; they do not revoke existing tokens before expiration. No refresh, logout/revocation, forgotten-password reset or email-verification flow exists yet. JWT configuration requires a private secret of at least 32 bytes when the database API is enabled. The [README](../README.md#user-api) lists the account routes and original [Postman collection](FocusSpot-Users.postman_collection.json); the [complete API guide](backend-api.md) includes the new routes.

Routine tests compile the real module with overridden repository providers and run actual controllers, validation, services, JWT guards, cryptography and rate limiting. The separate `test:postgres` command uses real database writes/constraints and restarts the API to verify persistence. Neither suite runs reviewed migrations.

## Venue service and controllers

`VenuesModule` registers `TypeOrmModule.forFeature([Venue])` and imports `UsersModule` for the shared JWT and role guards. `AppModule` loads both feature modules when the database API is enabled. `VenuesController` uses the request DTO classes as actual parameter types so the global validation pipe runs.

| Method | Behavior |
| --- | --- |
| `VenuesService.findAll(query)` | Active venues only, name/city matching with `ILike`, type/amenity filters and bounded pagination. Escapes LIKE wildcards in input and orders by name then ID. Returns `VenueListResponseDto`. |
| `VenuesService.findAll(query, true)` | Management list including inactive venues. Only the admin route passes this internal flag; it is not a public query field. |
| `VenuesService.findOne(id)` | Active venue or 404; invalid integer IDs are rejected before persistence. |
| `VenuesService.create(dto)` | Copies allowed details, applies defaults, starts all confirmation fields as null, saves and returns `VenueResponseDto`. |
| `VenuesService.update(id, dto)` | Updates only supplied details. Supports hiding/reactivating and clearing nullable description/image URL. Preserves condition fields/timestamps; empty patches only read. Missing venues return 404. |

`VenueResponseDto` explicitly copies public fields and nests `VenueConditionsResponseDto`; it excludes user relations, favorites and staff assignments. `RolesGuard` reads `@Roles(UserRole.ADMIN)` metadata after `JwtAuthGuard` loads the current account. A demoted account cannot keep using an old token to perform admin actions. The [README venue table](../README.md#venue-api) lists the routes.

## Remaining feature services, controllers and modules

| Folder | Service/controller/module | Behavior |
| --- | --- | --- |
| `favorites` | `FavoritesService`, `FavoritesController`, `FavoritesModule` | Owner-scoped active venue favorites, duplicate handling and idempotent removal by venue ID. |
| `suggestions` | `SuggestionsService`, `SuggestionsController`, `SuggestionsModule` | Owner-only pending edits/withdrawal, admin review lists and transactional approval/rejection. |
| `staff-assignments` | `StaffAssignmentsService`, `StaffAssignmentsController`, `StaffAssignmentsModule` | Admin grants/revocations for current staff and active venues; staff see their own active assignments. |
| `conditions` | `ConditionsService`, `ConditionsController`, `ConditionsModule` | Assigned staff replace latest conditions directly on `Venue`; actor/time come from the server. |
| `admin` | `AdminUsersService`, `AdminUsersController`, `AdminModule` | Admin user lists/role grants, last-admin protection, obsolete assignment cleanup and local first-admin provisioning. |

All feature modules load through `AppModule` when `DB_ENABLED=true`. Request DTOs reject ownership/privilege injection, role guards protect administrative routes, services scope personal reads/writes, and response DTOs exclude entity relations/password hashes. `DataSource.transaction` supplies transaction-scoped repositories for multi-step writes. Shared persistence helpers validate IDs, map uniqueness conflicts, lock the current actor's role and serialize role changes with a PostgreSQL transaction advisory lock.

Suggestion review/edit/withdrawal locks the suggestion row. Approval saves its new venue and review together. Staff confirmation/revocation locks the venue row, and condition writes check the current staff role and assignment inside the transaction. Staff demotion deletes assignments together with the role change, preventing old assignments from returning on re-promotion. Bootstrap uses the same role-change advisory lock and is only exposed through the local `admin:bootstrap` command.

Application tests use mock repositories and a rollback simulator. Live PostgreSQL tests additionally cover SQL filtering, concurrent reviews, assignment revocation, role changes, uniqueness, foreign-key/check constraints, rollback and persistence. The one-time development setup initializes only an empty database; normal application startup keeps synchronization disabled. Reviewed migrations and feature frontend screens remain pending.

This is a standalone website. No connection to the mobile app or sharing of its accounts or data is planned.
