import "dotenv/config";
import { testDatabaseUrl } from "./test-database.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
test(
  "reply boundaries, ownership predicates, tombstones, report snapshots and cascades",
  { timeout: 60000 },
  async () => {
    const schema = `codex_comment_test_${randomUUID().replaceAll("-", "")}`;
    assert.match(schema, /^codex_comment_test_[a-f0-9]{32}$/);
    const pool = new Pool({
      connectionString: testDatabaseUrl(),
      connectionTimeoutMillis: 15000,
    });
    let created = false;
    const transaction = async (work) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(`SET LOCAL search_path TO "${schema}"`);
        const result = await work(client);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    };
    const query = (text, values) =>
      transaction((client) => client.query(text, values));
    const root = randomUUID(),
      reply = randomUUID(),
      other = randomUUID();
    try {
      await pool.query(`CREATE SCHEMA "${schema}"`);
      created = true;
      await query(
        "CREATE TABLE \"user\"(id text PRIMARY KEY); CREATE TABLE manga(id integer PRIMARY KEY); INSERT INTO \"user\" VALUES('owner'),('reader'); INSERT INTO manga VALUES(1),(2);"
      );
      const migration = await readFile(
        new URL("../scripts/sql/comments.sql", import.meta.url),
        "utf8"
      );
      await query(migration);
      await query(migration);
      await query(
        "INSERT INTO manga_comment(id,manga_id,author_id,body,is_spoiler) VALUES($1,1,'owner','Original spoiler',true)",
        [root]
      );
      await query(
        "INSERT INTO manga_comment(id,manga_id,author_id,parent_id,body) VALUES($1,1,'reader',$2,'Reply')",
        [reply, root]
      );
      await assert.rejects(
        query(
          "INSERT INTO manga_comment(id,manga_id,author_id,parent_id,body) VALUES($1,2,'reader',$2,'Wrong manga')",
          [randomUUID(), root]
        ),
        /same manga/
      );
      await assert.rejects(
        query(
          "INSERT INTO manga_comment(id,manga_id,author_id,parent_id,body) VALUES($1,1,'reader',$2,'Nested')",
          [randomUUID(), reply]
        ),
        /top-level/
      );
      assert.equal(
        (
          await query(
            "UPDATE manga_comment SET body='Not mine' WHERE id=$1 AND author_id='reader' RETURNING id",
            [root]
          )
        ).rowCount,
        0
      );
      await query(
        "INSERT INTO comment_report(comment_id,reporter_id,reason,reported_body) SELECT id,'reader','spoilers',body FROM manga_comment WHERE id=$1 ON CONFLICT DO NOTHING",
        [root]
      );
      await query(
        "INSERT INTO comment_report(comment_id,reporter_id,reason,reported_body) VALUES($1,'reader','spam','duplicate') ON CONFLICT DO NOTHING",
        [root]
      );
      assert.equal(
        (await query("SELECT count(*)::integer AS count FROM comment_report"))
          .rows[0].count,
        1
      );
      await query(
        "UPDATE manga_comment SET body='Edited spoiler',updated_at=now() WHERE id=$1",
        [root]
      );
      assert.equal(
        (await query("SELECT reported_body FROM comment_report")).rows[0]
          .reported_body,
        "Original spoiler"
      );
      const concealed = await query(
        "SELECT CASE WHEN c.is_spoiler OR coalesce(p.is_spoiler,false) THEN NULL ELSE c.body END AS body FROM manga_comment c LEFT JOIN manga_comment p ON p.id=c.parent_id ORDER BY c.created_at"
      );
      assert.ok(concealed.rows.every((row) => row.body === null));
      await query(
        "UPDATE manga_comment SET body='',deleted_at=now(),updated_at=now() WHERE id=$1 AND author_id='owner'",
        [root]
      );
      assert.equal(
        (await query("SELECT body FROM manga_comment WHERE id=$1", [root]))
          .rows[0].body,
        ""
      );
      assert.equal(
        (await query("SELECT body FROM manga_comment WHERE id=$1", [reply]))
          .rows[0].body,
        "Reply"
      );
      await assert.rejects(
        query(
          "INSERT INTO manga_comment(id,manga_id,author_id,parent_id,body) VALUES($1,1,'reader',$2,'Too late')",
          [randomUUID(), root]
        ),
        /active top-level/
      );
      await assert.rejects(
        query("UPDATE manga_comment SET manga_id=2 WHERE id=$1", [root]),
        /immutable/
      );
      await assert.rejects(
        query(
          "INSERT INTO manga_comment(id,manga_id,author_id,body) VALUES($1,1,'reader',' ')",
          [randomUUID()]
        ),
        /constraint/
      );
      await assert.rejects(
        transaction(async (client) => {
          await client.query(
            "INSERT INTO manga_comment(id,manga_id,author_id,body) VALUES($1,1,'reader','Rollback')",
            [other]
          );
          throw new Error("rollback");
        }),
        /rollback/
      );
      assert.equal(
        (await query("SELECT id FROM manga_comment WHERE id=$1", [other]))
          .rowCount,
        0
      );
      await query("DELETE FROM \"user\" WHERE id='owner'");
      assert.equal(
        (await query("SELECT author_id FROM manga_comment WHERE id=$1", [root]))
          .rows[0].author_id,
        null
      );
      assert.equal(
        (await query("SELECT id FROM manga_comment WHERE id=$1", [reply]))
          .rowCount,
        1
      );
    } finally {
      if (created) await pool.query(`DROP SCHEMA "${schema}" CASCADE`);
      await pool.end();
    }
  }
);
