import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { manga } from "@/drizzle/schemas/manga";
import { mangaRating, mangaRatingStats } from "@/drizzle/schemas/rating";
import { ratingSummary } from "./validation";

export async function getCommunityRating(mangaId: number | null) {
  if (mangaId === null) return ratingSummary(0, 0);
  const [stats] = await db
    .select()
    .from(mangaRatingStats)
    .where(eq(mangaRatingStats.mangaId, mangaId));
  return stats
    ? ratingSummary(stats.ratingSum, stats.ratingCount, stats.buckets)
    : ratingSummary(0, 0);
}

export async function getMyRating(userId: string, mangaId: number | null) {
  if (mangaId === null) return null;
  const [rating] = await db
    .select({ score: mangaRating.score })
    .from(mangaRating)
    .where(
      and(eq(mangaRating.userId, userId), eq(mangaRating.mangaId, mangaId))
    );
  return rating?.score ?? null;
}

export async function getProfileRatings(userId: string, page = 1) {
  const size = 12;
  const [stats, rows] = await Promise.all([
    db
      .select({
        count: sql<number>`count(*)::integer`,
        average: sql<string | null>`avg(${mangaRating.score}) / 2`,
      })
      .from(mangaRating)
      .where(eq(mangaRating.userId, userId)),
    db
      .select({
        mangaId: manga.id,
        title: manga.title,
        cover: manga.cover,
        score: mangaRating.score,
      })
      .from(mangaRating)
      .innerJoin(manga, eq(manga.id, mangaRating.mangaId))
      .where(eq(mangaRating.userId, userId))
      .orderBy(desc(mangaRating.updatedAt), desc(mangaRating.mangaId))
      .limit(size)
      .offset((page - 1) * size),
  ]);
  return {
    items: rows,
    count: stats[0].count,
    average: stats[0].average === null ? null : Number(stats[0].average),
    hasNextPage: page * size < stats[0].count,
  };
}
