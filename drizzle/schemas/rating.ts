import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";
import { manga } from "./manga";

export const mangaRating = pgTable(
  "manga_rating",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    mangaId: integer("manga_id")
      .notNull()
      .references(() => manga.id),
    score: integer("score").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.mangaId] }),
    check("manga_rating_score_range", sql`${t.score} between 1 and 10`),
    index("manga_rating_profile_idx").on(
      t.userId,
      t.updatedAt.desc(),
      t.mangaId.desc()
    ),
    index("manga_rating_manga_idx").on(t.mangaId),
  ]
);

export const mangaRatingStats = pgTable(
  "manga_rating_stats",
  {
    mangaId: integer("manga_id")
      .primaryKey()
      .references(() => manga.id),
    ratingSum: bigint("rating_sum", { mode: "number" }).notNull().default(0),
    ratingCount: bigint("rating_count", { mode: "number" })
      .notNull()
      .default(0),
    buckets: bigint("buckets", { mode: "number" })
      .array()
      .notNull()
      .default(sql`ARRAY[0,0,0,0,0,0,0,0,0,0]::bigint[]`),
  },
  (t) => [
    check(
      "manga_rating_stats_valid",
      sql`${t.ratingCount} >= 0 and ${t.ratingSum} >= ${t.ratingCount} and ${t.ratingSum} <= 10 * ${t.ratingCount} and cardinality(${t.buckets}) = 10 and 0 <= all(${t.buckets})`
    ),
  ]
);

export const ratingWriteLimit = pgTable("rating_write_limit", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  windowStart: timestamp("window_start", { withTimezone: true })
    .notNull()
    .defaultNow(),
  requests: integer("requests").notNull().default(1),
});
