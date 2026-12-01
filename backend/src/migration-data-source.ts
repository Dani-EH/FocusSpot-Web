import "reflect-metadata";
import { DataSource } from "typeorm";
import { ENTITIES } from "./entities/index.ts";
import { AddVenueConditionObservations1795910400000 } from "./migrations/1795910400000-add-venue-condition-observations.ts";
import { AddConditionNoiseSample1795910500000 } from "./migrations/1795910500000-add-condition-noise-sample.ts";
import { AddGoogleAccounts1796083200000 } from "./migrations/1796083200000-add-google-accounts.ts";

export default new DataSource({
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  username: process.env.DB_USERNAME || "postgres",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "focusspot",
  entities: ENTITIES,
  migrations: [
    AddVenueConditionObservations1795910400000,
    AddConditionNoiseSample1795910500000,
    AddGoogleAccounts1796083200000,
  ],
  synchronize: false,
});
