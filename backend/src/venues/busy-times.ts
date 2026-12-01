export const BUSY_TIMES_TIME_ZONE = "Asia/Beirut";
export const BUSY_TIMES_LOOKBACK_DAYS = 56;
export const BUSY_TIMES_MIN_REPORTS = 3;
export const BUSY_TIMES_DEMO_DATABASE = "focusspot_busy_times_demo";
export const BUSY_TIMES_SIMULATED_NOTE = "Simulated busy-time report";

export interface BusyTimeSlot {
  weekday: number;
  hour: number;
  sampleCount: number;
  crowdedCount: number;
  isDemo: boolean;
}

// Keep the latest report per local date and hour before grouping by weekday.
export const BUSY_TIMES_SQL = `
  WITH reports AS (
    SELECT id, "confirmedAt", "crowdingLevel",
           ("staffId" IS NULL AND notes IS NOT DISTINCT FROM $4) AS is_simulated,
           date_trunc('hour', "confirmedAt" AT TIME ZONE $2) AS local_hour
    FROM venue_condition_observations
    WHERE "venueId" = $1
      AND "confirmedAt" >= now() - $3 * interval '1 day'
      AND "confirmedAt" <= now()
  ), source_choice AS (
    SELECT *, bool_and(is_simulated) OVER () AS use_simulated
    FROM reports
  ), hourly_samples AS (
    SELECT DISTINCT ON (local_hour) local_hour, "crowdingLevel", is_simulated
    FROM source_choice
    WHERE is_simulated = use_simulated
    ORDER BY local_hour, "confirmedAt" DESC, id DESC
  )
  SELECT extract(isodow from local_hour)::int AS weekday,
         extract(hour from local_hour)::int AS hour,
         count(*)::int AS "sampleCount",
         count(*) FILTER (WHERE "crowdingLevel" = 'HIGH')::int AS "crowdedCount",
         bool_and(is_simulated) AS "isDemo"
  FROM hourly_samples
  GROUP BY 1, 2
  ORDER BY 1, 2
`;
