import "reflect-metadata";
import pg from "pg";
import { DataSource } from "typeorm";
import { ENTITIES } from "../dist/entities/index.js";
import { databaseConfig, quoteDatabase } from "./database-config.mjs";

const config = databaseConfig();
if (["postgres", "template0", "template1"].includes(config.database)) {
  throw new Error("Choose a dedicated application database in DB_NAME");
}
const maintenance = new pg.Client({ ...config, database: "postgres" });
let source;
try {
  await maintenance.connect();
  const existing = await maintenance.query(
    "SELECT 1 FROM pg_database WHERE datname = $1",
    [config.database],
  );
  if (!existing.rowCount)
    await maintenance.query(
      `CREATE DATABASE ${quoteDatabase(config.database)}`,
    );
  source = new DataSource({
    type: "postgres",
    host: config.host,
    port: config.port,
    username: config.user,
    password: config.password,
    database: config.database,
    entities: ENTITIES,
    synchronize: false,
    logging: false,
  });
  await source.initialize();
  const tables = await source.query(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
  );
  if (tables.length) {
    // Schema changes on an existing database must be reviewed explicitly.
    throw new Error("Database is not empty; automatic setup was refused");
  }
  await source.synchronize();
  console.log(
    "Created the five FocusSpot tables. Automatic schema synchronization remains off.",
  );
} catch (error) {
  console.error(
    error instanceof Error &&
      error.message === "Database is not empty; automatic setup was refused"
      ? error.message
      : "Database setup failed. Check local connection settings, database privileges and entity schema.",
  );
  process.exitCode = 1;
} finally {
  if (source?.isInitialized) await source.destroy();
  await maintenance.end();
}
