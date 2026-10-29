import "reflect-metadata";
import { nextId } from "./helpers/ids.ts";
import request from "supertest";
import { ConflictException } from "@nestjs/common";
import { AdminUsersService } from "../src/admin/admin-users.service.ts";
import { SuggestionsService } from "../src/suggestions/suggestions.service.ts";
import { StaffAssignmentsService } from "../src/staff-assignments/staff-assignments.service.ts";
import { ConditionsService } from "../src/conditions/conditions.service.ts";
import { FavoritesService } from "../src/favorites/favorites.service.ts";
import { SuggestionStatus, UserRole } from "../src/entities/enums.ts";
import { createFeaturesApiFixture } from "./helpers/features-api.fixture.ts";

describe("remaining feature HTTP workflows (mock persistence)", () => {
  let f: Awaited<ReturnType<typeof createFeaturesApiFixture>>;
  const server = () => f.app.getHttpServer();
  const details = {
    name: " New Library ",
    address: " Hamra Street ",
    city: " Beirut ",
    hasWifi: true,
  };
  const condition = {
    noiseLevel: "QUIET",
    crowdingLevel: "LOW",
    availability: "AVAILABLE",
  };
  const createSuggestion = (owner = f.ids.user) =>
    request(server())
      .post("/api/suggestions")
      .set("Authorization", f.auth(owner))
      .send(details)
      .expect(201);
  const assign = (staffId = f.ids.staff, venueId = f.active.id) =>
    request(server())
      .post("/api/staff-assignments")
      .set("Authorization", f.auth(f.ids.admin))
      .send({ staffId, venueId })
      .expect(201);
  const confirm = (
    staffId = f.ids.staff,
    venueId = f.active.id,
    input = condition,
  ) =>
    request(server())
      .patch(`/api/venues/${venueId}/conditions`)
      .set("Authorization", f.auth(staffId))
      .send(input);

  beforeAll(async () => {
    f = await createFeaturesApiFixture();
  });
  beforeEach(async () => {
    await f.reset();
  });
  afterAll(async () => {
    await f?.app.close();
  });

  it("requires authentication on every private feature", async () => {
    for (const path of [
      "/api/favorites",
      "/api/suggestions",
      "/api/suggestions/manage",
      "/api/staff-assignments",
      "/api/staff-assignments/me",
      "/api/admin/users",
    ]) {
      await request(server()).get(path).expect(401);
    }
    await request(server())
      .post("/api/favorites")
      .send({ venueId: f.active.id })
      .expect(401);
    await request(server()).post("/api/suggestions").send(details).expect(401);
    await request(server())
      .post("/api/staff-assignments")
      .send({ staffId: f.ids.staff, venueId: f.active.id })
      .expect(401);
    await request(server())
      .patch(`/api/venues/${f.active.id}/conditions`)
      .send(condition)
      .expect(401);
    await request(server())
      .patch(`/api/admin/users/${f.ids.user}/role`)
      .send({ role: "ADMIN" })
      .expect(401);
    await request(server())
      .patch("/api/users/me/password")
      .send({ currentPassword: "old password", newPassword: "new password" })
      .expect(401);
  });

  it("scopes favorites to the signed-in account, handles duplicates and removes by venue ID", async () => {
    const { body } = await request(server())
      .post("/api/favorites")
      .set("Authorization", f.auth(f.ids.user))
      .send({ venueId: f.active.id })
      .expect(201);
    expect(body).toMatchObject({
      venue: { id: f.active.id, conditions: { freshness: "UNVERIFIED" } },
    });
    expect(body).not.toHaveProperty("user");
    expect(f.favorites.get(body.id)?.userId).toBe(f.ids.user);
    await request(server())
      .post("/api/favorites")
      .set("Authorization", f.auth(f.ids.user))
      .send({ venueId: f.active.id })
      .expect(409);
    const mine = await request(server())
      .get("/api/favorites")
      .set("Authorization", f.auth(f.ids.user))
      .expect(200);
    expect(mine.body.total).toBe(1);
    expect(mine.headers["cache-control"]).toBe("no-store");
    const other = await request(server())
      .get("/api/favorites")
      .set("Authorization", f.auth(f.ids.otherUser))
      .expect(200);
    expect(other.body.total).toBe(0);
    await request(server())
      .delete(`/api/favorites/${f.active.id}`)
      .set("Authorization", f.auth(f.ids.otherUser))
      .expect(204);
    expect(f.favorites.size).toBe(1);
    await request(server())
      .delete(`/api/favorites/${f.active.id}`)
      .set("Authorization", f.auth(f.ids.user))
      .expect(204);
    await request(server())
      .delete(`/api/favorites/${f.active.id}`)
      .set("Authorization", f.auth(f.ids.user))
      .expect(204);
    expect(f.favorites.size).toBe(0);
  });

  it("hides inactive venues from favorites and still allows removing them", async () => {
    await request(server())
      .post("/api/favorites")
      .set("Authorization", f.auth(f.ids.user))
      .send({ venueId: f.active.id })
      .expect(201);
    f.venues.get(f.active.id)!.isActive = false;
    const response = await request(server())
      .get("/api/favorites")
      .set("Authorization", f.auth(f.ids.user))
      .expect(200);
    expect(response.body.total).toBe(0);
    for (const venueId of [f.hidden.id, nextId()])
      await request(server())
        .post("/api/favorites")
        .set("Authorization", f.auth(f.ids.user))
        .send({ venueId })
        .expect(404);
    await request(server())
      .delete(`/api/favorites/${f.active.id}`)
      .set("Authorization", f.auth(f.ids.user))
      .expect(204);
    expect(f.favorites.size).toBe(0);
  });

  it("rejects forged favorite ownership and invalid IDs/pagination", async () => {
    await request(server())
      .post("/api/favorites")
      .set("Authorization", f.auth(f.ids.user))
      .send({ venueId: f.active.id, userId: f.ids.otherUser })
      .expect(400);
    await request(server())
      .delete("/api/favorites/bad-id")
      .set("Authorization", f.auth(f.ids.user))
      .expect(400);
    await request(server())
      .get("/api/favorites?limit=101")
      .set("Authorization", f.auth(f.ids.user))
      .expect(400);
    await request(server())
      .get(`/api/favorites?userId=${f.ids.otherUser}`)
      .set("Authorization", f.auth(f.ids.user))
      .expect(400);
  });

  it("creates pending suggestions with server-controlled ownership and safe responses", async () => {
    const { body } = await createSuggestion();
    expect(body).toMatchObject({
      name: "New Library",
      address: "Hamra Street",
      city: "Beirut",
      submittedById: f.ids.user,
      status: "PENDING",
      reviewedById: null,
      reviewedAt: null,
      approvedVenueId: null,
    });
    expect(body).not.toHaveProperty("submittedBy");
    expect(f.venues.size).toBe(3);
    await request(server())
      .patch(`/api/suggestions/${body.id}`)
      .set("Authorization", f.auth(f.ids.user))
      .send({ name: " Edited Library ", description: null })
      .expect(200);
    const own = await request(server())
      .get(`/api/suggestions/${body.id}`)
      .set("Authorization", f.auth(f.ids.user))
      .expect(200);
    expect(own.body.name).toBe("Edited Library");
    await request(server())
      .delete(`/api/suggestions/${body.id}`)
      .set("Authorization", f.auth(f.ids.user))
      .expect(204);
    await request(server())
      .get(`/api/suggestions/${body.id}`)
      .set("Authorization", f.auth(f.ids.user))
      .expect(404);
  });

  it("prevents reading/editing/withdrawing another user's suggestions", async () => {
    const { body } = await createSuggestion();
    await request(server())
      .get(`/api/suggestions/${body.id}`)
      .set("Authorization", f.auth(f.ids.otherUser))
      .expect(404);
    await request(server())
      .patch(`/api/suggestions/${body.id}`)
      .set("Authorization", f.auth(f.ids.otherUser))
      .send({ name: "Hijacked" })
      .expect(404);
    await request(server())
      .delete(`/api/suggestions/${body.id}`)
      .set("Authorization", f.auth(f.ids.otherUser))
      .expect(404);
    const mine = await request(server())
      .get("/api/suggestions?status=PENDING")
      .set("Authorization", f.auth(f.ids.user))
      .expect(200);
    const other = await request(server())
      .get("/api/suggestions")
      .set("Authorization", f.auth(f.ids.otherUser))
      .expect(200);
    expect(mine.body.total).toBe(1);
    expect(other.body.total).toBe(0);
    const managed = await request(server())
      .get("/api/suggestions/manage")
      .set("Authorization", f.auth(f.ids.admin))
      .expect(200);
    expect(managed.body.total).toBe(1);
    await request(server())
      .get(`/api/suggestions/manage/${body.id}`)
      .set("Authorization", f.auth(f.ids.admin))
      .expect(200);
  });

  it("approves once, creates a public unverified venue and locks reviewed suggestions", async () => {
    const { body: suggestion } = await createSuggestion();
    const { body } = await request(server())
      .patch(`/api/suggestions/${suggestion.id}/review`)
      .set("Authorization", f.auth(f.ids.admin))
      .send({ status: "APPROVED", reviewNote: " Added to directory " })
      .expect(200);
    expect(body).toMatchObject({
      status: "APPROVED",
      reviewedById: f.ids.admin,
      reviewNote: "Added to directory",
    });
    expect(Number.isNaN(Date.parse(body.reviewedAt))).toBe(false);
    expect(f.venues.size).toBe(4);
    const venue = await request(server())
      .get(`/api/venues/${body.approvedVenueId}`)
      .expect(200);
    expect(venue.body).toMatchObject({
      name: "New Library",
      isActive: true,
      conditions: { freshness: "UNVERIFIED", confirmedAt: null },
    });
    await request(server())
      .patch(`/api/suggestions/${suggestion.id}/review`)
      .set("Authorization", f.auth(f.ids.otherAdmin))
      .send({ status: "REJECTED" })
      .expect(409);
    await request(server())
      .patch(`/api/suggestions/${suggestion.id}`)
      .set("Authorization", f.auth(f.ids.user))
      .send({ name: "Late edit" })
      .expect(409);
    await request(server())
      .delete(`/api/suggestions/${suggestion.id}`)
      .set("Authorization", f.auth(f.ids.user))
      .expect(409);
    expect(f.venues.size).toBe(4);
    expect(f.repositories.suggestions.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ lock: { mode: "pessimistic_write" } }),
    );
  });

  it("rejects suggestions without creating a venue", async () => {
    const { body: suggestion } = await createSuggestion();
    const { body } = await request(server())
      .patch(`/api/suggestions/${suggestion.id}/review`)
      .set("Authorization", f.auth(f.ids.admin))
      .send({ status: "REJECTED" })
      .expect(200);
    expect(body).toMatchObject({
      status: "REJECTED",
      approvedVenueId: null,
      reviewedById: f.ids.admin,
    });
    expect(f.venues.size).toBe(3);
    const pending = await request(server())
      .get("/api/suggestions?status=PENDING")
      .set("Authorization", f.auth(f.ids.user))
      .expect(200);
    expect(pending.body.total).toBe(0);
  });

  it("rolls back the mocked approval transaction when saving the review fails", async () => {
    const { body } = await createSuggestion();
    f.repositories.suggestions.update.mockRejectedValueOnce(
      new Error("write failed"),
    );
    const service = f.module.get(SuggestionsService);
    await expect(
      service.review(f.ids.admin, body.id, {
        status: SuggestionStatus.APPROVED,
      }),
    ).rejects.toThrow("write failed");
    expect(f.venues.size).toBe(3);
    expect(f.suggestions.get(body.id)?.status).toBe("PENDING");
  });

  it.each([
    { status: "APPROVED" },
    { submittedById: nextId() },
    { reviewedAt: new Date().toISOString() },
    { approvedVenueId: nextId() },
    { isActive: true },
  ])("rejects protected suggestion data %j", async (extra) => {
    await request(server())
      .post("/api/suggestions")
      .set("Authorization", f.auth(f.ids.user))
      .send({ ...details, ...extra })
      .expect(400);
    const { body } = await createSuggestion();
    await request(server())
      .patch(`/api/suggestions/${body.id}`)
      .set("Authorization", f.auth(f.ids.user))
      .send(extra)
      .expect(400);
  });

  it("reserves review/management and staff assignment routes for admins", async () => {
    const { body } = await createSuggestion();
    for (const id of [f.ids.user, f.ids.staff]) {
      await request(server())
        .get("/api/suggestions/manage")
        .set("Authorization", f.auth(id))
        .expect(403);
      await request(server())
        .get(`/api/suggestions/manage/${body.id}`)
        .set("Authorization", f.auth(id))
        .expect(403);
      await request(server())
        .patch(`/api/suggestions/${body.id}/review`)
        .set("Authorization", f.auth(id))
        .send({ status: "APPROVED" })
        .expect(403);
      await request(server())
        .get("/api/staff-assignments")
        .set("Authorization", f.auth(id))
        .expect(403);
      await request(server())
        .post("/api/staff-assignments")
        .set("Authorization", f.auth(id))
        .send({ staffId: f.ids.staff, venueId: f.active.id })
        .expect(403);
      await request(server())
        .delete(`/api/staff-assignments/${nextId()}`)
        .set("Authorization", f.auth(id))
        .expect(403);
    }
  });

  it("assigns only STAFF accounts to active venues and rejects duplicate assignments", async () => {
    for (const staffId of [f.ids.user, f.ids.admin])
      await request(server())
        .post("/api/staff-assignments")
        .set("Authorization", f.auth(f.ids.admin))
        .send({ staffId, venueId: f.active.id })
        .expect(409);
    await request(server())
      .post("/api/staff-assignments")
      .set("Authorization", f.auth(f.ids.admin))
      .send({ staffId: nextId(), venueId: f.active.id })
      .expect(404);
    await request(server())
      .post("/api/staff-assignments")
      .set("Authorization", f.auth(f.ids.admin))
      .send({ staffId: f.ids.staff, venueId: f.hidden.id })
      .expect(404);
    const { body } = await assign();
    expect(body).toMatchObject({
      staffId: f.ids.staff,
      venueId: f.active.id,
      assignedById: f.ids.admin,
      venue: { id: f.active.id },
    });
    expect(body).not.toHaveProperty("staff");
    await request(server())
      .post("/api/staff-assignments")
      .set("Authorization", f.auth(f.ids.admin))
      .send({ staffId: f.ids.staff, venueId: f.active.id })
      .expect(409);
    const mine = await request(server())
      .get("/api/staff-assignments/me")
      .set("Authorization", f.auth(f.ids.staff))
      .expect(200);
    const other = await request(server())
      .get("/api/staff-assignments/me")
      .set("Authorization", f.auth(f.ids.otherStaff))
      .expect(200);
    expect(mine.body.total).toBe(1);
    expect(other.body.total).toBe(0);
    const all = await request(server())
      .get("/api/staff-assignments")
      .set("Authorization", f.auth(f.ids.admin))
      .expect(200);
    expect(all.body.total).toBe(1);
  });

  it("updates conditions only for assigned staff, with server actor/time and replaceable notes", async () => {
    await confirm().expect(403);
    await assign();
    await confirm(f.ids.otherStaff).expect(403);
    for (const id of [f.ids.user, f.ids.admin]) await confirm(id).expect(403);
    const before = Date.now();
    const { body } = await confirm(f.ids.staff, f.active.id, {
      ...condition,
      notes: " Quiet upstairs ",
    } as typeof condition).expect(200);
    expect(body).toMatchObject({
      ...condition,
      notes: "Quiet upstairs",
      freshness: "CURRENT",
    });
    expect(Date.parse(body.confirmedAt)).toBeGreaterThanOrEqual(before);
    expect(f.venues.get(f.active.id)?.confirmedById).toBe(f.ids.staff);
    const visible = await request(server())
      .get(`/api/venues/${f.active.id}`)
      .expect(200);
    expect(visible.body.conditions.confirmedAt).toBe(body.confirmedAt);
    await confirm().expect(200);
    expect(f.venues.get(f.active.id)?.notes).toBeNull();
    expect(f.repositories.venues.findOne).toHaveBeenCalledWith({
      where: { id: f.active.id, isActive: true },
      lock: { mode: "pessimistic_write" },
    });
  });

  it("revokes confirmation permission when an assignment is removed", async () => {
    const { body } = await assign();
    await confirm().expect(200);
    const time = f.venues.get(f.active.id)!.confirmedAt;
    await request(server())
      .delete(`/api/staff-assignments/${body.id}`)
      .set("Authorization", f.auth(f.ids.admin))
      .expect(204);
    await confirm().expect(403);
    expect(f.venues.get(f.active.id)?.confirmedAt).toEqual(time);
    await request(server())
      .delete(`/api/staff-assignments/${body.id}`)
      .set("Authorization", f.auth(f.ids.admin))
      .expect(404);
  });

  it("blocks confirmations on hidden/missing venues and omits hidden staff assignments", async () => {
    await assign();
    f.venues.get(f.active.id)!.isActive = false;
    await confirm().expect(404);
    await confirm(f.ids.staff, nextId()).expect(404);
    const mine = await request(server())
      .get("/api/staff-assignments/me")
      .set("Authorization", f.auth(f.ids.staff))
      .expect(200);
    expect(mine.body.total).toBe(0);
    const all = await request(server())
      .get("/api/staff-assignments")
      .set("Authorization", f.auth(f.ids.admin))
      .expect(200);
    expect(all.body.total).toBe(1);
  });

  it.each([
    { confirmedById: nextId() },
    { confirmedAt: new Date().toISOString() },
    { freshness: "CURRENT" },
    { availability: null },
    { notes: "x".repeat(1001) },
  ])("rejects forged/invalid condition data %j", async (extra) => {
    await assign();
    await confirm(f.ids.staff, f.active.id, {
      ...condition,
      ...extra,
    } as typeof condition).expect(400);
    expect(f.venues.get(f.active.id)?.confirmedAt).toBeNull();
  });

  it("lists safe user responses for admins only and filters roles", async () => {
    for (const id of [f.ids.user, f.ids.staff]) {
      await request(server())
        .get("/api/admin/users")
        .set("Authorization", f.auth(id))
        .expect(403);
      await request(server())
        .get(`/api/admin/users/${f.ids.otherUser}`)
        .set("Authorization", f.auth(id))
        .expect(403);
      await request(server())
        .patch(`/api/admin/users/${f.ids.otherUser}/role`)
        .set("Authorization", f.auth(id))
        .send({ role: "ADMIN" })
        .expect(403);
    }
    const { body } = await request(server())
      .get("/api/admin/users?role=STAFF&limit=1")
      .set("Authorization", f.auth(f.ids.admin))
      .expect(200);
    expect(body).toMatchObject({ total: 2, page: 1, limit: 1 });
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toHaveProperty("role", "STAFF");
    expect(body.items[0]).not.toHaveProperty("passwordHash");
    const one = await request(server())
      .get(`/api/admin/users/${f.ids.user}`)
      .set("Authorization", f.auth(f.ids.admin))
      .expect(200);
    expect(one.body).not.toHaveProperty("passwordHash");
    await request(server())
      .get(`/api/admin/users/${nextId()}`)
      .set("Authorization", f.auth(f.ids.admin))
      .expect(404);
  });

  it("grants staff/admin roles only through the admin endpoint and preserves passwords", async () => {
    const hash = f.accounts.get(f.ids.user)!.passwordHash;
    const { body } = await request(server())
      .patch(`/api/admin/users/${f.ids.user}/role`)
      .set("Authorization", f.auth(f.ids.admin))
      .send({ role: "STAFF" })
      .expect(200);
    expect(body.role).toBe("STAFF");
    expect(body).not.toHaveProperty("passwordHash");
    expect(f.accounts.get(f.ids.user)?.passwordHash).toBe(hash);
    await assign(f.ids.user);
    await request(server())
      .patch(`/api/admin/users/${f.ids.otherUser}/role`)
      .set("Authorization", f.auth(f.ids.admin))
      .send({ role: "ADMIN" })
      .expect(200);
    await request(server())
      .get("/api/admin/users")
      .set("Authorization", f.auth(f.ids.otherUser))
      .expect(200);
    expect(f.manager.query).toHaveBeenCalledWith(
      "SELECT pg_advisory_xact_lock(748210, 1)",
    );
  });

  it("clears assignments on staff demotion so re-promotion cannot restore old access", async () => {
    await assign();
    const oldToken = f.auth(f.ids.staff);
    await request(server())
      .patch(`/api/admin/users/${f.ids.staff}/role`)
      .set("Authorization", f.auth(f.ids.admin))
      .send({ role: "USER" })
      .expect(200);
    expect(f.assignments.size).toBe(0);
    await request(server())
      .patch(`/api/venues/${f.active.id}/conditions`)
      .set("Authorization", oldToken)
      .send(condition)
      .expect(403);
    await request(server())
      .patch(`/api/admin/users/${f.ids.staff}/role`)
      .set("Authorization", f.auth(f.ids.admin))
      .send({ role: "STAFF" })
      .expect(200);
    await confirm().expect(403);
  });

  it("prevents demoting the last admin and immediately blocks a demoted admin's token", async () => {
    const oldToken = f.auth(f.ids.otherAdmin);
    await request(server())
      .patch(`/api/admin/users/${f.ids.otherAdmin}/role`)
      .set("Authorization", f.auth(f.ids.admin))
      .send({ role: "USER" })
      .expect(200);
    await request(server())
      .get("/api/admin/users")
      .set("Authorization", oldToken)
      .expect(403);
    await request(server())
      .patch(`/api/admin/users/${f.ids.admin}/role`)
      .set("Authorization", f.auth(f.ids.admin))
      .send({ role: "USER" })
      .expect(409);
    expect(f.accounts.get(f.ids.admin)?.role).toBe(UserRole.ADMIN);
  });

  it("validates administrative payloads and IDs", async () => {
    for (const input of [
      { role: "OWNER" },
      { role: null },
      { role: "ADMIN", passwordHash: "injected" },
    ]) {
      await request(server())
        .patch(`/api/admin/users/${f.ids.user}/role`)
        .set("Authorization", f.auth(f.ids.admin))
        .send(input)
        .expect(400);
    }
    await request(server())
      .patch(`/api/admin/users/${nextId()}/role`)
      .set("Authorization", f.auth(f.ids.admin))
      .send({ role: "STAFF" })
      .expect(404);
    await request(server())
      .patch("/api/admin/users/bad-id/role")
      .set("Authorization", f.auth(f.ids.admin))
      .send({ role: "STAFF" })
      .expect(400);
    await request(server())
      .post("/api/staff-assignments")
      .set("Authorization", f.auth(f.ids.admin))
      .send({
        staffId: f.ids.staff,
        venueId: f.active.id,
        assignedById: f.ids.otherAdmin,
      })
      .expect(400);
    await request(server())
      .patch(`/api/suggestions/${nextId()}/review`)
      .set("Authorization", f.auth(f.ids.admin))
      .send({ status: "PENDING" })
      .expect(400);
    await request(server())
      .get("/api/admin/users?role=OWNER")
      .set("Authorization", f.auth(f.ids.admin))
      .expect(400);
  });

  it("provisions a hashed first admin locally only when no admin exists", async () => {
    const service = f.module.get(AdminUsersService);
    const dto = {
      name: "First Admin",
      email: "first@example.com",
      password: "first admin password",
    };
    await expect(service.createInitialAdmin(dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    for (const user of f.accounts.values())
      if (user.role === UserRole.ADMIN) user.role = UserRole.USER;
    await expect(
      service.createInitialAdmin({ ...dto, email: "user@example.com" }),
    ).rejects.toBeInstanceOf(ConflictException);
    const admin = await service.createInitialAdmin(dto);
    expect(admin.role).toBe(UserRole.ADMIN);
    expect(admin).not.toHaveProperty("passwordHash");
    expect(f.accounts.get(admin.id)?.passwordHash).toMatch(/^scrypt\$/);
    await expect(
      service.createInitialAdmin({ ...dto, email: "second@example.com" }),
    ).rejects.toBeInstanceOf(ConflictException);
    await request(server()).post("/api/admin/bootstrap").send(dto).expect(404);
  });

  it("changes only the current user's password after verifying the original", async () => {
    const otherHash = f.accounts.get(f.ids.otherUser)!.passwordHash;
    await request(server())
      .patch("/api/users/me/password")
      .set("Authorization", f.auth(f.ids.user))
      .send({ currentPassword: "incorrect", newPassword: "new study password" })
      .expect(401);
    await request(server())
      .patch("/api/users/me/password")
      .set("Authorization", f.auth(f.ids.user))
      .send({ currentPassword: "my study password", newPassword: "short" })
      .expect(400);
    await request(server())
      .patch("/api/users/me/password")
      .set("Authorization", f.auth(f.ids.user))
      .send({
        currentPassword: "my study password",
        newPassword: "new study password",
        userId: f.ids.otherUser,
      })
      .expect(400);
    await request(server())
      .patch("/api/users/me/password")
      .set("Authorization", f.auth(f.ids.user))
      .send({
        currentPassword: "my study password",
        newPassword: "new study password",
      })
      .expect(204);
    await request(server())
      .post("/api/auth/login")
      .send({ email: "user@example.com", password: "my study password" })
      .expect(401);
    await request(server())
      .post("/api/auth/login")
      .send({ email: "user@example.com", password: "new study password" })
      .expect(200);
    expect(f.accounts.get(f.ids.otherUser)?.passwordHash).toBe(otherHash);
  });

  it("checks roles inside privileged transactions even when called without controllers", async () => {
    await expect(
      f.module
        .get(ConditionsService)
        .update(f.ids.user, f.active.id, condition as never),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      f.module
        .get(StaffAssignmentsService)
        .create(f.ids.user, { staffId: f.ids.staff, venueId: f.active.id }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      f.module
        .get(AdminUsersService)
        .changeRole(f.ids.user, f.ids.otherUser, UserRole.ADMIN),
    ).rejects.toMatchObject({ status: 403 });
    const { body } = await createSuggestion();
    await expect(
      f.module
        .get(SuggestionsService)
        .review(f.ids.user, body.id, { status: SuggestionStatus.APPROVED }),
    ).rejects.toMatchObject({ status: 403 });
    expect(f.venues.size).toBe(3);
  });

  it("rejects a concurrent password change without overwriting it", async () => {
    const hash = f.accounts.get(f.ids.user)!.passwordHash;
    const update = vi
      .spyOn(f.repository, "update")
      .mockResolvedValueOnce({ affected: 0 });
    try {
      await expect(
        f.users.changePassword(f.ids.user, {
          currentPassword: "my study password",
          newPassword: "new study password",
        }),
      ).rejects.toMatchObject({ status: 409 });
      expect(update).toHaveBeenCalledWith(
        { id: f.ids.user, passwordHash: hash },
        { passwordHash: expect.any(String) },
      );
      expect(f.accounts.get(f.ids.user)?.passwordHash).toBe(hash);
    } finally {
      update.mockRestore();
    }
  });

  it("rolls back a role change when removing obsolete assignments fails", async () => {
    await assign();
    f.repositories.assignments.delete.mockRejectedValueOnce(
      new Error("assignment write failed"),
    );
    await expect(
      f.module
        .get(AdminUsersService)
        .changeRole(f.ids.admin, f.ids.staff, UserRole.USER),
    ).rejects.toThrow("assignment write failed");
    expect(f.accounts.get(f.ids.staff)?.role).toBe(UserRole.STAFF);
    expect(f.assignments.size).toBe(1);
  });

  it("preserves confirmation data when a condition write fails", async () => {
    await assign();
    await confirm().expect(200);
    const previous = structuredClone(f.venues.get(f.active.id));
    f.repositories.venues.update.mockRejectedValueOnce(
      new Error("condition write failed"),
    );
    await expect(
      f.module
        .get(ConditionsService)
        .update(f.ids.staff, f.active.id, condition as never),
    ).rejects.toThrow("condition write failed");
    expect(f.venues.get(f.active.id)?.confirmedAt).toEqual(
      previous?.confirmedAt,
    );
    expect(f.venues.get(f.active.id)?.confirmedById).toBe(
      previous?.confirmedById,
    );
  });

  it("propagates unexpected database failures instead of reporting them as duplicates", async () => {
    f.repositories.favorites.save.mockRejectedValueOnce(
      new Error("storage unavailable"),
    );
    await expect(
      f.module.get(FavoritesService).create(f.ids.user, f.active.id),
    ).rejects.toThrow("storage unavailable");
  });

  it("rejects missing/invalid service IDs before persistence can lose query scope", async () => {
    await expect(
      f.module
        .get(ConditionsService)
        .update(f.ids.staff, undefined as never, condition as never),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      f.module.get(FavoritesService).remove(undefined as never, f.active.id),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      f.module.get(SuggestionsService).findAll({ page: 1, limit: 20 }, "" as never),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      f.module.get(StaffAssignmentsService).findAll({ page: 1, limit: 20 }, "" as never),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      f.module
        .get(AdminUsersService)
        .changeRole(f.ids.admin, undefined as never, UserRole.ADMIN),
    ).rejects.toMatchObject({ status: 400 });
  });
});
