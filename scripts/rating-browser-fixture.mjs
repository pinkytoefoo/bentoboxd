import "dotenv/config";
import { randomUUID } from "node:crypto";
import { readFile, writeFile, unlink, readdir } from "node:fs/promises";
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
    for (const readerId of fixture.reviewReaderIds ?? []) {
      if (!readerId.startsWith(`${fixture.id}-review-`)) throw new Error("Not a review fixture reader");
      await client.query("DELETE FROM manga_comment WHERE author_id=$1", [readerId]);
      await client.query('DELETE FROM "user" WHERE id=$1', [readerId]);
    }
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
    if (Array.isArray(fixture.libraryIds) && fixture.libraryIds.length) {
      await client.query("DELETE FROM manga_rating_stats WHERE manga_id=ANY($1::integer[]) AND rating_count=0",[fixture.libraryIds]);
      await client.query(
        "DELETE FROM manga WHERE id=ANY($1::integer[]) AND title LIKE $2",
        [fixture.libraryIds, `QA Library ${fixture.username} %`]
      );
    }
    const outbox = new URL("../.dev-mail/", import.meta.url);
    for (const file of await readdir(outbox).catch(() => [])) {
      if (!/^[a-f0-9-]{36}\.json$/.test(file)) continue;
      const mail = JSON.parse(await readFile(new URL(file, outbox), "utf8"));
      if (mail.to === fixture.email) await unlink(new URL(file, outbox));
    }
    await unlink(fixtureFile);
    console.log("Removed temporary browser-test account and its test data.");
  } else if (process.argv.includes("--review-readers")) {
    const fixture = JSON.parse(await readFile(fixtureFile, "utf8"));
    if (!fixture.id.startsWith("rating-browser-test-") || fixture.reviewReaderIds?.length) throw new Error("Invalid or already seeded fixture");
    fixture.reviewReaderIds = [];
    await client.query("BEGIN");
    for (let i = 0; i < 11; i++) {
      const id = `${fixture.id}-review-${i}`;
      const username = `${fixture.username}_review${i}`;
      await client.query('INSERT INTO "user"(id,name,email,email_verified,username,created_at,updated_at) VALUES($1,$2,$3,true,$2,now(),now())', [id, username, `${username}@example.test`]);
      await client.query("INSERT INTO manga_comment(id,kind,manga_id,author_id,body,created_at,updated_at) SELECT $1,'review',manga_id,$2,$3,now(),now() FROM manga_source WHERE provider='mangabaka' AND external_id='3397'", [randomUUID(), id, `Review manga pagination ${i}`]);
      fixture.reviewReaderIds.push(id);
    }
    await writeFile(fixtureFile, JSON.stringify(fixture));
    await client.query("COMMIT");
    console.log("Seeded eleven disposable manga review readers.");
  } else if (process.argv.includes("--library")) {
    const fixture = JSON.parse(await readFile(fixtureFile, "utf8"));
    if (
      !fixture.id.startsWith("rating-browser-test-") ||
      !fixture.email.endsWith("@example.test")
    )
      throw new Error("Not a browser-test fixture");
    if (fixture.libraryIds?.length)
      throw new Error("Library fixture already seeded");
    await client.query("BEGIN");
    fixture.libraryIds = [];
    for (let i = 1; i <= 52; i++) {
      const item = await client.query(
        "INSERT INTO manga(title,cover) VALUES($1,'/placeholder-manga.svg') RETURNING id",
        [`QA Library ${fixture.username} ${String(i).padStart(2, "0")}`]
      );
      const id = item.rows[0].id;
      fixture.libraryIds.push(id);
      await client.query(
        "INSERT INTO manga_entry(user_id,manga_id,status,updated_at) VALUES($1,$2,$3,'2026-01-01')",
        [
          fixture.id,
          id,
          i <= 49
            ? "planned"
            : i === 50
              ? "reading"
              : i === 51
                ? "completed"
                : "dropped",
        ]
      );
    }
    await client.query(
      "INSERT INTO manga_rating(user_id,manga_id,score) VALUES($1,$2,7)",
      [fixture.id, fixture.libraryIds[0]]
    );
    await client.query(
      "INSERT INTO profile_pin(user_id,manga_id,slot) VALUES($1,$2,0)",
      [fixture.id, fixture.libraryIds[0]]
    );
    await writeFile(fixtureFile, JSON.stringify(fixture));
    await client.query("COMMIT");
    console.log(
      JSON.stringify({
        count: 52,
        lastPlannedId: fixture.libraryIds[0],
        firstId: fixture.libraryIds[51],
      })
    );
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
      'INSERT INTO "user"(id,name,email,email_verified,username,display_username,created_at,updated_at) VALUES($1,$2,$3,$4,$2,$2,now(),now())',
      [
        fixture.id,
        fixture.username,
        fixture.email,
        !process.argv.includes("--unverified"),
      ]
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
