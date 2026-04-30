import { pgTable, serial, integer, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { botsTable } from "./bots";
import { ownersTable } from "./owners";

export const commissionsTable = pgTable("commissions", {
  id: serial("id").primaryKey(),
  botId: integer("bot_id").notNull().references(() => botsTable.id, { onDelete: "cascade" }),
  ownerId: integer("owner_id").notNull().references(() => ownersTable.id, { onDelete: "cascade" }),
  periodMonth: varchar("period_month", { length: 7 }).notNull(),
  premiumRevenueUzs: integer("premium_revenue_uzs").notNull().default(0),
  commissionRateBps: integer("commission_rate_bps").notNull(),
  commissionAmountUzs: integer("commission_amount_uzs").notNull().default(0),
  ownerPayoutUzs: integer("owner_payout_uzs").notNull().default(0),
  carriedOverUzs: integer("carried_over_uzs").notNull().default(0),
  payoutStatus: varchar("payout_status", { length: 16 }).notNull().default("pending"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCommissionSchema = createInsertSchema(commissionsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCommission = z.infer<typeof insertCommissionSchema>;
export type Commission = typeof commissionsTable.$inferSelect;
