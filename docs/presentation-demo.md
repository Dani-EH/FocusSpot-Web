# FocusSpot presentation and live demo

## Brief presentation

1. **Problem and users.** FocusSpot helps people find a usable place to study by showing amenities and staff-confirmed noise, crowding and availability. Guests can browse, signed-in users can save and suggest places, assigned staff can report conditions, and admins manage access and reviews.
2. **Architecture.** React and Material UI render the site. Redux Toolkit keeps applied Explore filters and the current user's saved venue IDs. NestJS groups controllers, resolvers and services by feature. TypeORM persists accounts, venues, assignments, suggestions and dated observations in PostgreSQL.
3. **APIs and access.** Swagger documents the REST API. GraphiQL demonstrates 11 GraphQL operations for browsing, favorites and personal suggestions. NestJS validates requests and uses the signed-in account and its current role for protected actions.
4. **Advanced features.** The optional browser microphone sample estimates relative digital signal level in dBFS. Staff confirm the noise category and the venue status. Busy-time prediction groups dated crowding reports by local weekday and hour, then estimates how often that slot was crowded. The chart labels simulated observations separately.

## Live walkthrough

Use the local app with a PostgreSQL database. Follow the [setup and seed instructions](../README.md#run-locally). Before presenting, prepare a regular user, an admin, and an assigned staff account. Keep their login details private. The [Postman demo](postman-demo.md) shows how to create an assignment and verify the same flow through API calls.

1. **Guest browsing.** Open [FocusSpot](http://localhost:5173), apply a city or condition filter, and open a venue. Show the latest update time.
2. **User workflow.** Sign in, save that venue, and open Saved places. On My suggestions, submit a temporary suggestion, edit it, and withdraw it. Show the corresponding operations in [GraphiQL](http://localhost:3000/api/graphql). Use your own account token for protected requests.
3. **Staff workflow.** Sign in as assigned staff, take an optional microphone reading, confirm conditions, then return to the venue and show the updated values and timestamp. Review browser microphone permission before the demo. The same confirmation flow accepts manually selected conditions.
4. **Prediction.** Start the separate API and frontend using the [two-terminal demo setup](../README.md#busy-time-prediction-demo). On [the demonstration site](http://localhost:5177), open **Cedar Study Café (Demo)** and select **Friday** to show how crowding varies by hour. Point out the label identifying the reports as simulated.
5. **API and security.** In [Swagger](http://localhost:3000/api/docs), run the public venue list and show the inputs and response. Use a regular user token to demonstrate that an admin route returns 403.

For an on-the-spot extension, practice adding a venue filter. Trace the filter from the React form and Redux slice through the GraphQL input and NestJS DTO to the TypeORM query, then verify the returned list and pagination.

## Meeting request draft

**Subject** — CSIS 279 FocusSpot final project presentation

Hello Professor,

Could we schedule a meeting for me to present my CSIS 279 final project, FocusSpot? I’ll give a brief overview of the architecture and demonstrate the live application, including staff condition updates and busy-time prediction.

Please let me know which times work for you.

Thank you,  
Dani
