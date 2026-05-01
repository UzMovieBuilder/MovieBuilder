import { Router, type IRouter } from "express";
import { and, eq, gte, sql, desc } from "drizzle-orm";
import {
  db,
  botsTable,
  ownersTable,
  botViewersTable,
  paymentsTable,
  moviesTable,
  seriesTable,
} from "@workspace/db";
import { CreateBotBody, OwnerStudioBotStatsQueryParams } from "@workspace/api-zod";
import { requireOwnerSession, ownerSession } from "../middlewares/ownerSession";
import { tariffLimits, type Tariff } from "../lib/tariffPlans";
import { encryptSecret } from "../lib/crypto";
import { getBotInfo } from "../lib/telegram";

const router: IRouter = Router();

router.use("/owner/bots", requireOwnerSession);

async function buildBotSummary(botId: number) {
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [viewerRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(botViewersTable)
    .where(eq(botViewersTable.botId, botId));
  const [movieRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(moviesTable)
    .where(eq(moviesTable.botId, botId));
  const [seriesRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(seriesTable)
    .where(eq(seriesTable.botId, botId));
  const [revenueRow] = await db
    .select({ sum: sql<number>`coalesce(sum(${paymentsTable.amountUzs}), 0)::int` })
    .from(paymentsTable)
    .where(
      and(
        eq(paymentsTable.botId, botId),
        eq(paymentsTable.status, "approved"),
        gte(paymentsTable.createdAt, monthAgo),
      ),
    );
  return {
    viewerCount: Number(viewerRow?.count ?? 0),
    contentCount: Number(movieRow?.count ?? 0) + Number(seriesRow?.count ?? 0),
    monthlyRevenueUzs: Number(revenueRow?.sum ?? 0),
  };
}

router.get("/owner/bots", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const [owner] = await db.select().from(ownersTable).where(eq(ownersTable.id, ownerId)).limit(1);
    if (!owner) {
      res.status(401).json({ error: "unauthenticated", message: "Owner missing" });
      return;
    }
    const rows = await db
      .select()
      .from(botsTable)
      .where(eq(botsTable.ownerId, ownerId))
      .orderBy(desc(botsTable.createdAt));

    const summaries = await Promise.all(
      rows.map(async (b) => {
        const s = await buildBotSummary(b.id);
        return {
          id: b.id,
          botUsername: b.botUsername,
          botName: b.botName,
          logoUrl: b.logoUrl ?? null,
          slogan: b.slogan ?? null,
          premiumPriceUzs: b.premiumPriceUzs,
          isActive: b.isActive,
          viewerCount: s.viewerCount,
          contentCount: s.contentCount,
          monthlyRevenueUzs: s.monthlyRevenueUzs,
          createdAt: b.createdAt.toISOString(),
        };
      }),
    );
    res.json(summaries);
  } catch (err) {
    next(err);
  }
});

router.post("/owner/bots", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const parse = CreateBotBody.safeParse(req.body);
    if (!parse.success) {
      res.status(400).json({ error: "bad_request", message: parse.error.message });
      return;
    }
    const { botToken } = parse.data;

    const [owner] = await db.select().from(ownersTable).where(eq(ownersTable.id, ownerId)).limit(1);
    if (!owner) {
      res.status(401).json({ error: "unauthenticated", message: "Owner missing" });
      return;
    }
    const limits = tariffLimits(owner.tariff as Tariff);

    const existing = await db
      .select({ id: botsTable.id })
      .from(botsTable)
      .where(eq(botsTable.ownerId, ownerId));
    if (existing.length >= limits.maxBots) {
      res.status(400).json({
        error: "quota_exceeded",
        message: `${owner.tariff} tarifida ${limits.maxBots} ta bot ruxsat etilgan. Tarifni yangilang.`,
      });
      return;
    }

    const info = await getBotInfo(botToken);
    if (!info) {
      res.status(400).json({ error: "bad_request", message: "Bot token noto'g'ri yoki Telegram javob bermadi." });
      return;
    }

    const [conflict] = await db
      .select()
      .from(botsTable)
      .where(eq(botsTable.botUsername, info.username))
      .limit(1);
    if (conflict) {
      res.status(400).json({ error: "conflict", message: "Bu bot allaqachon ulangan." });
      return;
    }

    const [created] = await db
      .insert(botsTable)
      .values({
        ownerId,
        botUsername: info.username,
        botName: info.firstName,
        botTokenEncrypted: encryptSecret(botToken),
        premiumPriceUzs: 5_000,
        defaultStartMode: "mini_app",
        isActive: true,
      })
      .returning();
    if (!created) {
      throw new Error("failed to insert bot");
    }
    const summary = await buildBotSummary(created.id);
    res.status(201).json({
      id: created.id,
      botUsername: created.botUsername,
      botName: created.botName,
      logoUrl: created.logoUrl ?? null,
      slogan: created.slogan ?? null,
      premiumPriceUzs: created.premiumPriceUzs,
      isActive: created.isActive,
      viewerCount: summary.viewerCount,
      contentCount: summary.contentCount,
      monthlyRevenueUzs: summary.monthlyRevenueUzs,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/owner/bots/:botId/stats", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const botId = Number(req.params["botId"]);
    if (!Number.isFinite(botId)) {
      res.status(400).json({ error: "bad_request", message: "botId" });
      return;
    }
    const parse = OwnerStudioBotStatsQueryParams.safeParse(req.query);
    if (!parse.success) {
      res.status(400).json({ error: "bad_request", message: parse.error.message });
      return;
    }
    const range = parse.data.range ?? "month";

    const [bot] = await db.select().from(botsTable).where(eq(botsTable.id, botId)).limit(1);
    if (!bot || bot.ownerId !== ownerId) {
      res.status(404).json({ error: "not_found", message: "Bot topilmadi" });
      return;
    }
    const [owner] = await db.select().from(ownersTable).where(eq(ownersTable.id, ownerId)).limit(1);
    if (!owner) {
      res.status(401).json({ error: "unauthenticated", message: "Owner missing" });
      return;
    }
    const tier = owner.tariff as Tariff;

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const today = new Date(now - dayMs);
    const week = new Date(now - 7 * dayMs);
    const month = new Date(now - 30 * dayMs);
    const quarter = new Date(now - 90 * dayMs);

    async function viewersSince(d: Date): Promise<number> {
      const [r] = await db
        .select({ c: sql<number>`count(*)::int` })
        .from(botViewersTable)
        .where(and(eq(botViewersTable.botId, botId), gte(botViewersTable.joinedAt, d)));
      return Number(r?.c ?? 0);
    }
    async function viewersAll(): Promise<number> {
      const [r] = await db
        .select({ c: sql<number>`count(*)::int` })
        .from(botViewersTable)
        .where(eq(botViewersTable.botId, botId));
      return Number(r?.c ?? 0);
    }
    async function revenueSince(d: Date): Promise<number> {
      const [r] = await db
        .select({ s: sql<number>`coalesce(sum(${paymentsTable.amountUzs}), 0)::int` })
        .from(paymentsTable)
        .where(
          and(
            eq(paymentsTable.botId, botId),
            eq(paymentsTable.status, "approved"),
            gte(paymentsTable.createdAt, d),
          ),
        );
      return Number(r?.s ?? 0);
    }
    async function revenueAll(): Promise<number> {
      const [r] = await db
        .select({ s: sql<number>`coalesce(sum(${paymentsTable.amountUzs}), 0)::int` })
        .from(paymentsTable)
        .where(and(eq(paymentsTable.botId, botId), eq(paymentsTable.status, "approved")));
      return Number(r?.s ?? 0);
    }

    const kpi = {
      viewersToday: await viewersSince(today),
      viewersWeek: await viewersSince(week),
      viewersMonth: await viewersSince(month),
      viewersQuarter: await viewersSince(quarter),
      viewersAll: await viewersAll(),
      revenueToday: await revenueSince(today),
      revenueWeek: await revenueSince(week),
      revenueMonth: await revenueSince(month),
      revenueQuarter: await revenueSince(quarter),
      revenueAll: await revenueAll(),
    };

    const body: Record<string, unknown> = { botId, tier, kpi };

    if (tier === "PLUS" || tier === "BUSINESS") {
      const days = range === "week" ? 7 : range === "today" ? 1 : range === "quarter" ? 90 : range === "all" ? 180 : 30;
      const since = new Date(now - days * dayMs);
      const timelineRows = await db
        .select({
          date: sql<string>`to_char(date_trunc('day', ${botViewersTable.joinedAt}), 'YYYY-MM-DD')`,
          c: sql<number>`count(*)::int`,
        })
        .from(botViewersTable)
        .where(and(eq(botViewersTable.botId, botId), gte(botViewersTable.joinedAt, since)))
        .groupBy(sql`date_trunc('day', ${botViewersTable.joinedAt})`)
        .orderBy(sql`date_trunc('day', ${botViewersTable.joinedAt})`);
      const revenueByDay = await db
        .select({
          date: sql<string>`to_char(date_trunc('day', ${paymentsTable.createdAt}), 'YYYY-MM-DD')`,
          s: sql<number>`coalesce(sum(${paymentsTable.amountUzs}), 0)::int`,
        })
        .from(paymentsTable)
        .where(
          and(
            eq(paymentsTable.botId, botId),
            eq(paymentsTable.status, "approved"),
            gte(paymentsTable.createdAt, since),
          ),
        )
        .groupBy(sql`date_trunc('day', ${paymentsTable.createdAt})`)
        .orderBy(sql`date_trunc('day', ${paymentsTable.createdAt})`);
      const revMap = new Map(revenueByDay.map((r) => [r.date, Number(r.s)]));
      body["timeline"] = timelineRows.map((r) => ({
        date: r.date,
        viewers: Number(r.c),
        revenue: revMap.get(r.date) ?? 0,
      }));
    }

    if (tier === "BUSINESS") {
      const genreRows = await db
        .select({
          genre: sql<string>`unnest(${moviesTable.genres})`,
          c: sql<number>`count(*)::int`,
        })
        .from(moviesTable)
        .where(eq(moviesTable.botId, botId))
        .groupBy(sql`unnest(${moviesTable.genres})`)
        .orderBy(sql`count(*) desc`)
        .limit(8);
      body["genres"] = genreRows.map((r) => ({ label: r.genre || "Boshqa", value: Number(r.c) }));

      const peakRows = await db
        .select({
          h: sql<number>`extract(hour from ${botViewersTable.joinedAt})::int`,
          c: sql<number>`count(*)::int`,
        })
        .from(botViewersTable)
        .where(and(eq(botViewersTable.botId, botId), gte(botViewersTable.joinedAt, new Date(now - 30 * dayMs))))
        .groupBy(sql`extract(hour from ${botViewersTable.joinedAt})`)
        .orderBy(sql`extract(hour from ${botViewersTable.joinedAt})`);
      body["peakHours"] = peakRows.map((r) => ({
        label: `${Number(r.h).toString().padStart(2, "0")}:00`,
        value: Number(r.c),
      }));

      const totalViewers = kpi.viewersMonth || 1;
      const [premiumPayers] = await db
        .select({ c: sql<number>`count(distinct ${paymentsTable.viewerId})::int` })
        .from(paymentsTable)
        .where(
          and(
            eq(paymentsTable.botId, botId),
            eq(paymentsTable.status, "approved"),
            gte(paymentsTable.createdAt, new Date(now - 30 * dayMs)),
          ),
        );
      const conv = Math.min(100, Math.round((Number(premiumPayers?.c ?? 0) / totalViewers) * 100 * 10) / 10);
      body["premiumConversionPct"] = Number.isFinite(conv) ? conv : 0;
    }

    res.json(body);
  } catch (err) {
    next(err);
  }
});

export default router;
