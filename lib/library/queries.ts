import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { manga, mangaEntry } from "@/drizzle/schemas/manga";
import { LIBRARY_PAGE_SIZE, type LibraryFilter } from "./validation";

// Only call with the session's account ID on private pages. Bounded reads and
// one snapshot keep totals, page clamping, and the visible entries consistent.
export async function getLibrary(
  userId: string,
  status: LibraryFilter,
  requestedPage: number,
  database = db
) {
  return database.transaction(
    async (tx) => {
      const totals = await tx
        .select({
          status: mangaEntry.status,
          count: sql<number>`count(*)::integer`,
        })
        .from(mangaEntry)
        .where(eq(mangaEntry.userId, userId))
        .groupBy(mangaEntry.status);
      const counts = {
        all: 0,
        reading: 0,
        completed: 0,
        planned: 0,
        dropped: 0,
      };
      for (const row of totals) {
        counts[row.status] = row.count;
        counts.all += row.count;
      }
      const count = counts[status];
      const pages = Math.max(1, Math.ceil(count / LIBRARY_PAGE_SIZE));
      const page = Math.min(
        pages,
        Math.max(1, Number.isSafeInteger(requestedPage) ? requestedPage : 1)
      );
      const items = await tx
        .select({
          id: manga.id,
          title: manga.title,
          cover: manga.cover,
          status: mangaEntry.status,
        })
        .from(mangaEntry)
        .innerJoin(manga, eq(manga.id, mangaEntry.mangaId))
        .where(
          and(
            eq(mangaEntry.userId, userId),
            status === "all" ? undefined : eq(mangaEntry.status, status)
          )
        )
        .orderBy(desc(mangaEntry.updatedAt), desc(mangaEntry.mangaId))
        .limit(LIBRARY_PAGE_SIZE)
        .offset((page - 1) * LIBRARY_PAGE_SIZE);
      return { items, counts, count, page, pages };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" }
  );
}
