import "dotenv/config";
import { testDatabaseUrl } from "./test-database.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import {
  pauseAniListRequests,
  reserveAniListRequest,
} from "../lib/catalog/anilist-budget.ts";
import { CatalogError } from "../lib/catalog/contract.ts";
import { resolveMangaPage } from "../lib/catalog/library.ts";

test("catalog instances share a budget and a stored fallback preserves internal links", async () => {
  const name = `catalog_test_${randomUUID().replaceAll("-", "")}`;
  const pool = new Pool({
    connectionString: testDatabaseUrl(),
    connectionTimeoutMillis: 15000,
    options: `-c search_path=${name}`,
  });
  const database = drizzle(pool);
  let created = false;
  try {
    await pool.query(`create schema "${name}"`);
    created = true;
    const migration = await readFile(
      new URL("../scripts/sql/catalog-request-budget.sql", import.meta.url),
      "utf8"
    );
    await pool.query(migration);
    await pool.query(migration);
    const otherInstance = drizzle(pool);
    const attempts = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        reserveAniListRequest(index % 2 === 0 ? database : otherInstance)
      )
    );
    assert.equal(attempts.filter(Boolean).length, 6);
    await pauseAniListRequests("60", database);
    await pauseAniListRequests("5", otherInstance);
    const until = await pool.query(
      "update catalog_request_budget set next_request_at=now() returning retry_after > now() + interval '30 seconds' as still_paused"
    );
    assert.equal(until.rows[0].still_paused, true);
    assert.equal(await reserveAniListRequest(otherInstance), false);
    await pool.query(
      "update catalog_request_budget set retry_after=now() - interval '1 second'"
    );
    assert.equal(await reserveAniListRequest(otherInstance), true);

    await pool.query(`
      create table manga_source(provider text, external_id text, manga_id integer);
      insert into manga_source values ('mangabaka', '7', 3), ('anilist', '42', 3), ('anilist', '43', 3);
    `);
    const primary = { id: "mangabaka-7", title: "Primary" };
    const fallback = { id: "anilist-42", title: "Fallback" };
    const sources = [];
    const lookup = async ({ provider, externalId }) => {
      sources.push(`${provider}-${externalId}`);
      return provider === "mangabaka" ? primary : fallback;
    };
    assert.equal(await resolveMangaPage("3", database, lookup), primary);
    assert.deepEqual(sources, ["mangabaka-7"]);
    assert.equal(await resolveMangaPage("4", database, lookup), null);
    assert.deepEqual(
      sources,
      ["mangabaka-7"],
      "no provider call for an unmapped ID"
    );

    for (const outage of [null, new CatalogError("Unavailable", 429)]) {
      sources.length = 0;
      const primaryUnavailable = async (source) => {
        const item = await lookup(source);
        if (source.provider === "anilist") return item;
        if (outage) throw outage;
        return null;
      };
      assert.equal(
        await resolveMangaPage("3", database, primaryUnavailable),
        fallback
      );
      assert.deepEqual(sources, ["mangabaka-7", "anilist-42"]);
    }

    const outage = new CatalogError("Unavailable", 429);
    const primaryOffline = async ({ provider }) => {
      if (provider === "mangabaka") throw outage;
      return null;
    };
    await assert.rejects(
      resolveMangaPage("3", database, primaryOffline),
      (error) => error === outage
    );
    const misses = [];
    assert.equal(
      await resolveMangaPage("3", database, async ({ externalId }) => {
        misses.push(externalId);
        return null;
      }),
      null
    );
    assert.deepEqual(misses, ["7", "42"], "provider calls stay bounded");
  } finally {
    if (created) await pool.query(`drop schema "${name}" cascade`);
    await pool.end();
  }
});
