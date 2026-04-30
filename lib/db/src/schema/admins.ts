import { pgTable, serial, text, integer, bigint, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { botsTable } from "./bots";

export const adminsTable = pgTable("admins", {
  id: serial("id").primaryKey(),
  botId: integer("bot_id").notNull().references(() => botsTable.id, { onDelete: "cascade" }),
  adminTelegramId: bigint("admin_telegram_id", { mode: "bigint" }),
  adminUsername: text("admin_username"),
  adminFirstName: text("admin_first_name"),
  role: varchar("role", { length: 16 }).notNull().default("KONTENT"),
  inviteToken: text("invite_token").unique(),
  inviteUsedAt: timestamp("invite_used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAdminSchema = createInsertSchema(adminsTable).omit({ id: true, createdAt: true });
export type InsertAdmin = z.infer<typeof insertAdminSchema>;
export type Admin = typeof adminsTable.$inferSelect;
