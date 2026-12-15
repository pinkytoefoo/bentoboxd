import "dotenv/config";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";

test(
  "rating integrity, migration reruns, concurrency, rollback, and account deletion",
  { timeout: 120000 },
  async () => {
    assert.ok(
      process.env.DATABASE_URL,
      "DATABASE_URL is required; all fixtures use an isolated temporary schema"
    );
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 8,
      connectionTimeoutMillis: 15000,
    });
    const schema = `codex_rating_test_${randomUUID().replaceAll("-", "")}`;
    assert.match(schema, /^codex_rating_test_[a-f0-9]{32}$/);
    let created = false;
    const withClient = async (work) => {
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
      withClient((client) => client.query(text, values));
    const migration = await readFile(
      new URL("../scripts/sql/ratings.sql", import.meta.url),
      "utf8"
    );
    const migrate = () => withClient((client) => client.query(migration));
    const verify = async () => {
      const { rows } =
        await query(`SELECT s.manga_id, s.rating_sum::integer AS sum, s.rating_count::integer AS count,
      s.buckets::integer[] AS buckets, (SELECT COALESCE(sum(score),0)::integer FROM manga_rating r WHERE r.manga_id = s.manga_id) AS actual_sum,
      (SELECT count(*)::integer FROM manga_rating r WHERE r.manga_id = s.manga_id) AS actual_count,
      ARRAY(SELECT (SELECT count(*)::integer FROM manga_rating r WHERE r.manga_id = s.manga_id AND score = i) FROM generate_series(1,10) i) AS actual_buckets
      FROM manga_rating_stats s`);
      for (const row of rows) {
        assert.equal(row.sum, row.actual_sum);
        assert.equal(row.count, row.actual_count);
        assert.deepEqual(row.buckets, row.actual_buckets);
      }
      const missing = await query(
        "SELECT count(*)::integer AS count FROM manga_rating r LEFT JOIN manga_rating_stats s USING(manga_id) WHERE s.manga_id IS NULL"
      );
      assert.equal(missing.rows[0].count, 0);
    };
    try {
      await pool.query(`CREATE SCHEMA "${schema}"`);
      created = true;
      await query(`CREATE TABLE "user"(id text PRIMARY KEY);
      CREATE TABLE manga(id integer PRIMARY KEY);
      CREATE TABLE manga_entry(user_id text, manga_id integer, rating integer, created_at timestamp DEFAULT now(), updated_at timestamp DEFAULT now());
      INSERT INTO "user" SELECT 'user-' || i FROM generate_series(1,24) i;
      INSERT INTO manga VALUES(1),(2);
      INSERT INTO manga_entry(user_id,manga_id,rating) VALUES('user-1',1,7);`);
      await migrate();
      assert.equal(
        (await query("SELECT score FROM manga_rating")).rows[0].score,
        7
      );
      await verify();
      await query("DELETE FROM manga_rating WHERE user_id='user-1'");
      await migrate();
      assert.equal(
        (await query("SELECT count(*)::integer AS count FROM manga_rating"))
          .rows[0].count,
        0,
        "Migration must not resurrect removed ratings"
      );

      await Promise.all(
        Array.from({ length: 20 }, (_, i) =>
          query(
            "INSERT INTO manga_rating(user_id,manga_id,score) VALUES($1,1,$2)",
            [`user-${i + 1}`, (i % 10) + 1]
          )
        )
      );
      await verify();
      assert.equal(
        (
          await query(
            "SELECT rating_count::integer AS count FROM manga_rating_stats WHERE manga_id=1"
          )
        ).rows[0].count,
        20
      );
      // Concurrent retries/edits of the same vote still count once.
      await Promise.all(
        Array.from({ length: 10 }, (_, i) =>
          query(
            "INSERT INTO manga_rating(user_id,manga_id,score) VALUES('user-1',1,$1) ON CONFLICT(user_id,manga_id) DO UPDATE SET score=excluded.score",
            [i + 1]
          )
        )
      );
      await verify();
      assert.equal(
        (
          await query(
            "SELECT rating_count::integer AS count FROM manga_rating_stats WHERE manga_id=1"
          )
        ).rows[0].count,
        20
      );
      await assert.rejects(
        query(
          "INSERT INTO manga_rating(user_id,manga_id,score) VALUES('user-24',2,0)"
        ),
        /constraint/
      );
      await assert.rejects(
        query(
          "INSERT INTO manga_rating(user_id,manga_id,score) VALUES('user-24',2,11)"
        ),
        /constraint/
      );
      await assert.rejects(
        query("UPDATE manga_rating SET manga_id=2 WHERE user_id='user-1'"),
        /immutable/
      );
      await assert.rejects(
        query(
          "INSERT INTO manga_rating(user_id,manga_id,score) VALUES('user-1',1,5)"
        ),
        /unique/
      );

      await withClient(async (client) => {
        await client.query("SAVEPOINT rating_test");
        await client.query(
          "INSERT INTO manga_rating(user_id,manga_id,score) VALUES('user-24',2,1)"
        );
        await client.query("ROLLBACK TO SAVEPOINT rating_test");
      });
      assert.equal(
        (
          await query(
            "SELECT count(*)::integer AS count FROM manga_rating_stats WHERE manga_id=2"
          )
        ).rows[0].count,
        0
      );
      await query("DELETE FROM manga_entry");
      assert.equal(
        (await query("SELECT count(*)::integer AS count FROM manga_rating"))
          .rows[0].count,
        20,
        "Bookmark deletion must preserve ratings"
      );
      await query("DELETE FROM \"user\" WHERE id='user-1'");
      await verify();
      assert.equal(
        (
          await query(
            "SELECT rating_count::integer AS count FROM manga_rating_stats WHERE manga_id=1"
          )
        ).rows[0].count,
        19
      );
      await query("DELETE FROM manga_rating");
      await verify();
      assert.equal(
        (
          await query(
            "SELECT rating_sum::integer AS sum, rating_count::integer AS count FROM manga_rating_stats WHERE manga_id=1"
          )
        ).rows[0].count,
        0
      );
    } finally {
      // Only this test's generated schema is removed; application tables are untouched.
      if (created) await pool.query(`DROP SCHEMA "${schema}" CASCADE`);
      await pool.end();
    }
  }
);
