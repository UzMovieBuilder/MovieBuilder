import { Router, type IRouter } from "express";
import { randomBytes } from "crypto";
import { eq, and, lt } from "drizzle-orm";
import { db, authSessionsTable, ownersTable } from "@workspace/db";
import { tariffLimits } from "../lib/tariffPlans";
import {
  requireOwnerSession,
  ownerSession,
  setOwnerCookie,
  clearOwnerCookie,
} from "../middlewares/ownerSession";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const SESSION_TTL_MS = 10 * 60 * 1000;

function supportBotUsername(): string {
  return (
    process.env["SUPPORT_BOT_USERNAME"] ??
    process.env["SUPPORT_BOT_NAME"] ??
    "MovieBuilderSupport"
  );
}

function newNonce(): string {
  return randomBytes(18).toString("base64url");
}

function ownerToWire(owner: typeof ownersTable.$inferSelect) {
  return {
    id: owner.id,
    telegramId: owner.telegramId.toString(),
    username: owner.username ?? null,
    firstName: owner.firstName ?? null,
    lastName: owner.lastName ?? null,
    tariff: owner.tariff as "BEPUL" | "CORE" | "PLUS" | "BUSINESS",
    humoCardLast4: owner.humoCardLast4 ?? null,
    trialUsedAt: owner.trialUsedAt?.toISOString() ?? null,
    trialEndsAt: owner.trialEndsAt?.toISOString() ?? null,
    isFounder: owner.isFounder,
    payoutHidden: owner.payoutHidden ?? false,
    createdAt: owner.createdAt.toISOString(),
  };
}

router.post("/owner-auth/start", async (req, res, next) => {
  try {
    // Best-effort cleanup of stale rows.
    await db
      .delete(authSessionsTable)
      .where(lt(authSessionsTable.expiresAt, new Date(Date.now() - 60 * 60 * 1000)));

    const nonce = newNonce();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const ua = req.header("user-agent") ?? null;
    const ip = (req.ip ?? "").slice(0, 64);

    const [row] = await db
      .insert(authSessionsTable)
      .values({
        nonce,
        status: "pending",
        userAgent: ua,
        ipAddress: ip,
        expiresAt,
      })
      .returning();
    if (!row) {
      throw new Error("failed to insert auth session");
    }

    const username = supportBotUsername();
    const deepLinkUrl = `https://t.me/${username}?start=auth_${nonce}`;
    res.json({
      sessionId: nonce,
      deepLinkUrl,
      botUsername: username,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/owner-auth/poll/:sessionId", async (req, res, next) => {
  try {
    const sessionId = req.params["sessionId"];
    if (!sessionId) {
      res.status(404).json({ error: "not_found", message: "Session not found" });
      return;
    }
    const [row] = await db
      .select()
      .from(authSessionsTable)
      .where(eq(authSessionsTable.nonce, sessionId))
      .limit(1);
    if (!row) {
      res.status(404).json({ error: "not_found", message: "Session not found" });
      return;
    }

    // Enforce TTL for any not-yet-consumed status. An approved nonce that was
    // not polled within SESSION_TTL_MS is treated as expired and never grants
    // a cookie — this prevents indefinite reuse of a leaked nonce.
    if (row.status !== "consumed" && row.expiresAt < new Date()) {
      await db
        .update(authSessionsTable)
        .set({ status: "expired" })
        .where(and(eq(authSessionsTable.id, row.id), eq(authSessionsTable.status, row.status)));
      res.json({ status: "expired" });
      return;
    }

    if (row.status === "approved" && row.ownerId) {
      // One-time consume: only the first poll that succeeds in flipping
      // approved → consumed is allowed to mint the cookie. Subsequent polls
      // (replays) see status=consumed and are denied.
      const consumed = await db
        .update(authSessionsTable)
        .set({ status: "consumed" })
        .where(and(eq(authSessionsTable.id, row.id), eq(authSessionsTable.status, "approved")))
        .returning({ id: authSessionsTable.id });
      if (consumed.length === 0) {
        res.json({ status: "expired" });
        return;
      }
      const [owner] = await db
        .select()
        .from(ownersTable)
        .where(eq(ownersTable.id, row.ownerId))
        .limit(1);
      if (!owner) {
        res.json({ status: "expired" });
        return;
      }
      setOwnerCookie(res, owner.id);
      res.json({ status: "approved", owner: ownerToWire(owner) });
      return;
    }

    if (row.status === "consumed") {
      res.json({ status: "expired" });
      return;
    }

    res.json({ status: row.status });
  } catch (err) {
    next(err);
  }
});

router.post("/owner-auth/logout", (_req, res) => {
  clearOwnerCookie(res);
  res.json({ ok: true });
});

router.get("/owner-auth/me", requireOwnerSession, async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const [owner] = await db
      .select()
      .from(ownersTable)
      .where(eq(ownersTable.id, ownerId))
      .limit(1);
    if (!owner) {
      res.status(401).json({ error: "unauthenticated", message: "Owner missing" });
      return;
    }
    const limits = tariffLimits(owner.tariff as "BEPUL" | "CORE" | "PLUS" | "BUSINESS");
    res.json({
      owner: ownerToWire(owner),
      botCount: 0,
      tariffLimits: {
        tariff: limits.tariff,
        maxBots: limits.maxBots,
        canMonetize: limits.canMonetize,
        canCustomBranding: limits.canCustomBranding,
        canDetailedStats: limits.canDetailedStats,
        commissionPct: limits.commissionPct,
      },
    });
  } catch (err) {
    logger.error({ err }, "owner-auth/me failed");
    next(err);
  }
});

export default router;

/**
 * Approve an auth session — called from the support bot once the owner taps
 * the "Tasdiqlash" inline button. Returns the joined owner + session if found.
 */
export async function approveAuthSession(opts: {
  nonce: string;
  ownerId: number;
}): Promise<{ ok: true } | { ok: false; reason: "not_found" | "expired" | "already" }> {
  const [row] = await db
    .select()
    .from(authSessionsTable)
    .where(eq(authSessionsTable.nonce, opts.nonce))
    .limit(1);
  if (!row) return { ok: false, reason: "not_found" };
  if (row.status !== "pending") return { ok: false, reason: "already" };
  if (row.expiresAt < new Date()) {
    await db
      .update(authSessionsTable)
      .set({ status: "expired" })
      .where(eq(authSessionsTable.id, row.id));
    return { ok: false, reason: "expired" };
  }
  await db
    .update(authSessionsTable)
    .set({ status: "approved", ownerId: opts.ownerId, approvedAt: new Date() })
    .where(and(eq(authSessionsTable.id, row.id), eq(authSessionsTable.status, "pending")));
  return { ok: true };
}

export async function rejectAuthSession(nonce: string): Promise<void> {
  await db
    .update(authSessionsTable)
    .set({ status: "rejected" })
    .where(and(eq(authSessionsTable.nonce, nonce), eq(authSessionsTable.status, "pending")));
}
