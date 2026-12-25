import "dotenv/config";
import { testDatabaseUrl } from "./test-database.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";

test(
  "profile constraints, pin order, rollback, migration reruns and account cascades",
  { timeout: 60000 },
  async () => {
    const schema = `codex_profile_test_${randomUUID().replaceAll("-", "")}`;
    assert.match(schema, /^codex_profile_test_[a-f0-9]{32}$/);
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
    const query = (sql, params) =>
      transaction((client) => client.query(sql, params));
    const migration = await readFile(
      new URL("../scripts/sql/profiles.sql", import.meta.url),
      "utf8"
    );
    try {
      await pool.query(`CREATE SCHEMA "${schema}"`);
      created = true;
      await query(`CREATE TABLE "user"(id text PRIMARY KEY); CREATE TABLE manga(id integer PRIMARY KEY);
      CREATE TABLE manga_entry(user_id text,manga_id integer,is_favorite boolean,updated_at timestamp DEFAULT now());
      INSERT INTO "user" VALUES('one'),('two'); INSERT INTO manga VALUES(1),(2),(3),(4),(5);
      INSERT INTO manga_entry(user_id,manga_id,is_favorite) VALUES('one',1,true);`);
      await query(migration);
      assert.equal(
        (await query("SELECT count(*)::integer AS count FROM profile_pin"))
          .rows[0].count,
        1
      );
      await query("DELETE FROM profile_pin");
      await query(migration);
      assert.equal(
        (await query("SELECT count(*)::integer AS count FROM profile_pin"))
          .rows[0].count,
        0
      );
      await query(
        "INSERT INTO user_profile(user_id,display_name,bio) VALUES('one','Reader','Hello'),('two','Other','Private settings')"
      );
      await query(
        "INSERT INTO profile_pin(user_id,slot,manga_id) VALUES('one',0,2),('one',1,1)"
      );
      assert.deepEqual(
        (
          await query(
            "SELECT manga_id FROM profile_pin WHERE user_id='one' ORDER BY slot"
          )
        ).rows.map((row) => row.manga_id),
        [2, 1]
      );
      await assert.rejects(
        query(
          "INSERT INTO profile_pin(user_id,slot,manga_id) VALUES('one',4,3)"
        ),
        /constraint/
      );
      await assert.rejects(
        query(
          "INSERT INTO profile_pin(user_id,slot,manga_id) VALUES('one',2,2)"
        ),
        /unique/
      );
      await assert.rejects(
        query(
          "UPDATE user_profile SET bio=repeat('x',501) WHERE user_id='one'"
        ),
        /constraint/
      );
      await assert.rejects(
        transaction(async (client) => {
          await client.query(
            "UPDATE user_profile SET display_name='Should roll back' WHERE user_id='one'"
          );
          await client.query("DELETE FROM profile_pin WHERE user_id='one'");
          await client.query(
            "INSERT INTO profile_pin(user_id,slot,manga_id) VALUES('one',0,9999)"
          );
        }),
        /foreign key/
      );
      assert.equal(
        (
          await query(
            "SELECT display_name FROM user_profile WHERE user_id='one'"
          )
        ).rows[0].display_name,
        "Reader"
      );
      assert.equal(
        (
          await query(
            "SELECT count(*)::integer AS count FROM profile_pin WHERE user_id='one'"
          )
        ).rows[0].count,
        2
      );
      await query("DELETE FROM manga_entry");
      assert.equal(
        (await query("SELECT count(*)::integer AS count FROM profile_pin"))
          .rows[0].count,
        2
      );
      await query("DELETE FROM \"user\" WHERE id='one'");
      assert.equal(
        (await query("SELECT count(*)::integer AS count FROM profile_pin"))
          .rows[0].count,
        0
      );
      assert.equal(
        (await query("SELECT display_name FROM user_profile")).rows[0]
          .display_name,
        "Other"
      );
    } finally {
      if (created) await pool.query(`DROP SCHEMA "${schema}" CASCADE`);
      await pool.end();
    }
  }
);
