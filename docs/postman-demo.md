# FocusSpot Postman presentation

Import `docs/FocusSpot-Demo.postman_collection.json` into Postman. This is a selected demo, not the full API reference. Each request includes an expected-status test, and successful requests save tokens and IDs automatically.

## Before presenting

**Rehearsal finding (October 25, 2026):** the API on port 3000 returned UUID venue IDs while the current checkout uses integer IDs. Browsing succeeded, but details returned 400. The full demo is not live-verified until this setup mismatch is resolved. Request 02 includes a numeric-ID check to catch it early. The repository includes `npm --prefix backend run database:migrate-ids` for the existing database: stop the backend first, use a compatible `pg_dump` (or set `PG_DUMP_PATH`), and run it before restarting the current backend. Its script requires a successful backup before converting legacy IDs and records the mapping in ignored `.local-backups`. The preparation task did not run this database conversion.

1. Start PostgreSQL and the database-enabled backend: `npm run dev:backend` from the project root. The frontend is optional for Postman.
2. The collection's `baseUrl` is `http://localhost:3000/api`. Keep the `/api` prefix.
3. Create/select a **local Postman environment** with `adminEmail` and `adminPassword` for your existing administrator. The local administrator details are in ignored `backend/.env.admin.local`; enter them privately. No real credentials are included in this collection.
4. Leave generated tokens, IDs, `demoEmail` and `staffEmail` out of the environment so the collection can manage them. Do not override them with global variables.
5. Send requests in their numbered order. Browse must return at least one active venue. If your database is empty, use the documented `npm --prefix backend run seed:lebanon` command before presenting.

## Main demo: about 5 to 8 minutes

Run folders **1, 2 and 3**. For a shorter talk, skip request 03 and request 10.

| Requests | What to point out |
| --- | --- |
| 01 | Health confirms the API is running; it does not check the database. |
| 02–04 | Public browsing, pagination (`items`, `total`, `page`, `limit`), combined filters and details. IDs come from real responses. An empty filtered list is valid. |
| 05–07 | Registration always creates `USER`. Login returns a bearer token; `/users/me` identifies its owner. Responses omit passwords/hashes. |
| 08–10 | Favorites belong to the signed-in user. The body contains only `venueId`; the server determines the user. Removal returns 204 with no body. |
| 11 | A user's suggestion starts as `PENDING`; it is not immediately a public venue. |
| 12–14 | An existing admin approves it. The response links `approvedVenueId`; public details then show a new venue with unverified conditions. |

Suggested explanation: “Guests explore places. Users save favorites and propose places. Admins review proposals before they become public. Staff provide the current conditions.”

## Optional highlights

**Staff, folder 4 (about 2 minutes):** run 15–20 after folder 3. A separate ordinary account is promoted by the admin and assigned to the newly approved demo venue. Assigned staff then confirm noise, crowding and availability. Request 19 returns a conditions object directly; public venue details nest it under `conditions`. Point out `confirmedAt`: the server chooses the timestamp. The website renders elapsed time such as “Updated 15 mins ago”. Admins do not automatically have staff confirmation access.

**Security, folder 5 (about 1 minute):** choose 21–23 to demonstrate 401 without authentication, 403 for a normal user accessing an admin route, and 400 when a profile request tries to supply a role. Request 24 optionally shows that a reviewed suggestion cannot be reviewed again (409). These expected error responses should produce passing Postman tests.

## Rehearsal, reruns and cleanup

- Run each request once and inspect its response and **Test Results**. Use folders individually in Collection Runner if desired; running the entire collection also runs optional staff, security and cleanup steps.
- Registration generates a fresh synthetic email each time. To continue an existing demo, rerun login rather than registration. Rerunning registration starts a new account and changes the user used by later requests.
- Repeating favorite creation before removal returns 409. Repeating approval returns 409. To restart the full flow, begin with registration and create a new suggestion.
- Login tokens expire after 15 minutes. Rerun the relevant login if a protected request returns 401. Registration/login allow five attempts per minute per IP; if you get 429, wait one minute.
- Requests use numeric IDs matching the current controllers and DTOs. Prerequest scripts convert favorite/assignment IDs to JSON numbers automatically.
- Folder 6 hides only the demo venue created by this run. It does not delete demo accounts or the reviewed suggestion, and it does not undo a granted staff role. You can revoke the demo assignment/change its role through the existing admin website if desired.
- Demo submissions and confirmations are fictional presentation data. Repeated complete runs create more demo accounts/suggestions/venues. Export a clean copy from the repository when sharing; a Postman export after running can contain saved bearer tokens and local values.

For all routes and rules, see [backend-api.md](backend-api.md). This collection deliberately omits routine profile editing, password changes, suggestion editing and most admin maintenance.
