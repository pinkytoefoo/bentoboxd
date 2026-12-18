import "dotenv/config";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 15000,
});
const client = await pool.connect();
try {
  await client.query("BEGIN");
  await client.query(
    await readFile(
      new URL("./sql/account-management.sql", import.meta.url),
      "utf8"
    )
  );
  await client.query("COMMIT");
  console.log("Account management tables and deletion cleanup installed.");
} catch (error) {
  await client.query("ROLLBACK");
  console.error(
    error instanceof Error ? error.message : "Account migration failed"
  );
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
