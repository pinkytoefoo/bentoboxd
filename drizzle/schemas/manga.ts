import { relations } from "drizzle-orm";
import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export const STASH_STATUS = [
  "reading",
  "completed",
  "planned",
  "dropped",
] as const;
export type StashStatus = (typeof STASH_STATUS)[number];

export const PROVIDERS = [
  "mangabaka",
  "anilist"
] as const;
export type Provider = (typeof PROVIDERS)[number];

export const manga = pgTable("manga", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  title: text("title").notNull(),
  cover: text("cover").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Internal IDs stay stable; external catalog IDs live in this mapping table.
export const mangaSource = pgTable(
  "manga_source",
  {
    provider: text("provider", { enum: PROVIDERS }).notNull(),
    externalId: text("external_id").notNull(),
    mangaId: integer("manga_id")
      .notNull()
      .references(() => manga.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.provider, t.externalId] }),
    index("manga_source_manga_idx").on(t.mangaId),
  ]
);

export const mangaEntry = pgTable(
  "manga_entry",
  {
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    mangaId: integer("manga_id").notNull().references(() => manga.id),
    status: text("status", { enum: STASH_STATUS }).notNull().default("planned"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.mangaId] }),
    index("manga_entry_user_idx").on(t.userId),
    index("manga_entry_recent_idx").on(t.userId,t.updatedAt.desc(),t.mangaId.desc()),
    index("manga_entry_status_recent_idx").on(t.userId,t.status,t.updatedAt.desc(),t.mangaId.desc()),
  ]
);

export const mangaRelations = relations(manga, ({ many }) => ({
  entries: many(mangaEntry),
}));

export const mangaEntryRelations = relations(mangaEntry, ({ one }) => ({
  user: one(user, {
    fields: [mangaEntry.userId],
    references: [user.id],
  }),
  manga: one(manga, {
    fields: [mangaEntry.mangaId],
    references: [manga.id],
  }),
}));
