import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogGenre, catalogStatus } from "../lib/catalog/filters";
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

test("browse filters accept known values and reject malformed URL parameters", () => {
  assert.equal(catalogGenre("sci-fi"), "sci-fi");
  assert.equal(catalogStatus("hiatus"), "hiatus");
  for (const value of [
    "",
    "invalid",
    "toString",
    "__proto__",
    ["action"],
    undefined,
  ]) {
    assert.equal(catalogGenre(value), undefined);
    assert.equal(catalogStatus(value), undefined);
  }
});

test("genre and publication filters are applied upstream on every ranked page and title search", async () => {
  const originalFetch = globalThis.fetch;
  const urls: URL[] = [];
  try {
    globalThis.fetch = async (input) => {
      urls.push(new URL(String(input)));
      return Response.json({
        data: [sample()],
        pagination: { next: "page-2" },
      });
    };
    for (const sort of ["popular", "trending"] as const) {
      for (const page of [1, 2]) {
        const result = await mangabakaProvider.search({
          sort,
          page,
          genre: "action",
          status: "completed",
        });
        assert.equal(result.hasNextPage, true);
        const params = urls.at(-1)!.searchParams;
        assert.equal(params.get("genre"), "action");
        assert.equal(params.get("status"), "completed");
        assert.equal(params.get("page"), String(page));
        assert.equal(
          params.get("sort_by"),
          sort === "popular" ? "popularity_asc" : "trending_30d"
        );
        assert.deepEqual(params.getAll("content_rating"), [
          "safe",
          "suggestive",
        ]);
      }
    }
    await mangabakaProvider.search({
      query: "One Piece",
      genre: "adventure",
      status: "releasing",
    });
    assert.equal(urls.at(-1)!.searchParams.get("genre"), "adventure");
    assert.equal(urls.at(-1)!.searchParams.get("status"), "releasing");
    assert.equal(urls.at(-1)!.searchParams.get("sort_by"), "relevance_desc");
    await mangabakaProvider.search({ sort: "popular" });
    assert.equal(urls.at(-1)!.searchParams.has("genre"), false);
    assert.equal(urls.at(-1)!.searchParams.has("status"), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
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

test("popular discovery requests best rank first, trending stays separate, and title searches use relevance", async () => {
  const originalFetch = globalThis.fetch;
  const urls: URL[] = [];
  try {
    globalThis.fetch = async (input) => {
      urls.push(new URL(String(input)));
      return Response.json({ data: [sample()], pagination: { next: null } });
    };
    await mangabakaProvider.search({ sort: "popular", page: 1, perPage: 7 });
    await mangabakaProvider.search({ sort: "popular", page: 2, perPage: 24 });
    await mangabakaProvider.search({ sort: "trending" });
    await mangabakaProvider.search({
      query: "  One Piece  ",
      sort: "trending",
    });
    await mangabakaProvider.search({ query: "   ", sort: "trending" });
    assert.equal(urls[0].searchParams.get("sort_by"), "popularity_asc");
    assert.equal(urls[1].searchParams.get("sort_by"), "popularity_asc");
    assert.equal(urls[1].searchParams.get("page"), "2");
    assert.equal(urls[2].searchParams.get("sort_by"), "trending_30d");
    assert.equal(urls[3].searchParams.get("sort_by"), "relevance_desc");
    assert.equal(urls[3].searchParams.get("q"), "One Piece");
    assert.equal(urls[4].searchParams.get("sort_by"), "trending_30d");
    assert.equal(urls[4].searchParams.has("q"), false);
    assert.deepEqual(urls[0].searchParams.getAll("type"), [
      "manga",
      "manhwa",
      "manhua",
      "oel",
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("large search responses keep only compact catalog data for caching", async () => {
  const originalFetch = globalThis.fetch;
  try {
    const description = "Synopsis ".repeat(300_000);
    const record = sample({ description });
    globalThis.fetch = async (input, options) => {
      if (String(input).includes("/search?")) {
        assert.equal(options?.cache, "no-store");
        return Response.json({
          data: [record],
          pagination: { next: "page-2" },
        });
      }
      return Response.json({ data: record });
    };
    const page = await mangabakaProvider.search({ page: 1, perPage: 24 });
    assert.equal(page.hasNextPage, true);
    assert.equal(page.items[0].description, description.slice(0, 600));
    assert.deepEqual(page.items[0].genres, ["Action"]);
    assert.equal(page.items[0].sources[1].externalId, "123");
    assert.ok(JSON.stringify(page).length < 2_000);
    assert.equal(
      (await mangabakaProvider.getById("42"))?.description,
      description
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
