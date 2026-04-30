import type { Request, RequestHandler } from "express";
import { db, ownersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface AuthedRequest extends Request {
  ownerId: number;
  ownerTelegramId: bigint;
}

function devAuthAllowed(): boolean {
  // Dev-only: trust X-Telegram-Id header. Disabled in production unless
  // ALLOW_DEV_AUTH=1 is explicitly set. Real Telegram WebApp initData
  // verification will replace this in the Mini App phase (KUN 11-13).
  if (process.env.NODE_ENV === "production") {
    return process.env.ALLOW_DEV_AUTH === "1";
  }
  return true;
}

export const requireOwner: RequestHandler = async (req, res, next) => {
  if (!devAuthAllowed()) {
    res.status(401).json({
      error: "unauthenticated",
      message: "Authentication is not configured for this environment",
    });
    return;
  }

  const raw = req.header("x-telegram-id");
  if (!raw) {
    res.status(401).json({ error: "unauthenticated", message: "X-Telegram-Id header missing" });
    return;
  }
  let tg: bigint;
  try {
    tg = BigInt(raw);
  } catch {
    res.status(401).json({ error: "unauthenticated", message: "Invalid telegram id" });
    return;
  }
  try {
    const [owner] = await db
      .select()
      .from(ownersTable)
      .where(eq(ownersTable.telegramId, tg))
      .limit(1);
    if (!owner) {
      res.status(401).json({ error: "unauthenticated", message: "Owner not registered" });
      return;
    }
    (req as AuthedRequest).ownerId = owner.id;
    (req as AuthedRequest).ownerTelegramId = owner.telegramId;
    next();
  } catch (err) {
    next(err);
  }
};

export function authed(req: Request): AuthedRequest {
  return req as AuthedRequest;
}
