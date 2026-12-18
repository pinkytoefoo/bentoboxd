import { sql } from "drizzle-orm";
import { db } from "@/drizzle/db";

export async function getFlagQueue(
  status: "open" | "resolved" | "dismissed" | "superseded",
  after: { date: string; id: string } | null
) {
  const result =
    await db.execute(sql`select f.id,f.comment_id,f.reasons,f.flagged_body,f.status,f.created_at,c.kind,c.manga_id,m.title,c.author_id,c.body,c.deleted_at,c.hidden_at,u.username,
    exists(select 1 from comment_suspension s where s.user_id=c.author_id) as suspended
    from comment_flag f join manga_comment c on c.id=f.comment_id join manga m on m.id=c.manga_id left join "user" u on u.id=c.author_id
    where f.status=${status} ${after ? sql`and (f.created_at,f.id)>(${after.date}::timestamptz,${after.id}::uuid)` : sql``} order by f.created_at,f.id limit 21`);
  return result.rows as {
    id: string;
    comment_id: string;
    reasons: string[];
    flagged_body: string;
    kind: "comment" | "review";
    status: string;
    created_at: string;
    manga_id: number;
    title: string;
    author_id: string | null;
    body: string;
    deleted_at: string | null;
    hidden_at: string | null;
    username: string | null;
    suspended: boolean;
  }[];
}

// These queries are called only after getAdmin() succeeds. Never import into a
// public page or expose them as server actions without that check.
export async function getReportQueue(
  status: "open" | "resolved" | "dismissed",
  after: { date: string; id: string } | null
) {
  const result =
    await db.execute(sql`select r.id,r.comment_id,r.reason,r.details,r.reported_body,r.status,r.created_at,
    c.kind,c.manga_id,m.title,c.author_id,c.body,c.deleted_at,c.hidden_at,u.username,u.name,
    reporter.username as reporter,exists(select 1 from comment_suspension s where s.user_id=c.author_id) as suspended
    from comment_report r join manga_comment c on c.id=r.comment_id join manga m on m.id=c.manga_id
    left join "user" u on u.id=c.author_id left join "user" reporter on reporter.id=r.reporter_id
    where r.status=${status} ${after ? sql`and (r.created_at,r.id)>(${after.date}::timestamptz,${after.id}::uuid)` : sql``}
    order by r.created_at,r.id limit 21`);
  return result.rows as {
    id: string;
    comment_id: string;
    reason: string;
    details: string;
    reported_body: string;
    kind: "comment" | "review";
    status: string;
    created_at: string;
    manga_id: number;
    title: string;
    author_id: string | null;
    body: string;
    deleted_at: string | null;
    hidden_at: string | null;
    username: string | null;
    name: string | null;
    reporter: string | null;
    suspended: boolean;
  }[];
}

export async function findModerationUsers(query: string, after: string | null) {
  if (query) {
    // Search usernames literally: wildcard characters supplied by users are not patterns.
    const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
    const result = await db.execute(
      sql`select u.id,u.username,u.name,s.created_at from "user" u left join comment_suspension s on s.user_id=u.id where u.username ilike ${pattern} order by u.username,u.id limit 25`
    );
    return result.rows as {
      id: string;
      username: string | null;
      name: string;
      created_at: string | null;
    }[];
  }
  const result = await db.execute(
    sql`select u.id,u.username,u.name,s.created_at from comment_suspension s join "user" u on u.id=s.user_id ${after ? sql`where u.id>${after}` : sql``} order by u.id limit 26`
  );
  return result.rows as {
    id: string;
    username: string | null;
    name: string;
    created_at: string | null;
  }[];
}

export async function getModerationHistory() {
  const result = await db.execute(
    sql`select a.id,a.action,a.target_id,a.reason,a.created_at,coalesce(u.username,'Deleted admin') as actor from moderation_audit a left join "user" u on u.id=a.actor_id order by a.created_at desc,a.id desc limit 20`
  );
  return result.rows as {
    id: string;
    action: string;
    target_id: string;
    reason: string;
    created_at: string;
    actor: string;
  }[];
}
