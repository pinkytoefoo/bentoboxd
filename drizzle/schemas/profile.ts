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
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";
import { manga } from "./manga";

export const userProfile = pgTable(
  "user_profile",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    displayName: text("display_name").notNull(),
    bio: text("bio").notNull().default(""),
    avatar: text("avatar"),
    avatarOverride: boolean("avatar_override").notNull().default(false),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    check(
      "user_profile_name_length",
      sql`char_length(${t.displayName}) between 1 and 60`
    ),
    check("user_profile_bio_length", sql`char_length(${t.bio}) <= 500`),
    check(
      "user_profile_avatar_length",
      sql`octet_length(${t.avatar}) <= 280000`
    ),
  ]
);

export const profilePin = pgTable(
  "profile_pin",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    slot: integer("slot").notNull(),
    mangaId: integer("manga_id")
      .notNull()
      .references(() => manga.id),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.slot] }),
    unique("profile_pin_user_manga").on(t.userId, t.mangaId),
    check("profile_pin_slot_range", sql`${t.slot} between 0 and 3`),
    index("profile_pin_manga_idx").on(t.mangaId),
  ]
);

export const profileRequestLimit = pgTable(
  "profile_request_limit",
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
