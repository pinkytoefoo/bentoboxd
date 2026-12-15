import { and, eq, or, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { manga, mangaSource } from "@/drizzle/schemas/manga";
import { catalogProvider, getManga } from "./index";
import type { CatalogManga } from "./contract";

function sourceConditions(data: CatalogManga) {
  // Only link the primary source and legacy AniList identity automatically.
  return data.sources
    .filter((s) => ["mangabaka", "anilist"].includes(s.provider))
    .map((s) =>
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

export async function resolveMangaPage(reference: string) {
  if (/^[1-9]\d*$/.test(reference)) {
    const id = Number(reference);
    if (!Number.isSafeInteger(id) || id > 2147483647) return null;
    const [source] = await db
      .select()
      .from(mangaSource)
      .where(eq(mangaSource.mangaId, id))
      .orderBy(
        sql`case when ${mangaSource.provider} = 'mangabaka' then 0 else 1 end`,
        mangaSource.provider
      )
      .limit(1);
    return source ? catalogProvider.findBySource(source) : null;
  }
  return getManga(reference);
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
      ["mangabaka", "anilist"].includes(s.provider)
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
