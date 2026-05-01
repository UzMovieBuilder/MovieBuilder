import { pgTable, serial, text, bigint, timestamp, boolean, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ownersTable = pgTable("owners", {
  id: serial("id").primaryKey(),
  telegramId: bigint("telegram_id", { mode: "bigint" }).notNull().unique(),
  username: text("username"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  tariff: varchar("tariff", { length: 16 }).notNull().default("BEPUL"),
  humoCardLast4: varchar("humo_card_last4", { length: 4 }),
  humoCardEncrypted: text("humo_card_encrypted"),
  trustedTelegramId: bigint("trusted_telegram_id", { mode: "bigint" }),
  trustedUsername: text("trusted_username"),
  trialUsedAt: timestamp("trial_used_at", { withTimezone: true }),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  tariffExpiresAt: timestamp("tariff_expires_at", { withTimezone: true }),
  pendingTariff: varchar("pending_tariff", { length: 16 }),
  recoveryPhone: varchar("recovery_phone", { length: 24 }),
  passportStatus: varchar("passport_status", { length: 16 }).notNull().default("none"),
  payoutHidden: boolean("payout_hidden").notNull().default(false),
  isFounder: boolean("is_founder").notNull().default(false),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertOwnerSchema = createInsertSchema(ownersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertOwner = z.infer<typeof insertOwnerSchema>;
export type Owner = typeof ownersTable.$inferSelect;
