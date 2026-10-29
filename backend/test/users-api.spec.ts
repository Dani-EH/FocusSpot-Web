import "reflect-metadata";
import request from "supertest";
import { createUsersApiFixture } from "./helpers/users-api.fixture.ts";

describe("user/auth HTTP routes (mock repository)", () => {
  let fixture: Awaited<ReturnType<typeof createUsersApiFixture>>;
  let firstId: number;
  let secondId: number;
  let accessToken: string;
  const password = "my study password";
  const bearer = () => `Bearer ${accessToken}`;

  beforeAll(async () => {
    fixture = await createUsersApiFixture();
    firstId = (
      await fixture.users.create({
        name: "Maya",
        email: "maya@example.com",
        password,
      })
    ).id;
    secondId = (
      await fixture.users.create({
        name: "Sara",
        email: "sara@example.com",
        password,
      })
    ).id;
    const response = await request(fixture.app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "maya@example.com", password })
      .expect(200);
    accessToken = response.body.accessToken;
  });
  afterAll(async () => {
    await fixture?.app.close();
  });

  it("registers a USER and never returns a password/hash", async () => {
    const response = await request(fixture.app.getHttpServer())
      .post("/api/users")
      .send({ name: " New user ", email: " NEW@EXAMPLE.COM ", password })
      .expect(201);
    expect(response.body).toMatchObject({
      name: "New user",
      email: "new@example.com",
      role: "USER",
      phone: null,
    });
    expect(response.body).not.toHaveProperty("password");
    expect(Number.isInteger(response.body.id)).toBe(true);
    expect(response.body.id).toBeGreaterThan(secondId);
    expect(response.body).not.toHaveProperty("passwordHash");
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(fixture.accounts.get(response.body.id)?.passwordHash).not.toBe(
      password,
    );
  });

  it("returns 409 for a duplicate normalized email", async () => {
    await request(fixture.app.getHttpServer())
      .post("/api/users")
      .send({ name: "Duplicate", email: " MAYA@EXAMPLE.COM ", password })
      .expect(409);
  });

  it.each([
    { role: "ADMIN" },
    { passwordHash: "injected" },
    { id: "injected" },
  ])("rejects protected registration fields: %j", async (extra) => {
    await request(fixture.app.getHttpServer())
      .post("/api/users")
      .send({ name: "Test", email: "test@example.com", password, ...extra })
      .expect(400);
  });

  it.each([
    { email: "invalid" },
    { name: "   " },
    { password: "short" },
    { phone: "abc" },
  ])("validates registration input over HTTP: %j", async (extra) => {
    await request(fixture.app.getHttpServer())
      .post("/api/users")
      .send({ name: "Test", email: "test@example.com", password, ...extra })
      .expect(400);
  });

  it("logs in with a normalized email and returns a short-lived bearer token", async () => {
    const response = await request(fixture.app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: " MAYA@EXAMPLE.COM ", password })
      .expect(200);
    expect(response.body).toMatchObject({
      tokenType: "Bearer",
      expiresIn: 900,
      user: { id: firstId, role: "USER" },
    });
    expect(typeof response.body.accessToken).toBe("string");
    expect(response.body.user).not.toHaveProperty("passwordHash");
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("returns the same error for wrong passwords and unknown accounts", async () => {
    const wrong = await request(fixture.app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "maya@example.com", password: "incorrect password" })
      .expect(401);
    const unknown = await request(fixture.app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "unknown@example.com", password: "incorrect password" })
      .expect(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.body.message).toBe("Invalid email or password");
  });

  it.each([
    { email: "invalid", password },
    { email: "maya@example.com", password: "" },
    { email: "maya@example.com", password, role: "ADMIN" },
  ])("validates login input: %j", async (input) => {
    await request(fixture.app.getHttpServer())
      .post("/api/auth/login")
      .send(input)
      .expect(400);
  });

  it("reads only the authenticated user's profile", async () => {
    const response = await request(fixture.app.getHttpServer())
      .get("/api/users/me")
      .set("Authorization", bearer())
      .expect(200);
    expect(response.body.id).toBe(firstId);
    expect(response.body.id).not.toBe(secondId);
    expect(response.body).not.toHaveProperty("passwordHash");
  });

  it.each([undefined, "Basic credentials", "Bearer invalid", "Bearer a b"])(
    "requires a valid bearer header: %s",
    async (header) => {
      const operation = request(fixture.app.getHttpServer()).get(
        "/api/users/me",
      );
      if (header) operation.set("Authorization", header);
      await operation.expect(401);
    },
  );

  it.each([
    { secret: "wrong-secret-with-at-least-32-bytes" },
    { expiresIn: -1 },
    { issuer: "another-api" },
    { audience: "another-client" },
    { algorithm: "HS384" as const },
  ])("rejects invalid/expired/wrong-context tokens: %j", async (options) => {
    const token = await fixture.jwt.signAsync({ sub: String(firstId) }, options);
    await request(fixture.app.getHttpServer())
      .get("/api/users/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(401);
  });

  it.each(["not-an-id", "a3b4c5d6-1234-4321-8123-123456789abc", "0", "-1", "1.5", "01", "2147483648", 1, null])("rejects invalid token subject ID %s", async (sub) => {
    const token = await fixture.jwt.signAsync({ sub });
    await request(fixture.app.getHttpServer())
      .get("/api/users/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(401);
  });

  it("uses the current database role instead of a role claim", async () => {
    const token = await fixture.jwt.signAsync({ sub: String(firstId), role: "ADMIN" });
    const response = await request(fixture.app.getHttpServer())
      .get("/api/users/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(response.body.role).toBe("USER");
  });

  it("updates only the signed-in user's profile", async () => {
    const response = await request(fixture.app.getHttpServer())
      .patch("/api/users/me")
      .set("Authorization", bearer())
      .send({ name: " Updated name ", phone: null })
      .expect(200);
    expect(response.body).toMatchObject({
      id: firstId,
      name: "Updated name",
      phone: null,
    });
    expect(fixture.accounts.get(secondId)?.name).toBe("Sara");
  });

  it.each([
    { id: "other-id" },
    { role: "ADMIN" },
    { passwordHash: "injected" },
    { password: "new password" },
    { name: null },
  ])("rejects protected/invalid profile changes: %j", async (input) => {
    await request(fixture.app.getHttpServer())
      .patch("/api/users/me")
      .set("Authorization", bearer())
      .send(input)
      .expect(400);
  });

  it("requires authentication for profile updates", async () => {
    await request(fixture.app.getHttpServer())
      .patch("/api/users/me")
      .send({ name: "No access" })
      .expect(401);
  });

  it("returns conflict when changing to another account's email", async () => {
    await request(fixture.app.getHttpServer())
      .patch("/api/users/me")
      .set("Authorization", bearer())
      .send({ email: "sara@example.com" })
      .expect(409);
  });

  it("does not expose public user lists or arbitrary account reads", async () => {
    await request(fixture.app.getHttpServer()).get("/api/users").expect(404);
    await request(fixture.app.getHttpServer())
      .get(`/api/users/${secondId}`)
      .set("Authorization", bearer())
      .expect(404);
  });

  it("rejects tokens for deleted accounts", async () => {
    const token = await fixture.jwt.signAsync({ sub: String(secondId) });
    fixture.accounts.delete(secondId);
    await request(fixture.app.getHttpServer())
      .get("/api/users/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(401);
  });
});

describe("account endpoint rate limiting", () => {
  let fixture: Awaited<ReturnType<typeof createUsersApiFixture>>;
  beforeAll(async () => {
    fixture = await createUsersApiFixture(true);
  });
  afterAll(async () => {
    await fixture?.app.close();
  });

  it.each(["/api/users", "/api/auth/login"])(
    "limits repeated attempts to %s",
    async (route) => {
      for (let attempt = 0; attempt < 5; attempt++) {
        await request(fixture.app.getHttpServer())
          .post(route)
          .send({})
          .expect(400);
      }
      await request(fixture.app.getHttpServer())
        .post(route)
        .send({})
        .expect(429);
    },
  );

  it("limits repeated authenticated password-change attempts", async () => {
    const user = await fixture.users.create({
      name: "Rate limit",
      email: "rate@example.com",
      password: "my study password",
    });
    const token = fixture.jwt.sign({ sub: String(user.id) });
    for (let attempt = 0; attempt < 5; attempt++) {
      await request(fixture.app.getHttpServer())
        .patch("/api/users/me/password")
        .set("Authorization", `Bearer ${token}`)
        .send({})
        .expect(400);
    }
    await request(fixture.app.getHttpServer())
      .patch("/api/users/me/password")
      .set("Authorization", `Bearer ${token}`)
      .send({})
      .expect(429);
  });
});
