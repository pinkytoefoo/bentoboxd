import "dotenv/config";
import { testDatabaseUrl } from "./test-database.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { writeComment } from "../lib/comments/write.ts";
import { applyModeration } from "../lib/moderation/mutations.ts";

test(
  "atomic flags on create/edit, duplicate boundaries, review history and concurrent writes",
  { timeout: 60000 },
  async () => {
    const name = `codex_flag_test_${randomUUID().replaceAll("-", "")}`;
    assert.match(name, /^codex_flag_test_[a-f0-9]{32}$/);
    const previous = process.env.ADMIN_USER_IDS;
    process.env.ADMIN_USER_IDS = "admin";
    const pool = new Pool({
      connectionString: testDatabaseUrl(),
      connectionTimeoutMillis: 15000,
    });
    const d = drizzle(pool);
    const isolated = {
      transaction: (work) =>
        d.transaction(async (tx) => {
          await tx.execute(sql.raw(`SET LOCAL search_path TO "${name}"`));
          return work(tx);
        }),
    };
    const query = (text, params = []) =>
      isolated.transaction(async (tx) => {
        // Keep all test SQL on this transaction's connection, including poolers.
        const statement = sql.empty();
        text
          .split(/\$(\d+)/)
          .forEach((part, index) =>
            statement.append(
              index % 2 ? sql`${params[Number(part) - 1]}` : sql.raw(part)
            )
          );
        return tx.execute(statement);
      });
    const post = (body, extra = {}) =>
      writeComment(
        {
          mode: "post",
          id: randomUUID(),
          authorId: "reader",
          mangaId: 1,
          parentId: null,
          body,
          isSpoiler: false,
          ...extra,
        },
        isolated
      );
    const edit = (id, body, authorId = "reader") =>
      writeComment(
        { mode: "edit", id, body, authorId, isSpoiler: false },
        isolated
      );
    let created = false;
    try {
      await pool.query(`CREATE SCHEMA "${name}"`);
      created = true;
      await query(
        "CREATE TABLE \"user\"(id text PRIMARY KEY); CREATE TABLE manga(id integer PRIMARY KEY); CREATE TABLE session(id text PRIMARY KEY,user_id text); INSERT INTO \"user\" VALUES('admin'),('reader'),('other'); INSERT INTO manga VALUES(1),(2)"
      );
      for (const file of [
        "comments",
        "moderation",
        "comment-flags",
        "comment-flags",
        "reviews",
      ])
        await query(
          await readFile(
            new URL(`../scripts/sql/${file}.sql`, import.meta.url),
            "utf8"
          )
        );
      const first = randomUUID();
      const clean = "The pacing is excellent throughout.";
      assert.equal(await post(clean, { id: first }), true);
      assert.equal(await post(clean, { id: first }), true);
      assert.equal((await query("select * from comment_flag")).rows.length, 0);
      const second = randomUUID();
      await post("THE pacing\n is excellent throughout.", {
        id: second,
        mangaId: 2,
      });
      assert.deepEqual(
        (
          await query("select reasons from comment_flag where comment_id=$1", [
            second,
          ])
        ).rows[0].reasons,
        ["duplicate"]
      );
      await post(clean, { authorId: "other" });
      await post("Agreed!");
      await post("Agreed!");
      assert.equal((await query("select * from comment_flag")).rows.length, 1);
      await query(
        "update manga_comment set updated_at=now()-interval '11 minutes' where id=$1",
        [first]
      );
      // The duplicate window also excludes edits, deleted rows, and self-comparison.
      await query(
        "update manga_comment set body='',deleted_at=now() where id=$1",
        [second]
      );
      await post(clean);
      assert.equal((await query("select * from comment_flag")).rows.length, 1);
      const dirty = "This is a fucking good manga.";
      await edit(first, dirty);
      let flag = (
        await query("select * from comment_flag where comment_id=$1", [first])
      ).rows[0];
      assert.equal(flag.status, "open");
      assert.equal(flag.flagged_body, dirty);
      await applyModeration(
        "admin",
        { action: "dismiss_flag", id: flag.id, reason: "Quotation accepted" },
        isolated
      );
      await edit(first, dirty);
      assert.equal(
        (await query("select status from comment_flag where id=$1", [flag.id]))
          .rows[0].status,
        "dismissed"
      );
      await edit(first, dirty + " Great art.");
      assert.equal(
        (await query("select * from comment_flag where comment_id=$1", [first]))
          .rows.length,
        2
      );
      await edit(first, "A unique and thoughtful final chapter.");
      assert.equal(
        (
          await query(
            "select * from comment_flag where comment_id=$1 and status='open'",
            [first]
          )
        ).rows.length,
        0
      );
      assert.equal(
        (
          await query(
            "select * from comment_flag where comment_id=$1 and status='superseded'",
            [first]
          )
        ).rows.length,
        1
      );
      await edit(first, dirty + " Great art.");
      assert.equal(
        (
          await query(
            "select * from comment_flag where comment_id=$1 and status='open'",
            [first]
          )
        ).rows.length,
        1
      );
      assert.equal(
        await edit(first, "Unauthorized fucking edit", "other"),
        false
      );
      const links = randomUUID();
      await post("https://a.test www.b.test c.test d.test/path", {
        id: links,
        parentId: first,
      });
      assert.deepEqual(
        (
          await query("select reasons from comment_flag where comment_id=$1", [
            links,
          ])
        ).rows[0].reasons,
        ["excessive_links"]
      );
      await applyModeration(
        "admin",
        { action: "hide", id: links, reason: "Link spam" },
        isolated
      );
      assert.equal(
        (
          await query("select status from comment_flag where comment_id=$1", [
            links,
          ])
        ).rows[0].status,
        "resolved"
      );
      const concurrent = [randomUUID(), randomUUID()];
      await Promise.all(
        concurrent.map((id) =>
          post("Concurrent identical text with a unique ending!", { id })
        )
      );
      assert.equal(
        (
          await query(
            "select * from comment_flag where comment_id in ($1,$2)",
            concurrent
          )
        ).rows.length,
        1
      );
      await query(
        "CREATE FUNCTION reject_flag() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'flag unavailable'; END $$; CREATE TRIGGER reject_flag BEFORE INSERT ON comment_flag FOR EACH ROW EXECUTE FUNCTION reject_flag()"
      );
      const rollback = randomUUID();
      await assert.rejects(post("fucking rollback test", { id: rollback }));
      assert.equal(
        (await query("select * from manga_comment where id=$1", [rollback]))
          .rows.length,
        0
      );
      const old = (
        await query("select body from manga_comment where id=$1", [first])
      ).rows[0].body;
      await assert.rejects(edit(first, "A fucking new revision to roll back"));
      assert.equal(
        (await query("select body from manga_comment where id=$1", [first]))
          .rows[0].body,
        old
      );
    } finally {
      if (previous === undefined) delete process.env.ADMIN_USER_IDS;
      else process.env.ADMIN_USER_IDS = previous;
      if (created) await pool.query(`DROP SCHEMA "${name}" CASCADE`);
      await pool.end();
    }
  }
);
