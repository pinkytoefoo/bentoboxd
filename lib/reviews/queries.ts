import { sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import {
  commentColumns,
  commentJoins,
  mapComment,
} from "@/lib/comments/queries";
import type { CommentPage, CommentView } from "@/lib/comments/validation";

export type ReviewView = CommentView & {
  mangaId: number;
  title: string;
  score: number | null;
};
export type ReviewPage = { items: ReviewView[]; next: CommentPage["next"] };
export type ReviewScope = { mangaId: number } | { authorId: string };

// A bounded cursor query serves both manga pages and profiles. Spoiler text is
// redacted by the shared projection before any data reaches client components.
export async function getReviews(
  scope: ReviewScope,
  viewerId: string | null,
  cursor: CommentPage["next"] = null,
  ownOnly = false,
  database = db
): Promise<ReviewPage> {
  const result = await database.execute(sql`
    select ${commentColumns(viewerId)},c.manga_id,m.title,r.score
    from manga_comment c ${commentJoins}
    join manga m on m.id=c.manga_id
    left join manga_rating r on r.user_id=c.author_id and r.manga_id=c.manga_id
    where c.kind='review' and c.deleted_at is null and c.hidden_at is null
    and ${"mangaId" in scope ? sql`c.manga_id=${scope.mangaId}` : sql`c.author_id=${scope.authorId}`}
    ${ownOnly ? sql`and c.author_id=${viewerId}` : sql``}
    ${cursor ? sql`and (c.created_at,c.id)<(${cursor.createdAt}::timestamptz,${cursor.id}::uuid)` : sql``}
    order by c.created_at desc,c.id desc limit 11`);
  type Row = Parameters<typeof mapComment>[0] & {
    manga_id: number;
    title: string;
    score: number | null;
  };
  const rows = result.rows as Row[];
  const items = rows.slice(0, 10).map((row) => ({
    ...mapComment(row),
    mangaId: row.manga_id,
    title: row.title,
    score: row.score,
  }));
  const last = items.at(-1);
  return {
    items,
    next:
      rows.length > 10 && last
        ? { createdAt: last.createdAt, id: last.id }
        : null,
  };
}
