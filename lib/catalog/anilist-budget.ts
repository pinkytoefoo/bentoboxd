import { sql } from "drizzle-orm";
import { db } from "@/drizzle/db";

export async function reserveAniListRequest(database = db) {
  // Admit six requests immediately, then replenish one every 2.5 seconds.
  const result = await database.execute(sql`
    INSERT INTO catalog_request_budget(provider, next_request_at)
    VALUES ('anilist', statement_timestamp() + interval '2.5 seconds')
    ON CONFLICT(provider) DO UPDATE
      SET next_request_at = greatest(catalog_request_budget.next_request_at, statement_timestamp()) + interval '2.5 seconds'
      WHERE catalog_request_budget.next_request_at <= statement_timestamp() + interval '12.5 seconds'
        AND (catalog_request_budget.retry_after IS NULL OR catalog_request_budget.retry_after <= statement_timestamp())
    RETURNING provider
  `);
  return result.rows.length === 1;
}

export async function pauseAniListRequests(
  retryAfter: string | null,
  database = db
) {
  const seconds =
    retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : null;
  const date = retryAfter && seconds === null ? Date.parse(retryAfter) : NaN;
  const now = Date.now();
  const requestedUntil = seconds === null ? date : now + seconds * 1000;
  const until =
    Number.isFinite(requestedUntil) && requestedUntil <= 8.64e15
      ? new Date(Math.max(requestedUntil, now))
      : new Date(now + 60_000);
  await database.execute(sql`
    UPDATE catalog_request_budget
      SET retry_after = greatest(retry_after, ${until.toISOString()}::timestamptz)
      WHERE provider = 'anilist'
  `);
}
