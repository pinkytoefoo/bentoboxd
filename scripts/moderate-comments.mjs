import "dotenv/config";
import { Pool } from "pg";
const [command = "list", id] = process.argv.slice(2);
if (!["list", "hide", "dismiss", "suspend", "unsuspend"].includes(command))
  throw new Error(
    "Use list, hide <comment UUID>, dismiss <report UUID>, suspend <user ID>, or unsuspend <user ID>."
  );
if (command !== "list" && (!id || id.length > 200))
  throw new Error("An ID is required.");
if (["hide", "dismiss"].includes(command) && !/^[0-9a-f-]{36}$/i.test(id))
  throw new Error("Expected a UUID.");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 15000,
});
const client = await pool.connect();
try {
  await client.query("BEGIN");
  if (command === "list")
    console.log(
      JSON.stringify(
        (
          await client.query(
            `SELECT r.id AS report_id,r.comment_id,c.author_id,c.manga_id,r.reason,r.details,r.reported_body,r.created_at FROM comment_report r JOIN manga_comment c ON c.id=r.comment_id WHERE r.status='open' ORDER BY r.created_at LIMIT 30`
          )
        ).rows,
        null,
        2
      )
    );
  if (command === "hide") {
    await client.query(
      "UPDATE manga_comment SET body='',hidden_at=now(),updated_at=now() WHERE id=$1",
      [id]
    );
    await client.query(
      "UPDATE comment_report SET status='resolved' WHERE comment_id=$1 AND status='open'",
      [id]
    );
  }
  if (command === "dismiss")
    await client.query(
      "UPDATE comment_report SET status='dismissed' WHERE id=$1 AND status='open'",
      [id]
    );
  if (command === "suspend")
    await client.query(
      "INSERT INTO comment_suspension(user_id) VALUES($1) ON CONFLICT DO NOTHING",
      [id]
    );
  if (command === "unsuspend")
    await client.query("DELETE FROM comment_suspension WHERE user_id=$1", [id]);
  await client.query("COMMIT");
  if (command !== "list")
    console.log(
      "Moderation action complete. Reload the manga page to see the current state."
    );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
