"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { auth } from "@/lib/auth/auth";
import { db } from "@/drizzle/db";
import { manga, mangaSource } from "@/drizzle/schemas/manga";
import { profilePin, userProfile } from "@/drizzle/schemas/profile";
import { profileInput, validAvatar } from "@/lib/profiles/validation";
import { isSuspended, suspensionMessage } from "@/lib/moderation/suspensions";
import { searchManga } from "@/lib/catalog";
import { ensureLibraryManga, resolveMangaPage } from "@/lib/catalog/library";

async function allowed(userId: string, scope: "save" | "search") {
  const result =
    await db.execute(sql`INSERT INTO profile_request_limit(user_id,scope) VALUES(${userId},${scope})
    ON CONFLICT(user_id,scope) DO UPDATE SET
      requests = CASE WHEN profile_request_limit.window_start < now() - interval '1 minute' THEN 1 ELSE LEAST(profile_request_limit.requests + 1, 31) END,
      window_start = CASE WHEN profile_request_limit.window_start < now() - interval '1 minute' THEN now() ELSE profile_request_limit.window_start END
    RETURNING requests`);
  return Number(result.rows[0].requests) <= (scope === "save" ? 10 : 20);
}

export async function searchPinManga(query: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "Sign in to edit your profile." };
  if (
    typeof query !== "string" ||
    query.trim().length < 2 ||
    query.length > 100
  )
    return { error: "Enter between 2 and 100 characters." };
  try {
    if (!(await allowed(session.user.id, "search")))
      return { error: "Please wait a minute before searching again." };
    const results = await searchManga({ query: query.trim(), perPage: 8 });
    const externalIds = results.items.flatMap((item) =>
      item.sources
        .filter((source) => source.provider === "mangabaka")
        .map((source) => source.externalId)
    );
    const existing = externalIds.length
      ? await db
          .select()
          .from(mangaSource)
          .where(
            and(
              eq(mangaSource.provider, "mangabaka"),
              inArray(mangaSource.externalId, externalIds)
            )
          )
      : [];
    const mapping = new Map(
      existing.map((source) => [source.externalId, source.mangaId])
    );
    return {
      items: results.items.map((item) => {
        const source = item.sources.find(
          (candidate) => candidate.provider === "mangabaka"
        );
        return {
          reference: String(mapping.get(source?.externalId ?? "") ?? item.id),
          title: item.title,
          cover: item.cover,
        };
      }),
    };
  } catch {
    return { error: "Manga search is unavailable. Please try again." };
  }
}

export async function saveProfile(input: unknown) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "Sign in to edit your profile." };
  if (await isSuspended(session.user.id)) return { error: suspensionMessage };
  const parsed = profileInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { displayName, bio, avatar, pins } = parsed.data;
  if (typeof avatar === "string" && !validAvatar(avatar))
    return { error: "Choose a valid PNG, JPEG, or WebP avatar." };
  try {
    if (!(await allowed(session.user.id, "save")))
      return { error: "Too many changes. Please wait a minute." };
    const ids: number[] = [];
    for (const reference of pins) {
      if (/^[1-9]\d*$/.test(reference)) {
        const id = Number(reference);
        if (!Number.isSafeInteger(id) || id > 2147483647)
          return { error: "One of your pinned manga is unavailable." };
        ids.push(id);
      } else {
        const data = await resolveMangaPage(reference);
        if (!data) return { error: "One of your pinned manga is unavailable." };
        ids.push(await ensureLibraryManga(data));
      }
    }
    if (new Set(ids).size !== ids.length)
      return { error: "Each pinned manga must be different." };
    if (
      ids.length &&
      (
        await db
          .select({ id: manga.id })
          .from(manga)
          .where(inArray(manga.id, ids))
      ).length !== ids.length
    )
      return { error: "One of your pinned manga is unavailable." };
    await db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${"profile:" + session.user.id}, 0))`
      );
      const avatarChanges =
        avatar === undefined ? {} : { avatar, avatarOverride: true };
      await tx
        .insert(userProfile)
        .values({ userId: session.user.id, displayName, bio, ...avatarChanges })
        .onConflictDoUpdate({
          target: userProfile.userId,
          set: { displayName, bio, ...avatarChanges, updatedAt: new Date() },
        });
      await tx.delete(profilePin).where(eq(profilePin.userId, session.user.id));
      if (ids.length)
        await tx.insert(profilePin).values(
          ids.map((mangaId, slot) => ({
            userId: session.user.id,
            mangaId,
            slot,
          }))
        );
    });
  } catch {
    return { error: "Your profile couldn’t be saved. Please try again." };
  }
  revalidatePath("/profile");
  if (session.user.username) revalidatePath(`/u/${session.user.username}`);
  return { ok: true };
}
