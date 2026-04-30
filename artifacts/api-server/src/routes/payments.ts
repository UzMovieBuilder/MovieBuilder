import { Router, type IRouter, type Response, type Request, type NextFunction } from "express";
import {
  db,
  botsTable,
  viewersTable,
  botViewersTable,
  paymentsTable,
  premiumSubscriptionsTable,
  bansTable,
  type Payment,
} from "@workspace/db";
import {
  CreatePaymentBody,
  RejectPaymentBody,
  MarkPaymentFakeBody,
} from "@workspace/api-zod";
import { and, desc, eq, sql } from "drizzle-orm";
import { authed, requireOwner, type AuthedRequest } from "../middlewares/auth";
import { requireAdmin } from "../middlewares/admin";
import { serializePayment, serializePremiumSubscription } from "../lib/serialize";

const router: IRouter = Router();

const DURATION_DAYS: Record<string, number> = {
  "1m": 30,
  "3m": 90,
  "6m": 180,
  "12m": 365,
};

function parseId(raw: unknown): number | null {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function addDays(d: Date, days: number): Date {
  const out = new Date(d.getTime());
  out.setUTCDate(out.getUTCDate() + days);
  return out;
}

async function loadOwnedBot(req: AuthedRequest, res: Response, botId: number) {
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

async function loadPayment(res: Response, paymentId: number): Promise<Payment | null> {
  const [p] = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.id, paymentId))
    .limit(1);
  if (!p) {
    res.status(404).json({ error: "not_found", message: "To'lov topilmadi" });
    return null;
  }
  return p;
}

// ---------- Support-bot shared-secret guard ----------
// POST /payments is called by the support bot worker (forwarder of viewer
// screenshots). To prevent random external POSTs from creating fake pending
// payments and poisoning the admin queue, we require a shared-secret header
// that only the support bot worker (and tests) know.
function requireSupportSecret(req: Request, res: Response, next: NextFunction) {
  const expected = process.env["SUPPORT_BOT_SECRET"];
  const isProd = process.env["NODE_ENV"] === "production";
  if (!expected) {
    if (isProd) {
      res.status(503).json({
        error: "service_unavailable",
        message: "To'lov xizmati sozlanmagan.",
      });
      return;
    }
    // Dev: allow open if not set.
    next();
    return;
  }
  const got = req.header("x-support-secret");
  if (got !== expected) {
    res.status(401).json({ error: "unauthorized", message: "Ruxsat yo'q" });
    return;
  }
  next();
}

// ---------- POST /payments — viewer submits screenshot via support bot ----------

router.post("/payments", requireSupportSecret, async (req, res, next) => {
  try {
    const body = CreatePaymentBody.parse(req.body);

    // Validate viewerTelegramId is a numeric string (positive integer).
    if (!/^[1-9]\d{1,18}$/.test(body.viewerTelegramId)) {
      res.status(400).json({
        error: "validation_error",
        message: "viewerTelegramId noto'g'ri",
      });
      return;
    }
    const viewerTgId = BigInt(body.viewerTelegramId);

    // Telegram file_id sanity check (length / charset). Optional field.
    if (body.screenshotFileId !== undefined && body.screenshotFileId !== null) {
      if (
        body.screenshotFileId.length < 20 ||
        body.screenshotFileId.length > 256 ||
        !/^[A-Za-z0-9_\-]+$/.test(body.screenshotFileId)
      ) {
        res.status(400).json({
          error: "validation_error",
          message: "Skrinshot noto'g'ri",
        });
        return;
      }
    }

    const [bot] = await db
      .select()
      .from(botsTable)
      .where(eq(botsTable.id, body.botId))
      .limit(1);
    if (!bot) {
      res.status(404).json({ error: "not_found", message: "Bot topilmadi" });
      return;
    }

    // Atomically: upsert viewer, ban-check inside a transaction so a concurrent
    // ban cannot slip in between check and insert.
    const result = await db.transaction(async (tx) => {
      const profile = {
        username: body.viewerUsername ?? null,
        firstName: body.viewerFirstName ?? null,
        lastName: body.viewerLastName ?? null,
      };
      const [viewer] = await tx
        .insert(viewersTable)
        .values({ telegramId: viewerTgId, ...profile })
        .onConflictDoUpdate({ target: viewersTable.telegramId, set: profile })
        .returning();

      const [activeBan] = await tx
        .select()
        .from(bansTable)
        .where(
          and(eq(bansTable.botId, body.botId), eq(bansTable.viewerId, viewer.id)),
        )
        .orderBy(desc(bansTable.createdAt))
        .limit(1);
      if (activeBan) {
        const stillBanned =
          activeBan.bannedUntil === null || activeBan.bannedUntil > new Date();
        if (stillBanned) {
          return { banned: true as const, ban: activeBan };
        }
      }

      const [payment] = await tx
        .insert(paymentsTable)
        .values({
          botId: body.botId,
          viewerId: viewer.id,
          amountUzs: body.amountUzs,
          duration: body.duration,
          screenshotFileId: body.screenshotFileId ?? null,
          status: "pending",
        })
        .returning();
      return { banned: false as const, payment };
    });

    if (result.banned) {
      res.status(403).json({
        error: "banned",
        message: result.ban.bannedUntil
          ? `Siz ${result.ban.bannedUntil.toISOString().slice(0, 10)} gacha to'lov yubora olmaysiz.`
          : "Siz bu botdan bloklangansiz.",
      });
      return;
    }
    res.status(201).json(serializePayment(result.payment));
  } catch (err) {
    next(err);
  }
});

// ---------- Owner: list payments for own bot ----------

router.get("/bots/:botId/payments", requireOwner, async (req, res, next) => {
  try {
    const a = authed(req);
    const botId = parseId(req.params.botId);
    if (!botId) {
      res.status(400).json({ error: "bad_request", message: "Bot ID noto'g'ri" });
      return;
    }
    const bot = await loadOwnedBot(a, res, botId);
    if (!bot) return;
    const rows = await db
      .select()
      .from(paymentsTable)
      .where(eq(paymentsTable.botId, botId))
      .orderBy(desc(paymentsTable.createdAt))
      .limit(200);
    res.json(rows.map(serializePayment));
  } catch (err) {
    next(err);
  }
});

// ---------- Admin endpoints ----------

router.use("/admin/payments", requireOwner, requireAdmin);

router.get("/admin/payments", async (req, res, next) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    if (status && !["pending", "approved", "rejected", "fake"].includes(status)) {
      res.status(400).json({
        error: "validation_error",
        message: "status noto'g'ri",
      });
      return;
    }
    const limit = Math.min(
      Math.max(parseInt(String(req.query.limit ?? "50"), 10) || 50, 1),
      200,
    );
    const where = status ? eq(paymentsTable.status, status) : undefined;

    const rows = await db
      .select({
        payment: paymentsTable,
        botUsername: botsTable.botUsername,
        botName: botsTable.botName,
        viewerTelegramId: viewersTable.telegramId,
        viewerUsername: viewersTable.username,
        viewerFirstName: viewersTable.firstName,
      })
      .from(paymentsTable)
      .innerJoin(botsTable, eq(botsTable.id, paymentsTable.botId))
      .innerJoin(viewersTable, eq(viewersTable.id, paymentsTable.viewerId))
      .where(where)
      .orderBy(desc(paymentsTable.createdAt))
      .limit(limit);

    res.json(
      rows.map((r) => ({
        payment: serializePayment(r.payment),
        botUsername: r.botUsername,
        botName: r.botName,
        viewerTelegramId: r.viewerTelegramId.toString(),
        viewerUsername: r.viewerUsername,
        viewerFirstName: r.viewerFirstName,
      })),
    );
  } catch (err) {
    next(err);
  }
});

router.post("/admin/payments/:paymentId/approve", async (req, res, next) => {
  try {
    const a = authed(req);
    const paymentId = parseId(req.params.paymentId);
    if (!paymentId) {
      res
        .status(400)
        .json({ error: "bad_request", message: "To'lov ID noto'g'ri" });
      return;
    }

    const result = await db.transaction(async (tx) => {
      const startsAt = new Date();
      // Atomic transition: only update if currently pending.
      const updatedRows = await tx
        .update(paymentsTable)
        .set({
          status: "approved",
          decidedByTelegramId: a.ownerTelegramId,
          decidedAt: startsAt,
        })
        .where(
          and(eq(paymentsTable.id, paymentId), eq(paymentsTable.status, "pending")),
        )
        .returning();
      if (updatedRows.length === 0) {
        return { state: "not_pending" as const };
      }
      const updated = updatedRows[0]!;
      const days = DURATION_DAYS[updated.duration] ?? 30;
      const endsAt = addDays(startsAt, days);

      const [sub] = await tx
        .insert(premiumSubscriptionsTable)
        .values({
          botId: updated.botId,
          viewerId: updated.viewerId,
          paymentId: updated.id,
          duration: updated.duration,
          priceUzs: updated.amountUzs,
          startsAt,
          endsAt,
        })
        .returning();

      // Extend bot_viewers.premium_until: take MAX(existing, new endsAt).
      await tx
        .insert(botViewersTable)
        .values({
          botId: updated.botId,
          viewerId: updated.viewerId,
          premiumUntil: endsAt,
          premiumPriceLockedUzs: updated.amountUzs,
        })
        .onConflictDoUpdate({
          target: [botViewersTable.botId, botViewersTable.viewerId],
          set: {
            premiumUntil: sql`GREATEST(COALESCE(${botViewersTable.premiumUntil}, ${endsAt.toISOString()}::timestamptz), ${endsAt.toISOString()}::timestamptz)`,
            premiumPriceLockedUzs: updated.amountUzs,
          },
        });

      return { state: "ok" as const, payment: updated, subscription: sub };
    });

    if (result.state === "not_pending") {
      // Was the payment missing or already decided?
      const existing = await loadPayment(res, paymentId);
      if (!existing) return; // 404 already sent
      res.status(409).json({
        error: "invalid_state",
        message: `To'lov allaqachon ${existing.status}.`,
      });
      return;
    }

    res.json({
      payment: serializePayment(result.payment),
      subscription: serializePremiumSubscription(result.subscription),
      bannedUntil: null,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/admin/payments/:paymentId/reject", async (req, res, next) => {
  try {
    const a = authed(req);
    const paymentId = parseId(req.params.paymentId);
    if (!paymentId) {
      res
        .status(400)
        .json({ error: "bad_request", message: "To'lov ID noto'g'ri" });
      return;
    }
    const body = RejectPaymentBody.parse(req.body);

    const updatedRows = await db
      .update(paymentsTable)
      .set({
        status: "rejected",
        rejectReason: body.reason,
        decidedByTelegramId: a.ownerTelegramId,
        decidedAt: new Date(),
      })
      .where(
        and(eq(paymentsTable.id, paymentId), eq(paymentsTable.status, "pending")),
      )
      .returning();

    if (updatedRows.length === 0) {
      const existing = await loadPayment(res, paymentId);
      if (!existing) return;
      res.status(409).json({
        error: "invalid_state",
        message: `To'lov allaqachon ${existing.status}.`,
      });
      return;
    }
    res.json(serializePayment(updatedRows[0]!));
  } catch (err) {
    next(err);
  }
});

router.post("/admin/payments/:paymentId/mark-fake", async (req, res, next) => {
  try {
    const a = authed(req);
    const paymentId = parseId(req.params.paymentId);
    if (!paymentId) {
      res
        .status(400)
        .json({ error: "bad_request", message: "To'lov ID noto'g'ri" });
      return;
    }
    const body = MarkPaymentFakeBody.parse(req.body);

    const result = await db.transaction(async (tx) => {
      const now = new Date();
      const bannedUntil = addDays(now, 30);
      const updatedRows = await tx
        .update(paymentsTable)
        .set({
          status: "fake",
          rejectReason: body.reason,
          decidedByTelegramId: a.ownerTelegramId,
          decidedAt: now,
        })
        .where(
          and(eq(paymentsTable.id, paymentId), eq(paymentsTable.status, "pending")),
        )
        .returning();
      if (updatedRows.length === 0) {
        return { state: "not_pending" as const };
      }
      const updated = updatedRows[0]!;
      await tx.insert(bansTable).values({
        botId: updated.botId,
        viewerId: updated.viewerId,
        reason: `Soxta chek: ${body.reason}`,
        wasPremium: false,
        refundUzs: 0,
        isFalseBan: false,
        penaltyUzs: 0,
        bannedUntil,
      });
      return { state: "ok" as const, payment: updated, bannedUntil };
    });

    if (result.state === "not_pending") {
      const existing = await loadPayment(res, paymentId);
      if (!existing) return;
      res.status(409).json({
        error: "invalid_state",
        message: `To'lov allaqachon ${existing.status}.`,
      });
      return;
    }

    res.json({
      payment: serializePayment(result.payment),
      subscription: null,
      bannedUntil: result.bannedUntil.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
