import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const catalogRequestBudget = pgTable("catalog_request_budget", {
  provider: text("provider").primaryKey(),
  nextRequestAt: timestamp("next_request_at", { withTimezone: true }).notNull(),
  retryAfter: timestamp("retry_after", { withTimezone: true }),
});
