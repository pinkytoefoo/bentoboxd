import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { mangaComment } from "./comment";
export const commentFlag = pgTable(
  "comment_flag",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    commentId: uuid("comment_id")
      .notNull()
      .references(() => mangaComment.id, { onDelete: "cascade" }),
    contentHash: text("content_hash").notNull(),
    flaggedBody: text("flagged_body").notNull(),
    reasons: text("reasons").array().notNull(),
    status: text("status", {
      enum: ["open", "resolved", "dismissed", "superseded"],
    })
      .notNull()
      .default("open"),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("comment_flag_revision_once").on(t.commentId, t.contentHash),
    index("comment_flag_queue_idx").on(t.status, t.createdAt, t.id),
    check(
      "comment_flag_reasons_check",
      sql`cardinality(${t.reasons})>0 and ${t.reasons} <@ ARRAY['profanity','duplicate','excessive_links']::text[]`
    ),
    check(
      "comment_flag_status_check",
      sql`${t.status} in ('open','resolved','dismissed','superseded')`
    ),
  ]
);
