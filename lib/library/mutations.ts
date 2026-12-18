import { and, eq, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { mangaEntry } from "@/drizzle/schemas/manga";
import { libraryMutationInput } from "./validation";

// Identity is supplied by the authenticated server action, never by the client.
export async function mutateLibrary(
  userId: string,
  input: unknown,
  database = db
) {
  const parsed = libraryMutationInput.safeParse(input);
  if (!parsed.success) return { error: "Invalid library entry." };
  const { mangaId, status } = parsed.data;
  return database.transaction(async (tx) => {
    const limit = await tx.execute(
      sql`insert into library_write_limit(user_id) values(${userId}) on conflict(user_id) do update set requests=case when library_write_limit.window_start<now()-interval '1 minute' then 1 else least(library_write_limit.requests+1,61) end,window_start=case when library_write_limit.window_start<now()-interval '1 minute' then now() else library_write_limit.window_start end returning requests`
    );
    if (Number(limit.rows[0].requests) > 60)
      return { error: "Too many changes. Please wait a minute." };
    const owner = and(
      eq(mangaEntry.userId, userId),
      eq(mangaEntry.mangaId, mangaId)
    );
    if (status === null) {
      await tx.delete(mangaEntry).where(owner);
      return { ok: true };
    }
    const changed = await tx
      .update(mangaEntry)
      .set({
        status,
        updatedAt: sql`case when ${mangaEntry.status}<>${status} then now() else ${mangaEntry.updatedAt} end`,
      })
      .where(owner)
      .returning({ id: mangaEntry.mangaId });
    return changed.length
      ? { ok: true }
      : {
          error:
            "This manga is no longer in your library. Refresh and try again.",
        };
  });
}
