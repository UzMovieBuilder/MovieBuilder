import { pgTable, serial, text, integer, timestamp, boolean, decimal, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { botsTable } from "./bots";

export const seriesTable = pgTable("series", {
  id: serial("id").primaryKey(),
  botId: integer("bot_id").notNull().references(() => botsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  year: integer("year"),
  country: text("country"),
  language: text("language"),
  genres: text("genres").array(),
  rating: decimal("rating", { precision: 3, scale: 1 }),
  tmdbId: integer("tmdb_id"),
  posterFileId: text("poster_file_id"),
  posterUrl: text("poster_url"),
  isPremium: boolean("is_premium").notNull().default(false),
  isCompleted: boolean("is_completed").notNull().default(false),
  nextEpisodeAt: timestamp("next_episode_at", { withTimezone: true }),
  viewsCount: integer("views_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const seriesSeasonsTable = pgTable(
  "series_seasons",
  {
    id: serial("id").primaryKey(),
    seriesId: integer("series_id").notNull().references(() => seriesTable.id, { onDelete: "cascade" }),
    seasonNumber: integer("season_number").notNull(),
    title: text("title"),
    posterFileId: text("poster_file_id"),
    posterUrl: text("poster_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    seriesSeasonUnique: uniqueIndex("series_seasons_series_season_unique").on(
      t.seriesId,
      t.seasonNumber,
    ),
  }),
);

export const seriesEpisodesTable = pgTable(
  "series_episodes",
  {
    id: serial("id").primaryKey(),
    seasonId: integer("season_id").notNull().references(() => seriesSeasonsTable.id, { onDelete: "cascade" }),
    episodeNumber: integer("episode_number").notNull(),
    title: text("title"),
    videoFileId: text("video_file_id"),
    durationMin: integer("duration_min"),
    posterFileId: text("poster_file_id"),
    posterUrl: text("poster_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    seasonEpisodeUnique: uniqueIndex("series_episodes_season_episode_unique").on(
      t.seasonId,
      t.episodeNumber,
    ),
  }),
);

export const insertSeriesSchema = createInsertSchema(seriesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSeries = z.infer<typeof insertSeriesSchema>;
export type Series = typeof seriesTable.$inferSelect;

export const insertSeriesSeasonSchema = createInsertSchema(seriesSeasonsTable).omit({ id: true, createdAt: true });
export type InsertSeriesSeason = z.infer<typeof insertSeriesSeasonSchema>;
export type SeriesSeason = typeof seriesSeasonsTable.$inferSelect;

export const insertSeriesEpisodeSchema = createInsertSchema(seriesEpisodesTable).omit({ id: true, createdAt: true });
export type InsertSeriesEpisode = z.infer<typeof insertSeriesEpisodeSchema>;
export type SeriesEpisode = typeof seriesEpisodesTable.$inferSelect;
