import { sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import type { CommentPage, CommentView, ThreadPage } from "./validation";

type Row = {
  id: string;
  body: string | null;
  spoiler: boolean;
  own: boolean;
  reported: boolean;
  removed: boolean;
  parent_id: string | null;
  author: string;
  username: string | null;
  created_at: Date | string;
  updated_at: Date | string;
};
export const mapComment = (row: Row): CommentView => ({
  id: row.id,
  body: row.body,
  spoiler: row.spoiler,
  own: row.own,
  reported: row.reported,
  removed: row.removed,
  parentId: row.parent_id,
  author: row.author,
  username: row.username,
  createdAt: new Date(row.created_at).toISOString(),
  updatedAt: new Date(row.updated_at).toISOString(),
});
export const commentColumns = (viewerId: string | null) => sql`
  c.id,c.parent_id,c.created_at,c.updated_at,
  (c.deleted_at is not null or c.hidden_at is not null) as removed,
  (c.is_spoiler or coalesce(p.is_spoiler,false)) as spoiler,
  case when c.deleted_at is not null or c.hidden_at is not null or c.is_spoiler or coalesce(p.is_spoiler,false) then null else c.body end as body,
  coalesce(c.author_id = ${viewerId},false) as own,
  exists(select 1 from comment_report r where r.comment_id=c.id and r.reporter_id=${viewerId}) as reported,
  case when c.deleted_at is not null or c.hidden_at is not null then 'Removed comment' else coalesce(up.display_name,u.name,'Deleted account') end as author,
  case when c.deleted_at is not null or c.hidden_at is not null then null else u.username end as username`;
export const commentJoins = sql`left join manga_comment p on p.id=c.parent_id left join "user" u on u.id=c.author_id left join user_profile up on up.user_id=u.id`;
function page(rows: Row[], limit: number): CommentPage {
  const items = rows.slice(0, limit).map(mapComment);
  const last = items.at(-1);
  return {
    items,
    next:
      rows.length > limit && last
        ? { createdAt: last.createdAt, id: last.id }
        : null,
  };
}
export async function getReplies(
  parentId: string,
  viewerId: string | null,
  cursor: CommentPage["next"] = null
) {
  const result =
    await db.execute(sql`select ${commentColumns(viewerId)} from manga_comment c ${commentJoins}
    where c.kind='comment' and c.parent_id=${parentId}::uuid ${cursor ? sql`and (c.created_at,c.id)>(${cursor.createdAt}::timestamptz,${cursor.id}::uuid)` : sql``}
    order by c.created_at,c.id limit 4`);
  return page(result.rows as Row[], 3);
}
export async function getComments(
  mangaId: number | null,
  viewerId: string | null,
  cursor: CommentPage["next"] = null
): Promise<ThreadPage> {
  if (mangaId === null) return { items: [], next: null };
  const roots =
    await db.execute(sql`select ${commentColumns(viewerId)} from manga_comment c ${commentJoins}
    where c.kind='comment' and c.manga_id=${mangaId} and c.parent_id is null
    ${cursor ? sql`and (c.created_at,c.id)<(${cursor.createdAt}::timestamptz,${cursor.id}::uuid)` : sql``}
    order by c.created_at desc,c.id desc limit 11`);
  const rootPage = page(roots.rows as Row[], 10);
  if (!rootPage.items.length) return { items: [], next: null };
  const ids = sql.join(
    rootPage.items.map((item) => sql`${item.id}::uuid`),
    sql`, `
  );
  const replies =
    await db.execute(sql`select ${commentColumns(viewerId)} from unnest(ARRAY[${ids}]) root(id)
    cross join lateral (select * from manga_comment child where child.parent_id=root.id order by child.created_at,child.id limit 4) c ${commentJoins}
    order by c.created_at,c.id`);
  return {
    items: rootPage.items.map((root) => ({
      ...root,
      replies: page(
        (replies.rows as Row[]).filter((row) => row.parent_id === root.id),
        3
      ),
    })),
    next: rootPage.next,
  };
}
