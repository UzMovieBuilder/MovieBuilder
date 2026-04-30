import { pgTable, serial, text, bigint, integer, timestamp, boolean, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { botsTable } from "./bots";

export const viewersTable = pgTable("viewers", {
  id: serial("id").primaryKey(),
  telegramId: bigint("telegram_id", { mode: "bigint" }).notNull().unique(),
  username: text("username"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  avatarUrl: text("avatar_url"),
  lv: integer("lv").notNull().default(1),
  xp: integer("xp").notNull().default(0),
  phoneHash: text("phone_hash"),
  ipHash: text("ip_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const botViewersTable = pgTable(
  "bot_viewers",
  {
    id: serial("id").primaryKey(),
    botId: integer("bot_id").notNull().references(() => botsTable.id, { onDelete: "cascade" }),
    viewerId: integer("viewer_id").notNull().references(() => viewersTable.id, { onDelete: "cascade" }),
    premiumUntil: timestamp("premium_until", { withTimezone: true }),
    premiumPriceLockedUzs: integer("premium_price_locked_uzs"),
    isBanned: boolean("is_banned").notNull().default(false),
    bannedAt: timestamp("banned_at", { withTimezone: true }),
    banReason: text("ban_reason"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    botViewerUnique: uniqueIndex("bot_viewers_bot_viewer_unique").on(table.botId, table.viewerId),
  }),
);

export const insertViewerSchema = createInsertSchema(viewersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertViewer = z.infer<typeof insertViewerSchema>;
export type Viewer = typeof viewersTable.$inferSelect;

export const insertBotViewerSchema = createInsertSchema(botViewersTable).omit({ id: true, joinedAt: true });
export type InsertBotViewer = z.infer<typeof insertBotViewerSchema>;
export type BotViewer = typeof botViewersTable.$inferSelect;
