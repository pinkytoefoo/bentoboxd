import { relations } from "drizzle-orm";
import { pgTable, text, integer, boolean, timestamp, primaryKey, index } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export const stashStatus = ["reading", "completed", "planned", "dropped"] as const;
export type StashStatus = (typeof stashStatus)[number];

export const manga = pgTable("manga", {
  id: integer("id").primaryKey(),
  title: text("title").notNull(),
  cover: text("cover").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const mangaEntry = pgTable(
  "manga_entry",
  {
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    mangaId: integer("manga_id").notNull().references(() => manga.id),
    status: text("status", { enum: stashStatus }).notNull().default("planned"),
    isFavorite: boolean("is_favorite").notNull().default(false), // next up todo
    rating: integer("rating"), // for future
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.mangaId] }),
    index("manga_entry_user_idx").on(t.userId),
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