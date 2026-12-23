import { z } from "zod";
import { PublicationStatus } from "@/types/manga";
import {
  CatalogError,
  type CatalogManga,
  type CatalogQuery,
  type CatalogSource,
  type MangaProvider,
} from "../contract";
import { catalogGenre, catalogStatus, type CatalogGenre } from "../filters";

const ANILIST_URL = "https://graphql.anilist.co";
const nullableText = z.string().nullish();

const tagSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  description: nullableText,
  rank: z.number().nullish(),
  isGeneralSpoiler: z.boolean().nullish(),
  isMediaSpoiler: z.boolean().nullish(),
  isAdult: z.boolean().nullish(),
});

const staffEdgeSchema = z.object({
  role: nullableText,
  node: z
    .object({
      id: z.number().int().positive(),
      name: z.object({ full: nullableText }).nullish(),
    })
    .nullish(),
});

export const mediaSchema = z.object({
  id: z.number().int().positive(),
  idMal: z.number().int().positive().nullish(),
  type: nullableText,
  format: nullableText,
  isAdult: z.boolean().nullish(),
  title: z
    .object({
      romaji: nullableText,
      english: nullableText,
      native: nullableText,
      userPreferred: nullableText,
    })
    .nullish(),
  synonyms: z.array(z.string()).nullish(),
  description: nullableText,
  coverImage: z
    .object({
      extraLarge: nullableText,
      large: nullableText,
      medium: nullableText,
    })
    .nullish(),
  bannerImage: nullableText,
  averageScore: z.number().min(0).max(100).nullish(),
  volumes: z.number().int().nonnegative().nullish(),
  chapters: z.number().int().nonnegative().nullish(),
  status: nullableText,
  startDate: z.object({ year: z.number().int().nullish() }).nullish(),
  genres: z.array(z.string()).nullish(),
  tags: z.array(tagSchema).nullish(),
  staff: z.object({ edges: z.array(staffEdgeSchema).nullish() }).nullish(),
  siteUrl: z.url().nullish(),
});

type Media = z.infer<typeof mediaSchema>;

const ANILIST_STATUS_TO_PUBLICATION: Record<string, PublicationStatus> = {
  FINISHED: "completed",
  RELEASING: "releasing",
  HIATUS: "hiatus",
  CANCELLED: "cancelled",
  NOT_YET_RELEASED: "upcoming",
};

const PUBLICATION_TO_ANILIST_STATUS: Record<string, string> = {
  completed: "FINISHED",
  releasing: "RELEASING",
  hiatus: "HIATUS",
  cancelled: "CANCELLED",
  upcoming: "NOT_YET_RELEASED",
};

const ANILIST_GENRE_FILTERS: Record<
  CatalogGenre,
  { genre?: string; tag?: string }
> = {
  action: { genre: "Action" },
  adventure: { genre: "Adventure" },
  avant_garde: { tag: "Avant Garde" },
  boys_love: { tag: "Boys' Love" },
  comedy: { genre: "Comedy" },
  drama: { genre: "Drama" },
  fantasy: { genre: "Fantasy" },
  gender_bender: { tag: "Gender Bending" },
  girls_love: { tag: "Yuri" },
  gourmet: { tag: "Food" },
  historical: { tag: "Historical" },
  horror: { genre: "Horror" },
  mahou_shoujo: { genre: "Mahou Shoujo" },
  martial_arts: { tag: "Martial Arts" },
  mecha: { genre: "Mecha" },
  music: { genre: "Music" },
  mystery: { genre: "Mystery" },
  psychological: { genre: "Psychological" },
  romance: { genre: "Romance" },
  school_life: { tag: "School" },
  "sci-fi": { genre: "Sci-Fi" },
  slice_of_life: { genre: "Slice of Life" },
  sports: { genre: "Sports" },
  supernatural: { genre: "Supernatural" },
  suspense: { genre: "Thriller" },
  thriller: { genre: "Thriller" },
  tragedy: { tag: "Tragedy" },
};

const SEARCH_FIELDS = `
  id
  idMal
  type
  format
  isAdult
  title {
    romaji
    english
    native
    userPreferred
  }
  synonyms
  description
  coverImage {
    extraLarge
    large
    medium
  }
  averageScore
  volumes
  chapters
  status
  startDate {
    year
  }
  genres
  siteUrl
`;

const SEARCH_QUERY = `
  query (
    $page: Int!
    $perPage: Int!
    $search: String
    $sort: [MediaSort]
    $genre: String
    $tag: String
    $status: MediaStatus
  ) {
    Page(page: $page, perPage: $perPage) {
      pageInfo {
        currentPage
        hasNextPage
      }
      media(
        type: MANGA
        format_in: [MANGA, ONE_SHOT]
        isAdult: false
        search: $search
        sort: $sort
        genre: $genre
        tag: $tag
        status: $status
      ) {
        ${SEARCH_FIELDS}
      }
    }
  }
`;

const DETAIL_QUERY = `
  query ($id: Int!) {
    Media(id: $id, type: MANGA) {
      ${SEARCH_FIELDS}
      bannerImage
      tags {
        id
        name
        description
        rank
        isGeneralSpoiler
        isMediaSpoiler
        isAdult
      }
      staff(perPage: 25) {
        edges {
          role
          node {
            id
            name {
              full
            }
          }
        }
      }
    }
  }
`;

const searchResponseSchema = z.object({
  data: z.object({
    Page: z.object({
      pageInfo: z
        .object({
          currentPage: z.number().int().positive().nullish(),
          hasNextPage: z.boolean().nullish(),
        })
        .nullish(),
      media: z.array(mediaSchema).nullish(),
    }),
  }),
});

const detailResponseSchema = z.object({
  data: z
    .object({
      Media: mediaSchema.nullish(),
    })
    .nullish(),
});

function imageUrl(value: string | null | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    // Images must match the explicit Next image allowlist.
    if (url.protocol === "https:" && url.hostname === "s4.anilist.co")
      return url.href;
  } catch {
    /* Missing or malformed artwork uses our local placeholder. */
  }
}

function decodeEntities(value: string) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([0-9a-f]+);/gi, (match, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    })
    .replace(/&#(\d+);/g, (match, decimal: string) => {
      const code = Number(decimal);
      return Number.isSafeInteger(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    });
}

function plainDescription(value: string | null | undefined) {
  if (!value) return undefined;
  const text = decodeEntities(
    value
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(?:p|div)>/gi, "\n\n")
      .replace(/<li\b[^>]*>/gi, "\n• ")
      .replace(/<[^>]*>/g, "")
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text || undefined;
}

function isPublicMedia(media: Media) {
  return (
    media.type === "MANGA" &&
    (media.format === "MANGA" || media.format === "ONE_SHOT") &&
    media.isAdult !== true &&
    !(media.genres ?? []).some((genre) => genre.toLowerCase() === "hentai")
  );
}

export function normalizeMedia(media: Media): CatalogManga {
  const titles = media.title ?? {};
  const title =
    titles.english ??
    titles.romaji ??
    titles.userPreferred ??
    titles.native ??
    "Untitled";
  const cover =
    imageUrl(media.coverImage?.extraLarge) ??
    imageUrl(media.coverImage?.large) ??
    imageUrl(media.coverImage?.medium) ??
    "/placeholder-manga.svg";
  const year = media.startDate?.year;
  const authorIds = new Set<number>();
  const authors = (media.staff?.edges ?? []).flatMap(({ role, node }) => {
    const name = node?.name?.full?.trim();
    if (!node || !name || authorIds.has(node.id)) return [];
    if (/(?:assistant|translat|letterer|editor|production)/i.test(role ?? ""))
      return [];
    authorIds.add(node.id);
    return [{ id: node.id, name }];
  });
  const alternativeTitles = [
    ...new Set(
      [
        titles.romaji,
        titles.english,
        titles.native,
        titles.userPreferred,
        ...(media.synonyms ?? []),
      ].flatMap((value) => {
        const trimmed = value?.trim();
        return trimmed && trimmed !== title ? [trimmed] : [];
      })
    ),
  ];
  const tags = (media.tags ?? [])
    .filter(
      (tag) =>
        tag.isGeneralSpoiler === false &&
        tag.isMediaSpoiler === false &&
        tag.isAdult !== true
    )
    .map((tag) => ({
      id: tag.id,
      name: tag.name,
      description: tag.description ?? undefined,
      rank: tag.rank ?? undefined,
    }));
  const status = media.status
    ? (ANILIST_STATUS_TO_PUBLICATION[media.status] ?? "unknown")
    : undefined;
  return {
    id: `anilist-${media.id}`,
    title,
    cover,
    banner: imageUrl(media.bannerImage) ?? "",
    description: plainDescription(media.description),
    score: media.averageScore == null ? undefined : media.averageScore / 10,
    scoreSource: "AniList aggregate",
    year: year && Number.isInteger(year) && year > 0 ? year : undefined,
    volumes: media.volumes ?? undefined,
    chapters: media.chapters ?? undefined,
    status,
    alternativeTitles,
    authors,
    genres: (media.genres ?? []).filter(Boolean),
    tags,
    sources: [{ provider: "anilist", externalId: String(media.id) }],
    attribution: {
      name: "AniList",
      url: media.siteUrl ?? `https://anilist.co/manga/${media.id}`,
    },
  };
}

function normalizeSearchMedia(media: Media): CatalogManga {
  const result = normalizeMedia(media);
  if (result.description) result.description = result.description.slice(0, 600);
  delete result.alternativeTitles;
  delete result.authors;
  delete result.tags;
  return result;
}

type RequestBudget = {
  reserve: () => Promise<boolean>;
  pause: (retryAfter: string | null) => Promise<void>;
};

async function request(
  query: string,
  variables: Record<string, unknown>,
  budget?: RequestBudget
) {
  try {
    if (budget && !(await budget.reserve()))
      throw new CatalogError(
        "The manga catalog is temporarily unavailable. Please try again shortly.",
        429
      );
    const response = await fetch(ANILIST_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (response.status === 404) return null;
    if (response.status === 429 && budget)
      await budget.pause(response.headers.get("Retry-After"));
    if (!response.ok)
      throw new CatalogError(
        "The manga catalog is temporarily unavailable. Please try again shortly.",
        response.status
      );
    const payload = (await response.json()) as unknown;
    const errors = z
      .object({
        errors: z
          .array(
            z.object({
              message: nullableText,
              status: z.number().int().nullish(),
            })
          )
          .optional(),
      })
      .safeParse(payload);
    if (errors.success && errors.data.errors?.length) {
      if (budget && errors.data.errors.some((error) => error.status === 429))
        await budget.pause(response.headers.get("Retry-After"));
      if (errors.data.errors.some((error) => error.status === 404)) return null;
      throw new CatalogError(
        "The manga catalog returned an unexpected response."
      );
    }
    return payload;
  } catch (error) {
    if (error instanceof CatalogError) throw error;
    throw new CatalogError(
      "The manga catalog could not be reached. Please try again shortly."
    );
  }
}

export function anilistSearchVariables(input: CatalogQuery) {
  const query = input.query?.trim().slice(0, 200);
  const page = Math.max(1, Math.min(1000, Math.floor(input.page ?? 1)));
  const perPage = Math.max(1, Math.min(50, Math.floor(input.perPage ?? 24)));
  const sort = query
    ? "SEARCH_MATCH"
    : input.sort === "trending"
      ? "TRENDING_DESC"
      : "POPULARITY_DESC";
  const genreKey = catalogGenre(input.genre);
  const genreFilter = genreKey ? ANILIST_GENRE_FILTERS[genreKey] : undefined;
  const statusKey = catalogStatus(input.status);
  const status =
    statusKey && statusKey !== "unknown"
      ? PUBLICATION_TO_ANILIST_STATUS[statusKey]
      : undefined;
  return {
    page,
    perPage,
    sort: [sort],
    ...(query ? { search: query } : {}),
    ...(genreFilter?.genre ? { genre: genreFilter.genre } : {}),
    ...(genreFilter?.tag ? { tag: genreFilter.tag } : {}),
    ...(status ? { status } : {}),
  };
}

export async function searchAniList(
  variables: ReturnType<typeof anilistSearchVariables>,
  budget?: RequestBudget
) {
  const parsed = searchResponseSchema.safeParse(
    await request(SEARCH_QUERY, variables, budget)
  );
  if (!parsed.success)
    throw new CatalogError(
      "The manga catalog returned an unexpected response."
    );
  const { pageInfo, media } = parsed.data.data.Page;
  return {
    items: (media ?? []).filter(isPublicMedia).map(normalizeSearchMedia),
    page: pageInfo?.currentPage ?? variables.page,
    hasNextPage: pageInfo?.hasNextPage ?? false,
  };
}

export async function getAniListManga(
  externalId: string,
  budget?: RequestBudget
): Promise<CatalogManga | null> {
  if (!/^[1-9]\d*$/.test(externalId) || Number(externalId) > 2147483647)
    return null;
  const raw = await request(DETAIL_QUERY, { id: Number(externalId) }, budget);
  if (!raw) return null;
  const parsed = detailResponseSchema.safeParse(raw);
  if (!parsed.success)
    throw new CatalogError(
      "The manga catalog returned an unexpected response."
    );
  const media = parsed.data.data?.Media;
  return media && isPublicMedia(media) ? normalizeMedia(media) : null;
}

async function findBySource(source: CatalogSource) {
  if (source.provider === "anilist") return getAniListManga(source.externalId);
  return null;
}

export const anilistProvider: MangaProvider = {
  name: "anilist",
  search(input) {
    return searchAniList(anilistSearchVariables(input));
  },
  getById: getAniListManga,
  findBySource,
};
