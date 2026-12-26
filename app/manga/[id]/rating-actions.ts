"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth/auth";
import { db } from "@/drizzle/db";
import { mangaRating } from "@/drizzle/schemas/rating";
import { ensureLibraryManga, resolveMangaPage } from "@/lib/catalog/library";
import { ratingInput } from "@/lib/ratings/validation";
import { manga, mangaSource } from "@/drizzle/schemas/manga";
import { isSuspended, suspensionMessage } from "@/lib/moderation/suspensions";
import { parseProviderReference } from "@/lib/catalog/reference";

export async function saveRating(
  input: unknown
): Promise<
  { score: number | null; error?: never } | { error: string; score?: never }
> {
  const parsed = ratingInput.safeParse(input);
  if (!parsed.success)
    return { error: "Choose a rating between ½ and 5 stars." };
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "Sign in to rate manga." };
  if (await isSuspended(session.user.id)) return { error: suspensionMessage };
  const { reference, score } = parsed.data;
  let mangaId: number | null = null;
  try {
    const limit = await db.execute(sql`
      INSERT INTO rating_write_limit(user_id) VALUES (${session.user.id})
      ON CONFLICT(user_id) DO UPDATE SET
        requests = CASE WHEN rating_write_limit.window_start < now() - interval '1 minute' THEN 1 ELSE LEAST(rating_write_limit.requests + 1, 31) END,
        window_start = CASE WHEN rating_write_limit.window_start < now() - interval '1 minute' THEN now() ELSE rating_write_limit.window_start END
      RETURNING requests`);
    if (Number(limit.rows[0].requests) > 30)
      return { error: "Too many changes. Please wait a minute and try again." };

    if (/^[1-9]\d*$/.test(reference)) {
      const id = Number(reference);
      if (!Number.isSafeInteger(id) || id > 2147483647)
        return { error: "Manga not found." };
      const [row] = await db
        .select({ id: manga.id })
        .from(manga)
        .where(eq(manga.id, id));
      mangaId = row?.id ?? null;
    } else {
      const sourceReference = parseProviderReference(reference);
      if (sourceReference) {
        const [source] = await db
          .select({ id: mangaSource.mangaId })
          .from(mangaSource)
          .where(
            and(
              eq(mangaSource.provider, sourceReference.provider),
              eq(mangaSource.externalId, sourceReference.externalId)
            )
          );
        mangaId = source?.id ?? null;
      }
    }
    // A new work is catalog-validated, but rating/removal of known works needs no upstream call.
    if (mangaId === null && score !== null) {
      const data = await resolveMangaPage(reference);
      if (!data) return { error: "Manga not found." };
      mangaId = await ensureLibraryManga(data);
    }
    if (mangaId !== null) {
      if (score === null) {
        await db
          .delete(mangaRating)
          .where(
            and(
              eq(mangaRating.userId, session.user.id),
              eq(mangaRating.mangaId, mangaId)
            )
          );
      } else {
        await db
          .insert(mangaRating)
          .values({ userId: session.user.id, mangaId, score })
          .onConflictDoUpdate({
            target: [mangaRating.userId, mangaRating.mangaId],
            set: { score },
          });
      }
    }
  } catch {
    return { error: "Your rating couldn’t be saved. Please try again." };
  }
  revalidatePath("/manga/[id]", "page");
  revalidatePath("/profile");
  if (session.user.username) revalidatePath(`/u/${session.user.username}`);
  return { score };
}
