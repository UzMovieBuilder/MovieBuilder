import { Router, type IRouter } from "express";
import healthRouter from "./health";
import ownersRouter from "./owners";
import botsRouter from "./bots";
import contentRouter from "./content";
import paymentsRouter from "./payments";
import tmdbRouter from "./tmdb";
import viewerRouter from "./viewer";
import ownerAuthRouter from "./owner-auth";
import ownerBotsRouter from "./owner-bots";
import ownerTariffRouter from "./owner-tariff";
import ownerAccountRouter from "./owner-account";

const router: IRouter = Router();

router.use(healthRouter);
router.use(ownersRouter);
router.use(botsRouter);
router.use(contentRouter);
router.use(paymentsRouter);
router.use(tmdbRouter);
router.use(viewerRouter);
router.use(ownerAuthRouter);
router.use(ownerBotsRouter);
router.use(ownerTariffRouter);
router.use(ownerAccountRouter);

export default router;
