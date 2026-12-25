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
import { getReviews } from "../lib/reviews/queries.ts";
import { applyModeration } from "../lib/moderation/mutations.ts";

test(
  "review uniqueness, ownership, spoilers, pagination, reporting, moderation and account cleanup",
  { timeout: 60000 },
  async () => {
    const name = `codex_reviews_${randomUUID().replaceAll("-", "")}`;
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
      execute: (statement) =>
        isolated.transaction((tx) => tx.execute(statement)),
    };
    const query = (statement) => isolated.execute(sql.raw(statement));
    const previous = process.env.ADMIN_USER_IDS;
    process.env.ADMIN_USER_IDS = "admin";
    const post = (authorId, extra = {}) =>
      writeComment(
        {
          mode: "post",
          id: randomUUID(),
          mangaId: 1,
          parentId: null,
          kind: "review",
          authorId,
          body: "A thoughtful and carefully paced story.",
          isSpoiler: false,
          ...extra,
        },
        isolated
      );
    try {
      await pool.query(`CREATE SCHEMA "${name}"`);
      await query(
        `CREATE TABLE "user"(id text PRIMARY KEY,name text,username text); CREATE TABLE user_profile(user_id text PRIMARY KEY,display_name text); CREATE TABLE manga(id integer PRIMARY KEY,title text); CREATE TABLE manga_rating(user_id text,manga_id integer,score integer); CREATE TABLE session(id text,user_id text); CREATE TABLE verification(value text); INSERT INTO "user" VALUES('admin','Admin','admin'),('reader','Reader','reader'),('other','Other','other'); INSERT INTO manga VALUES(1,'Example'),(2,'Other manga'); INSERT INTO manga_rating VALUES('reader',1,7);`
      );
      for (const file of [
        "comments",
        "moderation",
        "comment-flags",
        "account-management",
        "reviews",
        "reviews",
      ])
        await query(
          await readFile(
            new URL(`../scripts/sql/${file}.sql`, import.meta.url),
            "utf8"
          )
        );
      const id = randomUUID();
      assert.equal(await post("reader", { id, isSpoiler: true }), true);
      assert.equal(await post("reader", { id, isSpoiler: true }), true); // retry
      assert.equal(await post("reader"), false); // different ID, same manga
      const race = await Promise.all([post("other"), post("other")]);
      assert.deepEqual(race.sort(), [false, true]);
      const page = await getReviews(
        { mangaId: 1 },
        "reader",
        null,
        false,
        isolated
      );
      assert.equal(page.items.length, 2);
      const own = page.items.find((item) => item.id === id);
      assert.equal(own.body, null);
      assert.equal(own.own, true);
      assert.equal(own.score, 7);
      await query("DELETE FROM manga_rating WHERE user_id='reader'");
      assert.equal(
        (await getReviews({ authorId: "reader" }, null, null, false, isolated))
          .items[0].score,
        null
      );
      await query("INSERT INTO manga_rating VALUES('reader',1,7)");
      assert.equal("moderationFingerprint" in own, false);
      assert.equal(
        await writeComment(
          {
            mode: "edit",
            id,
            authorId: "other",
            body: "Hijack",
            isSpoiler: false,
          },
          isolated
        ),
        false
      );
      assert.equal(
        await writeComment(
          {
            mode: "edit",
            id,
            authorId: "reader",
            body: "Edited review",
            isSpoiler: false,
          },
          isolated
        ),
        true
      );
      assert.equal(
        (await getReviews({ authorId: "reader" }, null, null, false, isolated))
          .items[0].body,
        "Edited review"
      );
      await assert.rejects(
        post("admin", { kind: "comment", parentId: id }),
        (error) => /Replies require/.test(error.cause?.message ?? error.message)
      );
      await assert.rejects(
        query(`UPDATE manga_comment SET kind='comment' WHERE id='${id}'`),
        (error) =>
          /identity is immutable/.test(error.cause?.message ?? error.message)
      );
      await query(
        `INSERT INTO comment_report(comment_id,reporter_id,reason,reported_body) SELECT id,'other','other',body FROM manga_comment WHERE id='${id}' ON CONFLICT DO NOTHING`
      );
      await writeComment(
        {
          mode: "edit",
          id,
          authorId: "reader",
          body: "shit https://a.test https://b.test https://c.test https://d.test",
          isSpoiler: true,
        },
        isolated
      );
      assert.equal(
        (
          await query(
            `SELECT reported_body FROM comment_report WHERE comment_id='${id}'`
          )
        ).rows[0].reported_body,
        "Edited review"
      );
      assert.ok(
        (await query(`SELECT 1 FROM comment_flag WHERE comment_id='${id}'`))
          .rows.length
      );
      await applyModeration(
        "admin",
        { action: "hide", id, reason: "Test moderation" },
        isolated
      );
      assert.equal(
        (await getReviews({ authorId: "reader" }, null, null, false, isolated))
          .items.length,
        0
      );
      assert.equal(
        (
          await query(
            `SELECT status FROM comment_report WHERE comment_id='${id}'`
          )
        ).rows[0].status,
        "resolved"
      );
      assert.equal(
        (await query(`SELECT score FROM manga_rating WHERE user_id='reader'`))
          .rows[0].score,
        7
      );
      assert.equal(await post("reader"), true); // replacing removed content creates a new review
      await query(
        `UPDATE manga_comment SET body='',deleted_at=now() WHERE author_id='reader' AND hidden_at IS NULL`
      );
      assert.equal(await post("reader", { mangaId: 2 }), true);
      for (let i = 0; i < 12; i++) {
        await query(`INSERT INTO "user" VALUES('page${i}','Page','page${i}')`);
        await post(`page${i}`);
      }
      // Equal timestamps still paginate by UUID without losing or duplicating rows.
      await query(
        "UPDATE manga_comment SET created_at='2026-01-01',updated_at='2026-01-01'"
      );
      const first = await getReviews(
        { mangaId: 1 },
        null,
        null,
        false,
        isolated
      );
      const second = await getReviews(
        { mangaId: 1 },
        null,
        first.next,
        false,
        isolated
      );
      assert.equal(first.items.length, 10);
      assert.equal(second.items.length, 3);
      assert.equal(
        new Set([...first.items, ...second.items].map((x) => x.id)).size,
        13
      );
      await query(`DELETE FROM "user" WHERE id='reader'`);
      assert.equal(
        (await getReviews({ authorId: "reader" }, null, null, false, isolated))
          .items.length,
        0
      );
      assert.equal(
        (
          await query(
            "SELECT count(*)::int AS n FROM manga_comment WHERE author_id IS NULL AND body<>''"
          )
        ).rows[0].n,
        0
      );
    } finally {
      await pool.query(`DROP SCHEMA IF EXISTS "${name}" CASCADE`);
      await pool.end();
      if (previous === undefined) delete process.env.ADMIN_USER_IDS;
      else process.env.ADMIN_USER_IDS = previous;
    }
  }
);
