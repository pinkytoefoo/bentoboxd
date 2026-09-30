import { anilistRequest } from "./client"
import { MANGA_QUERY, POPULAR_MANGA_QUERY, TRENDING_MANGA_QUERY } from "./queries"

import { Manga, MangaDetails, PublicationStatus } from "@/types/manga"

type AniListManga = {
  id: number

  title: {
    romaji: string | null
    english: string | null
  }

  coverImage: {
    large: string | null
  }

  averageScore: number | null
  volumes: number | null
  chapters: number | null

  startDate: {
    year: number | null
  } | null

  status: PublicationStatus
}

type PopularMangaResponse = {
  Page: {
    media: AniListManga[]
  }
}

type AniListMangaDetails = {
  id: number

  title: {
    romaji: string | null
    english: string | null
    native: string | null
  }

  description: string | null

  coverImage: {
    large: string | null
    extraLarge: string | null
  }

  averageScore: number | null
  popularity: number | null
  trending: number | null

  volumes: number | null
  chapters: number | null

  status: PublicationStatus

  startDate: {
    year: number | null
    month: number | null
    day: number | null
  }

  endDate: {
    year: number | null
    month: number | null
    day: number | null
  }

  genres: string[]

  synonyms: string[]

  tags: {
    id: number
    name: string
    description: string | null
    rank: number | null
    isGeneralSpoiler: boolean
    isMediaSpoiler: boolean
  }[]

  bannerImage: string
}

type TrendingMangaResponse = {
  Page: {
    media: AniListManga[]
  }
}

type MangaResponse = {
  Media: AniListMangaDetails | null
}

export async function getPopularManga(
  page = 1,
  perPage = 10
): Promise<Manga[]> {
  const data = await anilistRequest<PopularMangaResponse>(
    POPULAR_MANGA_QUERY,
    {
      page,
      perPage,
    }
  )

  return data.Page.media.map((media) => ({
    id: String(media.id),

    title:
      media.title.english ??
      media.title.romaji ??
      "Unknown",

    cover:
      media.coverImage.large ??
      "/placeholder-manga.jpg",

    score:
      media.averageScore !== null
        ? media.averageScore / 10
        : undefined,

    volumes:
      media.volumes ?? undefined,

    chapters:
      media.chapters ?? undefined,

    year:
      media.startDate?.year ??
      undefined,

    status: media.status ?? "Unknown"
  }))
}

export async function getManga(
  id: number
): Promise<MangaDetails | null> {
  const data = await anilistRequest<MangaResponse>(
    MANGA_QUERY,
    { id }
  )

  const media = data.Media

  if (!media) {
    return null
  }

  return {
    id: String(media.id),

    title:
      media.title.english ??
      media.title.romaji ??
      media.title.native ??
      "Unknown",

    cover:
      media.coverImage.extraLarge ??
      media.coverImage.large ??
      "/placeholder-manga.jpg",

    score:
      media.averageScore !== null
        ? media.averageScore / 10
        : undefined,

    volumes: media.volumes ?? undefined,

    chapters: media.chapters ?? undefined,

    year: media.startDate.year ?? undefined,

    genres:
      media.genres.length > 0
        ? media.genres
        : undefined,

    description:
      media.description ?? undefined,

    alternativeTitles: [
      media.title.romaji,
      media.title.english,
      media.title.native,
      ...media.synonyms,
    ].filter(
      (title): title is string =>
        Boolean(title)
    ),

    tags: media.tags.map((tag) => ({
      id: tag.id,
      name: tag.name,
      description: tag.description ?? undefined,
      rank: tag.rank ?? undefined,
      isGeneralSpoiler: tag.isGeneralSpoiler,
      isMediaSpoiler: tag.isMediaSpoiler,
    })),

    banner: media.bannerImage,

    status: media.status ?? PublicationStatus.Unknown
  }
}

export async function getTrendingManga(
  page = 1,
  perPage = 6
): Promise<Manga[]> {
  const data = await anilistRequest<TrendingMangaResponse>(
    TRENDING_MANGA_QUERY,
    {
      page,
      perPage,
    }
  )

  return data.Page.media.map((media) => ({
    id: String(media.id),
    title: media.title.english ?? media.title.romaji ?? "Unknown",
    cover: media.coverImage.large ?? "/placeholder-manga.jpg",
    score: media.averageScore !== null ? media.averageScore / 10 : undefined,
    volumes: media.volumes ?? undefined,
    chapters: media.chapters ?? undefined,
    year: media.startDate?.year ?? undefined,
  }))
}
