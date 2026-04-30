import { Router, type IRouter } from "express";
import healthRouter from "./health";
import ownersRouter from "./owners";
import botsRouter from "./bots";
import contentRouter from "./content";
import paymentsRouter from "./payments";
import tmdbRouter from "./tmdb";
import viewerRouter from "./viewer";

const router: IRouter = Router();

router.use(healthRouter);
router.use(ownersRouter);
router.use(botsRouter);
router.use(contentRouter);
router.use(paymentsRouter);
router.use(tmdbRouter);
router.use(viewerRouter);

export default router;
