import pg from "pg";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { databaseConfig, quoteDatabase } from "./database-config.mjs";

const config = databaseConfig("postgres");
// Never reuse the application database. Only this newly created database is removed.
const testDatabase = `focusspot_test_${randomBytes(8).toString("hex")}`;
const maintenance = new pg.Client(config);
let created = false;
try {
  await maintenance.connect();
  await maintenance.query(`CREATE DATABASE ${quoteDatabase(testDatabase)}`);
  created = true;
  const child = spawn(
    process.execPath,
    [
      "node_modules/vitest/vitest.mjs",
      "run",
      "--config",
      "vitest.postgres.config.ts",
    ],
    {
      cwd: new URL("../", import.meta.url),
      stdio: "inherit",
      windowsHide: true,
      env: {
        ...process.env,
        DB_HOST: config.host,
        DB_PORT: String(config.port),
        DB_USERNAME: config.user,
        DB_PASSWORD: config.password,
        DB_NAME: testDatabase,
      },
    },
  );
  process.exitCode = await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => resolve(code ?? 1));
  });
} catch {
  console.error(
    "PostgreSQL integration tests could not start. Check local database credentials and CREATE DATABASE privileges.",
  );
  process.exitCode = 1;
} finally {
  if (created && /^focusspot_test_[a-f0-9]{16}$/.test(testDatabase)) {
    // A database name is generated above, never accepted as user input for deletion.
    try {
      await maintenance.query(
        `DROP DATABASE ${quoteDatabase(testDatabase)} WITH (FORCE)`,
      );
    } catch {
      console.error("Could not remove temporary integration-test database.");
      process.exitCode = 1;
    }
  } else if (created) {
    console.error("Refusing cleanup of an invalid test database name.");
    process.exitCode = 1;
  }
  await maintenance.end();
}
