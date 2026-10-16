# FocusSpot website

This is the website counterpart of the existing Focus Spot Flutter app. Keep its product concept consistent with the mobile app while using this project's React + NestJS + PostgreSQL stack.

- Frontend: React, TypeScript, Vite, Material UI, Axios. Bootstrap and MUI Data Grid are also available.
- Backend: NestJS, TypeORM, PostgreSQL, DTO validation.
- Keep the product beginner-friendly: guests/users, assigned staff, admins.
- Guest browsing, favorites, venue suggestions, staff condition confirmations and admin review/assignment are the intended features.
- Grant staff/admin privileges through authorized administrative flows, never through a public role picker.
- Preserve condition confirmation timestamps. Mark conditions stale after one hour and unconfirmed conditions as unverified.
- Do not claim that mobile Firebase accounts/data are connected to this PostgreSQL backend without implementing and verifying that integration.
- Check the actual code before claiming features exist. Current features and run instructions are in README.md.
- Keep secrets out of Git. Commit .env.example only.
- Validate relevant changes with npm run build, npm run lint and npm test.
