import { sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { isAdminId, type ModerationInput } from "./policy";

// Internal service: callers must verify a live admin session first. Check again here
// so an accidental new caller cannot supply an ordinary account as the actor.
export async function applyModeration(
  actorId: string,
  input: ModerationInput,
  database = db
) {
  if (!isAdminId(actorId)) throw new Error("Admin access required.");
  if (
    (input.action === "suspend" || input.action === "unsuspend") &&
    isAdminId(input.id)
  )
    throw new Error("Admin accounts cannot be suspended here.");
  return database.transaction(async (tx) => {
    const activeActor = await tx.execute(
      sql`select u.id from "user" u where u.id=${actorId} and not exists(select 1 from comment_suspension s where s.user_id=u.id) for share of u`
    );
    if (!activeActor.rows.length) throw new Error("Admin access required.");
    let affected;
    if (input.action === "hide") {
      affected = await tx.execute(
        sql`update manga_comment set body='',hidden_at=now(),updated_at=now() where id=${input.id}::uuid and hidden_at is null returning id`
      );
      await tx.execute(
        sql`update comment_report set status='resolved' where comment_id=${input.id}::uuid and status='open'`
      );
      await tx.execute(
        sql`update comment_flag set status='resolved' where comment_id=${input.id}::uuid and status='open'`
      );
    } else if (input.action === "dismiss") {
      affected = await tx.execute(
        sql`update comment_report set status='dismissed' where id=${input.id}::uuid and status='open' returning id`
      );
    } else if (input.action === "dismiss_flag") {
      affected = await tx.execute(
        sql`update comment_flag set status='dismissed' where id=${input.id}::uuid and status='open' returning id`
      );
    } else {
      const target = await tx.execute(
        sql`select id from "user" where id=${input.id} for update`
      );
      if (!target.rows.length) throw new Error("User no longer exists.");
      if (input.action === "suspend") {
        affected = await tx.execute(
          sql`insert into comment_suspension(user_id) values(${input.id}) on conflict do nothing returning user_id`
        );
        await tx.execute(sql`delete from session where user_id=${input.id}`);
      } else
        affected = await tx.execute(
          sql`delete from comment_suspension where user_id=${input.id} returning user_id`
        );
    }
    if (!affected.rows.length) return { changed: false };
    await tx.execute(
      sql`insert into moderation_audit(actor_id,action,target_id,reason) values(${actorId},${input.action},${input.id},${input.reason})`
    );
    return { changed: true };
  });
}
