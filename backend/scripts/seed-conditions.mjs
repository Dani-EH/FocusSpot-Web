import { randomInt } from "node:crypto";
import pg from "pg";
import { readFileSync } from "node:fs";
import { parse } from "dotenv";

const demoNote = "Demo data: noise, crowding, seats, Wi-Fi and power outlets are randomized examples, not verified venue information.";
const shuffled = (values) => {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};
const local = parse(readFileSync(new URL("../.env", import.meta.url)));
const client = new pg.Client({
  host: local.DB_HOST || "localhost",
  port: Number(local.DB_PORT || 5432),
  user: local.DB_USERNAME || "postgres",
  password: local.DB_PASSWORD,
  database: local.DB_NAME || "focusspot",
  connectionTimeoutMillis: 5000,
});
try {
  await client.connect();
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(58430124)");
  const { rows } = await client.query(
    'SELECT id FROM venues WHERE "isActive" = true ORDER BY id FOR UPDATE',
  );
  // Shuffle balanced sets so the catalogue always exercises every filter value.
  const values = (options) => shuffled(rows.map((_, i) => options[i % options.length]));
  const noise = values(["QUIET", "MODERATE", "LOUD"]);
  const crowding = values(["LOW", "MODERATE", "HIGH"]);
  const seats = values(["AVAILABLE", "LIMITED", "FULL"]);
  const wifi = values([true, true, false]);
  const power = values([true, false]);
  let conditions = 0;
  for (const [i, venue] of rows.entries()) {
    await client.query(
      'UPDATE venues SET "hasWifi" = $2, "hasPowerOutlets" = $3, "updatedAt" = now() WHERE id = $1',
      [venue.id, wifi[i], power[i]],
    );
    const result = await client.query(
      `UPDATE venues SET "noiseLevel" = $2, "crowdingLevel" = $3, availability = $4,
         notes = $5, "confirmedAt" = $6
       WHERE id = $1 AND ("confirmedAt" IS NULL OR (notes = $5 AND "confirmedById" IS NULL))`,
      [venue.id, noise[i], crowding[i], seats[i], demoNote,
        new Date(Date.now() - randomInt(1, 241) * 60_000)],
    );
    conditions += result.rowCount;
  }
  await client.query("COMMIT");
  console.log(`Randomized amenities for ${rows.length} active venues and demo conditions for ${conditions}. Preserved ${rows.length - conditions} existing staff reports and their timestamps.`);
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error(`Demo conditions seed failed (database code: ${error.code ?? "unknown"}).`);
  process.exitCode = 1;
} finally {
  await client.end();
}
