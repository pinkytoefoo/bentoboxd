import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";
import { manga } from "./manga";

export const mangaComment = pgTable(
  "manga_comment",
  {
    id: uuid("id").primaryKey(),
    kind: text("kind", { enum: ["comment", "review"] })
      .notNull()
      .default("comment"),
    mangaId: integer("manga_id")
      .notNull()
      .references(() => manga.id),
    authorId: text("author_id").references(() => user.id, {
      onDelete: "set null",
    }),
    parentId: uuid("parent_id").references((): AnyPgColumn => mangaComment.id),
    body: text("body").notNull(),
    moderationFingerprint: text("moderation_fingerprint"),
    isSpoiler: boolean("is_spoiler").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, precision: 3 })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, precision: 3 }),
    hiddenAt: timestamp("hidden_at", { withTimezone: true, precision: 3 }),
  },
  (t) => [
    check(
      "manga_comment_kind_valid",
      sql`${t.kind} in ('comment','review') and (${t.kind} = 'comment' or ${t.parentId} is null)`
    ),
    uniqueIndex("manga_review_author_once")
      .on(t.authorId, t.mangaId)
      .where(
        sql`${t.kind} = 'review' and ${t.deletedAt} is null and ${t.hiddenAt} is null`
      ),
    index("manga_review_profile_idx")
      .on(t.authorId, t.createdAt.desc(), t.id.desc())
      .where(
        sql`${t.kind} = 'review' and ${t.deletedAt} is null and ${t.hiddenAt} is null`
      ),
    index("manga_review_manga_idx")
      .on(t.mangaId, t.createdAt.desc(), t.id.desc())
      .where(
        sql`${t.kind} = 'review' and ${t.deletedAt} is null and ${t.hiddenAt} is null`
      ),
    check(
      "manga_comment_body_valid",
      sql`((${t.deletedAt} is not null or ${t.hiddenAt} is not null) and ${t.body} = '') or (${t.deletedAt} is null and ${t.hiddenAt} is null and char_length(trim(${t.body})) between 1 and 3000)`
    ),
    index("manga_comment_roots_idx")
      .on(t.mangaId, t.createdAt.desc(), t.id.desc())
      .where(sql`${t.parentId} is null`),
    index("manga_comment_replies_idx").on(t.parentId, t.createdAt, t.id),
    index("manga_comment_author_idx").on(t.authorId),
    index("manga_comment_duplicate_idx")
      .on(t.authorId, t.moderationFingerprint, t.updatedAt.desc())
      .where(sql`${t.deletedAt} is null and ${t.hiddenAt} is null`),
  ]
);
export const commentReport = pgTable(
  "comment_report",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    commentId: uuid("comment_id")
      .notNull()
      .references(() => mangaComment.id, { onDelete: "cascade" }),
    reporterId: text("reporter_id").references(() => user.id, {
      onDelete: "set null",
    }),
    reason: text("reason", {
      enum: ["spam", "harassment", "spoilers", "other"],
    }).notNull(),
    details: text("details").notNull().default(""),
    reportedBody: text("reported_body").notNull(),
    status: text("status", { enum: ["open", "resolved", "dismissed"] })
      .notNull()
      .default("open"),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("comment_report_once").on(t.commentId, t.reporterId),
    index("comment_report_queue_idx").on(t.status, t.createdAt),
    check(
      "comment_report_reason_check",
      sql`${t.reason} in ('spam','harassment','spoilers','other')`
    ),
    check(
      "comment_report_details_check",
      sql`char_length(${t.details}) <= 500`
    ),
    check(
      "comment_report_status_check",
      sql`${t.status} in ('open','resolved','dismissed')`
    ),
  ]
);
export const commentRequestLimit = pgTable(
  "comment_request_limit",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    scope: text("scope").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true })
      .notNull()
      .defaultNow(),
    requests: integer("requests").notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.userId, t.scope] })]
);
export const commentSuspension = pgTable("comment_suspension", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
