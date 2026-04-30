import { pgTable, serial, text, integer, bigint, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { botsTable } from "./bots";
import { viewersTable } from "./viewers";

export const paymentsTable = pgTable("payments", {
  id: serial("id").primaryKey(),
  ticketNumber: integer("ticket_number").notNull().unique(),
  botId: integer("bot_id").notNull().references(() => botsTable.id, { onDelete: "cascade" }),
  viewerId: integer("viewer_id").notNull().references(() => viewersTable.id, { onDelete: "cascade" }),
  amountUzs: integer("amount_uzs").notNull(),
  duration: varchar("duration", { length: 16 }).notNull(),
  screenshotFileId: text("screenshot_file_id"),
  status: varchar("status", { length: 16 }).notNull().default("pending"),
  rejectReason: text("reject_reason"),
  decidedByTelegramId: bigint("decided_by_telegram_id", { mode: "bigint" }),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const premiumSubscriptionsTable = pgTable("premium_subscriptions", {
  id: serial("id").primaryKey(),
  botId: integer("bot_id").notNull().references(() => botsTable.id, { onDelete: "cascade" }),
  viewerId: integer("viewer_id").notNull().references(() => viewersTable.id, { onDelete: "cascade" }),
  paymentId: integer("payment_id").references(() => paymentsTable.id, { onDelete: "set null" }),
  duration: varchar("duration", { length: 16 }).notNull(),
  priceUzs: integer("price_uzs").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull().defaultNow(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPaymentSchema = createInsertSchema(paymentsTable).omit({ id: true, createdAt: true });
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof paymentsTable.$inferSelect;

export const insertPremiumSubscriptionSchema = createInsertSchema(premiumSubscriptionsTable).omit({ id: true, createdAt: true });
export type InsertPremiumSubscription = z.infer<typeof insertPremiumSubscriptionSchema>;
export type PremiumSubscription = typeof premiumSubscriptionsTable.$inferSelect;
