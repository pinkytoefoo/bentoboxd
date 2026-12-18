import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { mangaComment } from "@/drizzle/schemas/comment";
import { inspectText } from "@/lib/moderation/text-checks";

type WriteInput = {
  id: string;
  authorId: string;
  body: string;
  isSpoiler: boolean;
  kind?: "comment" | "review";
} & (
  { mode: "post"; mangaId: number; parentId: string | null } | { mode: "edit" }
);

// Callers validate and derive identity from the session. Text and flags save
// atomically; per-author locking catches simultaneous duplicate submissions.
export async function writeComment(input: WriteInput, database = db) {
  const check = inspectText(input.body);
  return database.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${"comment-write:" + input.authorId},0))`
    );
    if (input.mode === "post") {
      const inserted = await tx
        .insert(mangaComment)
        .values({
          id: input.id,
          kind: input.kind ?? "comment",
          mangaId: input.mangaId,
          parentId: input.parentId,
          authorId: input.authorId,
          body: input.body,
          isSpoiler: input.isSpoiler,
          moderationFingerprint: check.fingerprint,
        })
        .onConflictDoNothing()
        .returning({ id: mangaComment.id });
      if (!inserted.length) {
        const [stored] = await tx
          .select()
          .from(mangaComment)
          .where(eq(mangaComment.id, input.id));
        return (
          !!stored &&
          stored.authorId === input.authorId &&
          stored.mangaId === input.mangaId &&
          stored.parentId === input.parentId &&
          stored.kind === (input.kind ?? "comment") &&
          stored.deletedAt === null &&
          stored.hiddenAt === null
        );
      }
    } else {
      const edited = await tx
        .update(mangaComment)
        .set({
          body: input.body,
          isSpoiler: input.isSpoiler,
          moderationFingerprint: check.fingerprint,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(mangaComment.id, input.id),
            eq(mangaComment.authorId, input.authorId),
            isNull(mangaComment.deletedAt),
            isNull(mangaComment.hiddenAt)
          )
        )
        .returning({ id: mangaComment.id });
      if (!edited.length) return false;
    }
    const reasons = [...check.reasons];
    if (check.duplicateEligible) {
      const duplicate = await tx.execute(
        sql`select 1 from manga_comment where author_id=${input.authorId} and moderation_fingerprint=${check.fingerprint} and id<>${input.id}::uuid and updated_at>=now()-interval '10 minutes' and deleted_at is null and hidden_at is null limit 1`
      );
      if (duplicate.rows.length) reasons.push("duplicate");
    }
    await tx.execute(
      sql`update comment_flag set status='superseded' where comment_id=${input.id}::uuid and content_hash<>${check.contentHash} and status='open'`
    );
    if (reasons.length) {
      const reasonArray = sql`ARRAY[${sql.join(
        reasons.map((reason) => sql`${reason}`),
        sql`, `
      )}]::text[]`;
      await tx.execute(sql`insert into comment_flag(comment_id,content_hash,flagged_body,reasons) values(${input.id}::uuid,${check.contentHash},${input.body},${reasonArray})
        on conflict(comment_id,content_hash) do update set status='open',reasons=excluded.reasons where comment_flag.status='superseded'`);
    }
    return true;
  });
}
