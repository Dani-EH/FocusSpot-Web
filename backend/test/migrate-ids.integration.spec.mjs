import "reflect-metadata";
import pg from "pg";
import { DataSource } from "typeorm";
import { randomUUID } from "node:crypto";
import { ID_COLUMNS, migrateIncrementIds } from "../scripts/increment-id-migration.mjs";
import { ENTITIES, User, Venue, Favorite, StaffAssignment, VenueSuggestion } from "../src/entities/index.ts";

describe.runIf(process.env.RUN_POSTGRES_TESTS === "true")("UUID to increment migration in a disposable database", () => {
  let client;
  const options = {
    type: "postgres", host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
    username: process.env.DB_USERNAME, password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME, entities: ENTITIES,
  };
  const ids = Object.fromEntries(["admin", "staff", "user", "venue", "favorite", "assignment", "suggestion"].map(name => [name, randomUUID()]));
  const confirmedAt = new Date("2026-10-22T10:00:00Z");
  beforeAll(async () => {
    if (!/^focusspot_test_[a-f0-9]{16}$/.test(process.env.DB_NAME ?? "")) throw new Error("Refusing migration tests outside a generated test database");
    client = new pg.Client({ host: options.host, port: options.port, user: options.username, password: options.password, database: options.database });
    await client.connect();
  });
  afterAll(async () => { await client?.end(); });
  async function legacySchema(populated = true) {
    const source = new DataSource(options);
    await source.initialize();
    try {
      await source.dropDatabase();
      await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
      // Reproduce the complete previous schema, including its real FK/check/index definitions.
      for (const entity of source.entityMetadatas) for (const column of entity.columns) {
        if (ID_COLUMNS[entity.tableName]?.[column.databaseName]) column.type = "uuid";
        if (column.isPrimary) column.generationStrategy = "uuid";
      }
      await source.synchronize();
      if (!populated) return;
      for (const name of ["admin", "staff", "user"]) await source.getRepository(User).save({
        id: ids[name], name, email: `${name}@example.com`, passwordHash: "synthetic-hash-preserved", role: name.toUpperCase(),
      });
      await source.getRepository(Venue).save({ id: ids.venue, name: "Migration Cafe", address: "Hamra", city: "Beirut", noiseLevel: "QUIET", crowdingLevel: "LOW", availability: "AVAILABLE", confirmedAt, confirmedById: ids.staff });
      await source.getRepository(Favorite).save({ id: ids.favorite, userId: ids.user, venueId: ids.venue });
      await source.getRepository(StaffAssignment).save({ id: ids.assignment, staffId: ids.staff, venueId: ids.venue, assignedById: ids.admin });
      await source.getRepository(VenueSuggestion).save({ id: ids.suggestion, name: "Approved Cafe", address: "Hamra", city: "Beirut", submittedById: ids.user, reviewedById: ids.admin, reviewedAt: confirmedAt, status: "APPROVED", approvedVenueId: ids.venue });
    } finally { await source.destroy(); }
  }
  it("preserves all rows, relationships, timestamps, constraints and next sequence values", async () => {
    await legacySchema();
    let maps;
    const result = await migrateIncrementIds(client, async mapping => { maps = mapping; });
    expect(result.counts).toEqual({ users: 3, venues: 1, favorites: 1, staff_assignments: 1, venue_suggestions: 1 });
    const venue = (await client.query("SELECT * FROM venues")).rows[0];
    expect(venue).toMatchObject({ id: 1, confirmedAt, confirmedById: maps.users[ids.staff], noiseLevel: "QUIET" });
    expect((await client.query('SELECT * FROM favorites')).rows[0]).toMatchObject({ id: 1, venueId: 1, userId: maps.users[ids.user] });
    expect((await client.query('SELECT * FROM staff_assignments')).rows[0]).toMatchObject({ staffId: maps.users[ids.staff], venueId: 1, assignedById: maps.users[ids.admin] });
    expect((await client.query('SELECT * FROM venue_suggestions')).rows[0]).toMatchObject({ submittedById: maps.users[ids.user], reviewedById: maps.users[ids.admin], reviewedAt: confirmedAt, approvedVenueId: 1 });
    expect((await client.query('INSERT INTO users (name,email,"passwordHash") VALUES ($1,$2,$3) RETURNING id', ["Next", "next@example.com", "hash"])).rows[0].id).toBe(4);
    await expect(client.query('INSERT INTO favorites ("userId","venueId") VALUES (2147483647,1)')).rejects.toMatchObject({ code: "23503" });
    await expect(client.query('INSERT INTO favorites ("userId","venueId") VALUES ($1,1)', [maps.users[ids.user]])).rejects.toMatchObject({ code: "23505" });
    await expect(client.query('DELETE FROM venues WHERE id=1')).rejects.toMatchObject({ code: "23001" });
    await client.query('DELETE FROM users WHERE id=$1', [maps.users[ids.staff]]);
    expect((await client.query('SELECT "confirmedAt","confirmedById" FROM venues')).rows[0]).toEqual({ confirmedAt, confirmedById: null });
    expect((await client.query('SELECT count(*)::int AS n FROM staff_assignments')).rows[0].n).toBe(0);
    expect(await migrateIncrementIds(client)).toEqual({ alreadyMigrated: true });
    const current = new DataSource(options);
    await current.initialize();
    try { expect((await current.driver.createSchemaBuilder().log()).upQueries).toEqual([]); }
    finally { await current.destroy(); }
  });
  it("rolls back every schema and data change if saving the ID map fails", async () => {
    await legacySchema();
    await expect(migrateIncrementIds(client, async () => { throw new Error("simulated disk failure"); })).rejects.toThrow("simulated disk failure");
    expect((await client.query('SELECT id,"confirmedAt","confirmedById" FROM venues')).rows[0]).toEqual({ id: ids.venue, confirmedAt, confirmedById: ids.staff });
    expect((await client.query("SELECT data_type FROM information_schema.columns WHERE table_name='users' AND column_name='id'")).rows[0].data_type).toBe("uuid");
    expect((await client.query("SELECT pg_get_serial_sequence('users','id') AS name")).rows[0].name).toBeNull();
  });
  it("starts at 1 for empty legacy tables", async () => {
    await legacySchema(false);
    await migrateIncrementIds(client);
    for (const table of Object.keys(ID_COLUMNS)) expect((await client.query(`SELECT nextval('${table}_id_seq') AS id`)).rows[0].id).toBe("1");
  });
});
