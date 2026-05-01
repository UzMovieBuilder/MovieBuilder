import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, ownersTable, ownerPayoutsTable } from "@workspace/db";
import {
  OwnerStudioSetPayoutCardBody,
  OwnerStudioSetTrustedPersonBody,
} from "@workspace/api-zod";
import { requireOwnerSession, ownerSession, clearOwnerCookie } from "../middlewares/ownerSession";
import { encryptSecret } from "../lib/crypto";

const router: IRouter = Router();

router.use("/owner", requireOwnerSession);

router.get("/owner/payout-card", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const [owner] = await db.select().from(ownersTable).where(eq(ownersTable.id, ownerId)).limit(1);
    if (!owner) {
      res.status(401).json({ error: "unauthenticated", message: "Owner missing" });
      return;
    }
    res.json({
      cardLast4: owner.humoCardLast4 ?? null,
      holderName: null,
      cardNetwork: owner.humoCardLast4 ? "HUMO" : null,
    });
  } catch (err) {
    next(err);
  }
});

router.put("/owner/payout-card", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const parse = OwnerStudioSetPayoutCardBody.safeParse(req.body);
    if (!parse.success) {
      res.status(400).json({ error: "bad_request", message: parse.error.message });
      return;
    }
    const digits = parse.data.cardNumber.replace(/\D/g, "");
    if (digits.length !== 16) {
      res.status(400).json({ error: "bad_request", message: "Karta raqami 16 raqamdan iborat bo'lishi kerak." });
      return;
    }
    const last4 = digits.slice(-4);
    await db
      .update(ownersTable)
      .set({
        humoCardLast4: last4,
        humoCardEncrypted: encryptSecret(`${digits}|${parse.data.holderName}|${parse.data.cardNetwork}`),
      })
      .where(eq(ownersTable.id, ownerId));
    res.json({
      cardLast4: last4,
      holderName: parse.data.holderName,
      cardNetwork: parse.data.cardNetwork,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/owner/payouts", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const rows = await db
      .select()
      .from(ownerPayoutsTable)
      .where(eq(ownerPayoutsTable.ownerId, ownerId))
      .orderBy(desc(ownerPayoutsTable.createdAt))
      .limit(60);
    res.json(
      rows.map((p) => ({
        id: p.id,
        periodStart: p.periodStart.toISOString(),
        periodEnd: p.periodEnd.toISOString(),
        grossUzs: p.grossUzs,
        commissionPct: p.commissionPct,
        commissionUzs: p.commissionUzs,
        netUzs: p.netUzs,
        cardLast4: p.cardLast4 ?? null,
        status: p.status,
        paidAt: p.paidAt?.toISOString() ?? null,
        createdAt: p.createdAt.toISOString(),
      })),
    );
  } catch (err) {
    next(err);
  }
});

router.get("/owner/trusted-person", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const [owner] = await db.select().from(ownersTable).where(eq(ownersTable.id, ownerId)).limit(1);
    if (!owner) {
      res.status(401).json({ error: "unauthenticated", message: "Owner missing" });
      return;
    }
    res.json({
      telegramId: owner.trustedTelegramId?.toString() ?? null,
      username: owner.trustedUsername ?? null,
    });
  } catch (err) {
    next(err);
  }
});

router.put("/owner/trusted-person", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const parse = OwnerStudioSetTrustedPersonBody.safeParse(req.body);
    if (!parse.success) {
      res.status(400).json({ error: "bad_request", message: parse.error.message });
      return;
    }
    let tgId: bigint;
    try {
      tgId = BigInt(parse.data.telegramId);
    } catch {
      res.status(400).json({ error: "bad_request", message: "Telegram ID raqam bo'lishi kerak." });
      return;
    }
    await db
      .update(ownersTable)
      .set({ trustedTelegramId: tgId, trustedUsername: parse.data.username ?? null })
      .where(eq(ownersTable.id, ownerId));
    res.json({
      telegramId: tgId.toString(),
      username: parse.data.username ?? null,
    });
  } catch (err) {
    next(err);
  }
});

router.put("/owner/account/payout-hidden", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const flag = Boolean((req.body as { payoutHidden?: unknown })?.payoutHidden);
    await db.update(ownersTable).set({ payoutHidden: flag }).where(eq(ownersTable.id, ownerId));
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post("/owner/account/delete", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const confirm = (req.body as { confirm?: unknown })?.confirm;
    if (confirm !== "O'CHIRISH") {
      res.status(400).json({ error: "bad_request", message: "Tasdiqlash matni noto'g'ri." });
      return;
    }
    await db.update(ownersTable).set({ deletedAt: new Date() }).where(eq(ownersTable.id, ownerId));
    clearOwnerCookie(res);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
