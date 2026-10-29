# FocusSpot website

This is a standalone FocusSpot website using React + NestJS + PostgreSQL. It is independent of the Focus Spot mobile app. Define requirements from this website's own code and user instructions; do not inherit requirements, features, accounts, data, or architecture from the mobile app.

- Frontend: React, TypeScript, Vite, Material UI, Axios. Bootstrap and MUI Data Grid are also available.
- Backend: NestJS, TypeORM, PostgreSQL, DTO validation.
- Keep the product beginner-friendly: guests/users, assigned staff, admins.
- Guest browsing, favorites, venue suggestions, staff condition confirmations and admin review/assignment are the intended features.
- Grant staff/admin privileges through authorized administrative flows, never through a public role picker.
- Preserve condition confirmation timestamps. Show confirmed conditions with elapsed time such as "Updated 15 mins ago" or "Updated 2 hours ago", without stale/overdue labels or age-based warning styling. Keep unconfirmed conditions unverified. The API may retain its internal one-hour freshness classification.
- No connection to the mobile app is planned. Do not propose or implement shared accounts, shared data, Firebase integration, or mobile feature parity unless the user explicitly requests it.
- Check the actual code before claiming features exist. Current features and run instructions are in README.md.
- Keep secrets out of Git. Commit .env.example only.
- Validate relevant changes with npm run build, npm run lint and npm test.
