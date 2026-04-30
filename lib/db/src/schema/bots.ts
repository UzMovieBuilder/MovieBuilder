import { pgTable, serial, text, integer, bigint, timestamp, boolean, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { ownersTable } from "./owners";

export const botsTable = pgTable("bots", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => ownersTable.id, { onDelete: "cascade" }),
  botTokenEncrypted: text("bot_token_encrypted").notNull(),
  botUsername: text("bot_username").notNull().unique(),
  botName: text("bot_name").notNull(),
  logoUrl: text("logo_url"),
  slogan: text("slogan"),
  premiumPriceUzs: integer("premium_price_uzs").notNull().default(15000),
  defaultStartMode: varchar("default_start_mode", { length: 24 }).notNull().default("mini_app"),
  greetingText: text("greeting_text"),
  isActive: boolean("is_active").notNull().default(true),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const botChannelsTable = pgTable("bot_channels", {
  id: serial("id").primaryKey(),
  botId: integer("bot_id").notNull().references(() => botsTable.id, { onDelete: "cascade" }),
  telegramChannelId: bigint("telegram_channel_id", { mode: "bigint" }).notNull(),
  channelTitle: text("channel_title").notNull(),
  channelUsername: text("channel_username"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertBotSchema = createInsertSchema(botsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBot = z.infer<typeof insertBotSchema>;
export type Bot = typeof botsTable.$inferSelect;

export const insertBotChannelSchema = createInsertSchema(botChannelsTable).omit({ id: true, createdAt: true });
export type InsertBotChannel = z.infer<typeof insertBotChannelSchema>;
export type BotChannel = typeof botChannelsTable.$inferSelect;
