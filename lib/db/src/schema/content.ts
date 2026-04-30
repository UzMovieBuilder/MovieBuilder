import { pgTable, serial, text, integer, timestamp, boolean, varchar, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { botsTable } from "./bots";

export const moviesTable = pgTable("movies", {
  id: serial("id").primaryKey(),
  botId: integer("bot_id").notNull().references(() => botsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  year: integer("year"),
  country: text("country"),
  language: text("language"),
  durationMin: integer("duration_min"),
  genres: text("genres").array(),
  rating: decimal("rating", { precision: 3, scale: 1 }),
  tmdbId: integer("tmdb_id"),
  posterFileId: text("poster_file_id"),
  posterUrl: text("poster_url"),
  trailerUrl: text("trailer_url"),
  videoFileId: text("video_file_id"),
  videoQuality: varchar("video_quality", { length: 8 }),
  isPremium: boolean("is_premium").notNull().default(false),
  isPremiumLockedByOwner: boolean("is_premium_locked_by_owner").notNull().default(false),
  viewsCount: integer("views_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertMovieSchema = createInsertSchema(moviesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertMovie = z.infer<typeof insertMovieSchema>;
export type Movie = typeof moviesTable.$inferSelect;
