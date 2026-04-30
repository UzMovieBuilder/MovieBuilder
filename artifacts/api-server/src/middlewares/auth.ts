import type { Request, Response, NextFunction, RequestHandler } from "express";
import { db, ownersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface AuthedRequest extends Request {
  ownerId: number;
  ownerTelegramId: bigint;
}

export const requireOwner: RequestHandler = async (req, res, next) => {
  // Dev auth: trust X-Telegram-Id header. Real Telegram WebApp signature
  // validation will be added in the Mini App phase.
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
  const [owner] = await db.select().from(ownersTable).where(eq(ownersTable.telegramId, tg)).limit(1);
  if (!owner) {
    res.status(401).json({ error: "unauthenticated", message: "Owner not registered" });
    return;
  }
  (req as AuthedRequest).ownerId = owner.id;
  (req as AuthedRequest).ownerTelegramId = owner.telegramId;
  next();
};

export function authed(req: Request): AuthedRequest {
  return req as AuthedRequest;
}
