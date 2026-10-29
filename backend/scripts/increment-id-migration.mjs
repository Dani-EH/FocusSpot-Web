import assert from "node:assert/strict";

// Each reference is converted with the same mapping as its target primary key.
export const ID_COLUMNS = {
  users: { id: "users" },
  venues: { id: "venues", confirmedById: "users" },
  favorites: { id: "favorites", userId: "users", venueId: "venues" },
  staff_assignments: { id: "staff_assignments", staffId: "users", venueId: "venues", assignedById: "users" },
  venue_suggestions: { id: "venue_suggestions", submittedById: "users", reviewedById: "users", approvedVenueId: "venues" },
};
const tables = Object.keys(ID_COLUMNS);
const quote = (name) => `"${name.replaceAll('"', '""')}"`;

export async function migrateIncrementIds(client, beforeCommit = async () => {}) {
  await client.query("BEGIN");
  try {
    await client.query("SET LOCAL lock_timeout = '10s'");
    await client.query(`LOCK TABLE ${tables.map(t => `public.${quote(t)}`).join(", ")} IN ACCESS EXCLUSIVE MODE`);
    const columns = await client.query(
      "SELECT table_name, column_name, data_type, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ANY($1)", [tables],
    );
    const idColumns = tables.flatMap(table => Object.keys(ID_COLUMNS[table]).map(column => {
      const found = columns.rows.find(row => row.table_name === table && row.column_name === column);
      if (!found) throw new Error(`Missing column: ${table}.${column}`);
      return found;
    }));
    if (idColumns.every(column => column.data_type === "integer")) {
      for (const table of tables) {
        const serial = await client.query("SELECT pg_get_serial_sequence($1, 'id') AS name", [`public.${table}`]);
        if (!serial.rows[0].name) throw new Error(`Missing ID sequence on ${table}`);
      }
      await client.query("COMMIT");
      return { alreadyMigrated: true };
    }
    if (!idColumns.every(column => column.data_type === "uuid")) throw new Error("Expected the complete legacy UUID schema; refusing a partial migration");
    if (columns.rows.some(column => column.data_type === "uuid" && !ID_COLUMNS[column.table_name][column.column_name])) throw new Error("Unexpected UUID column; review the migration first");

    const foreignKeys = await client.query(`
      SELECT c.conname, n.nspname AS schema, t.relname AS table_name,
        rn.nspname AS referenced_schema, rt.relname AS referenced_table,
        pg_get_constraintdef(c.oid) AS definition
      FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      JOIN pg_class rt ON rt.oid = c.confrelid
      JOIN pg_namespace rn ON rn.oid = rt.relnamespace
      WHERE c.contype = 'f' AND ((n.nspname = 'public' AND t.relname = ANY($1))
        OR (rn.nspname = 'public' AND rt.relname = ANY($1)))`, [tables]);
    if (foreignKeys.rows.some(fk => fk.schema !== "public" || fk.referenced_schema !== "public" || !tables.includes(fk.table_name) || !tables.includes(fk.referenced_table))) throw new Error("External foreign keys found; review the migration first");

    await client.query('CREATE TEMP TABLE focusspot_id_map ("tableName" text, "oldId" uuid, "newId" integer, PRIMARY KEY ("tableName", "oldId"), UNIQUE ("tableName", "newId")) ON COMMIT DROP');
    const before = {};
    const maps = {};
    for (const table of tables) {
      const time = table === "staff_assignments" ? "assignedAt" : "createdAt";
      before[table] = (await client.query(`SELECT * FROM public.${quote(table)} ORDER BY ${quote(time)}, id`)).rows;
      await client.query(`INSERT INTO focusspot_id_map SELECT $1, id, (row_number() OVER (ORDER BY ${quote(time)}, id))::integer FROM public.${quote(table)}`, [table]);
      maps[table] = Object.fromEntries((await client.query('SELECT "oldId", "newId" FROM focusspot_id_map WHERE "tableName" = $1', [table])).rows.map(row => [row.oldId, row.newId]));
    }
    await client.query(`CREATE OR REPLACE FUNCTION pg_temp.focusspot_integer_id(target text, old_id uuid) RETURNS integer
      LANGUAGE plpgsql STRICT AS $$ DECLARE result integer; BEGIN
        SELECT "newId" INTO STRICT result FROM pg_temp.focusspot_id_map WHERE "tableName" = target AND "oldId" = old_id;
        RETURN result; END $$`);

    for (const fk of foreignKeys.rows) await client.query(`ALTER TABLE public.${quote(fk.table_name)} DROP CONSTRAINT ${quote(fk.conname)}`);
    for (const table of tables) {
      await client.query(`ALTER TABLE public.${quote(table)} ALTER COLUMN id DROP DEFAULT`);
      for (const [column, target] of Object.entries(ID_COLUMNS[table])) {
        await client.query(`ALTER TABLE public.${quote(table)} ALTER COLUMN ${quote(column)} TYPE integer USING pg_temp.focusspot_integer_id('${target}', ${quote(column)})`);
      }
      // Match TypeORM's increment strategy and initialize after the largest mapped ID.
      const sequence = `${table}_id_seq`;
      await client.query(`CREATE SEQUENCE public.${quote(sequence)} AS integer OWNED BY public.${quote(table)}.id`);
      await client.query(`ALTER TABLE public.${quote(table)} ALTER COLUMN id SET DEFAULT nextval('public.${sequence}'::regclass)`);
      await client.query(`SELECT setval('public.${sequence}'::regclass, COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM public.${quote(table)}`);
    }
    for (const fk of foreignKeys.rows) await client.query(`ALTER TABLE public.${quote(fk.table_name)} ADD CONSTRAINT ${quote(fk.conname)} ${fk.definition}`);

    for (const table of tables) {
      const expected = before[table].map(row => {
        const next = { ...row };
        for (const [column, target] of Object.entries(ID_COLUMNS[table])) next[column] = row[column] === null ? null : maps[target][row[column]];
        return next;
      }).sort((a,b) => a.id - b.id);
      const actual = (await client.query(`SELECT * FROM public.${quote(table)} ORDER BY id`)).rows;
      // Includes password hashes, confirmation/review times, conditions and every other field.
      try {
        assert.deepStrictEqual(actual, expected);
      } catch {
        // Never include account fields or password hashes in a diagnostic diff.
        throw new Error(`Data preservation failed for ${table}; migration rolled back`);
      }
    }
    // The CLI makes a backup before migration and saves the ID map before commit.
    await beforeCommit(maps);
    await client.query("COMMIT");
    return { alreadyMigrated: false, counts: Object.fromEntries(tables.map(t => [t, before[t].length])) };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
