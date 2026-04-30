import { pgTable, serial, text, integer, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { botsTable } from "./bots";
import { viewersTable } from "./viewers";
import { adminsTable } from "./admins";

export const bansTable = pgTable(
  "bans",
  {
    id: serial("id").primaryKey(),
    botId: integer("bot_id").notNull().references(() => botsTable.id, { onDelete: "cascade" }),
    viewerId: integer("viewer_id").notNull().references(() => viewersTable.id, { onDelete: "cascade" }),
    bannedByAdminId: integer("banned_by_admin_id").references(() => adminsTable.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    wasPremium: boolean("was_premium").notNull().default(false),
    refundUzs: integer("refund_uzs").notNull().default(0),
    isFalseBan: boolean("is_false_ban").notNull().default(false),
    penaltyUzs: integer("penalty_uzs").notNull().default(0),
    // null = permanent; non-null = expiry timestamp (e.g. 30-day ban for fake check)
    bannedUntil: timestamp("banned_until", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    viewerIdx: index("bans_viewer_idx").on(table.viewerId),
    botViewerIdx: index("bans_bot_viewer_idx").on(table.botId, table.viewerId),
  }),
);

export const insertBanSchema = createInsertSchema(bansTable).omit({ id: true, createdAt: true });
export type InsertBan = z.infer<typeof insertBanSchema>;
export type Ban = typeof bansTable.$inferSelect;
