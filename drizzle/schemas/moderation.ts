import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export const moderationAudit = pgTable(
  "moderation_audit",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    action: text("action", {
      enum: ["hide", "dismiss", "dismiss_flag", "suspend", "unsuspend"],
    }).notNull(),
    targetId: text("target_id").notNull(),
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("moderation_audit_created_idx").on(t.createdAt.desc(), t.id.desc()),
    check(
      "moderation_audit_action_check",
      sql`${t.action} in ('hide','dismiss','dismiss_flag','suspend','unsuspend')`
    ),
    check(
      "moderation_audit_reason_check",
      sql`char_length(trim(${t.reason})) between 1 and 500`
    ),
  ]
);
