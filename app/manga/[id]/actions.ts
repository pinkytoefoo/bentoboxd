"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth/auth";
import { db } from "@/drizzle/db";
import { manga, mangaEntry, stashStatus } from "@/drizzle/schemas/manga";
import { getManga } from "@/lib/anilist/manga";
import{ toast } from "sonner";

const schema = z.object({
  mangaId: z.number().int().positive(),
  status: z.enum(stashStatus),
});

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function setStash(input: z.infer<typeof schema>) {
  const user = await requireUser();
  toast.error("sign in to use your stash.")
  if (!user) return { error: "Sign in to use your stash." };

  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };
  const { mangaId, status } = parsed.data;

  const data = await getManga(mangaId);
  if (!data) return { error: "Manga not found." };

  // cache metadata for profile grids
  await db
    .insert(manga)
    .values({ id: mangaId, title: data.title, cover: data.cover })
    .onConflictDoUpdate({
      target: manga.id,
      set: { title: data.title, cover: data.cover, updatedAt: new Date() },
    });

  await db
    .insert(mangaEntry)
    .values({ userId: user.id, mangaId, status })
    .onConflictDoUpdate({
      target: [mangaEntry.userId, mangaEntry.mangaId],
      set: { status, updatedAt: new Date() },
    });

  revalidatePath(`/manga/${mangaId}`);
  revalidatePath(`/u/${user.username}`);
  return { ok: true };
}

export async function removeFromStash(mangaId: number) {
  const user = await requireUser();
  if (!user) return { error: "Sign in to use your stash." };

  await db
    .delete(mangaEntry)
    .where(and(eq(mangaEntry.userId, user.id), eq(mangaEntry.mangaId, mangaId)));

  revalidatePath(`/manga/${mangaId}`);
  revalidatePath(`/u/${user.username}`);
  return { ok: true };
}