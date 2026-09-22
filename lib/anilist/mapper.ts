import type { Manga } from "@/types/manga"

export function mapAniListManga(media: any): Manga {
  return {
    id: String(media.id),
    title:
      media.title.english ??
      media.title.romaji ??
      "Unknown",
    cover: media.coverImage?.large ?? "",
    score: media.averageScore
      ? media.averageScore / 10
      : undefined,
    volumes: media.volumes ?? undefined,
    year: media.startDate?.year ?? undefined,
  }
}
