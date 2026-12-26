import assert from "node:assert/strict";
import { test } from "node:test";
import {
  anilistProvider,
  anilistSearchVariables,
  getAniListManga,
  mediaSchema,
  normalizeMedia,
  searchAniList,
} from "../lib/catalog/providers/anilist";
import {
  CATALOG_REFERENCE_PATTERN,
  parseProviderReference,
} from "../lib/catalog/reference";

test("catalog references preserve provider identity and accept both new and legacy formats", () => {
  assert.deepEqual(parseProviderReference("anilist-42"), {
    provider: "anilist",
    externalId: "42",
  });
  assert.deepEqual(parseProviderReference("mangabaka-42"), {
    provider: "mangabaka",
    externalId: "42",
  });
  assert.equal(CATALOG_REFERENCE_PATTERN.test("anilist-42"), true);
  assert.equal(CATALOG_REFERENCE_PATTERN.test("mangabaka-42"), true);
  assert.equal(parseProviderReference("42"), null);
  assert.equal(CATALOG_REFERENCE_PATTERN.test("../42"), false);
});

const sampleMedia = (overrides = {}) => ({
  id: 42,
  idMal: 123,
  type: "MANGA",
  format: "MANGA",
  isAdult: false,
  title: {
    romaji: "Romaji Title",
    english: "Example",
    native: "例",
    userPreferred: "Romaji Title",
  },
  synonyms: ["Sample", "Example"],
  description: "First line<br><br><i>Note &amp; source</i>",
  coverImage: {
    extraLarge: "https://s4.anilist.co/file/cover-xl.jpg",
    large: "https://s4.anilist.co/file/cover-lg.jpg",
    medium: "https://s4.anilist.co/file/cover-md.jpg",
  },
  bannerImage: "https://s4.anilist.co/file/banner.jpg",
  averageScore: 85,
  volumes: 12,
  chapters: 100,
  status: "FINISHED",
  startDate: { year: 2020 },
  genres: ["Action", "Sci-Fi"],
  tags: [
    {
      id: 1,
      name: "Ninja",
      description: "Hidden villages",
      rank: 90,
      isGeneralSpoiler: false,
      isMediaSpoiler: false,
      isAdult: false,
    },
    {
      id: 2,
      name: "General spoiler",
      isGeneralSpoiler: true,
      isMediaSpoiler: false,
      isAdult: false,
    },
    {
      id: 3,
      name: "Media spoiler",
      isGeneralSpoiler: false,
      isMediaSpoiler: true,
      isAdult: false,
    },
    {
      id: 4,
      name: "Unreviewed spoiler",
      isGeneralSpoiler: null,
      isMediaSpoiler: false,
      isAdult: false,
    },
    {
      id: 5,
      name: "Adult tag",
      isGeneralSpoiler: false,
      isMediaSpoiler: false,
      isAdult: true,
    },
  ],
  staff: {
    edges: [
      {
        role: "Story & Art",
        node: { id: 10, name: { full: "Author One" } },
      },
      {
        role: "Assistant",
        node: { id: 11, name: { full: "Assistant Person" } },
      },
      {
        role: "Story & Art",
        node: { id: 10, name: { full: "Author One" } },
      },
    ],
  },
  siteUrl: "https://anilist.co/manga/42/Example/",
  ...overrides,
});

test("normalizes AniList media to the catalog contract", () => {
  const manga = normalizeMedia(mediaSchema.parse(sampleMedia()));
  assert.equal(manga.id, "anilist-42");
  assert.equal(manga.title, "Example");
  assert.equal(manga.cover, "https://s4.anilist.co/file/cover-xl.jpg");
  assert.equal(manga.banner, "https://s4.anilist.co/file/banner.jpg");
  assert.equal(manga.description, "First line\n\nNote & source");
  assert.equal(manga.score, 8.5);
  assert.equal(manga.scoreSource, "AniList aggregate");
  assert.equal(manga.year, 2020);
  assert.equal(manga.volumes, 12);
  assert.equal(manga.chapters, 100);
  assert.equal(manga.status, "completed");
  assert.deepEqual(manga.alternativeTitles, ["Romaji Title", "例", "Sample"]);
  assert.deepEqual(manga.authors, [{ id: 10, name: "Author One" }]);
  assert.deepEqual(manga.genres, ["Action", "Sci-Fi"]);
  assert.deepEqual(manga.tags, [
    { id: 1, name: "Ninja", description: "Hidden villages", rank: 90 },
  ]);
  assert.deepEqual(manga.sources, [{ provider: "anilist", externalId: "42" }]);
  assert.deepEqual(manga.attribution, {
    name: "AniList",
    url: "https://anilist.co/manga/42/Example/",
  });
});

test("handles missing or unsafe AniList artwork and absent scores", () => {
  const manga = normalizeMedia(
    mediaSchema.parse(
      sampleMedia({
        averageScore: null,
        status: "NOT_YET_RELEASED",
        coverImage: {
          extraLarge: "http://localhost/unsafe.jpg",
          medium: "https://s4.anilist.co/file/cover-md.jpg",
        },
        bannerImage: "https://evil.example/banner.jpg",
        tags: null,
        staff: null,
        siteUrl: null,
      })
    )
  );
  assert.equal(manga.cover, "https://s4.anilist.co/file/cover-md.jpg");
  assert.equal(manga.banner, "");
  assert.equal(manga.score, undefined);
  assert.equal(manga.status, "upcoming");
  assert.deepEqual(manga.tags, []);
  assert.deepEqual(manga.authors, []);
  assert.equal(manga.attribution.url, "https://anilist.co/manga/42");

  const fallback = normalizeMedia(
    mediaSchema.parse(
      sampleMedia({
        coverImage: { extraLarge: null, large: null, medium: null },
      })
    )
  );
  assert.equal(fallback.cover, "/placeholder-manga.svg");
});

test("maps catalog filters, rankings and pagination to AniList search variables", () => {
  assert.deepEqual(
    anilistSearchVariables({
      query: "  Naruto  ",
      sort: "trending",
      genre: "boys_love",
      status: "completed",
      page: 2,
      perPage: 500,
    }),
    {
      page: 2,
      perPage: 50,
      sort: ["SEARCH_MATCH"],
      search: "Naruto",
      tag: "Boys' Love",
      status: "FINISHED",
    }
  );
  assert.deepEqual(anilistSearchVariables({ sort: "popular" }), {
    page: 1,
    perPage: 24,
    sort: ["POPULARITY_DESC"],
  });
  assert.deepEqual(
    anilistSearchVariables({
      query: "   ",
      sort: "trending",
      genre: "action",
      status: "upcoming",
    }),
    {
      page: 1,
      perPage: 24,
      sort: ["TRENDING_DESC"],
      genre: "Action",
      status: "NOT_YET_RELEASED",
    }
  );
  assert.deepEqual(
    anilistSearchVariables({
      genre: "not-a-genre" as never,
      status: "unknown",
    }),
    {
      page: 1,
      perPage: 24,
      sort: ["POPULARITY_DESC"],
    }
  );
});

test("searches AniList, filters ineligible records and returns compact pages", async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = "";
  let capturedBody: { query: string; variables: Record<string, unknown> } = {
    query: "",
    variables: {},
  };
  let capturedCache: RequestCache | undefined;
  try {
    globalThis.fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedCache = init?.cache;
      capturedBody = JSON.parse(String(init?.body));
      return Response.json({
        data: {
          Page: {
            pageInfo: { currentPage: 2, hasNextPage: true },
            media: [
              sampleMedia({ description: "Description ".repeat(100) }),
              sampleMedia({ id: 43, isAdult: true }),
              sampleMedia({ id: 44, format: "NOVEL" }),
              sampleMedia({ id: 45, type: "ANIME" }),
              sampleMedia({ id: 46, genres: ["Hentai"] }),
            ],
          },
        },
      });
    };
    const result = await anilistProvider.search({
      query: "Naruto",
      sort: "trending",
      genre: "boys_love",
      status: "completed",
      page: 2,
      perPage: 100,
    });
    assert.equal(capturedUrl, "https://graphql.anilist.co");
    assert.equal(capturedCache, "no-store");
    assert.match(capturedBody.query, /type: MANGA/);
    assert.match(capturedBody.query, /isAdult: false/);
    assert.match(capturedBody.query, /format_in: \[MANGA, ONE_SHOT\]/);
    assert.deepEqual(capturedBody.variables, {
      page: 2,
      perPage: 50,
      sort: ["SEARCH_MATCH"],
      search: "Naruto",
      tag: "Boys' Love",
      status: "FINISHED",
    });
    assert.equal(result.page, 2);
    assert.equal(result.hasNextPage, true);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].id, "anilist-42");
    assert.equal(result.items[0].description?.length, 600);
    assert.equal(result.items[0].alternativeTitles, undefined);
    assert.equal(result.items[0].authors, undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("fetches AniList media by ID and source while handling outages and not-found responses", async () => {
  const originalFetch = globalThis.fetch;
  const requestedIds: number[] = [];
  try {
    globalThis.fetch = async (_input, init) => {
      const { variables } = JSON.parse(String(init?.body)) as {
        variables: { id: number };
      };
      requestedIds.push(variables.id);
      if (variables.id === 404) return new Response(null, { status: 404 });
      if (variables.id === 429) return new Response(null, { status: 429 });
      if (variables.id === 500)
        return Response.json({
          errors: [{ message: "Unexpected error", status: 500 }],
        });
      if (variables.id === 44)
        return Response.json({
          data: { Media: sampleMedia({ id: 44, format: "NOVEL" }) },
        });
      return Response.json({
        data: { Media: sampleMedia({ id: variables.id }) },
      });
    };

    const manga = await anilistProvider.getById("42");
    assert.equal(manga?.id, "anilist-42");
    assert.equal(manga?.banner, "https://s4.anilist.co/file/banner.jpg");
    assert.equal(await anilistProvider.getById("404"), null);
    assert.equal(await anilistProvider.getById("44"), null);
    assert.equal(
      (
        await anilistProvider.findBySource({
          provider: "anilist",
          externalId: "42",
        })
      )?.id,
      "anilist-42"
    );
    await assert.rejects(
      anilistProvider.getById("429"),
      /temporarily unavailable/
    );
    await assert.rejects(anilistProvider.getById("500"), /unexpected response/);
    const calls = requestedIds.length;
    assert.equal(await anilistProvider.getById("../invalid"), null);
    assert.equal(await anilistProvider.getById("0"), null);
    assert.equal(
      await anilistProvider.findBySource({
        provider: "mangabaka",
        externalId: "42",
      }),
      null
    );
    assert.equal(requestedIds.length, calls);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("reports network failures as catalog availability errors", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => {
      throw new Error("offline");
    };
    await assert.rejects(anilistProvider.getById("42"), /could not be reached/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("search and detail share a request budget and honor Retry-After", async (t) => {
  const pause = t.mock.fn(async () => {});
  let available = true;
  const budget = { reserve: async () => available, pause };
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(null, { status: 429, headers: { "Retry-After": "45" } })
  );

  await assert.rejects(searchAniList(anilistSearchVariables({}), budget), {
    status: 429,
  });
  assert.deepEqual(pause.mock.calls[0].arguments, ["45"]);
  available = false;
  await assert.rejects(getAniListManga("42", budget), { status: 429 });
  assert.equal(fetchMock.mock.callCount(), 1);
});
