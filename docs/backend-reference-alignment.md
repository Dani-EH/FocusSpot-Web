# Backend reference alignment

Reference inspected: `C:/Users/delha/Desktop/ACS/nest/nest-users-exercise`. FocusSpot uses the same core technologies and Nest structure. The reference is read-only; its source is not changed.

Both backend manifests declare NestJS 12, TypeORM 0.3, the PostgreSQL `pg` driver, `class-validator`, `class-transformer`, Nest mapped types and TypeScript 6. Both use native ES modules, decorator metadata and NodeNext resolution. FocusSpot keeps `.ts` source imports and TypeScript rewrites them to `.js` in compiled output.

| Part | Reference | FocusSpot | Why/how it works |
| --- | --- | --- | --- |
| Entities | `src/entities/user.entity.ts` | `backend/src/entities/*.ts` | TypeORM decorators map classes/relations to PostgreSQL tables and constraints. |
| DTOs | `src/DTOs/create-user.dto.ts`, `update-user.dto.ts` | `backend/src/dtos/` | Decorated request classes validate input; `PartialType` makes update fields optional. |
| Services | `src/users/usesrs.service.ts` | `backend/src/users/users.service.ts`, `backend/src/venues/venues.service.ts` | `@Injectable` classes receive `Repository<Entity>` through `@InjectRepository` and contain business logic. |
| Controllers | `src/users/users.controller.ts` | `backend/src/users/users.controller.ts`, `backend/src/venues/venues.controller.ts` | Nest HTTP decorators map routes; DTO parameters validate input, then controllers call services. |
| Modules | `src/users/users.module.ts` | `backend/src/users/users.module.ts`, `backend/src/venues/venues.module.ts` | `TypeOrmModule.forFeature([Entity])` registers repositories, providers and controllers. |
| App module | `src/app.module.ts` | `backend/src/app.module.ts` | `ConfigModule`, PostgreSQL `TypeOrmModule.forRootAsync` and feature-module imports assemble the application. |
| Entry point | `src/main.ts` | `backend/src/main.ts`, `backend/src/app.setup.ts` | `NestFactory.create(AppModule)` boots the server; a strict global `ValidationPipe` rejects invalid/extra fields. Shared setup also applies `/api` and configured CORS. |

Request flow:

```mermaid
flowchart LR
    R[HTTP request] --> G[Authentication and role guards when required]
    G --> V[DTO validation]
    V --> C[Controller]
    C --> S[Service]
    S --> T[TypeORM repository]
    T --> P[(PostgreSQL)]
    S --> D[Response DTO]
```

Project-specific additions keep the same foundation:

- IDs use auto-incrementing integers and `ParseIntPipe`, matching the reference. Services and body DTOs also reject nonpositive or out-of-range IDs.
- Password hashing, JWT guards, administrative permissions and safe response DTOs support FocusSpot's accounts and roles.
- Narrow repository updates preserve independently changed roles/passwords/conditions. The reference's `preload` plus `save` is another TypeORM approach; it is not required for every update.
- Profile and venue updates use `PATCH` for partial changes; the reference uses `PUT` for its exercise update route.
- `DB_ENABLED=false` keeps the health starter usable without PostgreSQL. The current local configuration enables the verified database-backed API; persistent feature modules load when enabled.
- Conditions live directly on `Venue`, with a separate staff input DTO and explicit confirmation time. `ConditionsService` checks the current staff role and assignment inside the write transaction.

The same service/controller/module structure now covers `admin`, `staff-assignments`, `conditions`, `favorites` and `suggestions`. TypeORM `DataSource.transaction` supplies transaction-scoped repositories for multi-step writes. No alternative ORM, database or backend framework is introduced. All routes and the first-admin command are described in [the backend API guide](backend-api.md).
