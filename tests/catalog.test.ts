import assert from "node:assert/strict";
import { test } from "node:test";
import {
  mangabakaProvider,
  normalizeSeries,
  seriesSchema,
} from "../lib/catalog/providers/mangabaka";

const sample = (overrides = {}) => ({
  id: 42,
  state: "active",
  canonical_url: "https://mangabaka.org/manga/42/example",
  title: "deprecated title",
  titles: [{ language: "en", title: "Example", is_primary: true }],
  cover: { url_template: null, raw: { url: null } },
  status: "releasing",
  type: "manga",
  content_rating: "safe",
  rating: 0,
  final_volume: "12.5",
  total_chapters: "100",
  published: null,
  source: { anilist: { id: 123 } },
  tags_v2: [
    { id: 1, name: "Action", is_genre: true, is_spoiler: false },
    { id: 2, name: "Secret ending", is_spoiler: true },
    { id: 3, name: "Unreviewed spoiler status", is_spoiler: null },
  ],
  ...overrides,
});

test("normalizes IDs, numeric strings, zero scores, missing art and spoilers", () => {
  const manga = normalizeSeries(seriesSchema.parse(sample()));
  assert.equal(manga.id, "mangabaka-42");
  assert.equal(manga.title, "Example");
  assert.equal(manga.score, 0);
  assert.equal(manga.chapters, 100);
  assert.equal(manga.volumes, 12.5);
  assert.equal(manga.cover, "/placeholder-manga.svg");
  assert.equal(manga.year, undefined);
  assert.deepEqual(manga.genres, ["Action"]);
  assert.deepEqual(manga.tags, []);
  assert.deepEqual(manga.sources[1], {
    provider: "anilist",
    externalId: "123",
  });
  assert.equal(
    normalizeSeries(seriesSchema.parse(sample({ rating: null }))).score,
    undefined
  );
});

test("rejects unsafe covers and converts templated images and 100-point scores", () => {
  const manga = normalizeSeries(
    seriesSchema.parse(
      sample({
        rating: 85,
        cover: {
          url_template:
            "https://cdn.mangabaka.org/plain/w{width}/example.{format}",
        },
      })
    )
  );
  assert.equal(manga.cover, "https://cdn.mangabaka.org/plain/w480/example.jpg");
  assert.equal(manga.score, 8.5);
  assert.equal(
    normalizeSeries(
      seriesSchema.parse(
        sample({ cover: { raw: { url: "http://localhost/secret" } } })
      )
    ).cover,
    "/placeholder-manga.svg"
  );
});

test("provider filters catalog results, follows merges, and distinguishes 404 from outages", async () => {
  const originalFetch = globalThis.fetch;
  const urls: URL[] = [];
  try {
    globalThis.fetch = async (input) => {
      const url = new URL(String(input));
      urls.push(url);
      if (url.pathname.endsWith("/search"))
        return Response.json({
          data: [sample(), sample({ id: 43, content_rating: "pornographic" })],
          pagination: { next: null },
        });
      if (url.pathname.endsWith("/41"))
        return Response.json({
          data: sample({ id: 41, state: "merged", merged_with: 42 }),
        });
      if (url.pathname.endsWith("/404"))
        return new Response(null, { status: 404 });
      if (url.pathname.endsWith("/429"))
        return new Response(null, { status: 429 });
      return Response.json({ data: sample() });
    };
    const results = await mangabakaProvider.search({
      query: "Example",
      perPage: 500,
    });
    assert.equal(results.items.length, 1);
    assert.equal(results.hasNextPage, false);
    assert.equal(urls[0].searchParams.get("limit"), "100");
    assert.deepEqual(urls[0].searchParams.getAll("content_rating"), [
      "safe",
      "suggestive",
    ]);
    assert.equal((await mangabakaProvider.getById("41"))?.id, "mangabaka-42");
    assert.equal(await mangabakaProvider.getById("404"), null);
    await assert.rejects(
      mangabakaProvider.getById("429"),
      /temporarily unavailable/
    );
    const before = urls.length;
    assert.equal(await mangabakaProvider.getById("../invalid"), null);
    assert.equal(urls.length, before);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
