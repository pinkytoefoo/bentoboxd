import { and, eq, or, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { manga, mangaSource } from "@/drizzle/schemas/manga";
import { mangaRatingStats } from "@/drizzle/schemas/rating";
import { catalogProvider } from "./index";
import type { CatalogManga, CatalogSource } from "./contract";
import { parseProviderReference } from "./reference";

function sourceConditions(data: CatalogManga) {
  // Link the catalog source returned by the sole active provider.
  return data.sources.map((s) =>
    and(
      eq(mangaSource.provider, s.provider),
      eq(mangaSource.externalId, s.externalId)
    )
  );
}

export async function findLibraryManga(data: CatalogManga) {
  const matches = await db
    .select({ id: mangaSource.mangaId })
    .from(mangaSource)
    .where(or(...sourceConditions(data)));
  const ids = [...new Set(matches.map((m) => m.id))];
  if (ids.length > 1)
    throw new Error("Conflicting catalog mappings require review.");
  return ids[0] ?? null;
}

export async function resolveMangaPage(
  reference: string,
  database = db,
  findBySource = (source: CatalogSource) =>
    catalogProvider.findBySource(source)
) {
  if (/^[1-9]\d*$/.test(reference)) {
    const id = Number(reference);
    if (!Number.isSafeInteger(id) || id > 2147483647) return null;
    const [source] = await database
      .select({
        provider: mangaSource.provider,
        externalId: mangaSource.externalId,
      })
      .from(mangaSource)
      .where(
        and(
          eq(mangaSource.mangaId, id),
          eq(mangaSource.provider, "mangabaka")
        )
      )
      .limit(1);
    return source
      ? findBySource(source)
      : findBySource({ provider: "mangabaka", externalId: reference });
  }
  const source = parseProviderReference(reference);
  if (!source) return null;
  return source.provider === "mangabaka" ? findBySource(source) : null;
}

export async function ensureLibraryManga(data: CatalogManga) {
  return db.transaction(async (tx) => {
    // Serialize imports of the same work; no duplicate rows on concurrent saves.
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${data.id}, 0))`
    );
    const matches = await tx
      .select({ id: mangaSource.mangaId })
      .from(mangaSource)
      .where(or(...sourceConditions(data)));
    const ids = [...new Set(matches.map((m) => m.id))];
    if (ids.length > 1)
      throw new Error("Conflicting catalog mappings require review.");
    let id = ids[0];
    if (id === undefined) {
      const [created] = await tx
        .insert(manga)
        .values({ title: data.title, cover: data.cover })
        .returning({ id: manga.id });
      id = created.id;
    } else {
      await tx
        .update(manga)
        .set({ title: data.title, cover: data.cover, updatedAt: new Date() })
        .where(eq(manga.id, id));
    }
    for (const source of data.sources.filter((s) =>
      s.provider === "mangabaka"
    )) {
      await tx
        .insert(mangaSource)
        .values({ ...source, mangaId: id })
        .onConflictDoNothing();
      const [stored] = await tx
        .select()
        .from(mangaSource)
        .where(
          and(
            eq(mangaSource.provider, source.provider),
            eq(mangaSource.externalId, source.externalId)
          )
        );
      if (stored.mangaId !== id)
        throw new Error("Conflicting catalog mappings require review.");
    }
    return id;
  });
}

// One lookup for both shelves, including legacy source mappings.
export async function catalogAverages(items: CatalogManga[]) {
  const conditions = items.flatMap(sourceConditions);
  const result = new Map<string, number>();
  if (!conditions.length) return result;
  const rows = await db
    .select({
      provider: mangaSource.provider,
      externalId: mangaSource.externalId,
      mangaId: mangaSource.mangaId,
      sum: mangaRatingStats.ratingSum,
      count: mangaRatingStats.ratingCount,
    })
    .from(mangaSource)
    .leftJoin(
      mangaRatingStats,
      eq(mangaRatingStats.mangaId, mangaSource.mangaId)
    )
    .where(or(...conditions))
    .catch((error: unknown) => {
      console.error("Catalog ratings unavailable", error);
      return [];
    });
  for (const item of items) {
    const matches = rows.filter((row) =>
      item.sources.some(
        (source) =>
          source.provider === row.provider &&
          source.externalId === row.externalId
      )
    );
    const first = matches[0];
    if (
      first?.count &&
      first.sum != null &&
      matches.every((row) => row.mangaId === first.mangaId)
    ) {
      result.set(item.id, first.sum / (2 * first.count));
    }
  }
  return result;
}
