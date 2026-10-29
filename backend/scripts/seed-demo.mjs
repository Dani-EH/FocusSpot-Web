import pg from "pg";
import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import { lebanonVenues } from "./lebanon-venues.mjs";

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
  // Retire only this script's previous fictional data. Keep IDs and references.
  const retired = await client.query(
    `UPDATE venues SET "isActive" = false, "updatedAt" = now()
     WHERE description LIKE 'Demo venue — fictional sample data.%'
       AND address LIKE '%, Demo Lane (fictional address)' AND "isActive" = true`,
  );
  let added = 0;
  for (const venue of lebanonVenues) {
    const result = await client.query(
      `INSERT INTO venues (name, type, description, address, city, "hasWifi", "hasPowerOutlets", "imageUrl")
       SELECT $1::varchar, $2::venues_type_enum, $3::text, $4::varchar, $5::varchar, $6::boolean, $7::boolean, $8::varchar
       WHERE NOT EXISTS (SELECT 1 FROM venues WHERE name = $1::varchar AND city = $5::varchar)`,
      [venue.name, venue.type, venue.description, venue.address, venue.city, venue.hasWifi, venue.hasPowerOutlets, venue.imageUrl],
    );
    added += result.rowCount;
  }
  await client.query("COMMIT");
  console.log(`Added ${added} real Lebanese venues; skipped ${lebanonVenues.length - added} existing entries. Retired ${retired.rowCount} fictional entries. Conditions remain unverified.`);
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("Venue seed failed. Check the database connection and schema.");
  console.error(`Database error code: ${error.code ?? "unknown"}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
