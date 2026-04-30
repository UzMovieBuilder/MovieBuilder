import { Router, type IRouter, type Response } from "express";
import { TmdbSearchQueryParams } from "@workspace/api-zod";
import { searchTmdb, getMovieDetails, getTvDetails, tmdbConfigured } from "../lib/tmdb";
import { requireOwner } from "../middlewares/auth";

const router: IRouter = Router();

router.use("/tmdb", requireOwner);

function notConfigured(res: Response) {
  res.status(503).json({
    error: "tmdb_not_configured",
    message: "TMDB kaliti hali sozlanmagan",
  });
}

router.get("/tmdb/search", async (req, res) => {
  if (!tmdbConfigured()) return notConfigured(res);
  const parse = TmdbSearchQueryParams.safeParse({
    q: req.query.q,
    kind: req.query.kind ?? "movie",
  });
  if (!parse.success) {
    return res.status(400).json({ error: "bad_request", message: parse.error.message });
  }
  const items = await searchTmdb(parse.data.q, parse.data.kind);
  res.json(items);
});

router.get("/tmdb/movie/:tmdbId", async (req, res) => {
  if (!tmdbConfigured()) return notConfigured(res);
  const id = Number(req.params.tmdbId);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ error: "bad_request", message: "Invalid tmdb id" });
  }
  const data = await getMovieDetails(id);
  if (!data) {
    return res.status(404).json({ error: "not_found", message: "TMDB kino topilmadi" });
  }
  res.json(data);
});

router.get("/tmdb/tv/:tmdbId", async (req, res) => {
  if (!tmdbConfigured()) return notConfigured(res);
  const id = Number(req.params.tmdbId);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ error: "bad_request", message: "Invalid tmdb id" });
  }
  const data = await getTvDetails(id);
  if (!data) {
    return res.status(404).json({ error: "not_found", message: "TMDB serial topilmadi" });
  }
  res.json(data);
});

export default router;
