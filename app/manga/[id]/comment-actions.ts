"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { db } from "@/drizzle/db";
import { manga, mangaSource } from "@/drizzle/schemas/manga";
import { mangaComment } from "@/drizzle/schemas/comment";
import {
  isSuspended as suspended,
  suspensionMessage,
} from "@/lib/moderation/suspensions";
import { ensureLibraryManga, resolveMangaPage } from "@/lib/catalog/library";
import {
  commentCursor,
  commentInput,
  editCommentInput,
  reportInput,
} from "@/lib/comments/validation";
import { getComments, getReplies } from "@/lib/comments/queries";

async function currentUser() {
  return (
    (
      await auth.api.getSession({
        headers: await headers(),
        query: { disableCookieCache: true },
      })
    )?.user ?? null
  );
}

async function limit(
  userId: string,
  scope: "post" | "edit" | "delete" | "report"
) {
  const result =
    await db.execute(sql`INSERT INTO comment_request_limit(user_id,scope) VALUES(${userId},${scope})
    ON CONFLICT(user_id,scope) DO UPDATE SET
      requests=case when comment_request_limit.window_start<now()-interval '1 minute' then 1 else LEAST(comment_request_limit.requests+1,31) end,
      window_start=case when comment_request_limit.window_start<now()-interval '1 minute' then now() else comment_request_limit.window_start end
    RETURNING requests`);
  return (
    Number(result.rows[0].requests) <=
    (scope === "post" || scope === "report" ? 10 : 20)
  );
}
async function resolveId(reference: string) {
  if (/^[1-9]\d*$/.test(reference)) {
    const id = Number(reference);
    if (!Number.isSafeInteger(id) || id > 2147483647) {
      return null;
    }

    const [row] = await db
      .select({ id: manga.id })
      .from(manga)
      .where(eq(manga.id, id));
    return row?.id ?? null;
  }

  const [stored] = await db
    .select({ id: mangaSource.mangaId })
    .from(mangaSource)
    .where(
      and(
        eq(mangaSource.provider, "mangabaka"),
        eq(mangaSource.externalId, reference.replace("mangabaka-", ""))
      )
    );

  if (stored) {
    return stored.id;
  }

  const data = await resolveMangaPage(reference);
  return data ? ensureLibraryManga(data) : null;
}
const refresh = () => revalidatePath("/manga/[id]", "page");

export async function postComment(input: unknown) {
  const user = await currentUser();
  if (!user) return { error: "Sign in to comment." };
  const parsed = commentInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    if (!(await limit(user.id, "post")))
      return { error: "Too many comments. Please wait a minute." };
    if (await suspended(user.id))
      return { error: "Commenting is currently unavailable for this account." };
    const data = parsed.data;
    const mangaId = await resolveId(data.reference);
    if (mangaId === null) return { error: "Manga not found." };
    await db
      .insert(mangaComment)
      .values({
        id: data.id,
        mangaId,
        authorId: user.id,
        parentId: data.parentId,
        body: data.body,
        isSpoiler: data.isSpoiler,
      })
      .onConflictDoNothing();
    const [stored] = await db
      .select()
      .from(mangaComment)
      .where(eq(mangaComment.id, data.id));
    if (
      !stored ||
      stored.authorId !== user.id ||
      stored.mangaId !== mangaId ||
      stored.parentId !== data.parentId
    )
      return { error: "This comment could not be posted." };
  } catch {
    return {
      error:
        "Your comment couldn’t be posted. The thread may have been removed; refresh and try again.",
    };
  }
  refresh();
  return { ok: true };
}
export async function updateComment(input: unknown) {
  const user = await currentUser();
  if (!user) return { error: "Sign in to edit your comment." };
  const parsed = editCommentInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    if (!(await limit(user.id, "edit")))
      return { error: "Too many changes. Please wait a minute." };
    if (await suspended(user.id))
      return { error: "Commenting is currently unavailable for this account." };
    const rows = await db
      .update(mangaComment)
      .set({
        body: parsed.data.body,
        isSpoiler: parsed.data.isSpoiler,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(mangaComment.id, parsed.data.id),
          eq(mangaComment.authorId, user.id),
          isNull(mangaComment.deletedAt),
          isNull(mangaComment.hiddenAt)
        )
      )
      .returning({ id: mangaComment.id });
    if (!rows.length)
      return { error: "You can only edit your own active comments." };
  } catch {
    return { error: "Your changes couldn’t be saved. Please try again." };
  }
  refresh();
  return { ok: true };
}
export async function deleteComment(id: unknown) {
  const user = await currentUser();
  if (!user) return { error: "Sign in to delete your comment." };
  if (await suspended(user.id)) return { error: suspensionMessage };
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { error: "Invalid comment." };
  try {
    if (!(await limit(user.id, "delete")))
      return { error: "Too many changes. Please wait a minute." };
    const rows = await db
      .update(mangaComment)
      .set({ body: "", deletedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(mangaComment.id, parsed.data),
          eq(mangaComment.authorId, user.id)
        )
      )
      .returning({ id: mangaComment.id });
    if (!rows.length)
      return { error: "You can only delete your own comments." };
  } catch {
    return { error: "Your comment couldn’t be deleted. Please try again." };
  }
  refresh();
  return { ok: true };
}
export async function reportComment(input: unknown) {
  const user = await currentUser();
  if (!user) return { error: "Sign in to report a comment." };
  if (await suspended(user.id)) return { error: suspensionMessage };
  const parsed = reportInput.safeParse(input);
  if (!parsed.success)
    return { error: "Choose a reason and use up to 500 characters." };
  try {
    if (!(await limit(user.id, "report")))
      return { error: "Too many reports. Please wait a minute." };
    const data = parsed.data;
    const result =
      await db.execute(sql`INSERT INTO comment_report(id,comment_id,reporter_id,reason,details,reported_body)
      SELECT ${randomUUID()}::uuid,c.id,${user.id},${data.reason},${data.details},c.body FROM manga_comment c
      WHERE c.id=${data.id}::uuid AND c.author_id IS DISTINCT FROM ${user.id} AND c.deleted_at IS NULL AND c.hidden_at IS NULL
      ON CONFLICT(comment_id,reporter_id) DO NOTHING RETURNING id`);
    if (!result.rows.length) {
      const prior = await db.execute(
        sql`select 1 from comment_report where comment_id=${data.id}::uuid and reporter_id=${user.id}`
      );
      if (!prior.rows.length)
        return { error: "This comment can no longer be reported." };
    }
  } catch {
    return { error: "The report couldn’t be sent. Please try again." };
  }
  refresh();
  return { ok: true };
}
export async function revealComment(id: unknown) {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { error: "Invalid comment." };
  const [row] = await db
    .select({ body: mangaComment.body })
    .from(mangaComment)
    .where(
      and(
        eq(mangaComment.id, parsed.data),
        isNull(mangaComment.deletedAt),
        isNull(mangaComment.hiddenAt)
      )
    );
  return row ? { body: row.body } : { error: "This comment has been removed." };
}
export async function getOwnComment(id: unknown) {
  const user = await currentUser();
  if (!user) return { error: "Sign in to edit your comment." };
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { error: "Invalid comment." };
  const [row] = await db
    .select({ body: mangaComment.body, isSpoiler: mangaComment.isSpoiler })
    .from(mangaComment)
    .where(
      and(
        eq(mangaComment.id, parsed.data),
        eq(mangaComment.authorId, user.id),
        isNull(mangaComment.deletedAt),
        isNull(mangaComment.hiddenAt)
      )
    );
  return row ?? { error: "You can only edit your own active comments." };
}
export async function loadCommentPage(input: unknown) {
  const parsed = z
    .object({
      mangaId: z.number().int().positive().max(2147483647),
      cursor: commentCursor,
    })
    .safeParse(input);
  if (!parsed.success) return { error: "Invalid page." };
  const user = await currentUser();
  return {
    page: await getComments(
      parsed.data.mangaId,
      user?.id ?? null,
      parsed.data.cursor
    ),
  };
}
export async function loadReplyPage(input: unknown) {
  const parsed = z
    .object({ parentId: z.string().uuid(), cursor: commentCursor })
    .safeParse(input);
  if (!parsed.success) return { error: "Invalid page." };
  const user = await currentUser();
  return {
    page: await getReplies(
      parsed.data.parentId,
      user?.id ?? null,
      parsed.data.cursor
    ),
  };
}
