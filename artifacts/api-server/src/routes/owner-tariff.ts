import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, ownersTable, tariffPaymentsTable } from "@workspace/db";
import { OwnerStudioRequestTariffUpgradeBody } from "@workspace/api-zod";
import { requireOwnerSession, ownerSession } from "../middlewares/ownerSession";
import { tariffLimits, type Tariff, TARIFF_LIMITS } from "../lib/tariffPlans";
import { logger } from "../lib/logger";
import { notifyAdminTariffPayment } from "../bot/support";

const router: IRouter = Router();

router.use("/owner/tariff", requireOwnerSession);

function snapshot(owner: typeof ownersTable.$inferSelect) {
  const limits = tariffLimits(owner.tariff as Tariff);
  return {
    tariff: owner.tariff,
    expiresAt: owner.tariffExpiresAt?.toISOString() ?? null,
    trialEndsAt: owner.trialEndsAt?.toISOString() ?? null,
    pendingTariff: (owner.pendingTariff as Tariff | null) ?? null,
    limits: {
      tariff: limits.tariff,
      maxBots: limits.maxBots,
      canMonetize: limits.canMonetize,
      canCustomBranding: limits.canCustomBranding,
      canDetailedStats: limits.canDetailedStats,
      commissionPct: limits.commissionPct,
    },
  };
}

router.get("/owner/tariff", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const [owner] = await db.select().from(ownersTable).where(eq(ownersTable.id, ownerId)).limit(1);
    if (!owner) {
      res.status(401).json({ error: "unauthenticated", message: "Owner missing" });
      return;
    }
    res.json(snapshot(owner));
  } catch (err) {
    next(err);
  }
});

router.post("/owner/tariff/request-upgrade", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const parse = OwnerStudioRequestTariffUpgradeBody.safeParse(req.body);
    if (!parse.success) {
      res.status(400).json({ error: "bad_request", message: parse.error.message });
      return;
    }
    const { toTariff, receiptUrl } = parse.data;
    const [owner] = await db.select().from(ownersTable).where(eq(ownersTable.id, ownerId)).limit(1);
    if (!owner) {
      res.status(401).json({ error: "unauthenticated", message: "Owner missing" });
      return;
    }
    const cur = owner.tariff as Tariff;
    if (cur === toTariff) {
      res.status(400).json({ error: "bad_request", message: "Siz allaqachon shu tarifdasiz." });
      return;
    }
    const target = TARIFF_LIMITS[toTariff as Tariff];
    if (!target) {
      res.status(400).json({ error: "bad_request", message: "Noma'lum tarif." });
      return;
    }
    const [pending] = await db
      .select()
      .from(tariffPaymentsTable)
      .where(and(eq(tariffPaymentsTable.ownerId, ownerId), eq(tariffPaymentsTable.status, "pending")))
      .limit(1);
    if (pending) {
      res.status(400).json({
        error: "conflict",
        message: "Tasdiqlash kutilayotgan to'lovingiz bor. Iltimos kuting.",
      });
      return;
    }

    const [created] = await db
      .insert(tariffPaymentsTable)
      .values({
        ownerId,
        fromTariff: cur,
        toTariff,
        amountUzs: target.monthlyPriceUzs,
        receiptUrl,
        status: "pending",
      })
      .returning();
    if (!created) throw new Error("failed to insert tariff payment");

    await db
      .update(ownersTable)
      .set({ pendingTariff: toTariff })
      .where(eq(ownersTable.id, ownerId));

    notifyAdminTariffPayment({
      paymentId: created.id,
      ownerId,
      ownerLabel: `${owner.firstName ?? ""} ${owner.lastName ?? ""}`.trim() || (owner.username ?? owner.telegramId.toString()),
      fromTariff: cur,
      toTariff,
      amountUzs: target.monthlyPriceUzs,
      receiptUrl,
    }).catch((err) => logger.error({ err }, "notifyAdminTariffPayment failed"));

    res.status(201).json({
      id: created.id,
      ownerId,
      fromTariff: cur,
      toTariff,
      amountUzs: target.monthlyPriceUzs,
      receiptUrl: created.receiptUrl ?? null,
      status: created.status,
      rejectReason: created.rejectReason ?? null,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/owner/tariff/payments", async (req, res, next) => {
  try {
    const { ownerId } = ownerSession(req);
    const rows = await db
      .select()
      .from(tariffPaymentsTable)
      .where(eq(tariffPaymentsTable.ownerId, ownerId))
      .orderBy(desc(tariffPaymentsTable.createdAt))
      .limit(50);
    res.json(
      rows.map((r) => ({
        id: r.id,
        ownerId: r.ownerId,
        fromTariff: r.fromTariff,
        toTariff: r.toTariff,
        amountUzs: r.amountUzs,
        receiptUrl: r.receiptUrl ?? null,
        status: r.status,
        rejectReason: r.rejectReason ?? null,
        createdAt: r.createdAt.toISOString(),
      })),
    );
  } catch (err) {
    next(err);
  }
});

/** Admin-side helper invoked by support bot inline buttons. */
export async function approveTariffPayment(paymentId: number, adminTelegramId: bigint): Promise<{ ok: boolean; reason?: string }> {
  const [pay] = await db.select().from(tariffPaymentsTable).where(eq(tariffPaymentsTable.id, paymentId)).limit(1);
  if (!pay) return { ok: false, reason: "not_found" };
  if (pay.status !== "pending") return { ok: false, reason: "already" };
  const [admin] = await db.select().from(ownersTable).where(eq(ownersTable.telegramId, adminTelegramId)).limit(1);
  await db
    .update(tariffPaymentsTable)
    .set({ status: "approved", reviewedAt: new Date(), reviewedByAdminId: admin?.id ?? null })
    .where(eq(tariffPaymentsTable.id, paymentId));
  const days = 30;
  const newExpires = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  await db
    .update(ownersTable)
    .set({ tariff: pay.toTariff, tariffExpiresAt: newExpires, pendingTariff: null })
    .where(eq(ownersTable.id, pay.ownerId));
  return { ok: true };
}

export async function rejectTariffPayment(paymentId: number, reason: string, adminTelegramId: bigint): Promise<{ ok: boolean; reason?: string }> {
  const [pay] = await db.select().from(tariffPaymentsTable).where(eq(tariffPaymentsTable.id, paymentId)).limit(1);
  if (!pay) return { ok: false, reason: "not_found" };
  if (pay.status !== "pending") return { ok: false, reason: "already" };
  const [admin] = await db.select().from(ownersTable).where(eq(ownersTable.telegramId, adminTelegramId)).limit(1);
  await db
    .update(tariffPaymentsTable)
    .set({ status: "rejected", rejectReason: reason, reviewedAt: new Date(), reviewedByAdminId: admin?.id ?? null })
    .where(eq(tariffPaymentsTable.id, paymentId));
  await db
    .update(ownersTable)
    .set({ pendingTariff: null })
    .where(eq(ownersTable.id, pay.ownerId));
  return { ok: true };
}

export default router;
