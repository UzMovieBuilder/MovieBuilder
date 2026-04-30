import { Router, type IRouter, type Response, type Request, type NextFunction } from "express";
import {
  db,
  botsTable,
  viewersTable,
  paymentsTable,
  type Payment,
} from "@workspace/db";
import {
  CreatePaymentBody,
  RejectPaymentBody,
  MarkPaymentFakeBody,
} from "@workspace/api-zod";
import { and, desc, eq } from "drizzle-orm";
import { authed, requireOwner, type AuthedRequest } from "../middlewares/auth";
import { requireAdmin } from "../middlewares/admin";
import { serializePayment, serializePremiumSubscription } from "../lib/serialize";
import {
  createPaymentSubmission,
  approvePayment,
  rejectPayment,
  markPaymentFake,
  ValidationError,
} from "../lib/paymentService";

const router: IRouter = Router();

function parseId(raw: unknown): number | null {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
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
    let result;
    try {
      result = await createPaymentSubmission({
        botId: body.botId,
        viewerTelegramId: body.viewerTelegramId,
        viewerProfile: {
          username: body.viewerUsername,
          firstName: body.viewerFirstName,
          lastName: body.viewerLastName,
        },
        amountUzs: body.amountUzs,
        duration: body.duration,
        screenshotFileId: body.screenshotFileId ?? null,
      });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(400).json({ error: "validation_error", message: err.message });
        return;
      }
      throw err;
    }
    if (result.state === "bot_not_found") {
      res.status(404).json({ error: "not_found", message: "Bot topilmadi" });
      return;
    }
    if (result.state === "banned") {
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
      res.status(400).json({ error: "validation_error", message: "status noto'g'ri" });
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
      res.status(400).json({ error: "bad_request", message: "To'lov ID noto'g'ri" });
      return;
    }
    const result = await approvePayment(paymentId, a.ownerTelegramId);
    if (result.state === "not_found") {
      res.status(404).json({ error: "not_found", message: "To'lov topilmadi" });
      return;
    }
    if (result.state === "not_pending") {
      res.status(409).json({
        error: "invalid_state",
        message: `To'lov allaqachon ${result.currentStatus}.`,
      });
      return;
    }
    res.json({
      payment: serializePayment(result.payment),
      subscription: result.subscription
        ? serializePremiumSubscription(result.subscription)
        : null,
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
      res.status(400).json({ error: "bad_request", message: "To'lov ID noto'g'ri" });
      return;
    }
    const body = RejectPaymentBody.parse(req.body);
    const result = await rejectPayment(paymentId, a.ownerTelegramId, body.reason);
    if (result.state === "not_found") {
      res.status(404).json({ error: "not_found", message: "To'lov topilmadi" });
      return;
    }
    if (result.state === "not_pending") {
      res.status(409).json({
        error: "invalid_state",
        message: `To'lov allaqachon ${result.currentStatus}.`,
      });
      return;
    }
    res.json(serializePayment(result.payment));
  } catch (err) {
    next(err);
  }
});

router.post("/admin/payments/:paymentId/mark-fake", async (req, res, next) => {
  try {
    const a = authed(req);
    const paymentId = parseId(req.params.paymentId);
    if (!paymentId) {
      res.status(400).json({ error: "bad_request", message: "To'lov ID noto'g'ri" });
      return;
    }
    const body = MarkPaymentFakeBody.parse(req.body);
    const result = await markPaymentFake(paymentId, a.ownerTelegramId, body.reason);
    if (result.state === "not_found") {
      res.status(404).json({ error: "not_found", message: "To'lov topilmadi" });
      return;
    }
    if (result.state === "not_pending") {
      res.status(409).json({
        error: "invalid_state",
        message: `To'lov allaqachon ${result.currentStatus}.`,
      });
      return;
    }
    res.json({
      payment: serializePayment(result.payment),
      subscription: null,
      bannedUntil: result.bannedUntil ? result.bannedUntil.toISOString() : null,
    });
  } catch (err) {
    next(err);
  }
});

// Suppress unused-var warning if `loadPayment` is not currently referenced.
void loadPayment;

export default router;
