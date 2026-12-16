import "dotenv/config";
import { randomUUID } from "node:crypto";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { hashPassword } from "better-auth/crypto";
import { Pool } from "pg";

// Temporary browser-test identity only; never reuse a real user's account.
const fixtureFile = new URL(
  process.argv.includes("--secondary")
    ? "../.rating-browser-fixture-secondary.tmp.json"
    : "../.rating-browser-fixture.tmp.json",
  import.meta.url
);
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 15000,
});
const client = await pool.connect();
try {
  if (process.argv.includes("--cleanup")) {
    const fixture = JSON.parse(await readFile(fixtureFile, "utf8"));
    if (
      !fixture.id.startsWith("rating-browser-test-") ||
      !fixture.email.endsWith("@example.test")
    )
      throw new Error("Not a browser-test fixture");
    await client.query("BEGIN");
    const audit = await client.query(
      "select to_regclass('moderation_audit') AS name"
    );
    if (audit.rows[0].name)
      await client.query("DELETE FROM moderation_audit WHERE actor_id=$1", [
        fixture.id,
      ]);
    const comments = await client.query(
      "select to_regclass('manga_comment') AS name"
    );
    if (comments.rows[0].name) {
      await client.query(
        "DELETE FROM manga_comment WHERE author_id=$1 AND parent_id IS NOT NULL",
        [fixture.id]
      );
      await client.query(
        "DELETE FROM manga_comment c WHERE c.author_id=$1 AND NOT EXISTS(SELECT 1 FROM manga_comment child WHERE child.parent_id=c.id)",
        [fixture.id]
      );
      await client.query(
        "UPDATE manga_comment SET body='',deleted_at=now(),updated_at=now() WHERE author_id=$1",
        [fixture.id]
      );
    }
    await client.query(
      'DELETE FROM "user" WHERE id=$1 AND email=$2 AND username=$3',
      [fixture.id, fixture.email, fixture.username]
    );
    await client.query("COMMIT");
    await unlink(fixtureFile);
    console.log("Removed temporary browser-test account and its test data.");
  } else if (process.argv.includes("--moderation")) {
    const primary = JSON.parse(
      await readFile(
        new URL("../.rating-browser-fixture.tmp.json", import.meta.url),
        "utf8"
      )
    );
    const secondary = JSON.parse(
      await readFile(
        new URL(
          "../.rating-browser-fixture-secondary.tmp.json",
          import.meta.url
        ),
        "utf8"
      )
    );
    if (
      ![primary, secondary].every(
        (value) =>
          value.id.startsWith("rating-browser-test-") &&
          value.email.endsWith("@example.test")
      )
    )
      throw new Error("Not browser-test fixtures");
    await client.query("BEGIN");
    for (let i = 1; i <= 21; i++) {
      const id = randomUUID();
      await client.query(
        "INSERT INTO manga_comment(id,manga_id,author_id,body) SELECT $1,manga_id,$2,$3 FROM manga_source WHERE provider='mangabaka' AND external_id='69746'",
        [id, secondary.id, `QA moderation comment ${i}`]
      );
      await client.query(
        "INSERT INTO comment_report(comment_id,reporter_id,reason,details,reported_body) VALUES($1,$2,'spam','Disposable moderation test',$3)",
        [id, primary.id, `QA moderation comment ${i}`]
      );
    }
    await client.query("COMMIT");
    console.log("Seeded 21 disposable moderation reports.");
  } else if (process.argv.includes("--comments")) {
    const fixture = JSON.parse(await readFile(fixtureFile, "utf8"));
    if (
      !fixture.id.startsWith("rating-browser-test-") ||
      !fixture.email.endsWith("@example.test")
    )
      throw new Error("Not a browser-test fixture");
    const roots = Array.from({ length: 12 }, () => randomUUID()).sort();
    await client.query("BEGIN");
    for (const id of roots)
      await client.query(
        "INSERT INTO manga_comment(id,manga_id,author_id,body) SELECT $1,manga_id,$2,$3 FROM manga_source WHERE provider='mangabaka' AND external_id='69746'",
        [id, fixture.id, `QA pagination root ${id}`]
      );
    for (let i = 1; i <= 5; i++)
      await client.query(
        "INSERT INTO manga_comment(id,manga_id,author_id,parent_id,body,created_at) SELECT $1,manga_id,$2,$3,$4,now()+($5 * interval '1 millisecond') FROM manga_source WHERE provider='mangabaka' AND external_id='69746'",
        [randomUUID(), fixture.id, roots.at(-1), `QA pagination reply ${i}`, i]
      );
    await client.query("COMMIT");
    console.log(JSON.stringify({ rootIds: roots, replyRoot: roots.at(-1) }));
  } else {
    const suffix = randomUUID().slice(0, 8);
    const fixture = {
      id: `rating-browser-test-${randomUUID()}`,
      username: `ratingqa_${suffix}`,
      email: `ratingqa_${suffix}@example.test`,
      password: `QaOnly-${randomUUID()}!`,
    };
    const passwordHash = await hashPassword(fixture.password);
    await client.query("BEGIN");
    await client.query(
      'INSERT INTO "user"(id,name,email,email_verified,username,display_username,created_at,updated_at) VALUES($1,$2,$3,true,$2,$2,now(),now())',
      [fixture.id, fixture.username, fixture.email]
    );
    await client.query(
      "INSERT INTO account(id,account_id,provider_id,user_id,password,created_at,updated_at) VALUES($1,$2,'credential',$2,$3,now(),now())",
      [randomUUID(), fixture.id, passwordHash]
    );
    await writeFile(fixtureFile, JSON.stringify(fixture), { flag: "wx" });
    await client.query("COMMIT");
    console.log(
      JSON.stringify({ username: fixture.username, password: fixture.password })
    );
  }
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
