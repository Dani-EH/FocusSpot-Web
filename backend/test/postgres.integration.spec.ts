import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import type { INestApplication } from "@nestjs/common";
import { DataSource, TableCheck } from "typeorm";
import request from "supertest";
import { AdminUsersService } from "../src/admin/admin-users.service.ts";
import { UsersService } from "../src/users/users.service.ts";
import { SuggestionsService } from "../src/suggestions/suggestions.service.ts";
import { StaffAssignmentsService } from "../src/staff-assignments/staff-assignments.service.ts";
import { ConditionsService } from "../src/conditions/conditions.service.ts";
import { VenuesService } from "../src/venues/venues.service.ts";
import { FavoritesService } from "../src/favorites/favorites.service.ts";
import {
  Favorite,
  StaffAssignment,
  User,
  Venue,
  VenueSuggestion,
  ENTITIES,
} from "../src/entities/index.ts";
import {
  Availability,
  CrowdingLevel,
  NoiseLevel,
  SuggestionStatus,
  UserRole,
} from "../src/entities/enums.ts";
import { configureApp } from "../src/app.setup.ts";

// Explicitly opt in through npm run test:postgres. The runner creates/removes
// a fresh database, never the application database configured in backend/.env.
describe.runIf(process.env.RUN_POSTGRES_TESTS === "true")(
  "live PostgreSQL integration",
  () => {
    let app: INestApplication;
    let source: DataSource;
    let admin: { id: number; email: string };
    let userId: number;
    let staffId: number;
    let adminToken: string;
    let userToken: string;
    let staffToken: string;
    let venueId: number;
    const password = "synthetic integration password";
    const details = {
      name: "Persistence Cafe",
      address: "Hamra Street",
      city: "Beirut",
      hasWifi: true,
    };
    const conditions = {
      noiseLevel: NoiseLevel.QUIET,
      crowdingLevel: CrowdingLevel.LOW,
      availability: Availability.AVAILABLE,
    };
    const auth = (token: string) => `Bearer ${token}`;
    const server = () => app.getHttpServer();
    async function boot() {
      const { AppModule } = await import("../src/app.module.ts");
      const instance = await NestFactory.create(AppModule, {
        logger: false,
        abortOnError: false,
      });
      configureApp(instance);
      await instance.init();
      return instance;
    }
    async function login(email: string) {
      const response = await request(server())
        .post("/api/auth/login")
        .send({ email, password })
        .expect(200);
      return response.body.accessToken as string;
    }

    beforeAll(async () => {
      if (!/^focusspot_test_[a-f0-9]{16}$/.test(process.env.DB_NAME ?? ""))
        throw new Error(
          "Refusing integration tests outside a generated test database",
        );
      const schema = new DataSource({
        type: "postgres",
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        username: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        entities: ENTITIES,
        logging: false,
      });
      await schema.initialize();
      try {
        await schema.synchronize();
      } finally {
        await schema.destroy();
      }
      app = await boot();
      source = app.get(DataSource);
      admin = await app.get(AdminUsersService).createInitialAdmin({
        name: "Integration Admin",
        email: "integration.admin@example.com",
        password,
      });
      adminToken = await login(admin.email);
      const user = await request(server())
        .post("/api/users")
        .send({
          name: "Integration User",
          email: "integration.user@example.com",
          password,
        })
        .expect(201);
      const staff = await request(server())
        .post("/api/users")
        .send({
          name: "Integration Staff",
          email: "integration.staff@example.com",
          password,
        })
        .expect(201);
      userId = user.body.id;
      staffId = staff.body.id;
      await request(server())
        .patch(`/api/admin/users/${staffId}/role`)
        .set("Authorization", auth(adminToken))
        .send({ role: "STAFF" })
        .expect(200);
      userToken = await login("integration.user@example.com");
      staffToken = await login("integration.staff@example.com");
      const venue = await request(server())
        .post("/api/venues")
        .set("Authorization", auth(adminToken))
        .send(details)
        .expect(201);
      venueId = venue.body.id;
    });
    afterAll(async () => {
      await app?.close();
    });

    it("uses the real database, hashes passwords and excludes hashes from responses", async () => {
      expect(source.isInitialized).toBe(true);
      const result = await source.query("SELECT current_database() AS name");
      expect(result[0].name).toBe(process.env.DB_NAME);
      const raw = await source
        .getRepository(User)
        .createQueryBuilder("account")
        .addSelect("account.passwordHash")
        .where("account.id = :id", { id: userId })
        .getOneOrFail();
      expect(raw.passwordHash).toMatch(/^scrypt\$/);
      expect(raw.passwordHash).not.toBe(password);
      const profile = await request(server())
        .get("/api/users/me")
        .set("Authorization", auth(userToken))
        .expect(200);
      expect(profile.body).not.toHaveProperty("passwordHash");
      await request(server())
        .post("/api/users")
        .send({
          name: "Duplicate",
          email: " INTEGRATION.USER@EXAMPLE.COM ",
          password,
        })
        .expect(409);
      await expect(
        app.get(AdminUsersService).createInitialAdmin({
          name: "Duplicate Admin",
          email: "other.admin@example.com",
          password,
        }),
      ).rejects.toMatchObject({ status: 409 });
    });

    it("executes case-insensitive SQL filters and escapes literal LIKE wildcards", async () => {
      const special = await request(server())
        .post("/api/venues")
        .set("Authorization", auth(adminToken))
        .send({
          ...details,
          name: "SQLSearch 100%_Focus\\Cafe",
          hasWifi: false,
        })
        .expect(201);
      await request(server())
        .post("/api/venues")
        .set("Authorization", auth(adminToken))
        .send({ ...details, name: "SQLSearch 100XXFocusCafe" })
        .expect(201);
      const response = await request(server())
        .get("/api/venues")
        .query({
          search: "100%_Focus\\",
          city: "beIRut",
          hasWifi: "false",
          limit: 1,
        })
        .expect(200);
      expect(response.body).toMatchObject({
        total: 1,
        page: 1,
        limit: 1,
        items: [{ id: special.body.id }],
      });
    });

    it("filters stored conditions in SQL with combined filters, totals and pagination", async () => {
      const repository = source.getRepository(Venue);
      const confirmedAt = new Date(Date.now() - 2 * 60 * 60 * 1000);
      const records = await repository.save([
        { ...details, ...conditions, name: "ConditionFilter A", confirmedAt },
        {
          ...details,
          ...conditions,
          name: "ConditionFilter B",
          confirmedAt: new Date(),
        },
        {
          ...details,
          ...conditions,
          name: "ConditionFilter C",
          noiseLevel: NoiseLevel.LOUD,
          confirmedAt,
        },
        {
          ...details,
          ...conditions,
          name: "ConditionFilter D",
          crowdingLevel: CrowdingLevel.HIGH,
          confirmedAt,
        },
        {
          ...details,
          ...conditions,
          name: "ConditionFilter E",
          availability: Availability.FULL,
          confirmedAt,
        },
        { ...details, name: "ConditionFilter F" },
        {
          ...details,
          ...conditions,
          name: "ConditionFilter G",
          isActive: false,
          confirmedAt,
        },
      ]);
      const query = {
        search: "ConditionFilter",
        city: "beirut",
        hasWifi: "true",
        ...conditions,
      };
      const { body } = await request(server())
        .get("/api/venues")
        .query({ ...query, limit: 1, page: 1 })
        .expect(200);
      expect(body).toMatchObject({
        total: 2,
        page: 1,
        limit: 1,
        items: [
          {
            id: records[0].id,
            conditions: {
              freshness: "STALE",
              confirmedAt: confirmedAt.toISOString(),
            },
          },
        ],
      });
      const second = await request(server())
        .get("/api/venues")
        .query({ ...query, limit: 1, page: 2 })
        .expect(200);
      expect(second.body).toMatchObject({
        total: 2,
        items: [{ id: records[1].id }],
      });
      for (const [key, value, index] of [
        ["noiseLevel", NoiseLevel.LOUD, 2],
        ["crowdingLevel", CrowdingLevel.HIGH, 3],
        ["availability", Availability.FULL, 4],
      ] as const) {
        const result = await request(server())
          .get("/api/venues")
          .query({ search: "ConditionFilter", [key]: value })
          .expect(200);
        expect(result.body).toMatchObject({
          total: 1,
          items: [{ id: records[index].id }],
        });
      }
      const unfiltered = await request(server())
        .get("/api/venues")
        .query({ search: "ConditionFilter" })
        .expect(200);
      expect(unfiltered.body.total).toBe(6);
      expect(
        unfiltered.body.items.find(
          (venue: { id: number }) => venue.id === records[5].id,
        ).conditions.freshness,
      ).toBe("UNVERIFIED");
      const managed = await request(server())
        .get("/api/venues/manage")
        .set("Authorization", auth(adminToken))
        .query(query)
        .expect(200);
      expect(managed.body.total).toBe(3);
    });

    it("enforces favorite uniqueness during competing requests and scopes relation reads", async () => {
      const responses = await Promise.all(
        [0, 1].map(() =>
          request(server())
            .post("/api/favorites")
            .set("Authorization", auth(userToken))
            .send({ venueId }),
        ),
      );
      expect(responses.map((response) => response.status).sort()).toEqual([
        201, 409,
      ]);
      const mine = await request(server())
        .get("/api/favorites")
        .set("Authorization", auth(userToken))
        .expect(200);
      expect(mine.body).toMatchObject({
        total: 1,
        items: [{ venue: { id: venueId } }],
      });
      const others = await request(server())
        .get("/api/favorites")
        .set("Authorization", auth(staffToken))
        .expect(200);
      expect(others.body.total).toBe(0);
      await request(server())
        .patch(`/api/venues/${venueId}`)
        .set("Authorization", auth(adminToken))
        .send({ isActive: false })
        .expect(200);
      const hidden = await request(server())
        .get("/api/favorites")
        .set("Authorization", auth(userToken))
        .expect(200);
      expect(hidden.body.total).toBe(0);
      await request(server())
        .patch(`/api/venues/${venueId}`)
        .set("Authorization", auth(adminToken))
        .send({ isActive: true })
        .expect(200);
    });

    it("persists assignments/conditions and preserves confirmation time across detail edits", async () => {
      await request(server())
        .post("/api/staff-assignments")
        .set("Authorization", auth(adminToken))
        .send({ staffId, venueId })
        .expect(201);
      const mine = await request(server())
        .get("/api/staff-assignments/me")
        .set("Authorization", auth(staffToken))
        .expect(200);
      expect(mine.body.items[0].venue.id).toBe(venueId);
      const confirmed = await request(server())
        .patch(`/api/venues/${venueId}/conditions`)
        .set("Authorization", auth(staffToken))
        .send({ ...conditions, notes: "Quiet upstairs" })
        .expect(200);
      const stored = await source
        .getRepository(Venue)
        .findOneByOrFail({ id: venueId });
      expect(stored.confirmedById).toBe(staffId);
      expect(stored.confirmedAt?.toISOString()).toBe(
        confirmed.body.confirmedAt,
      );
      await request(server())
        .patch(`/api/venues/${venueId}`)
        .set("Authorization", auth(adminToken))
        .send({ description: "Updated details" })
        .expect(200);
      const response = await request(server())
        .get(`/api/venues/${venueId}`)
        .expect(200);
      expect(response.body.conditions).toMatchObject({
        ...conditions,
        confirmedAt: confirmed.body.confirmedAt,
        freshness: "CURRENT",
      });
    });

    it("allows exactly one concurrent suggestion review and creates exactly one venue", async () => {
      const submitted = await request(server())
        .post("/api/suggestions")
        .set("Authorization", auth(userToken))
        .send({ ...details, name: "Concurrent Review Cafe" })
        .expect(201);
      await request(server())
        .patch(`/api/suggestions/${submitted.body.id}`)
        .set("Authorization", auth(staffToken))
        .send({ name: "Hijacked" })
        .expect(404);
      const before = await source.getRepository(Venue).count();
      const responses = await Promise.all(
        [0, 1].map(() =>
          request(server())
            .patch(`/api/suggestions/${submitted.body.id}/review`)
            .set("Authorization", auth(adminToken))
            .send({ status: "APPROVED" }),
        ),
      );
      expect(responses.map((response) => response.status).sort()).toEqual([
        200, 409,
      ]);
      expect(await source.getRepository(Venue).count()).toBe(before + 1);
      const approved = await source
        .getRepository(VenueSuggestion)
        .findOneByOrFail({ id: submitted.body.id });
      expect(approved.reviewedById).toBe(admin.id);
      expect(approved.approvedVenueId).toBeTruthy();
      const venue = await source
        .getRepository(Venue)
        .findOneByOrFail({ id: approved.approvedVenueId! });
      expect(venue.confirmedAt).toBeNull();
      await expect(
        source.getRepository(Venue).delete({ id: venue.id }),
      ).rejects.toMatchObject({ driverError: { code: "23001" } });
    });

    it("rolls back venue creation when the database refuses the review update", async () => {
      const suggestion = await app
        .get(SuggestionsService)
        .create(userId, { ...details, name: "Rollback Cafe" });
      const before = await source.getRepository(Venue).count();
      const runner = source.createQueryRunner();
      await runner.connect();
      const check = new TableCheck({
        name: "CHK_integration_approval_failure",
        expression: `"id" <> '${suggestion.id}' OR "status" <> 'APPROVED'`,
      });
      try {
        await runner.createCheckConstraint("venue_suggestions", check);
        await expect(
          app.get(SuggestionsService).review(admin.id, suggestion.id, {
            status: SuggestionStatus.APPROVED,
          }),
        ).rejects.toMatchObject({ driverError: { code: "23514" } });
        expect(await source.getRepository(Venue).count()).toBe(before);
        expect(
          (
            await source
              .getRepository(VenueSuggestion)
              .findOneByOrFail({ id: suggestion.id })
          ).status,
        ).toBe(SuggestionStatus.PENDING);
      } finally {
        await runner.dropCheckConstraint("venue_suggestions", check);
        await runner.release();
      }
    });

    it("serializes assignment revocation and condition writes on the same venue", async () => {
      const assignment = await source
        .getRepository(StaffAssignment)
        .findOneByOrFail({ staffId, venueId });
      const responses = await Promise.all([
        request(server())
          .patch(`/api/venues/${venueId}/conditions`)
          .set("Authorization", auth(staffToken))
          .send(conditions),
        request(server())
          .delete(`/api/staff-assignments/${assignment.id}`)
          .set("Authorization", auth(adminToken)),
      ]);
      expect([200, 403]).toContain(responses[0].status);
      expect(responses[1].status).toBe(204);
      expect(
        await source
          .getRepository(StaffAssignment)
          .existsBy({ staffId, venueId }),
      ).toBe(false);
      await request(server())
        .patch(`/api/venues/${venueId}/conditions`)
        .set("Authorization", auth(staffToken))
        .send(conditions)
        .expect(403);
    });

    it("keeps an admin during concurrent role changes and invalidates demoted admin access", async () => {
      const other = await app.get(UsersService).create({
        name: "Second Admin",
        email: "second.admin@example.com",
        password,
      });
      await app
        .get(AdminUsersService)
        .changeRole(admin.id, other.id, UserRole.ADMIN);
      const otherToken = app.get(JwtService).sign({ sub: String(other.id) });
      const outcomes = await Promise.allSettled([
        app
          .get(AdminUsersService)
          .changeRole(admin.id, other.id, UserRole.USER),
        app
          .get(AdminUsersService)
          .changeRole(other.id, admin.id, UserRole.USER),
      ]);
      expect(
        outcomes.filter((outcome) => outcome.status === "fulfilled"),
      ).toHaveLength(1);
      expect(
        await source.getRepository(User).countBy({ role: UserRole.ADMIN }),
      ).toBe(1);
      const survivor = await source
        .getRepository(User)
        .findOneByOrFail({ role: UserRole.ADMIN });
      const demotedId = survivor.id === admin.id ? other.id : admin.id;
      expect((await app.get(UsersService).findById(demotedId)).role).toBe(
        UserRole.USER,
      );
      await request(server())
        .get("/api/admin/users")
        .set(
          "Authorization",
          auth(demotedId === admin.id ? adminToken : otherToken),
        )
        .expect(403);
      if (survivor.id !== admin.id)
        await app
          .get(AdminUsersService)
          .changeRole(survivor.id, admin.id, UserRole.ADMIN);
      await app
        .get(AdminUsersService)
        .changeRole(admin.id, other.id, UserRole.USER);
      await expect(
        app
          .get(AdminUsersService)
          .changeRole(admin.id, admin.id, UserRole.USER),
      ).rejects.toMatchObject({ status: 409 });
    });

    it("enforces foreign keys and condition-state checks in PostgreSQL", async () => {
      await expect(
        source
          .getRepository(Favorite)
          .insert({ userId: 2147483647, venueId }),
      ).rejects.toMatchObject({ driverError: { code: "23503" } });
      const unconfirmed = await source
        .getRepository(Venue)
        .save(
          source
            .getRepository(Venue)
            .create({ ...details, name: "Check Constraint Cafe" }),
        );
      await expect(
        source
          .getRepository(Venue)
          .update({ id: unconfirmed.id }, { noiseLevel: NoiseLevel.QUIET }),
      ).rejects.toMatchObject({ driverError: { code: "23514" } });
      expect(
        (
          await source
            .getRepository(Venue)
            .findOneByOrFail({ id: unconfirmed.id })
        ).noiseLevel,
      ).toBeNull();
    });

    it("removes staff assignments on demotion and keeps confirmation history fields", async () => {
      await app
        .get(StaffAssignmentsService)
        .create(admin.id, { staffId, venueId });
      await app.get(ConditionsService).update(staffId, venueId, conditions);
      const before = await source
        .getRepository(Venue)
        .findOneByOrFail({ id: venueId });
      await app
        .get(AdminUsersService)
        .changeRole(admin.id, staffId, UserRole.USER);
      expect(
        await source
          .getRepository(StaffAssignment)
          .existsBy({ staffId, venueId }),
      ).toBe(false);
      await request(server())
        .patch(`/api/venues/${venueId}/conditions`)
        .set("Authorization", auth(staffToken))
        .send(conditions)
        .expect(403);
      const after = await source
        .getRepository(Venue)
        .findOneByOrFail({ id: venueId });
      expect(after.confirmedAt).toEqual(before.confirmedAt);
      expect(after.confirmedById).toBe(staffId);
      await app
        .get(AdminUsersService)
        .changeRole(admin.id, staffId, UserRole.STAFF);
      await request(server())
        .patch(`/api/venues/${venueId}/conditions`)
        .set("Authorization", auth(staffToken))
        .send(conditions)
        .expect(403);
      await source
        .getRepository(Venue)
        .update(
          { id: venueId },
          { confirmedAt: new Date(Date.now() - 3600001) },
        );
      const stale = await request(server())
        .get(`/api/venues/${venueId}`)
        .expect(200);
      expect(stale.body.conditions.freshness).toBe("STALE");
    });

    it("applies account deletion cascades and preserves venue confirmation timestamps", async () => {
      const disposable = await app.get(UsersService).create({
        name: "Disposable Staff",
        email: "disposable.staff@example.com",
        password,
      });
      await app
        .get(AdminUsersService)
        .changeRole(admin.id, disposable.id, UserRole.STAFF);
      const venue = await app
        .get(VenuesService)
        .create({ ...details, name: "Account Deletion Cafe" });
      await app
        .get(StaffAssignmentsService)
        .create(admin.id, { staffId: disposable.id, venueId: venue.id });
      await app.get(FavoritesService).create(disposable.id, venue.id);
      const suggestion = await app
        .get(SuggestionsService)
        .create(disposable.id, details);
      const confirmation = await app
        .get(ConditionsService)
        .update(disposable.id, venue.id, conditions);
      await source.getRepository(User).delete({ id: disposable.id });
      expect(
        await source
          .getRepository(StaffAssignment)
          .countBy({ staffId: disposable.id }),
      ).toBe(0);
      expect(
        await source.getRepository(Favorite).countBy({ userId: disposable.id }),
      ).toBe(0);
      expect(
        (
          await source
            .getRepository(VenueSuggestion)
            .findOneByOrFail({ id: suggestion.id })
        ).submittedById,
      ).toBeNull();
      const remaining = await source
        .getRepository(Venue)
        .findOneByOrFail({ id: venue.id });
      expect(remaining.confirmedById).toBeNull();
      expect(remaining.confirmedAt).toEqual(confirmation.confirmedAt);
    });

    it("persists data across a full API shutdown and new database connection", async () => {
      await app.close();
      app = await boot();
      source = app.get(DataSource);
      const response = await request(server())
        .get(`/api/venues/${venueId}`)
        .expect(200);
      expect(response.body).toMatchObject({
        name: "Persistence Cafe",
        description: "Updated details",
        conditions: { noiseLevel: NoiseLevel.QUIET },
      });
      const favorites = await request(server())
        .get("/api/favorites")
        .set("Authorization", auth(userToken))
        .expect(200);
      expect(favorites.body.total).toBe(1);
    });
  },
);
