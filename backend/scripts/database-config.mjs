import { readFileSync } from "node:fs";
import { parse } from "dotenv";

export function databaseConfig(database) {
  const local = parse(readFileSync(new URL("../.env", import.meta.url)));
  return {
    host: local.DB_HOST || "localhost",
    port: Number(local.DB_PORT || 5432),
    user: local.DB_USERNAME || "postgres",
    password: local.DB_PASSWORD,
    database: database ?? local.DB_NAME ?? "focusspot",
    connectionTimeoutMillis: 5000,
  };
}

export function quoteDatabase(name) {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/.test(name))
    throw new Error("Invalid database name");
  return `"${name}"`;
}
