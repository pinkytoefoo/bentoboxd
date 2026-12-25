import "dotenv/config";
import { testDatabaseUrl } from "./test-database.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { getLibrary } from "../lib/library/queries.ts";
import { mutateLibrary } from "../lib/library/mutations.ts";

test(
  "library privacy, status counts, tied pagination, ownership and last-page removal",
  { timeout: 60000 },
  async () => {
    const name = `codex_library_test_${randomUUID().replaceAll("-", "")}`;
    assert.match(name, /^codex_library_test_[a-f0-9]{32}$/);
    const pool = new Pool({
      connectionString: testDatabaseUrl(),
      connectionTimeoutMillis: 15000,
    });
    const database = drizzle(pool);
    const isolated = {
      transaction: (work, options) =>
        database.transaction(async (tx) => {
          await tx.execute(sql.raw(`SET LOCAL search_path TO "${name}"`));
          return work(tx);
        }, options),
    };
    const query = (text, params = []) =>
      isolated.transaction((tx) => {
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
    let created = false;
    try {
      await pool.query(`CREATE SCHEMA "${name}"`);
      created = true;
      await query(
        "CREATE TABLE \"user\"(id text PRIMARY KEY); CREATE TABLE manga(id integer PRIMARY KEY,title text NOT NULL,cover text NOT NULL); CREATE TABLE manga_entry(user_id text REFERENCES \"user\"(id) ON DELETE CASCADE,manga_id integer REFERENCES manga(id),status text NOT NULL,created_at timestamp DEFAULT now(),updated_at timestamp DEFAULT now(),PRIMARY KEY(user_id,manga_id)); CREATE TABLE manga_rating(user_id text,manga_id integer,score integer); CREATE TABLE profile_pin(user_id text,manga_id integer); INSERT INTO \"user\" VALUES('one'),('two'); INSERT INTO manga SELECT i,'Manga '||i,'/placeholder-manga.svg' FROM generate_series(1,52)i; INSERT INTO manga_entry(user_id,manga_id,status,updated_at) SELECT 'one',i,case when i<=49 then 'planned' when i=50 then 'reading' when i=51 then 'completed' else 'dropped' end,'2026-01-01' FROM generate_series(1,52)i; INSERT INTO manga_entry(user_id,manga_id,status) VALUES('two',1,'reading'); INSERT INTO manga_rating VALUES('one',1,7); INSERT INTO profile_pin VALUES('one',1)"
      );
      const migration = await readFile(
        new URL("../scripts/sql/library.sql", import.meta.url),
        "utf8"
      );
      await query(migration);
      await query(migration);
      const first = await getLibrary("one", "all", 1, isolated),
        second = await getLibrary("one", "all", 2, isolated),
        third = await getLibrary("one", "all", 3, isolated);
      assert.deepEqual(first.counts, {
        all: 52,
        reading: 1,
        completed: 1,
        planned: 49,
        dropped: 1,
      });
      const ids = [...first.items, ...second.items, ...third.items].map(
        (item) => item.id
      );
      assert.equal(new Set(ids).size, 52);
      assert.deepEqual(
        ids,
        Array.from({ length: 52 }, (_, i) => 52 - i)
      );
      assert.equal((await getLibrary("two", "all", 1, isolated)).count, 1);
      assert.equal(
        (await getLibrary("one", "planned", 3, isolated)).items[0].id,
        1
      );
      assert.equal((await getLibrary("one", "all", 999999, isolated)).page, 3);
      assert.ok(
        (
          await mutateLibrary(
            "two",
            { mangaId: 2, status: "completed" },
            isolated
          )
        ).error
      );
      await mutateLibrary("two", { mangaId: 2, status: null }, isolated);
      assert.equal(
        (
          await query(
            "select status from manga_entry where user_id='one' and manga_id=2"
          )
        ).rows[0].status,
        "planned"
      );
      await mutateLibrary(
        "one",
        { mangaId: 1, status: null, userId: "two" },
        isolated
      );
      const clamped = await getLibrary("one", "planned", 3, isolated);
      assert.equal(clamped.page, 2);
      assert.equal(clamped.count, 48);
      assert.equal(clamped.items.length, 24);
      assert.equal(
        (
          await query(
            "select * from manga_rating where user_id='one' and manga_id=1"
          )
        ).rows.length,
        1
      );
      assert.equal(
        (
          await query(
            "select * from profile_pin where user_id='one' and manga_id=1"
          )
        ).rows.length,
        1
      );
      assert.equal(
        (
          await query(
            "select * from manga_entry where user_id='two' and manga_id=1"
          )
        ).rows.length,
        1
      );
      await mutateLibrary("one", { mangaId: 2, status: "reading" }, isolated);
      assert.deepEqual(
        (await getLibrary("one", "reading", 1, isolated)).items.map(
          (item) => item.id
        ),
        [2, 50]
      );
      const stamp = (
        await query(
          "select updated_at from manga_entry where user_id='one' and manga_id=2"
        )
      ).rows[0].updated_at;
      await mutateLibrary("one", { mangaId: 2, status: "reading" }, isolated);
      assert.equal(
        String(
          (
            await query(
              "select updated_at from manga_entry where user_id='one' and manga_id=2"
            )
          ).rows[0].updated_at
        ),
        String(stamp)
      );
      await query(
        "update library_write_limit set requests=60 where user_id='one'"
      );
      assert.ok(
        (
          await mutateLibrary(
            "one",
            { mangaId: 2, status: "dropped" },
            isolated
          )
        ).error
      );
      assert.equal(
        (
          await query(
            "select status from manga_entry where user_id='one' and manga_id=2"
          )
        ).rows[0].status,
        "reading"
      );
      await query(
        "update library_write_limit set window_start=now()-interval '2 minutes' where user_id='one'"
      );
      assert.deepEqual(
        await mutateLibrary("one", { mangaId: 2, status: "dropped" }, isolated),
        { ok: true }
      );
      assert.deepEqual(
        (await getLibrary("one", "dropped", 1, isolated)).items.map(({ id }) => id),
        [2, 52]
      );
      await query("delete from manga_entry where user_id='two'");
      const empty = await getLibrary("two", "all", 90, isolated);
      assert.equal(empty.page, 1);
      assert.equal(empty.count, 0);
      assert.equal(empty.items.length, 0);
    } finally {
      if (created) await pool.query(`DROP SCHEMA "${name}" CASCADE`);
      await pool.end();
    }
  }
);
