import { pgTable, serial, text, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { botsTable } from "./bots";
import { viewersTable } from "./viewers";

export const referralsTable = pgTable("referrals", {
  id: serial("id").primaryKey(),
  botId: integer("bot_id").notNull().references(() => botsTable.id, { onDelete: "cascade" }),
  referrerViewerId: integer("referrer_viewer_id").notNull().references(() => viewersTable.id, { onDelete: "cascade" }),
  refereeViewerId: integer("referee_viewer_id").notNull().references(() => viewersTable.id, { onDelete: "cascade" }),
  refereePhoneHash: text("referee_phone_hash"),
  refereeIpHash: text("referee_ip_hash"),
  watchedSeconds: integer("watched_seconds").notNull().default(0),
  xpAwarded: boolean("xp_awarded").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertReferralSchema = createInsertSchema(referralsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertReferral = z.infer<typeof insertReferralSchema>;
export type Referral = typeof referralsTable.$inferSelect;
