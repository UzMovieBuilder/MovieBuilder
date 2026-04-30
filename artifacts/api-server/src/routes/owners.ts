import { Router, type IRouter } from "express";
import { db, ownersTable } from "@workspace/db";
import { OwnerAuthBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { requireOwner, authed } from "../middlewares/auth";
import { serializeOwner } from "../lib/serialize";

const router: IRouter = Router();

router.post("/owners/auth", async (req, res) => {
  const parse = OwnerAuthBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "bad_request", message: parse.error.message });
    return;
  }
  const body = parse.data;
  let tg: bigint;
  try {
    tg = BigInt(body.telegramId);
  } catch {
    res.status(400).json({ error: "bad_request", message: "Invalid telegram id" });
    return;
  }

  const [existing] = await db
    .select()
    .from(ownersTable)
    .where(eq(ownersTable.telegramId, tg))
    .limit(1);
  if (existing) {
    const [updated] = await db
      .update(ownersTable)
      .set({
        username: body.username ?? existing.username,
        firstName: body.firstName ?? existing.firstName,
        lastName: body.lastName ?? existing.lastName,
      })
      .where(eq(ownersTable.id, existing.id))
      .returning();
    res.json(serializeOwner(updated));
    return;
  }

  const [created] = await db
    .insert(ownersTable)
    .values({
      telegramId: tg,
      username: body.username ?? null,
      firstName: body.firstName ?? null,
      lastName: body.lastName ?? null,
      tariff: "BEPUL",
    })
    .returning();
  res.json(serializeOwner(created));
});

router.get("/owners/me", requireOwner, async (req, res) => {
  const a = authed(req);
  const [owner] = await db
    .select()
    .from(ownersTable)
    .where(eq(ownersTable.id, a.ownerId))
    .limit(1);
  if (!owner) {
    res.status(401).json({ error: "unauthenticated", message: "Owner not found" });
    return;
  }
  res.json(serializeOwner(owner));
});

export default router;
