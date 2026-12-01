import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import pg from "pg";
import { DataSource, IsNull } from "typeorm";
import migrationSource from "../dist/migration-data-source.js";
import { Venue, VenueConditionObservation } from "../dist/entities/index.js";
import {
  BUSY_TIMES_DEMO_DATABASE,
  BUSY_TIMES_LOOKBACK_DAYS,
  BUSY_TIMES_SIMULATED_NOTE,
  BUSY_TIMES_TIME_ZONE,
} from "../dist/venues/busy-times.js";

const demoVenues = [
  {
    name: "Cedar Study Café (Demo)",
    type: "CAFE",
    address: "Hamra",
    hasWifi: true,
  },
  {
    name: "Harbor Reading Room (Demo)",
    type: "LIBRARY",
    address: "Downtown Beirut",
    hasPowerOutlets: true,
  },
  {
    name: "Olive Coworking (Demo)",
    type: "COWORKING",
    address: "Mar Mikhael",
    hasWifi: true,
    hasPowerOutlets: true,
  },
];
const local = process.argv.includes("--local-catalogue");

async function selectVenues(venues, history) {
  if (local) {
    // Prefer one eligible venue per type, then fill remaining places by ID.
    const candidates = await venues
      .createQueryBuilder("venue")
      .where('venue."isActive" = true')
      .andWhere(
        (query) => {
          const recentReal = query
            .subQuery()
            .select("1")
            .from(VenueConditionObservation, "report")
            .where('report."venueId" = venue.id')
            .andWhere(
              "report.\"confirmedAt\" BETWEEN now() - :days * interval '1 day' AND now()",
            )
            .andWhere(
              '(report."staffId" IS NOT NULL OR report.notes IS DISTINCT FROM :marker)',
            );
          return `NOT EXISTS ${recentReal.getQuery()}`;
        },
        { days: BUSY_TIMES_LOOKBACK_DAYS, marker: BUSY_TIMES_SIMULATED_NOTE },
      )
      .orderBy("venue.id", "ASC")
      .getMany();
    const alreadySeeded = await history.find({
      where: { staffId: IsNull(), notes: BUSY_TIMES_SIMULATED_NOTE },
      select: { venueId: true },
    });
    const seededIds = new Set(alreadySeeded.map((row) => row.venueId));
    const existing = candidates
      .filter((venue) => seededIds.has(venue.id))
      .slice(0, 3);
    const types = new Set(existing.map((venue) => venue.type));
    const newTypes = candidates.filter((venue) => {
      if (seededIds.has(venue.id) || types.has(venue.type)) return false;
      types.add(venue.type);
      return true;
    });
    return [...new Set([...existing, ...newTypes, ...candidates])].slice(0, 3);
  }

  const targets = [];
  for (const details of demoVenues) {
    const venue = await venues.findOneBy({
      name: details.name,
      city: "Beirut",
    });
    targets.push(
      venue ??
        (await venues.save(venues.create({ ...details, city: "Beirut" }))),
    );
  }
  return targets;
}

async function ensureDatabase() {
  const { host, port, username, password } = migrationSource.options;
  const client = new pg.Client({
    host,
    port,
    user: username,
    password,
    database: "postgres",
    connectionTimeoutMillis: 5000,
  });
  try {
    await client.connect();
    const existing = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [BUSY_TIMES_DEMO_DATABASE],
    );
    if (!existing.rowCount)
      await client.query(`CREATE DATABASE "${BUSY_TIMES_DEMO_DATABASE}"`);
  } finally {
    await client.end();
  }
}

async function seed() {
  if (local) {
    const { host, database } = migrationSource.options;
    if (
      !["localhost", "127.0.0.1", "::1"].includes(host) ||
      database !== "focusspot" ||
      process.env.NODE_ENV === "production"
    ) {
      throw new Error(
        "Local catalogue seeding requires the development focusspot database on localhost.",
      );
    }
  } else {
    await ensureDatabase();
  }
  const database = local
    ? migrationSource.options.database
    : BUSY_TIMES_DEMO_DATABASE;
  const source = new DataSource({ ...migrationSource.options, database });
  await source.initialize();
  try {
    if (!local) {
      const runner = source.createQueryRunner();
      try {
        if (!(await runner.hasTable("venues"))) await source.synchronize();
      } finally {
        await runner.release();
      }
    }
    const { inserted, targets } = await source.transaction(async (manager) => {
      let inserted = 0;
      await manager.query("SELECT pg_advisory_xact_lock(748210, 2)");
      const venues = manager.getRepository(Venue);
      const history = manager.getRepository(VenueConditionObservation);
      const times = await manager.query(
        `
        SELECT weekday, hour, week,
          (date_trunc('week', now() AT TIME ZONE $1)
            - week * interval '1 week' + (weekday - 1) * interval '1 day'
            + hour * interval '1 hour' + interval '15 minutes') AT TIME ZONE $1 AS "confirmedAt"
        FROM generate_series(1, 6) AS weeks(week)
        CROSS JOIN generate_series(1, 7) AS weekdays(weekday)
        CROSS JOIN generate_series(10, 18, 2) AS hours(hour)
        WHERE (hour <> 18 OR week <= 2)
      `,
        [BUSY_TIMES_TIME_ZONE],
      );

      const targets = await selectVenues(venues, history);
      for (const venue of targets) {
        const existing = await history.find({
          where: {
            venueId: venue.id,
            staffId: IsNull(),
            notes: BUSY_TIMES_SIMULATED_NOTE,
          },
          select: { confirmedAt: true },
        });
        const seen = new Set(
          existing.map((item) => item.confirmedAt.getTime()),
        );
        const reports = times
          .filter((time) => !seen.has(time.confirmedAt.getTime()))
          .map((time) => {
            const peak = venue.type === "LIBRARY" ? 14 : 16;
            const busyWeeks =
              time.hour === peak
                ? time.weekday >= 5
                  ? 5
                  : 4
                : time.hour <= 10
                  ? 0
                  : 2;
            const crowded = time.week <= busyWeeks;
            return {
              venueId: venue.id,
              confirmedAt: time.confirmedAt,
              crowdingLevel: crowded
                ? "HIGH"
                : time.week % 2
                  ? "LOW"
                  : "MODERATE",
              noiseLevel: crowded ? "MODERATE" : "QUIET",
              availability: crowded ? "LIMITED" : "AVAILABLE",
              notes: BUSY_TIMES_SIMULATED_NOTE,
            };
          });
        if (reports.length) await history.insert(reports);
        inserted += reports.length;
      }
      return { inserted, targets };
    });
    console.log(`Added ${inserted} simulated reports in ${database}.`);
    console.log(
      `Venues: ${targets.map((venue) => venue.name).join(", ") || "none eligible"}`,
    );
  } finally {
    await source.destroy();
  }
}

if (local && process.argv.includes("--serve")) {
  throw new Error(
    "Start the regular API separately when seeding the local catalogue.",
  );
}
await seed();
if (process.argv.includes("--serve")) {
  process.env.DB_NAME = BUSY_TIMES_DEMO_DATABASE;
  process.env.DB_ENABLED = "true";
  process.env.DB_SYNCHRONIZE = "false";
  process.env.FRONTEND_ORIGIN = "http://localhost:5177";
  const { AppModule } = await import("../dist/app.module.js");
  const { configureApp } = await import("../dist/app.setup.js");
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  app.enableShutdownHooks();
  await app.listen(3001, "localhost");
  console.log("Demo API listening at http://localhost:3001/api");
}
