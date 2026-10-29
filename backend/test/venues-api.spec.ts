import "reflect-metadata";
import { nextId } from "./helpers/ids.ts";
import request from "supertest";
import { Venue } from "../src/entities/Venue.ts";
import {
  Availability,
  CrowdingLevel,
  NoiseLevel,
  UserRole,
  VenueType,
} from "../src/entities/enums.ts";
import { VenuesModule } from "../src/venues/venues.module.ts";
import { createUsersApiFixture } from "./helpers/users-api.fixture.ts";

describe("venue HTTP routes (mock repositories)", () => {
  let fixture: Awaited<ReturnType<typeof createUsersApiFixture>>;
  let adminId: number;
  let userId: number;
  let staffId: number;
  let active: Venue;
  let hidden: Venue;
  const venues = new Map<number, Venue>();
  const details = {
    name: "Study Cafe",
    address: "Hamra Street",
    city: "Beirut",
  };
  const repository = {
    // Mock repository scope/pagination; PostgreSQL ILIKE behavior is not simulated here.
    findAndCount: vi.fn(
      async ({
        where,
        skip,
        take,
      }: {
        where: { isActive?: boolean };
        skip: number;
        take: number;
      }) => {
        const results = [...venues.values()].filter(
          (venue) =>
            where.isActive === undefined || venue.isActive === where.isActive,
        );
        return [results.slice(skip, skip + take), results.length];
      },
    ),
    findOneBy: async ({ id, isActive }: { id: number; isActive?: boolean }) => {
      const venue = venues.get(id);
      return venue && (isActive === undefined || venue.isActive === isActive)
        ? venue
        : null;
    },
    create: (input: Partial<Venue>) => Object.assign(new Venue(), input),
    save: async (venue: Venue) => {
      Object.assign(venue, {
        id: nextId(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      venues.set(venue.id, venue);
      return venue;
    },
    update: async ({ id }: { id: number }, changes: Partial<Venue>) => {
      const venue = venues.get(id);
      if (!venue) return { affected: 0 };
      Object.assign(venue, changes, { updatedAt: new Date() });
      return { affected: 1 };
    },
  };
  const token = (id: number, extra: object = {}) =>
    fixture.jwt.sign({ sub: String(id), ...extra });
  const auth = (id: number) => `Bearer ${token(id)}`;
  const server = () => fixture.app.getHttpServer();

  beforeAll(async () => {
    fixture = await createUsersApiFixture(
      false,
      [VenuesModule],
      [{ entity: Venue, repository }],
    );
    for (const role of [UserRole.USER, UserRole.STAFF, UserRole.ADMIN]) {
      const user = await fixture.users.create({
        name: role,
        email: `${role.toLowerCase()}@example.com`,
        password: "my study password",
      });
      // Seed privileges in the fixture; there is no public role-setting endpoint.
      fixture.accounts.get(user.id)!.role = role;
      if (role === UserRole.ADMIN) adminId = user.id;
      else if (role === UserRole.STAFF) staffId = user.id;
      else userId = user.id;
    }
    active = await repository.save(
      Object.assign(new Venue(), details, {
        type: VenueType.CAFE,
        isActive: true,
        description: null,
        imageUrl: null,
        hasWifi: true,
        hasPowerOutlets: false,
        noiseLevel: NoiseLevel.QUIET,
        crowdingLevel: CrowdingLevel.LOW,
        availability: Availability.AVAILABLE,
        notes: "Quiet upstairs",
        confirmedById: staffId,
        confirmedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        confirmedBy: {
          passwordHash: "private hash",
          email: "private@example.com",
        },
        staffAssignments: [{ staffId }],
      }),
    );
    hidden = await repository.save(
      Object.assign(new Venue(), active, { name: "Hidden", isActive: false }),
    );
  });
  afterAll(async () => {
    await fixture?.app.close();
  });

  it("lets guests browse active venues with freshness and safe responses", async () => {
    const { body } = await request(server()).get("/api/venues").expect(200);
    expect(body).toMatchObject({
      total: 1,
      page: 1,
      limit: 20,
      items: [{ id: active.id, conditions: { freshness: "STALE" } }],
    });
    expect(body.items[0]).not.toHaveProperty("confirmedBy");
    expect(body.items[0]).not.toHaveProperty("staffAssignments");
    expect(JSON.stringify(body)).not.toContain("private");
    await request(server()).get(`/api/venues/${active.id}`).expect(200);
    await request(server()).get(`/api/venues/${hidden.id}`).expect(404);
  });

  it("restricts the management list to current admins", async () => {
    await request(server()).get("/api/venues/manage").expect(401);
    for (const id of [userId, staffId]) {
      await request(server())
        .get("/api/venues/manage")
        .set("Authorization", auth(id))
        .expect(403);
    }
    const { body } = await request(server())
      .get("/api/venues/manage")
      .set("Authorization", auth(adminId))
      .expect(200);
    expect(body.total).toBe(2);
    expect(
      body.items.some((venue: { id: number }) => venue.id === hidden.id),
    ).toBe(true);
  });

  it("rejects unauthenticated and non-admin mutations", async () => {
    await request(server()).post("/api/venues").send(details).expect(401);
    await request(server())
      .patch(`/api/venues/${active.id}`)
      .send({ name: "Unauthorized" })
      .expect(401);
    for (const id of [userId, staffId]) {
      await request(server())
        .post("/api/venues")
        .set("Authorization", auth(id))
        .send(details)
        .expect(403);
      await request(server())
        .patch(`/api/venues/${active.id}`)
        .set("Authorization", auth(id))
        .send({ name: "Unauthorized" })
        .expect(403);
    }
    expect(active.name).toBe("Study Cafe");
  });

  it("allows an admin to create an unverified venue", async () => {
    const { body } = await request(server())
      .post("/api/venues")
      .set("Authorization", auth(adminId))
      .send({ ...details, name: " New Library ", type: VenueType.LIBRARY })
      .expect(201);
    expect(body).toMatchObject({
      name: "New Library",
      type: "LIBRARY",
      isActive: true,
      conditions: {
        noiseLevel: null,
        crowdingLevel: null,
        availability: null,
        confirmedAt: null,
        freshness: "UNVERIFIED",
      },
    });
    expect(venues.get(body.id)?.confirmedById).toBeNull();
  });

  it("hides and reactivates a venue without refreshing its confirmation time", async () => {
    const before = active.confirmedAt;
    const { body } = await request(server())
      .patch(`/api/venues/${active.id}`)
      .set("Authorization", auth(adminId))
      .send({ name: " Renamed Cafe ", isActive: false, description: null })
      .expect(200);
    expect(body.name).toBe("Renamed Cafe");
    expect(body.conditions.confirmedAt).toBe(before!.toISOString());
    await request(server()).get(`/api/venues/${active.id}`).expect(404);
    await request(server())
      .patch(`/api/venues/${active.id}`)
      .set("Authorization", auth(adminId))
      .send({ isActive: true })
      .expect(200);
    await request(server()).get(`/api/venues/${active.id}`).expect(200);
    expect(active.confirmedAt).toBe(before);
  });

  it.each([
    { confirmedAt: new Date().toISOString() },
    { noiseLevel: NoiseLevel.LOUD },
    { confirmedById: nextId() },
    { staffAssignments: [] },
    { latitude: 33.89, longitude: 35.5 },
    { hasWifi: "false" },
    { name: null },
  ])("rejects invalid or protected venue input %j", async (extra) => {
    await request(server())
      .post("/api/venues")
      .set("Authorization", auth(adminId))
      .send({ ...details, ...extra })
      .expect(400);
    await request(server())
      .patch(`/api/venues/${active.id}`)
      .set("Authorization", auth(adminId))
      .send(extra)
      .expect(400);
  });

  it.each(["0", "-1", "1.5", "2147483648", "bad", "a3b4c5d6-1234-4321-8123-123456789abc"])("rejects invalid numeric route ID %s", async (id) => {
    await request(server()).get(`/api/venues/${id}`).expect(400);
  });

  it("validates filters and integer IDs before querying", async () => {
    await request(server()).get("/api/venues?page=0").expect(400);
    await request(server()).get("/api/venues?isActive=false").expect(400);
    await request(server()).get("/api/venues?hasWifi=yes").expect(400);
    await request(server())
      .get("/api/venues?hasWifi=false&page=2&limit=1")
      .expect(200);
    expect(repository.findAndCount).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { isActive: true, hasWifi: false },
        skip: 1,
        take: 1,
      }),
    );
    await request(server()).get("/api/venues/bad-id").expect(400);
    await request(server())
      .patch("/api/venues/bad-id")
      .set("Authorization", auth(adminId))
      .send({})
      .expect(400);
    const missing = nextId();
    await request(server()).get(`/api/venues/${missing}`).expect(404);
    await request(server())
      .patch(`/api/venues/${missing}`)
      .set("Authorization", auth(adminId))
      .send({ name: "Missing" })
      .expect(404);
  });

  it("accepts combined condition filters before pagination and preserves freshness", async () => {
    const { body } = await request(server())
      .get("/api/venues")
      .query({
        noiseLevel: "QUIET",
        crowdingLevel: "LOW",
        availability: "AVAILABLE",
        limit: 1,
      })
      .expect(200);
    expect(repository.findAndCount).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          isActive: true,
          noiseLevel: NoiseLevel.QUIET,
          crowdingLevel: CrowdingLevel.LOW,
          availability: Availability.AVAILABLE,
        },
        skip: 0,
        take: 1,
      }),
    );
    expect(body.items[0].conditions).toMatchObject({
      freshness: "STALE",
      confirmedAt: active.confirmedAt!.toISOString(),
    });
    await request(server())
      .get("/api/venues/manage")
      .set("Authorization", auth(adminId))
      .query({
        noiseLevel: "LOUD",
        crowdingLevel: "HIGH",
        availability: "FULL",
      })
      .expect(200);
    expect(repository.findAndCount).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          noiseLevel: NoiseLevel.LOUD,
          crowdingLevel: CrowdingLevel.HIGH,
          availability: Availability.FULL,
        },
      }),
    );
  });

  it.each([
    "noiseLevel=quiet",
    "noiseLevel=",
    "noiseLevel=QUIET&noiseLevel=LOUD",
    "crowdingLevel=QUIET",
    "crowdingLevel=",
    "crowdingLevel=LOW&crowdingLevel=HIGH",
    "availability=true",
    "availability=",
    "availability=AVAILABLE&availability=FULL",
  ])("rejects invalid condition query %s", async (query) => {
    await request(server()).get(`/api/venues?${query}`).expect(400);
  });

  it("uses the current account role even with a forged/stale token role claim", async () => {
    await request(server())
      .post("/api/venues")
      .set("Authorization", `Bearer ${token(userId, { role: UserRole.ADMIN })}`)
      .send(details)
      .expect(403);
    const previouslyAdmin = token(adminId);
    fixture.accounts.get(adminId)!.role = UserRole.USER;
    try {
      await request(server())
        .post("/api/venues")
        .set("Authorization", `Bearer ${previouslyAdmin}`)
        .send(details)
        .expect(403);
    } finally {
      fixture.accounts.get(adminId)!.role = UserRole.ADMIN;
    }
    const deletedUserToken = token(nextId());
    await request(server())
      .post("/api/venues")
      .set("Authorization", `Bearer ${deletedUserToken}`)
      .send(details)
      .expect(401);
  });
});
