import pg from "pg";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { databaseConfig } from "./database-config.mjs";
import { migrateIncrementIds } from "./increment-id-migration.mjs";

const config = databaseConfig();
if (["postgres", "template0", "template1"].includes(config.database)) throw new Error("Choose a dedicated application database");
const folder = new URL(`../../.local-backups/ids-${new Date().toISOString().replaceAll(/[:.]/g, "-")}/`, import.meta.url);
const client = new pg.Client(config);
try {
  await client.connect();
  const legacy = await client.query("SELECT data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'id'");
  if (legacy.rows[0]?.data_type !== 'integer') {
    await mkdir(folder, { recursive: true });
    const executable = process.env.PG_DUMP_PATH || "pg_dump";
    await new Promise((resolve, reject) => {
      const child = spawn(executable, ["--host", config.host, "--port", String(config.port), "--username", config.user, "--dbname", config.database, "--format=custom", "--no-password", "--file", fileURLToPath(new URL("database.dump", folder))], {
        windowsHide: true, stdio: "ignore", env: { ...process.env, PGPASSWORD: config.password, PGCONNECT_TIMEOUT: "5", PGOPTIONS: "-c lock_timeout=5000" },
      });
      child.once("error", reject);
      child.once("exit", code => code === 0 ? resolve() : reject(new Error("Backup failed; migration was not applied. Set PG_DUMP_PATH to a compatible pg_dump executable.")));
    });
  }
  const result = await migrateIncrementIds(client, async maps => {
    await writeFile(new URL("id-map.json", folder), JSON.stringify(maps, null, 2), { flag: "wx" });
  });
  console.log(result.alreadyMigrated ? "Already using incrementing integer IDs." : `Converted IDs and verified all saved data: ${JSON.stringify(result.counts)}. Backup and ID map: ${fileURLToPath(folder)}. Sign in again after restarting the API.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Migration failed; transaction rolled back.");
  process.exitCode = 1;
} finally {
  await client.end();
}
