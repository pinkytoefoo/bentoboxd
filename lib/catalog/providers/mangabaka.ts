import { z } from "zod";
import { PublicationStatus } from "@/types/manga";
import {
  CatalogError,
  type CatalogQuery,
  type CatalogManga,
  type MangaProvider,
} from "../contract";
import { PROVIDERS, type Provider } from "@/drizzle/schema";
import { catalogGenre, catalogStatus } from "../filters";

const nullableText = z.string().nullish();
const nullableCount = z
  .union([
    z.number(),
    z
      .string()
      .regex(/^\d+(?:\.\d+)?$/)
      .transform(Number),
  ])
  .pipe(z.number().nonnegative())
  .nullish();

const tagSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  description: nullableText,
  is_genre: z.boolean().optional(),
  is_spoiler: z.boolean().nullish(),
});

const isKnownProvider = (value: string): value is Provider =>
  (PROVIDERS as readonly string[]).includes(value);

export const seriesSchema = z.object({
  id: z.number().int().positive(),
  state: z.enum(["active", "merged", "deleted"]),
  merged_with: z.number().int().positive().nullish(),
  canonical_url: z.url(),
  title: nullableText,
  titles: z
    .array(
      z.object({
        language: z.string(),
        title: z.string(),
        is_primary: z.boolean().nullish(),
      })
    )
    .nullish(),
  cover: z.object({
    url_template: nullableText,
    raw: z.object({ url: nullableText }).nullish(),
    x350: z.object({ x1: nullableText }).nullish(),
  }),
  description: nullableText,
  authors: z.array(z.string()).nullish(),
  status: z.enum(Object.values(PublicationStatus)),
  content_rating: z.string(),
  type: z.string(),
  rating: z.number().min(0).max(100).nullish(),
  published: z.object({ start_date: nullableText }).nullish(),
  final_volume: nullableCount,
  total_chapters: nullableCount,
  tags_v2: z.array(tagSchema).nullish(),
  source: z
    .record(
      z.string(),
      z.object({ id: z.union([z.string(), z.number()]).nullish() })
    )
    .optional(),
});

type Series = z.infer<typeof seriesSchema>;

function imageUrl(value: string | null | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    // Images must match the explicit Next image allowlist.
    if (
      url.protocol === "https:" &&
      [
        "cdn.mangabaka.org",
        "cdn.mangabaka.dev",
        "images.mangabaka.dev",
      ].includes(url.hostname)
    )
      return url.href;
  } catch {
    /* Missing or malformed artwork uses our local placeholder. */
  }
}

export function normalizeSeries(series: Series): CatalogManga {
  const titles = series.titles ?? [];
  const title =
    titles.find((t) => t.language === "en" && t.is_primary)?.title ??
    titles.find((t) => t.language === "en")?.title ??
    titles.find((t) => t.is_primary)?.title ??
    series.title ??
    titles[0]?.title ??
    "Untitled";
  const cover =
    imageUrl(
      series.cover.url_template
        ?.replace("{width}", "480")
        .replace("{format}", "jpg")
    ) ??
    imageUrl(series.cover.x350?.x1) ??
    imageUrl(series.cover.raw?.url) ??
    "/placeholder-manga.svg";
  const year = Number(series.published?.start_date?.slice(0, 4));
  const tags = series.tags_v2 ?? [];
  return {
    id: `mangabaka-${series.id}`,
    title,
    cover,
    banner: "",
    description: series.description ?? undefined,
    score: series.rating == null ? undefined : series.rating / 10,
    scoreSource: "MangaBaka aggregate",
    year: Number.isInteger(year) && year > 0 ? year : undefined,
    volumes: series.final_volume ?? undefined,
    chapters: series.total_chapters ?? undefined,
    status: series.status,
    alternativeTitles: [
      ...new Set(titles.map((t) => t.title).filter((t) => t !== title)),
    ],
    authors: series.authors?.map((name, id) => ({ id, name })),
    genres: tags
      .filter((t) => t.is_genre && t.is_spoiler === false)
      .map((t) => t.name),
    tags: tags
      .filter((t) => !t.is_genre && t.is_spoiler === false)
      .map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description ?? undefined,
      })),
    sources: [
      { provider: "mangabaka", externalId: String(series.id) },
      ...Object.entries(series.source ?? {}).flatMap(([provider, value]) =>
        value.id != null && isKnownProvider(provider)
          ? [{ provider, externalId: String(value.id) }]
          : []
      ),
    ],
    attribution: { name: "MangaBaka", url: series.canonical_url },
  };
}

const publicSeries = (series: Series) =>
  ["safe", "suggestive"].includes(series.content_rating) &&
  ["manga", "manhwa", "manhua", "oel"].includes(series.type);

async function request(path: string, cacheResponse = true) {
  try {
    const response = await fetch(`https://api.mangabaka.org${path}`, {
      headers: { Accept: "application/json" },
      ...(cacheResponse
        ? { next: { revalidate: 300 } }
        : { cache: "no-store" }),
      signal: AbortSignal.timeout(12_000),
    });
    if (response.status === 404) return null;
    if (!response.ok)
      throw new CatalogError(
        "The manga catalog is temporarily unavailable. Please try again shortly.",
        response.status
      );
    return (await response.json()) as unknown;
  } catch (error) {
    if (error instanceof CatalogError) throw error;
    throw new CatalogError(
      "The manga catalog could not be reached. Please try again shortly."
    );
  }
}

async function getSeries(externalId: string): Promise<CatalogManga | null> {
  if (!/^[1-9]\d*$/.test(externalId) || Number(externalId) > 2147483647)
    return null;
  const visited = new Set<string>();
  while (!visited.has(externalId) && visited.size < 5) {
    visited.add(externalId);
    const raw = await request(`/v1/series/${externalId}`);
    if (!raw) return null;
    const parsed = z.object({ data: seriesSchema }).safeParse(raw);
    if (!parsed.success)
      throw new CatalogError(
        "The manga catalog returned an unexpected response."
      );
    const series = parsed.data.data;
    if (series.state === "deleted") return null;
    if (series.state === "merged" && series.merged_with) {
      externalId = String(series.merged_with);
      continue;
    }
    return publicSeries(series) ? normalizeSeries(series) : null;
  }
  throw new CatalogError("The catalog reference could not be resolved.");
}

function normalizeSearchSeries(series: Series): CatalogManga {
  // Shelves and search need cover, title, genres, source IDs and a short preview.
  // Full descriptions, alternate titles, authors and tags remain on detail lookups.
  const result = normalizeSeries({
    ...series,
    description: series.description?.slice(0, 600),
    authors: undefined,
    tags_v2: series.tags_v2?.filter((tag) => tag.is_genre),
  });
  delete result.alternativeTitles;
  return result;
}

export function mangaBakaSearchParams(input: CatalogQuery) {
  const query = input.query?.trim().slice(0, 200);
  const page = Math.max(1, Math.min(120, Math.floor(input.page ?? 1)));
  const perPage = Math.max(1, Math.min(100, Math.floor(input.perPage ?? 24)));
  const params = new URLSearchParams({
    page: String(page),
    limit: String(perPage),
    sort_by: query
      ? "relevance_desc"
      : input.sort === "trending"
        ? "trending_30d"
        : // Popularity is an ordinal rank: 1 is most popular, not a count.
          "popularity_asc",
  });
  for (const type of ["manga", "manhwa", "manhua", "oel"])
    params.append("type", type);
  for (const rating of ["safe", "suggestive"])
    params.append("content_rating", rating);
  if (query) params.set("q", query);
  const genre = catalogGenre(input.genre);
  const status = catalogStatus(input.status);
  if (genre) params.set("genre", genre);
  if (status) params.set("status", status);
  return params.toString();
}

export async function searchMangaBaka(params: string) {
  const parsed = z
    .object({
      data: z.array(seriesSchema),
      pagination: z.object({ next: z.string().nullable() }),
    })
    .safeParse(await request(`/v1/series/search?${params}`, false));
  if (!parsed.success)
    throw new CatalogError(
      "The manga catalog returned an unexpected response."
    );
  return {
    items: parsed.data.data
      .filter((s) => s.state === "active" && publicSeries(s))
      .map(normalizeSearchSeries),
    page: Number(new URLSearchParams(params).get("page")),
    hasNextPage: parsed.data.pagination.next !== null,
  };
}

export const mangabakaProvider: MangaProvider = {
  name: "mangabaka",
  getById: getSeries,
  search(input) {
    return searchMangaBaka(mangaBakaSearchParams(input));
  },
  async findBySource(source) {
    if (source.provider === "mangabaka") return getSeries(source.externalId);
    const path = {
      anilist: "anilist",
      kitsu: "kitsu",
      my_anime_list: "my-anime-list",
      manga_updates: "manga-updates",
      anime_planet: "anime-planet",
    }[source.provider];
    if (!path || !/^[a-zA-Z0-9-]+$/.test(source.externalId)) return null;
    const raw = await request(
      `/v1/source/${path}/${encodeURIComponent(source.externalId)}?with_series=1&with_internal=0`
    );
    if (!raw) return null;
    const parsed = z
      .object({ data: z.object({ series: z.array(seriesSchema) }) })
      .safeParse(raw);
    if (!parsed.success)
      throw new CatalogError(
        "The manga catalog returned an unexpected response."
      );
    // Ambiguous external mappings need review rather than choosing the wrong work.
    const series = parsed.data.data.series.filter(
      (s) => s.state === "active" && publicSeries(s)
    );
    return series.length === 1 ? normalizeSeries(series[0]) : null;
  },
};
