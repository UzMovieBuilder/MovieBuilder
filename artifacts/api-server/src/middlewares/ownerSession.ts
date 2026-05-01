import { createHmac, timingSafeEqual, randomBytes } from "crypto";
import type { Request, Response, RequestHandler } from "express";
import { db, ownersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface OwnerSessionRequest extends Request {
  ownerId: number;
  ownerTelegramId: bigint;
}

const COOKIE_NAME = "owner_sid";
const COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function secret(): string {
  const s = process.env["SESSION_SECRET"];
  if (!s) throw new Error("SESSION_SECRET is required for owner session cookies");
  return s;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function buildOwnerCookie(ownerId: number): string {
  const issuedAt = Date.now();
  const nonce = randomBytes(8).toString("base64url");
  const payload = `${ownerId}.${issuedAt}.${nonce}`;
  const sig = sign(payload);
  return `${payload}.${sig}`;
}

export function readOwnerCookie(raw: string | undefined): { ownerId: number; issuedAt: number } | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 4) return null;
  const [ownerIdStr, issuedAtStr, nonce, providedSig] = parts;
  if (!ownerIdStr || !issuedAtStr || !nonce || !providedSig) return null;
  const payload = `${ownerIdStr}.${issuedAtStr}.${nonce}`;
  const expected = sign(payload);
  let providedBuf: Buffer, expectedBuf: Buffer;
  try {
    providedBuf = Buffer.from(providedSig, "base64url");
    expectedBuf = Buffer.from(expected, "base64url");
  } catch {
    return null;
  }
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(providedBuf, expectedBuf)) return null;

  const ownerId = Number(ownerIdStr);
  const issuedAt = Number(issuedAtStr);
  if (!Number.isFinite(ownerId) || !Number.isFinite(issuedAt)) return null;
  if (Date.now() - issuedAt > COOKIE_MAX_AGE_MS) return null;
  return { ownerId, issuedAt };
}

export function setOwnerCookie(res: Response, ownerId: number) {
  res.cookie(COOKIE_NAME, buildOwnerCookie(ownerId), {
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE_MS,
    path: "/",
  });
}

export function clearOwnerCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, { path: "/" });
}

export const requireOwnerSession: RequestHandler = async (req, res, next) => {
  const raw = req.cookies?.[COOKIE_NAME] as string | undefined;
  const decoded = readOwnerCookie(raw);
  if (!decoded) {
    res.status(401).json({ error: "unauthenticated", message: "Sign in via Telegram bot deep link" });
    return;
  }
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
    (req as OwnerSessionRequest).ownerId = owner.id;
    (req as OwnerSessionRequest).ownerTelegramId = owner.telegramId;
    next();
  } catch (err) {
    next(err);
  }
};

export function ownerSession(req: Request): OwnerSessionRequest {
  return req as OwnerSessionRequest;
}

export const OWNER_COOKIE_NAME = COOKIE_NAME;
