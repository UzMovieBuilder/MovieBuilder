import { Router, type IRouter } from "express";
import {
  db,
  botsTable,
  moviesTable,
  seriesTable,
  seriesSeasonsTable,
  seriesEpisodesTable,
  favoritesTable,
  watchHistoryTable,
  reviewsTable,
  viewersTable,
} from "@workspace/db";
import { and, asc, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import {
  ViewerToggleFavoriteBody,
  ViewerUpdateWatchHistoryBody,
  ViewerSearchQueryParams,
  ViewerPlayBody,
} from "@workspace/api-zod";
import { requireViewer, viewerCtx } from "../middlewares/viewerAuth";
import { botManager } from "../bot/manager";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const FREE_DAILY_LIMIT = 10;

// Premium store gating: a bot may only sell Premium once it has uploaded
// at least this many premium items (premium movies + premium episodes).
// Until then, viewer-side Premium CTAs must be hidden so users are not
// charged for an empty library. Source: replit.md "Business Rules" §2.1B.
const PREMIUM_STORE_MIN_CONTENT = 30;

async function getPremiumStoreEnabled(botId: number): Promise<boolean> {
  const [movieRow] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(moviesTable)
    .where(and(eq(moviesTable.botId, botId), eq(moviesTable.isPremium, true)));
  const movieCount = movieRow?.n ?? 0;

  if (movieCount >= PREMIUM_STORE_MIN_CONTENT) return true;

  // Premium episodes count toward the threshold. An episode is premium when
  // its parent series is marked premium (episodes inherit series flags).
  const [epRow] = await db
    .select({ n: sql<number>`count(${seriesEpisodesTable.id})::int` })
    .from(seriesEpisodesTable)
    .innerJoin(
      seriesSeasonsTable,
      eq(seriesSeasonsTable.id, seriesEpisodesTable.seasonId),
    )
    .innerJoin(seriesTable, eq(seriesTable.id, seriesSeasonsTable.seriesId))
    .where(and(eq(seriesTable.botId, botId), eq(seriesTable.isPremium, true)));
  const epCount = epRow?.n ?? 0;

  return movieCount + epCount >= PREMIUM_STORE_MIN_CONTENT;
}

interface MovieRow {
  id: number;
  botId: number;
  title: string;
  description: string | null;
  year: number | null;
  country: string | null;
  language: string | null;
  durationMin: number | null;
  genres: string[] | null;
  rating: string | null;
  tmdbId: number | null;
  posterFileId: string | null;
  posterUrl: string | null;
  trailerUrl: string | null;
  videoFileId: string | null;
  videoQuality: string | null;
  isPremium: boolean;
  isPremiumLockedByOwner: boolean;
  viewsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

interface SeriesRow {
  id: number;
  botId: number;
  title: string;
  description: string | null;
  year: number | null;
  country: string | null;
  language: string | null;
  genres: string[] | null;
  rating: string | null;
  tmdbId: number | null;
  posterFileId: string | null;
  posterUrl: string | null;
  isPremium: boolean;
  isCompleted: boolean;
  nextEpisodeAt: Date | null;
  viewsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

function movieCard(m: MovieRow) {
  return {
    id: m.id,
    title: m.title,
    year: m.year,
    rating: m.rating,
    durationMin: m.durationMin,
    genres: m.genres,
    posterUrl: m.posterUrl,
    videoQuality: m.videoQuality,
    isPremium: m.isPremium,
    viewsCount: m.viewsCount,
  };
}

function fullMovie(m: MovieRow) {
  return {
    id: m.id,
    botId: m.botId,
    title: m.title,
    description: m.description,
    year: m.year,
    country: m.country,
    language: m.language,
    durationMin: m.durationMin,
    genres: m.genres,
    rating: m.rating,
    tmdbId: m.tmdbId,
    posterFileId: m.posterFileId,
    posterUrl: m.posterUrl,
    trailerUrl: m.trailerUrl,
    videoFileId: m.videoFileId,
    videoQuality: m.videoQuality,
    isPremium: m.isPremium,
    isPremiumLockedByOwner: m.isPremiumLockedByOwner,
    viewsCount: m.viewsCount,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

async function seriesCard(s: SeriesRow) {
  const counts = await db
    .select({
      seasonsCount: sql<number>`count(distinct ${seriesSeasonsTable.id})::int`,
      episodesCount: sql<number>`count(${seriesEpisodesTable.id})::int`,
    })
    .from(seriesSeasonsTable)
    .leftJoin(
      seriesEpisodesTable,
      eq(seriesEpisodesTable.seasonId, seriesSeasonsTable.id),
    )
    .where(eq(seriesSeasonsTable.seriesId, s.id));

  const c = counts[0] ?? { seasonsCount: 0, episodesCount: 0 };
  return {
    id: s.id,
    title: s.title,
    year: s.year,
    rating: s.rating,
    genres: s.genres,
    posterUrl: s.posterUrl,
    isPremium: s.isPremium,
    isCompleted: s.isCompleted,
    seasonsCount: c.seasonsCount,
    episodesCount: c.episodesCount,
    viewsCount: s.viewsCount,
  };
}

function fullSeries(s: SeriesRow) {
  return {
    id: s.id,
    botId: s.botId,
    title: s.title,
    description: s.description,
    year: s.year,
    country: s.country,
    language: s.language,
    genres: s.genres,
    rating: s.rating,
    tmdbId: s.tmdbId,
    posterFileId: s.posterFileId,
    posterUrl: s.posterUrl,
    isPremium: s.isPremium,
    isCompleted: s.isCompleted,
    nextEpisodeAt: s.nextEpisodeAt ? s.nextEpisodeAt.toISOString() : null,
    viewsCount: s.viewsCount,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}

function premiumStatus(premiumUntil: Date | null) {
  const isActive = !!(premiumUntil && premiumUntil.getTime() > Date.now());
  if (!isActive) {
    return { isActive: false, endsAt: null, daysLeft: null };
  }
  const ms = premiumUntil!.getTime() - Date.now();
  return {
    isActive: true,
    endsAt: premiumUntil!.toISOString(),
    daysLeft: Math.max(0, Math.ceil(ms / 86_400_000)),
  };
}

async function favoritesUsedToday(viewerId: number, botId: number) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const rows = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(favoritesTable)
    .where(
      and(
        eq(favoritesTable.viewerId, viewerId),
        eq(favoritesTable.botId, botId),
        gte(favoritesTable.createdAt, since),
      ),
    );
  return rows[0]?.c ?? 0;
}

async function hasAnySeries(botId: number): Promise<boolean> {
  const rows = await db
    .select({ id: seriesTable.id })
    .from(seriesTable)
    .where(eq(seriesTable.botId, botId))
    .limit(1);
  return rows.length > 0;
}

// ---------- Brand ----------
router.get("/viewer/bots/:botId/brand", requireViewer, async (req, res) => {
  const ctx = viewerCtx(req);
  res.json({
    botId: ctx.bot.id,
    name: ctx.bot.botName,
    username: ctx.bot.botUsername,
    logoUrl: ctx.bot.logoUrl,
    slogan: ctx.bot.slogan,
    accentColor: null,
    premiumPriceUzs: ctx.bot.premiumPriceUzs,
    hasSeries: await hasAnySeries(ctx.bot.id),
    communityGroupUrl: process.env.COMMUNITY_GROUP_URL?.trim() || null,
  });
});

// ---------- Home ----------
router.get("/viewer/bots/:botId/home", requireViewer, async (req, res) => {
  const ctx = viewerCtx(req);
  const botId = ctx.bot.id;

  const [recommended, top, neu, latestSeries] = await Promise.all([
    db
      .select()
      .from(moviesTable)
      .where(eq(moviesTable.botId, botId))
      .orderBy(desc(moviesTable.rating), desc(moviesTable.viewsCount))
      .limit(10),
    db
      .select()
      .from(moviesTable)
      .where(eq(moviesTable.botId, botId))
      .orderBy(desc(moviesTable.viewsCount))
      .limit(10),
    db
      .select()
      .from(moviesTable)
      .where(eq(moviesTable.botId, botId))
      .orderBy(desc(moviesTable.createdAt))
      .limit(10),
    db
      .select()
      .from(seriesTable)
      .where(eq(seriesTable.botId, botId))
      .orderBy(desc(seriesTable.createdAt))
      .limit(10),
  ]);

  const seriesCards = await Promise.all(latestSeries.map(seriesCard));
  const premiumStoreEnabled = await getPremiumStoreEnabled(botId);

  res.json({
    premium: premiumStatus(ctx.botViewer.premiumUntil),
    // Banner only when viewer is not premium AND the bot is allowed to sell.
    bannerEnabled: !ctx.isPremiumActive && premiumStoreEnabled,
    premiumStoreEnabled,
    recommended: recommended.map(movieCard),
    top: top.map(movieCard),
    new: neu.map(movieCard),
    latestSeries: seriesCards,
  });
});

// ---------- Movie detail ----------
router.get(
  "/viewer/bots/:botId/movies/:movieId",
  requireViewer,
  async (req, res) => {
    const ctx = viewerCtx(req);
    const movieId = Number(req.params["movieId"]);
    if (!Number.isInteger(movieId)) {
      res
        .status(400)
        .json({ error: "bad_request", message: "Invalid movieId" });
      return;
    }
    const [movie] = await db
      .select()
      .from(moviesTable)
      .where(
        and(eq(moviesTable.id, movieId), eq(moviesTable.botId, ctx.bot.id)),
      )
      .limit(1);
    if (!movie) {
      res.status(404).json({ error: "not_found", message: "Kino topilmadi" });
      return;
    }

    // Increment view count (fire-and-forget)
    db.update(moviesTable)
      .set({ viewsCount: sql`${moviesTable.viewsCount} + 1` })
      .where(eq(moviesTable.id, movie.id))
      .execute()
      .catch((err) => req.log?.warn({ err }, "view increment failed"));

    const [fav] = await db
      .select({ id: favoritesTable.id })
      .from(favoritesTable)
      .where(
        and(
          eq(favoritesTable.viewerId, ctx.viewer.id),
          eq(favoritesTable.botId, ctx.bot.id),
          eq(favoritesTable.itemType, "movie"),
          eq(favoritesTable.itemId, movie.id),
        ),
      )
      .limit(1);

    const [history] = await db
      .select()
      .from(watchHistoryTable)
      .where(
        and(
          eq(watchHistoryTable.viewerId, ctx.viewer.id),
          eq(watchHistoryTable.botId, ctx.bot.id),
          eq(watchHistoryTable.itemType, "movie"),
          eq(watchHistoryTable.itemId, movie.id),
        ),
      )
      .orderBy(desc(watchHistoryTable.watchedAt))
      .limit(1);

    // Recommended: same-genre or top rated, exclude self
    const recRows = await db
      .select()
      .from(moviesTable)
      .where(
        and(
          eq(moviesTable.botId, ctx.bot.id),
          sql`${moviesTable.id} <> ${movie.id}`,
        ),
      )
      .orderBy(desc(moviesTable.rating), desc(moviesTable.viewsCount))
      .limit(8);

    const reviewRows = await db
      .select({
        id: reviewsTable.id,
        text: reviewsTable.text,
        rating: reviewsTable.likesCount,
        createdAt: reviewsTable.createdAt,
        viewerName: viewersTable.firstName,
      })
      .from(reviewsTable)
      .leftJoin(viewersTable, eq(viewersTable.id, reviewsTable.viewerId))
      .where(
        and(
          eq(reviewsTable.botId, ctx.bot.id),
          eq(reviewsTable.itemType, "movie"),
          eq(reviewsTable.itemId, movie.id),
        ),
      )
      .orderBy(desc(reviewsTable.createdAt))
      .limit(20);

    const premiumStoreEnabled = await getPremiumStoreEnabled(ctx.bot.id);

    res.json({
      movie: fullMovie(movie),
      isFavorite: !!fav,
      isLocked: movie.isPremium && !ctx.isPremiumActive,
      premiumStoreEnabled,
      watchPositionSec: history?.positionSeconds ?? null,
      watchDurationSec: history?.durationSeconds ?? null,
      recommended: recRows.map(movieCard),
      reviews: reviewRows.map((r) => ({
        id: r.id,
        viewerName: r.viewerName ?? "Anonim",
        rating: r.rating,
        text: r.text,
        createdAt: r.createdAt.toISOString(),
      })),
      averageRating: movie.rating,
      reviewsCount: reviewRows.length,
    });
  },
);

// ---------- Series list ----------
router.get("/viewer/bots/:botId/series", requireViewer, async (req, res) => {
  const ctx = viewerCtx(req);
  const list = await db
    .select()
    .from(seriesTable)
    .where(eq(seriesTable.botId, ctx.bot.id))
    .orderBy(desc(seriesTable.createdAt));
  res.json(await Promise.all(list.map(seriesCard)));
});

// ---------- Series detail ----------
router.get(
  "/viewer/bots/:botId/series/:seriesId",
  requireViewer,
  async (req, res) => {
    const ctx = viewerCtx(req);
    const seriesId = Number(req.params["seriesId"]);
    if (!Number.isInteger(seriesId)) {
      res
        .status(400)
        .json({ error: "bad_request", message: "Invalid seriesId" });
      return;
    }
    const [series] = await db
      .select()
      .from(seriesTable)
      .where(
        and(eq(seriesTable.id, seriesId), eq(seriesTable.botId, ctx.bot.id)),
      )
      .limit(1);
    if (!series) {
      res.status(404).json({ error: "not_found", message: "Serial topilmadi" });
      return;
    }

    const seasons = await db
      .select()
      .from(seriesSeasonsTable)
      .where(eq(seriesSeasonsTable.seriesId, series.id))
      .orderBy(asc(seriesSeasonsTable.seasonNumber));

    const episodes =
      seasons.length > 0
        ? await db
            .select()
            .from(seriesEpisodesTable)
            .where(
              inArray(
                seriesEpisodesTable.seasonId,
                seasons.map((s) => s.id),
              ),
            )
            .orderBy(asc(seriesEpisodesTable.episodeNumber))
        : [];

    const [fav] = await db
      .select({ id: favoritesTable.id })
      .from(favoritesTable)
      .where(
        and(
          eq(favoritesTable.viewerId, ctx.viewer.id),
          eq(favoritesTable.botId, ctx.bot.id),
          eq(favoritesTable.itemType, "series"),
          eq(favoritesTable.itemId, series.id),
        ),
      )
      .limit(1);

    const premiumStoreEnabled = await getPremiumStoreEnabled(ctx.bot.id);

    res.json({
      series: fullSeries(series),
      isFavorite: !!fav,
      isLocked: series.isPremium && !ctx.isPremiumActive,
      premiumStoreEnabled,
      seasons: seasons.map((season) => ({
        season: {
          id: season.id,
          seriesId: season.seriesId,
          seasonNumber: season.seasonNumber,
          title: season.title,
          posterFileId: season.posterFileId,
          posterUrl: season.posterUrl,
          createdAt: season.createdAt.toISOString(),
        },
        episodes: episodes
          .filter((e) => e.seasonId === season.id)
          .map((e) => ({
            id: e.id,
            seasonId: e.seasonId,
            episodeNumber: e.episodeNumber,
            title: e.title,
            videoFileId: e.videoFileId,
            durationMin: e.durationMin,
            posterFileId: e.posterFileId,
            posterUrl: e.posterUrl,
            createdAt: e.createdAt.toISOString(),
          })),
      })),
    });
  },
);

// ---------- Search ----------
router.get("/viewer/bots/:botId/search", requireViewer, async (req, res) => {
  const ctx = viewerCtx(req);
  const parsed = ViewerSearchQueryParams.parse(req.query);
  const q = (parsed.q ?? "").trim();
  const kind = parsed.kind;
  const like = `%${q}%`;

  let movies: MovieRow[] = [];
  let series: SeriesRow[] = [];

  if (kind === "all" || kind === "movie") {
    movies = await db
      .select()
      .from(moviesTable)
      .where(
        and(
          eq(moviesTable.botId, ctx.bot.id),
          q.length > 0 ? ilike(moviesTable.title, like) : sql`true`,
        ),
      )
      .orderBy(desc(moviesTable.viewsCount))
      .limit(40);
  }
  if (kind === "all" || kind === "series") {
    series = await db
      .select()
      .from(seriesTable)
      .where(
        and(
          eq(seriesTable.botId, ctx.bot.id),
          q.length > 0 ? ilike(seriesTable.title, like) : sql`true`,
        ),
      )
      .orderBy(desc(seriesTable.viewsCount))
      .limit(40);
  }

  res.json({
    movies: movies.map(movieCard),
    series: await Promise.all(series.map(seriesCard)),
  });
});

// ---------- Favorites: list ----------
router.get("/viewer/bots/:botId/favorites", requireViewer, async (req, res) => {
  const ctx = viewerCtx(req);
  const rows = await db
    .select()
    .from(favoritesTable)
    .where(
      and(
        eq(favoritesTable.botId, ctx.bot.id),
        eq(favoritesTable.viewerId, ctx.viewer.id),
      ),
    )
    .orderBy(desc(favoritesTable.createdAt));

  const movieIds = rows
    .filter((r) => r.itemType === "movie")
    .map((r) => r.itemId);
  const seriesIds = rows
    .filter((r) => r.itemType === "series")
    .map((r) => r.itemId);

  const [favMovies, favSeries] = await Promise.all([
    movieIds.length > 0
      ? db
          .select()
          .from(moviesTable)
          .where(inArray(moviesTable.id, movieIds))
      : Promise.resolve([] as MovieRow[]),
    seriesIds.length > 0
      ? db
          .select()
          .from(seriesTable)
          .where(inArray(seriesTable.id, seriesIds))
      : Promise.resolve([] as SeriesRow[]),
  ]);

  const usedToday = await favoritesUsedToday(ctx.viewer.id, ctx.bot.id);
  const premiumStoreEnabled = await getPremiumStoreEnabled(ctx.bot.id);

  res.json({
    isPremium: ctx.isPremiumActive,
    dailyLimit: ctx.isPremiumActive ? null : FREE_DAILY_LIMIT,
    usedToday,
    premiumStoreEnabled,
    movies: favMovies.map(movieCard),
    series: await Promise.all(favSeries.map(seriesCard)),
  });
});

// ---------- Favorites: add ----------
router.post(
  "/viewer/bots/:botId/favorites",
  requireViewer,
  async (req, res) => {
    const ctx = viewerCtx(req);
    const body = ViewerToggleFavoriteBody.parse(req.body);

    const usedToday = await favoritesUsedToday(ctx.viewer.id, ctx.bot.id);
    if (!ctx.isPremiumActive && usedToday >= FREE_DAILY_LIMIT) {
      res.json({
        state: "limit_reached",
        usedToday,
        dailyLimit: FREE_DAILY_LIMIT,
      });
      return;
    }

    // Idempotent: skip if already favorited
    const [existing] = await db
      .select({ id: favoritesTable.id })
      .from(favoritesTable)
      .where(
        and(
          eq(favoritesTable.viewerId, ctx.viewer.id),
          eq(favoritesTable.botId, ctx.bot.id),
          eq(favoritesTable.itemType, body.itemType),
          eq(favoritesTable.itemId, body.itemId),
        ),
      )
      .limit(1);

    if (!existing) {
      await db.insert(favoritesTable).values({
        botId: ctx.bot.id,
        viewerId: ctx.viewer.id,
        itemType: body.itemType,
        itemId: body.itemId,
      });
    }

    res.json({
      state: "added",
      usedToday: existing ? usedToday : usedToday + 1,
      dailyLimit: ctx.isPremiumActive ? null : FREE_DAILY_LIMIT,
    });
  },
);

// ---------- Favorites: delete ----------
router.delete(
  "/viewer/bots/:botId/favorites/:itemType/:itemId",
  requireViewer,
  async (req, res) => {
    const ctx = viewerCtx(req);
    const itemType = req.params["itemType"];
    const itemId = Number(req.params["itemId"]);
    if (
      !itemType ||
      (itemType !== "movie" && itemType !== "series") ||
      !Number.isInteger(itemId)
    ) {
      res.status(400).json({ error: "bad_request", message: "Invalid params" });
      return;
    }
    await db
      .delete(favoritesTable)
      .where(
        and(
          eq(favoritesTable.viewerId, ctx.viewer.id),
          eq(favoritesTable.botId, ctx.bot.id),
          eq(favoritesTable.itemType, itemType),
          eq(favoritesTable.itemId, itemId),
        ),
      );
    res.status(204).end();
  },
);

// ---------- Watch history: update ----------
router.post(
  "/viewer/bots/:botId/watch-history",
  requireViewer,
  async (req, res) => {
    const ctx = viewerCtx(req);
    const body = ViewerUpdateWatchHistoryBody.parse(req.body);

    const completedFlag = body.completed ? 1 : 0;

    const [existing] = await db
      .select()
      .from(watchHistoryTable)
      .where(
        and(
          eq(watchHistoryTable.viewerId, ctx.viewer.id),
          eq(watchHistoryTable.botId, ctx.bot.id),
          eq(watchHistoryTable.itemType, body.itemType),
          eq(watchHistoryTable.itemId, body.itemId),
        ),
      )
      .limit(1);

    let row = existing;
    if (existing) {
      const updateData: {
        positionSeconds: number;
        watchedAt: Date;
        durationSeconds?: number;
        completed?: number;
      } = {
        positionSeconds: body.positionSeconds,
        watchedAt: new Date(),
      };
      if (body.durationSeconds != null) {
        updateData.durationSeconds = body.durationSeconds;
      }
      if (body.completed != null) {
        updateData.completed = completedFlag;
      }
      [row] = await db
        .update(watchHistoryTable)
        .set(updateData)
        .where(eq(watchHistoryTable.id, existing.id))
        .returning();
    } else {
      [row] = await db
        .insert(watchHistoryTable)
        .values({
          botId: ctx.bot.id,
          viewerId: ctx.viewer.id,
          itemType: body.itemType,
          itemId: body.itemId,
          positionSeconds: body.positionSeconds,
          durationSeconds: body.durationSeconds ?? null,
          completed: completedFlag,
        })
        .returning();
    }

    if (!row) {
      res
        .status(500)
        .json({ error: "internal_error", message: "Failed to save history" });
      return;
    }

    let title = "";
    let posterUrl: string | null = null;
    if (body.itemType === "movie") {
      const [m] = await db
        .select({ title: moviesTable.title, posterUrl: moviesTable.posterUrl })
        .from(moviesTable)
        .where(eq(moviesTable.id, body.itemId))
        .limit(1);
      title = m?.title ?? "";
      posterUrl = m?.posterUrl ?? null;
    } else {
      const [e] = await db
        .select({
          title: seriesEpisodesTable.title,
          posterUrl: seriesEpisodesTable.posterUrl,
        })
        .from(seriesEpisodesTable)
        .where(eq(seriesEpisodesTable.id, body.itemId))
        .limit(1);
      title = e?.title ?? `Epizod #${body.itemId}`;
      posterUrl = e?.posterUrl ?? null;
    }

    res.json({
      id: row.id,
      itemType: row.itemType as "movie" | "episode",
      itemId: row.itemId,
      title,
      posterUrl,
      positionSeconds: row.positionSeconds,
      durationSeconds: row.durationSeconds,
      completed: row.completed === 1,
      updatedAt: row.watchedAt.toISOString(),
    });
  },
);

// ---------- Play (send video to viewer chat via bot) ----------
const DOWNLOAD_AUTO_DELETE_SEC = 120;
const PLAY_COOLDOWN_MS = 3_000;
const PLAY_PENDING_TIMER_CAP = 5_000;

const lastPlayAt = new Map<string, number>(); // key: `${botId}:${viewerId}` → ms timestamp
let pendingDownloadTimers = 0;

// periodic cleanup of stale cooldown entries (keep map bounded)
setInterval(() => {
  const cutoff = Date.now() - PLAY_COOLDOWN_MS * 4;
  for (const [k, v] of lastPlayAt) {
    if (v < cutoff) lastPlayAt.delete(k);
  }
}, 60_000).unref();

router.post("/viewer/bots/:botId/play", requireViewer, async (req, res) => {
  const ctx = viewerCtx(req);
  const body = ViewerPlayBody.parse(req.body);

  // Per-viewer rate limit: at most 1 call per PLAY_COOLDOWN_MS for a given (bot, viewer).
  const cooldownKey = `${ctx.bot.id}:${ctx.viewer.id}`;
  const now = Date.now();
  const last = lastPlayAt.get(cooldownKey) ?? 0;
  if (now - last < PLAY_COOLDOWN_MS) {
    const retryAfterSec = Math.ceil((PLAY_COOLDOWN_MS - (now - last)) / 1000);
    res.setHeader("Retry-After", String(retryAfterSec));
    res
      .status(429)
      .json({
        error: "rate_limited",
        message: "Juda tez bosildi. Bir ozdan keyin urinib ko'ring.",
      });
    return;
  }
  lastPlayAt.set(cooldownKey, now);

  // Resolve video file_id + premium flag for the requested item
  let videoFileId: string | null = null;
  let isPremium = false;
  let title = "";

  if (body.itemType === "movie") {
    const [m] = await db
      .select({
        videoFileId: moviesTable.videoFileId,
        isPremium: moviesTable.isPremium,
        title: moviesTable.title,
      })
      .from(moviesTable)
      .where(
        and(eq(moviesTable.id, body.itemId), eq(moviesTable.botId, ctx.bot.id)),
      )
      .limit(1);
    if (!m) {
      res.status(404).json({ error: "not_found", message: "Kino topilmadi" });
      return;
    }
    videoFileId = m.videoFileId;
    isPremium = m.isPremium;
    title = m.title;
  } else {
    // episode → join via season → series → bot
    const [row] = await db
      .select({
        videoFileId: seriesEpisodesTable.videoFileId,
        episodeTitle: seriesEpisodesTable.title,
        episodeNumber: seriesEpisodesTable.episodeNumber,
        seasonNumber: seriesSeasonsTable.seasonNumber,
        seriesTitle: seriesTable.title,
        isPremium: seriesTable.isPremium,
        botId: seriesTable.botId,
      })
      .from(seriesEpisodesTable)
      .innerJoin(
        seriesSeasonsTable,
        eq(seriesSeasonsTable.id, seriesEpisodesTable.seasonId),
      )
      .innerJoin(
        seriesTable,
        eq(seriesTable.id, seriesSeasonsTable.seriesId),
      )
      .where(eq(seriesEpisodesTable.id, body.itemId))
      .limit(1);
    if (!row || row.botId !== ctx.bot.id) {
      res.status(404).json({ error: "not_found", message: "Qism topilmadi" });
      return;
    }
    videoFileId = row.videoFileId;
    isPremium = row.isPremium;
    title = `${row.seriesTitle} · ${row.seasonNumber}-fasl · ${row.episodeNumber}-qism${row.episodeTitle ? ` — ${row.episodeTitle}` : ""}`;
  }

  if (isPremium && !ctx.isPremiumActive) {
    res.json({ status: "premium_required" });
    return;
  }
  if (!videoFileId) {
    res.json({ status: "no_video" });
    return;
  }

  const tg = botManager.getBot(ctx.bot.id);
  if (!tg) {
    req.log?.warn(
      { botId: ctx.bot.id },
      "play: bot is not running; cannot send video",
    );
    res.json({ status: "error" });
    return;
  }

  // Bound the number of pending auto-delete timers in process. If saturated,
  // silently downgrade download mode to stream (still protected, no auto-delete).
  let effectiveMode: "stream" | "download" = body.mode;
  if (
    effectiveMode === "download" &&
    pendingDownloadTimers >= PLAY_PENDING_TIMER_CAP
  ) {
    req.log?.warn(
      { pendingDownloadTimers, botId: ctx.bot.id },
      "play: download timer cap reached, downgrading to stream mode",
    );
    effectiveMode = "stream";
  }

  const chatId = ctx.viewer.telegramId.toString();
  const captionLines: string[] = [title];
  if (effectiveMode === "download") {
    captionLines.push(
      `\nBu video ${Math.round(DOWNLOAD_AUTO_DELETE_SEC / 60)} daqiqadan keyin avtomatik o'chiriladi.`,
    );
  }
  const caption = captionLines.join("\n");

  try {
    const sent = await tg.telegram.sendVideo(chatId, videoFileId, {
      caption,
      protect_content: effectiveMode === "stream",
    });

    if (effectiveMode === "download") {
      const messageId = sent.message_id;
      pendingDownloadTimers += 1;
      setTimeout(() => {
        pendingDownloadTimers = Math.max(0, pendingDownloadTimers - 1);
        tg.telegram
          .deleteMessage(chatId, messageId)
          .catch((err) =>
            logger.warn(
              { err, chatId, messageId, botId: ctx.bot.id },
              "auto-delete of downloaded video failed",
            ),
          );
      }, DOWNLOAD_AUTO_DELETE_SEC * 1000).unref();
    }

    res.json({
      status: "sent",
      autoDeleteSec:
        effectiveMode === "download" ? DOWNLOAD_AUTO_DELETE_SEC : null,
    });
  } catch (err) {
    req.log?.error(
      { err, botId: ctx.bot.id, itemType: body.itemType, itemId: body.itemId },
      "play: sendVideo failed",
    );
    res.json({ status: "error" });
  }
});

// ---------- Profile ----------
router.get("/viewer/bots/:botId/profile", requireViewer, async (req, res) => {
  const ctx = viewerCtx(req);
  const v = ctx.viewer;

  const [counts] = await db
    .select({
      totalWatched: sql<number>`count(distinct ${watchHistoryTable.id})::int`,
    })
    .from(watchHistoryTable)
    .where(
      and(
        eq(watchHistoryTable.viewerId, v.id),
        eq(watchHistoryTable.botId, ctx.bot.id),
      ),
    );

  const [favCount] = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(favoritesTable)
    .where(
      and(
        eq(favoritesTable.viewerId, v.id),
        eq(favoritesTable.botId, ctx.bot.id),
      ),
    );

  const recentRows = await db
    .select()
    .from(watchHistoryTable)
    .where(
      and(
        eq(watchHistoryTable.viewerId, v.id),
        eq(watchHistoryTable.botId, ctx.bot.id),
      ),
    )
    .orderBy(desc(watchHistoryTable.watchedAt))
    .limit(20);

  // Resolve titles+posters in batch
  const movieIds = recentRows.filter((r) => r.itemType === "movie").map((r) => r.itemId);
  const epIds = recentRows.filter((r) => r.itemType === "episode").map((r) => r.itemId);

  const [moviesById, epsById] = await Promise.all([
    movieIds.length > 0
      ? db
          .select({
            id: moviesTable.id,
            title: moviesTable.title,
            posterUrl: moviesTable.posterUrl,
          })
          .from(moviesTable)
          .where(inArray(moviesTable.id, movieIds))
      : Promise.resolve([] as { id: number; title: string; posterUrl: string | null }[]),
    epIds.length > 0
      ? db
          .select({
            id: seriesEpisodesTable.id,
            title: seriesEpisodesTable.title,
            posterUrl: seriesEpisodesTable.posterUrl,
          })
          .from(seriesEpisodesTable)
          .where(inArray(seriesEpisodesTable.id, epIds))
      : Promise.resolve(
          [] as { id: number; title: string | null; posterUrl: string | null }[],
        ),
  ]);

  const movieMap = new Map(moviesById.map((m) => [m.id, m]));
  const epMap = new Map(epsById.map((e) => [e.id, e]));

  const totalWatched = counts?.totalWatched ?? 0;
  // Level = floor(sqrt(totalWatched)) + 1, capped at 99
  const level = Math.min(99, Math.floor(Math.sqrt(totalWatched)) + 1);
  const xp = totalWatched;
  const xpToNext = (level + 1) ** 2 - totalWatched;

  const premiumStoreEnabled = await getPremiumStoreEnabled(ctx.bot.id);

  res.json({
    telegramId: v.telegramId.toString(),
    firstName: v.firstName,
    lastName: v.lastName,
    username: v.username,
    avatarUrl: v.avatarUrl,
    premium: premiumStatus(ctx.botViewer.premiumUntil),
    premiumStoreEnabled,
    level,
    xp,
    xpToNext: Math.max(1, xpToNext),
    totalWatched,
    totalFavorites: favCount?.c ?? 0,
    recentHistory: recentRows.map((r) => {
      const meta =
        r.itemType === "movie"
          ? movieMap.get(r.itemId)
          : epMap.get(r.itemId);
      return {
        id: r.id,
        itemType: r.itemType as "movie" | "episode",
        itemId: r.itemId,
        title: meta?.title ?? `#${r.itemId}`,
        posterUrl: meta?.posterUrl ?? null,
        positionSeconds: r.positionSeconds,
        durationSeconds: r.durationSeconds,
        completed: r.completed === 1,
        updatedAt: r.watchedAt.toISOString(),
      };
    }),
  });
});

// Help TS treeshaking re or-import
void or;

export default router;
