import "dotenv/config";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 15000,
});
let client;
try {
  client = await pool.connect();
  await client.query("BEGIN");
  await client.query("SET LOCAL lock_timeout = '15s'");
  await client.query(
    await readFile(new URL("./sql/ratings.sql", import.meta.url), "utf8")
  );
  await client.query("COMMIT");
  console.log(
    "Ratings migration complete; legacy scores preserved and aggregates rebuilt."
  );
} catch (error) {
  if (client) await client.query("ROLLBACK");
  console.error(
    "Ratings migration failed:",
    error instanceof Error ? error.message : "Unknown error"
  );
  process.exitCode = 1;
} finally {
  client?.release();
  await pool.end();
}
