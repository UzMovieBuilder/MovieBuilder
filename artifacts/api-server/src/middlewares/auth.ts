import type { Request, RequestHandler } from "express";
import { db, ownersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { readOwnerCookie, OWNER_COOKIE_NAME, clearOwnerCookie } from "./ownerSession";

export interface AuthedRequest extends Request {
  ownerId: number;
  ownerTelegramId: bigint;
}

function devAuthAllowed(): boolean {
  // Dev-only: trust X-Telegram-Id header. Disabled in production unless
  // ALLOW_DEV_AUTH=1 is explicitly set. The Owner Studio (cookie-based
  // owner_sid) is the canonical owner-auth mechanism for production.
  if (process.env.NODE_ENV === "production") {
    return process.env.ALLOW_DEV_AUTH === "1";
  }
  return true;
}

export const requireOwner: RequestHandler = async (req, res, next) => {
  // Preferred: signed owner_sid cookie issued by /owner-auth/poll.
  const cookieRaw = req.cookies?.[OWNER_COOKIE_NAME] as string | undefined;
  const decoded = readOwnerCookie(cookieRaw);
  if (decoded) {
    try {
      const [owner] = await db
        .select()
        .from(ownersTable)
        .where(eq(ownersTable.id, decoded.ownerId))
        .limit(1);
      if (!owner || owner.deletedAt) {
        clearOwnerCookie(res);
        res.status(401).json({ error: "unauthenticated", message: "Owner not found" });
        return;
      }
      (req as AuthedRequest).ownerId = owner.id;
      (req as AuthedRequest).ownerTelegramId = owner.telegramId;
      next();
      return;
    } catch (err) {
      next(err);
      return;
    }
  }

  // Fallback: dev-only X-Telegram-Id header (disabled in prod).
  if (!devAuthAllowed()) {
    res.status(401).json({
      error: "unauthenticated",
      message: "Sign in via Telegram bot deep link",
    });
    return;
  }

  const raw = req.header("x-telegram-id");
  if (!raw) {
    res.status(401).json({ error: "unauthenticated", message: "Sign in via Telegram bot deep link" });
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
