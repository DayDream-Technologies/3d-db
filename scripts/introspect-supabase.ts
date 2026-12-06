/**
 * Run the same introspection as scripts/introspect-pg.sql using node-pg.
 * Set DATABASE_URL to your Supabase (or any Postgres) connection string.
 *
 *   npx tsx scripts/introspect-supabase.ts > public/samples/live.json
 *
 * @see public/docs/IMPORT_SUPABASE.md
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Client } = pg;
const __dirname = dirname(fileURLToPath(import.meta.url));
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL to a Postgres connection string (e.g. Supabase pooler).");
  process.exit(1);
}

const sql = readFileSync(join(__dirname, "introspect-pg.sql"), "utf8");

async function main() {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    const { rows } = await client.query<{ out_json: string }>(sql);
    const line = rows[0]?.out_json;
    if (line == null) {
      throw new Error("No row returned from introspection query");
    }
    process.stdout.write(line.trim() + "\n");
  } finally {
    await client.end();
  }
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
