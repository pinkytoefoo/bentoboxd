import "dotenv/config";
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

test("catalog instances share a budget and legacy IDs resolve only through AniList mappings", async () => {
  const name = `catalog_test_${randomUUID().replaceAll("-", "")}`;
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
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
      insert into manga_source values
        ('mangabaka', '7', 3),
        ('anilist', '42', 3),
        ('mangabaka', '8', 4);
    `);
    const resolvedSources = [];
    const resolveSource = async (source) => {
      resolvedSources.push(source);
      return { id: `${source.provider}-${source.externalId}` };
    };
    assert.deepEqual(
      await resolveMangaPage("mangabaka-7", database, resolveSource),
      { id: "anilist-42" }
    );
    assert.deepEqual(resolvedSources, [
      { provider: "anilist", externalId: "42" },
    ]);
    assert.equal(
      await resolveMangaPage("mangabaka-8", database, resolveSource),
      null
    );
    assert.equal(
      await resolveMangaPage("mangabaka-9", database, resolveSource),
      null
    );
    assert.deepEqual(
      await resolveMangaPage("anilist-42", database, resolveSource),
      { id: "anilist-42" }
    );
    assert.deepEqual(
      await resolveMangaPage("3", database, resolveSource),
      { id: "anilist-42" }
    );

    const outage = new CatalogError("Unavailable", 429);
    await assert.rejects(
      resolveMangaPage("3", database, async ({ provider }) => {
        if (provider === "anilist") throw outage;
        return null;
      }),
      { status: 429 }
    );
  } finally {
    if (created) await pool.query(`drop schema "${name}" cascade`);
    await pool.end();
  }
});
