import { pgTable, serial, text, integer, varchar, timestamp, index, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const authSessionsTable = pgTable(
  "auth_sessions",
  {
    id: serial("id").primaryKey(),
    nonce: varchar("nonce", { length: 48 }).notNull().unique(),
    status: varchar("status", { length: 16 }).notNull().default("pending"),
    ownerId: integer("owner_id"),
    userAgent: text("user_agent"),
    ipAddress: varchar("ip_address", { length: 64 }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("auth_sessions_nonce_idx").on(t.nonce), index("auth_sessions_status_idx").on(t.status)],
);

export const insertAuthSessionSchema = createInsertSchema(authSessionsTable).omit({ id: true, createdAt: true });
export type InsertAuthSession = z.infer<typeof insertAuthSessionSchema>;
export type AuthSession = typeof authSessionsTable.$inferSelect;

export const tariffPaymentsTable = pgTable(
  "tariff_payments",
  {
    id: serial("id").primaryKey(),
    ownerId: integer("owner_id").notNull(),
    fromTariff: varchar("from_tariff", { length: 16 }).notNull(),
    toTariff: varchar("to_tariff", { length: 16 }).notNull(),
    amountUzs: integer("amount_uzs").notNull(),
    receiptFileId: text("receipt_file_id"),
    receiptUrl: text("receipt_url"),
    status: varchar("status", { length: 16 }).notNull().default("pending"),
    rejectReason: text("reject_reason"),
    reviewedByAdminId: integer("reviewed_by_admin_id"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tariff_payments_owner_idx").on(t.ownerId), index("tariff_payments_status_idx").on(t.status)],
);

export const insertTariffPaymentSchema = createInsertSchema(tariffPaymentsTable).omit({ id: true, createdAt: true });
export type InsertTariffPayment = z.infer<typeof insertTariffPaymentSchema>;
export type TariffPayment = typeof tariffPaymentsTable.$inferSelect;

export const ownerPayoutsTable = pgTable(
  "owner_payouts",
  {
    id: serial("id").primaryKey(),
    ownerId: integer("owner_id").notNull(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    grossUzs: integer("gross_uzs").notNull(),
    commissionPct: integer("commission_pct").notNull(),
    commissionUzs: integer("commission_uzs").notNull(),
    netUzs: integer("net_uzs").notNull(),
    cardLast4: varchar("card_last4", { length: 4 }),
    status: varchar("status", { length: 16 }).notNull().default("pending"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("owner_payouts_owner_idx").on(t.ownerId),
    index("owner_payouts_status_idx").on(t.status),
    uniqueIndex("owner_payouts_owner_period_uniq").on(t.ownerId, t.periodStart, t.periodEnd),
  ],
);

export const insertOwnerPayoutSchema = createInsertSchema(ownerPayoutsTable).omit({ id: true, createdAt: true });
export type InsertOwnerPayout = z.infer<typeof insertOwnerPayoutSchema>;
export type OwnerPayout = typeof ownerPayoutsTable.$inferSelect;
