import { Router, type IRouter, type Response } from "express";
import {
  db,
  botsTable,
  moviesTable,
  seriesTable,
  seriesSeasonsTable,
  seriesEpisodesTable,
  type Bot,
  type Movie,
  type Series,
  type SeriesSeason,
} from "@workspace/db";
import {
  CreateMovieBody,
  UpdateMovieBody,
  CreateSeriesBody,
  UpdateSeriesBody,
  CreateSeasonBody,
  CreateEpisodeBody,
  BulkCreateEpisodesBody,
  UpdateEpisodeBody,
} from "@workspace/api-zod";
import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { authed, requireOwner, type AuthedRequest } from "../middlewares/auth";
import { getMovieDetails, getTvDetails, tmdbConfigured } from "../lib/tmdb";
import {
  serializeMovie,
  serializeSeries,
  serializeSeason,
  serializeEpisode,
} from "../lib/serialize";

const router: IRouter = Router();

router.use(
  [
    "/bots/:botId/movies",
    "/movies",
    "/bots/:botId/series",
    "/series",
    "/seasons",
    "/episodes",
  ],
  requireOwner,
);

function parseId(raw: unknown): number | null {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

async function loadOwnedBot(
  req: AuthedRequest,
  res: Response,
  botId: number,
): Promise<Bot | null> {
  const [bot] = await db
    .select()
    .from(botsTable)
    .where(eq(botsTable.id, botId))
    .limit(1);
  if (!bot || bot.ownerId !== req.ownerId) {
    res.status(404).json({ error: "not_found", message: "Bot topilmadi" });
    return null;
  }
  return bot;
}

async function loadOwnedMovie(
  req: AuthedRequest,
  res: Response,
  movieId: number,
): Promise<Movie | null> {
  const [movie] = await db
    .select()
    .from(moviesTable)
    .where(eq(moviesTable.id, movieId))
    .limit(1);
  if (!movie) {
    res.status(404).json({ error: "not_found", message: "Kino topilmadi" });
    return null;
  }
  const bot = await loadOwnedBot(req, res, movie.botId);
  if (!bot) return null;
  return movie;
}

async function loadOwnedSeries(
  req: AuthedRequest,
  res: Response,
  seriesId: number,
): Promise<Series | null> {
  const [s] = await db
    .select()
    .from(seriesTable)
    .where(eq(seriesTable.id, seriesId))
    .limit(1);
  if (!s) {
    res.status(404).json({ error: "not_found", message: "Serial topilmadi" });
    return null;
  }
  const bot = await loadOwnedBot(req, res, s.botId);
  if (!bot) return null;
  return s;
}

async function loadOwnedSeason(
  req: AuthedRequest,
  res: Response,
  seasonId: number,
): Promise<{ season: SeriesSeason; series: Series } | null> {
  const [season] = await db
    .select()
    .from(seriesSeasonsTable)
    .where(eq(seriesSeasonsTable.id, seasonId))
    .limit(1);
  if (!season) {
    res.status(404).json({ error: "not_found", message: "Mavsum topilmadi" });
    return null;
  }
  const series = await loadOwnedSeries(req, res, season.seriesId);
  if (!series) return null;
  return { season, series };
}

async function loadOwnedEpisode(
  req: AuthedRequest,
  res: Response,
  episodeId: number,
) {
  const [episode] = await db
    .select()
    .from(seriesEpisodesTable)
    .where(eq(seriesEpisodesTable.id, episodeId))
    .limit(1);
  if (!episode) {
    res.status(404).json({ error: "not_found", message: "Qism topilmadi" });
    return null;
  }
  const owned = await loadOwnedSeason(req, res, episode.seasonId);
  if (!owned) return null;
  return { episode, ...owned };
}

function badRequest(res: Response, message: string) {
  res.status(400).json({ error: "bad_request", message });
}

function ratingToString(r: number | null | undefined): string | null {
  if (r === null || r === undefined) return null;
  return r.toFixed(1);
}

function isUniqueViolation(err: unknown): boolean {
  let cur: unknown = err;
  for (let i = 0; i < 5 && cur && typeof cur === "object"; i++) {
    if ((cur as { code?: string }).code === "23505") return true;
    cur = (cur as { cause?: unknown }).cause;
  }
  return false;
}

async function handleDup<T>(
  res: Response,
  message: string,
  fn: () => Promise<T>,
): Promise<T | null> {
  try {
    return await fn();
  } catch (err) {
    if (isUniqueViolation(err)) {
      res.status(409).json({ error: "duplicate", message });
      return null;
    }
    throw err;
  }
}

// ---------------- Movies ----------------

router.get("/bots/:botId/movies", async (req, res) => {
  const a = authed(req);
  const botId = parseId(req.params.botId);
  if (!botId) return badRequest(res, "Bot id noto'g'ri");
  const bot = await loadOwnedBot(a, res, botId);
  if (!bot) return;
  const rows = await db
    .select()
    .from(moviesTable)
    .where(eq(moviesTable.botId, bot.id))
    .orderBy(asc(moviesTable.id));
  res.json(rows.map(serializeMovie));
});

router.post("/bots/:botId/movies", async (req, res) => {
  const a = authed(req);
  const botId = parseId(req.params.botId);
  if (!botId) return badRequest(res, "Bot id noto'g'ri");
  const bot = await loadOwnedBot(a, res, botId);
  if (!bot) return;

  const parse = CreateMovieBody.safeParse(req.body);
  if (!parse.success) return badRequest(res, parse.error.message);
  const body = parse.data;

  let imported: Awaited<ReturnType<typeof getMovieDetails>> = null;
  if (body.tmdbId) {
    if (!tmdbConfigured()) {
      res.status(503).json({
        error: "tmdb_not_configured",
        message: "TMDB kaliti hali sozlanmagan",
      });
      return;
    }
    imported = await getMovieDetails(body.tmdbId);
    if (!imported) {
      res.status(404).json({
        error: "tmdb_not_found",
        message: "TMDB kino topilmadi",
      });
      return;
    }
  }

  const title = body.title ?? imported?.title;
  if (!title) {
    return badRequest(res, "title yoki tmdbId kerak");
  }

  const ratingNum = body.rating ?? imported?.rating ?? null;

  const [created] = await db
    .insert(moviesTable)
    .values({
      botId: bot.id,
      title,
      description: body.description ?? imported?.overview ?? null,
      year: body.year ?? imported?.year ?? null,
      country: body.country ?? imported?.country ?? null,
      language: body.language ?? imported?.language ?? null,
      durationMin: body.durationMin ?? imported?.durationMin ?? null,
      genres: body.genres ?? imported?.genres ?? null,
      rating: ratingToString(ratingNum),
      tmdbId: body.tmdbId ?? null,
      posterUrl: body.posterUrl ?? imported?.posterUrl ?? null,
      trailerUrl: body.trailerUrl ?? imported?.trailerUrl ?? null,
      videoFileId: body.videoFileId ?? null,
      videoQuality: body.videoQuality ?? null,
      isPremium: body.isPremium ?? false,
      isPremiumLockedByOwner: body.isPremiumLockedByOwner ?? false,
    })
    .returning();
  res.status(201).json(serializeMovie(created));
});

router.get("/movies/:movieId", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.movieId);
  if (!id) return badRequest(res, "Movie id noto'g'ri");
  const movie = await loadOwnedMovie(a, res, id);
  if (!movie) return;
  res.json(serializeMovie(movie));
});

router.patch("/movies/:movieId", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.movieId);
  if (!id) return badRequest(res, "Movie id noto'g'ri");
  const movie = await loadOwnedMovie(a, res, id);
  if (!movie) return;
  const parse = UpdateMovieBody.safeParse(req.body);
  if (!parse.success) return badRequest(res, parse.error.message);
  const p = parse.data;

  const [updated] = await db
    .update(moviesTable)
    .set({
      title: p.title ?? movie.title,
      description: p.description === undefined ? movie.description : p.description,
      year: p.year === undefined ? movie.year : p.year,
      country: p.country === undefined ? movie.country : p.country,
      language: p.language === undefined ? movie.language : p.language,
      durationMin: p.durationMin === undefined ? movie.durationMin : p.durationMin,
      genres: p.genres === undefined ? movie.genres : p.genres,
      rating:
        p.rating === undefined ? movie.rating : ratingToString(p.rating ?? null),
      posterUrl: p.posterUrl === undefined ? movie.posterUrl : p.posterUrl,
      trailerUrl: p.trailerUrl === undefined ? movie.trailerUrl : p.trailerUrl,
      videoFileId: p.videoFileId === undefined ? movie.videoFileId : p.videoFileId,
      videoQuality: p.videoQuality === undefined ? movie.videoQuality : p.videoQuality,
      isPremium: p.isPremium ?? movie.isPremium,
      isPremiumLockedByOwner:
        p.isPremiumLockedByOwner ?? movie.isPremiumLockedByOwner,
    })
    .where(eq(moviesTable.id, movie.id))
    .returning();
  res.json(serializeMovie(updated));
});

router.delete("/movies/:movieId", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.movieId);
  if (!id) return badRequest(res, "Movie id noto'g'ri");
  const movie = await loadOwnedMovie(a, res, id);
  if (!movie) return;
  await db.delete(moviesTable).where(eq(moviesTable.id, movie.id));
  res.status(204).end();
});

// ---------------- Series ----------------

router.get("/bots/:botId/series", async (req, res) => {
  const a = authed(req);
  const botId = parseId(req.params.botId);
  if (!botId) return badRequest(res, "Bot id noto'g'ri");
  const bot = await loadOwnedBot(a, res, botId);
  if (!bot) return;
  const rows = await db
    .select()
    .from(seriesTable)
    .where(eq(seriesTable.botId, bot.id))
    .orderBy(asc(seriesTable.id));
  res.json(rows.map(serializeSeries));
});

router.post("/bots/:botId/series", async (req, res) => {
  const a = authed(req);
  const botId = parseId(req.params.botId);
  if (!botId) return badRequest(res, "Bot id noto'g'ri");
  const bot = await loadOwnedBot(a, res, botId);
  if (!bot) return;

  const parse = CreateSeriesBody.safeParse(req.body);
  if (!parse.success) return badRequest(res, parse.error.message);
  const body = parse.data;

  let imported: Awaited<ReturnType<typeof getTvDetails>> = null;
  if (body.tmdbId) {
    if (!tmdbConfigured()) {
      res.status(503).json({
        error: "tmdb_not_configured",
        message: "TMDB kaliti hali sozlanmagan",
      });
      return;
    }
    imported = await getTvDetails(body.tmdbId);
    if (!imported) {
      res.status(404).json({
        error: "tmdb_not_found",
        message: "TMDB serial topilmadi",
      });
      return;
    }
  }

  const title = body.title ?? imported?.title;
  if (!title) return badRequest(res, "title yoki tmdbId kerak");

  const ratingNum = body.rating ?? imported?.rating ?? null;

  const [created] = await db
    .insert(seriesTable)
    .values({
      botId: bot.id,
      title,
      description: body.description ?? imported?.overview ?? null,
      year: body.year ?? imported?.year ?? null,
      country: body.country ?? imported?.country ?? null,
      language: body.language ?? imported?.language ?? null,
      genres: body.genres ?? imported?.genres ?? null,
      rating: ratingToString(ratingNum),
      tmdbId: body.tmdbId ?? null,
      posterUrl: body.posterUrl ?? imported?.posterUrl ?? null,
      isPremium: body.isPremium ?? false,
      isCompleted: body.isCompleted ?? imported?.isCompleted ?? false,
    })
    .returning();
  res.status(201).json(serializeSeries(created));
});

router.get("/series/:seriesId", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.seriesId);
  if (!id) return badRequest(res, "Series id noto'g'ri");
  const series = await loadOwnedSeries(a, res, id);
  if (!series) return;
  const seasons = await db
    .select()
    .from(seriesSeasonsTable)
    .where(eq(seriesSeasonsTable.seriesId, series.id))
    .orderBy(asc(seriesSeasonsTable.seasonNumber));
  const seasonIds = seasons.map((s) => s.id);
  const allEpisodes = seasonIds.length
    ? await db
        .select()
        .from(seriesEpisodesTable)
        .where(inArray(seriesEpisodesTable.seasonId, seasonIds))
        .orderBy(
          asc(seriesEpisodesTable.seasonId),
          asc(seriesEpisodesTable.episodeNumber),
        )
    : [];
  const episodesBySeason = new Map<number, typeof allEpisodes>();
  for (const ep of allEpisodes) {
    const arr = episodesBySeason.get(ep.seasonId) ?? [];
    arr.push(ep);
    episodesBySeason.set(ep.seasonId, arr);
  }
  res.json({
    series: serializeSeries(series),
    seasons: seasons.map((season) => ({
      season: serializeSeason(season),
      episodes: (episodesBySeason.get(season.id) ?? []).map(serializeEpisode),
    })),
  });
});

router.patch("/series/:seriesId", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.seriesId);
  if (!id) return badRequest(res, "Series id noto'g'ri");
  const series = await loadOwnedSeries(a, res, id);
  if (!series) return;
  const parse = UpdateSeriesBody.safeParse(req.body);
  if (!parse.success) return badRequest(res, parse.error.message);
  const p = parse.data;

  const [updated] = await db
    .update(seriesTable)
    .set({
      title: p.title ?? series.title,
      description: p.description === undefined ? series.description : p.description,
      year: p.year === undefined ? series.year : p.year,
      country: p.country === undefined ? series.country : p.country,
      language: p.language === undefined ? series.language : p.language,
      genres: p.genres === undefined ? series.genres : p.genres,
      rating:
        p.rating === undefined ? series.rating : ratingToString(p.rating ?? null),
      posterUrl: p.posterUrl === undefined ? series.posterUrl : p.posterUrl,
      isPremium: p.isPremium ?? series.isPremium,
      isCompleted: p.isCompleted ?? series.isCompleted,
      nextEpisodeAt:
        p.nextEpisodeAt === undefined ? series.nextEpisodeAt : p.nextEpisodeAt,
    })
    .where(eq(seriesTable.id, series.id))
    .returning();
  res.json(serializeSeries(updated));
});

router.delete("/series/:seriesId", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.seriesId);
  if (!id) return badRequest(res, "Series id noto'g'ri");
  const series = await loadOwnedSeries(a, res, id);
  if (!series) return;
  await db.delete(seriesTable).where(eq(seriesTable.id, series.id));
  res.status(204).end();
});

// ---------------- Seasons ----------------

router.post("/series/:seriesId/seasons", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.seriesId);
  if (!id) return badRequest(res, "Series id noto'g'ri");
  const series = await loadOwnedSeries(a, res, id);
  if (!series) return;
  const parse = CreateSeasonBody.safeParse(req.body);
  if (!parse.success) return badRequest(res, parse.error.message);
  const p = parse.data;

  const created = await handleDup(res, "Bu mavsum allaqachon mavjud", async () => {
    const [row] = await db
      .insert(seriesSeasonsTable)
      .values({
        seriesId: series.id,
        seasonNumber: p.seasonNumber,
        title: p.title ?? null,
        posterUrl: p.posterUrl ?? null,
      })
      .returning();
    return row;
  });
  if (!created) return;
  res.status(201).json(serializeSeason(created));
});

router.delete("/seasons/:seasonId", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.seasonId);
  if (!id) return badRequest(res, "Season id noto'g'ri");
  const owned = await loadOwnedSeason(a, res, id);
  if (!owned) return;
  await db
    .delete(seriesSeasonsTable)
    .where(eq(seriesSeasonsTable.id, owned.season.id));
  res.status(204).end();
});

// ---------------- Episodes ----------------

router.post("/seasons/:seasonId/episodes", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.seasonId);
  if (!id) return badRequest(res, "Season id noto'g'ri");
  const owned = await loadOwnedSeason(a, res, id);
  if (!owned) return;
  const parse = CreateEpisodeBody.safeParse(req.body);
  if (!parse.success) return badRequest(res, parse.error.message);
  const p = parse.data;

  const created = await handleDup(res, "Bu qism allaqachon mavjud", async () => {
    const [row] = await db
      .insert(seriesEpisodesTable)
      .values({
        seasonId: owned.season.id,
        episodeNumber: p.episodeNumber,
        title: p.title ?? null,
        videoFileId: p.videoFileId ?? null,
        durationMin: p.durationMin ?? null,
        posterUrl: p.posterUrl ?? null,
      })
      .returning();
    return row;
  });
  if (!created) return;
  res.status(201).json(serializeEpisode(created));
});

router.post("/seasons/:seasonId/episodes/bulk", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.seasonId);
  if (!id) return badRequest(res, "Season id noto'g'ri");
  const owned = await loadOwnedSeason(a, res, id);
  if (!owned) return;
  const parse = BulkCreateEpisodesBody.safeParse(req.body);
  if (!parse.success) return badRequest(res, parse.error.message);

  const numbers = parse.data.episodes.map((e) => e.episodeNumber);
  const dupSet = new Set<number>();
  for (const n of numbers) {
    if (dupSet.has(n)) {
      return badRequest(res, `episodeNumber ${n} ikki marta yuborilgan`);
    }
    dupSet.add(n);
  }

  const created = await handleDup(
    res,
    "Bir yoki bir nechta qism avval qo'shilgan",
    async () =>
      db
        .insert(seriesEpisodesTable)
        .values(
          parse.data.episodes.map((ep) => ({
            seasonId: owned.season.id,
            episodeNumber: ep.episodeNumber,
            title: ep.title ?? null,
            videoFileId: ep.videoFileId ?? null,
            durationMin: ep.durationMin ?? null,
            posterUrl: ep.posterUrl ?? null,
          })),
        )
        .returning(),
  );
  if (!created) return;
  res.status(201).json(created.map(serializeEpisode));
});

router.patch("/episodes/:episodeId", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.episodeId);
  if (!id) return badRequest(res, "Episode id noto'g'ri");
  const owned = await loadOwnedEpisode(a, res, id);
  if (!owned) return;
  const parse = UpdateEpisodeBody.safeParse(req.body);
  if (!parse.success) return badRequest(res, parse.error.message);
  const p = parse.data;

  if (
    p.episodeNumber !== undefined &&
    p.episodeNumber !== owned.episode.episodeNumber
  ) {
    const conflict = await db
      .select({ id: seriesEpisodesTable.id })
      .from(seriesEpisodesTable)
      .where(
        and(
          eq(seriesEpisodesTable.seasonId, owned.episode.seasonId),
          eq(seriesEpisodesTable.episodeNumber, p.episodeNumber),
          ne(seriesEpisodesTable.id, owned.episode.id),
        ),
      )
      .limit(1);
    if (conflict.length > 0) {
      return res
        .status(409)
        .json({ error: "duplicate", message: "Bu qism raqami band" });
    }
  }

  const updated = await handleDup(res, "Bu qism raqami band", async () => {
    const [row] = await db
      .update(seriesEpisodesTable)
      .set({
        episodeNumber: p.episodeNumber ?? owned.episode.episodeNumber,
        title: p.title === undefined ? owned.episode.title : p.title,
        videoFileId:
          p.videoFileId === undefined ? owned.episode.videoFileId : p.videoFileId,
        durationMin:
          p.durationMin === undefined ? owned.episode.durationMin : p.durationMin,
        posterUrl: p.posterUrl === undefined ? owned.episode.posterUrl : p.posterUrl,
      })
      .where(eq(seriesEpisodesTable.id, owned.episode.id))
      .returning();
    return row;
  });
  if (!updated) return;
  res.json(serializeEpisode(updated));
});

router.delete("/episodes/:episodeId", async (req, res) => {
  const a = authed(req);
  const id = parseId(req.params.episodeId);
  if (!id) return badRequest(res, "Episode id noto'g'ri");
  const owned = await loadOwnedEpisode(a, res, id);
  if (!owned) return;
  await db
    .delete(seriesEpisodesTable)
    .where(eq(seriesEpisodesTable.id, owned.episode.id));
  res.status(204).end();
});

export default router;
