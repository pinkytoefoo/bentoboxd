import "dotenv/config";
import { testDatabaseUrl } from "./test-database.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { applyModeration } from "../lib/moderation/mutations.ts";

test(
  "moderation authorization, atomic audit, report resolution and session revocation",
  { timeout: 60000 },
  async () => {
    const name = `codex_moderation_test_${randomUUID().replaceAll("-", "")}`;
    assert.match(name, /^codex_moderation_test_[a-f0-9]{32}$/);
    const previous = process.env.ADMIN_USER_IDS;
    process.env.ADMIN_USER_IDS = "admin,other-admin";
    const pool = new Pool({
      connectionString: testDatabaseUrl(),
      connectionTimeoutMillis: 15000,
    });
    const client = await pool.connect();
    const database = drizzle(client);
    const isolated = {
      transaction: (work) =>
        database.transaction(async (tx) => {
          await tx.execute(sql.raw(`SET LOCAL search_path TO "${name}"`));
          return work(tx);
        }),
    };
    const query = (text, params = []) =>
      isolated.transaction(() => client.query(text, params));
    let created = false;
    const comment = randomUUID(),
      report = randomUUID();
    try {
      await client.query(`CREATE SCHEMA "${name}"`);
      created = true;
      await query(
        "CREATE TABLE \"user\"(id text PRIMARY KEY); CREATE TABLE manga(id integer PRIMARY KEY); CREATE TABLE session(id text PRIMARY KEY,user_id text REFERENCES \"user\"(id)); INSERT INTO \"user\" VALUES('admin'),('other-admin'),('reader'); INSERT INTO manga VALUES(1); INSERT INTO session VALUES('reader-session','reader')"
      );
      await query(
        await readFile(
          new URL("../scripts/sql/comments.sql", import.meta.url),
          "utf8"
        )
      );
      const migration = await readFile(
        new URL("../scripts/sql/moderation.sql", import.meta.url),
        "utf8"
      );
      await query(migration);
      await query(migration);
      await query(await readFile(new URL("../scripts/sql/comment-flags.sql", import.meta.url), "utf8"));
      await query(
        "INSERT INTO manga_comment(id,manga_id,author_id,body) VALUES($1,1,'reader','Original')",
        [comment]
      );
      await query(
        "INSERT INTO comment_report(id,comment_id,reporter_id,reason,reported_body) VALUES($1,$2,'admin','spam','Original')",
        [report, comment]
      );
      const action = (kind, id, actor = "admin") =>
        applyModeration(
          actor,
          { action: kind, id, reason: "QA reason" },
          isolated
        );
      await assert.rejects(action("hide", comment, "reader"), /Admin access/);
      await assert.rejects(
        action("suspend", "other-admin"),
        /cannot be suspended/
      );
      await assert.rejects(action("suspend", "admin"), /cannot be suspended/);
      await action("suspend", "reader");
      assert.equal(
        (await query("SELECT * FROM session WHERE user_id='reader'")).rowCount,
        0
      );
      assert.equal(
        (await query("SELECT * FROM comment_suspension WHERE user_id='reader'"))
          .rowCount,
        1
      );
      assert.equal((await action("suspend", "reader")).changed, false);
      await action("unsuspend", "reader");
      assert.equal(
        (await query("SELECT * FROM comment_suspension")).rowCount,
        0
      );
      await query(
        "CREATE FUNCTION reject_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'audit unavailable'; END $$; CREATE TRIGGER reject_audit BEFORE INSERT ON moderation_audit FOR EACH ROW EXECUTE FUNCTION reject_audit()"
      );
      await assert.rejects(
        action("hide", comment),
        (error) => error.cause?.message === "audit unavailable"
      );
      assert.equal(
        (await query("SELECT body FROM manga_comment WHERE id=$1", [comment]))
          .rows[0].body,
        "Original"
      );
      assert.equal(
        (await query("SELECT status FROM comment_report WHERE id=$1", [report]))
          .rows[0].status,
        "open"
      );
      await query("DROP TRIGGER reject_audit ON moderation_audit");
      await action("dismiss", report);
      assert.equal(
        (await query("SELECT status FROM comment_report WHERE id=$1", [report]))
          .rows[0].status,
        "dismissed"
      );
      await query("UPDATE comment_report SET status='open' WHERE id=$1", [
        report,
      ]);
      await action("hide", comment);
      assert.equal(
        (await query("SELECT body FROM manga_comment WHERE id=$1", [comment]))
          .rows[0].body,
        ""
      );
      assert.equal(
        (
          await query(
            "SELECT status,reported_body FROM comment_report WHERE id=$1",
            [report]
          )
        ).rows[0].status,
        "resolved"
      );
      assert.equal(
        (
          await query("SELECT reported_body FROM comment_report WHERE id=$1", [
            report,
          ])
        ).rows[0].reported_body,
        "Original"
      );
      assert.equal((await query("SELECT * FROM moderation_audit")).rowCount, 4);
      await query("INSERT INTO comment_suspension(user_id) VALUES('admin')");
      await assert.rejects(action("unsuspend", "reader"), /Admin access/);
      process.env.ADMIN_USER_IDS = "";
      await assert.rejects(action("hide", comment), /Admin access/);
    } finally {
      if (previous === undefined) delete process.env.ADMIN_USER_IDS;
      else process.env.ADMIN_USER_IDS = previous;
      if (created) await client.query(`DROP SCHEMA "${name}" CASCADE`);
      client.release();
      await pool.end();
    }
  }
);
