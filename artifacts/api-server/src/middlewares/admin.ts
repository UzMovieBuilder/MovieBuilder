import type { RequestHandler } from "express";
import { db, ownersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { AuthedRequest } from "./auth";

/**
 * requireAdmin must run AFTER requireOwner (which sets req.ownerId).
 * It additionally verifies the owner is a founder (admin role).
 */
export const requireAdmin: RequestHandler = async (req, res, next) => {
  const ownerId = (req as AuthedRequest).ownerId;
  if (!ownerId) {
    res.status(401).json({ error: "unauthenticated", message: "Owner not authenticated" });
    return;
  }
  try {
    const [owner] = await db
      .select({ isFounder: ownersTable.isFounder })
      .from(ownersTable)
      .where(eq(ownersTable.id, ownerId))
      .limit(1);
    if (!owner || !owner.isFounder) {
      res.status(403).json({ error: "forbidden", message: "Admin access required" });
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
};
