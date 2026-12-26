"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth/auth";
import { db } from "@/drizzle/db";
import { mangaEntry, STASH_STATUS } from "@/drizzle/schemas/manga";
import { isSuspended, suspensionMessage } from "@/lib/moderation/suspensions";
import {
  resolveMangaPage,
  ensureLibraryManga,
  findLibraryManga,
} from "@/lib/catalog/library";
import { CATALOG_REFERENCE_PATTERN } from "@/lib/catalog/reference";

const schema = z.object({
  mangaId: z.string().regex(CATALOG_REFERENCE_PATTERN),
  status: z.enum(STASH_STATUS),
});

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function setStash(input: z.infer<typeof schema>) {
  const user = await requireUser();
  if (!user) return { error: "Sign in to use your stash." };
  if (await isSuspended(user.id)) return { error: suspensionMessage };

  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };
  const { mangaId: reference, status } = parsed.data;

  const data = await resolveMangaPage(reference);
  if (!data) return { error: "Manga not found." };

  const mangaId = await ensureLibraryManga(data);

  await db
    .insert(mangaEntry)
    .values({ userId: user.id, mangaId, status })
    .onConflictDoUpdate({
      target: [mangaEntry.userId, mangaEntry.mangaId],
      set: { status, updatedAt: new Date() },
    });

  revalidatePath(`/manga/${mangaId}`);
  revalidatePath(`/manga/${data.id}`);
  revalidatePath("/profile");
  revalidatePath("/library");
  revalidatePath(`/u/${user.username}`);
  return { ok: true };
}

export async function removeFromStash(reference: string) {
  const user = await requireUser();
  if (!user) return { error: "Sign in to use your stash." };
  if (await isSuspended(user.id)) return { error: suspensionMessage };

  if (!schema.shape.mangaId.safeParse(reference).success)
    return { error: "Invalid request." };
  // Internal library links can remove an entry even when the upstream catalog is down.
  const mangaId = /^[1-9]\d*$/.test(reference)
    ? Number(reference)
    : await (async () => {
        const data = await resolveMangaPage(reference);
        return data ? findLibraryManga(data) : null;
      })();
  if (mangaId === null) return { ok: true };
  if (!Number.isSafeInteger(mangaId) || mangaId > 2147483647)
    return { error: "Invalid request." };

  await db
    .delete(mangaEntry)
    .where(
      and(eq(mangaEntry.userId, user.id), eq(mangaEntry.mangaId, mangaId))
    );

  revalidatePath(`/manga/${mangaId}`);
  revalidatePath(`/manga/${reference}`);
  revalidatePath("/profile");
  revalidatePath("/library");
  revalidatePath(`/u/${user.username}`);
  return { ok: true };
}
