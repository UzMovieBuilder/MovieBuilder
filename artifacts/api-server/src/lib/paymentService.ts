import {
  db,
  botsTable,
  viewersTable,
  botViewersTable,
  paymentsTable,
  premiumSubscriptionsTable,
  bansTable,
  type Payment,
  type PremiumSubscription,
  type Ban,
  type Bot as BotRow,
  type Viewer,
} from "@workspace/db";
import { and, desc, eq, sql } from "drizzle-orm";

const DURATION_DAYS: Record<string, number> = {
  "1m": 30,
  "3m": 90,
  "6m": 180,
  "12m": 365,
};

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

function addDays(d: Date, days: number): Date {
  const out = new Date(d.getTime());
  out.setUTCDate(out.getUTCDate() + days);
  return out;
}

export interface ViewerProfile {
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}

export interface CreateSubmissionInput {
  botId: number;
  viewerTelegramId: string; // numeric string
  viewerProfile?: ViewerProfile;
  amountUzs: number;
  duration: string; // "1m" | "3m" | "6m" | "12m"
  screenshotFileId?: string | null;
}

export type CreateSubmissionResult =
  | { state: "ok"; payment: Payment; viewer: Viewer; bot: BotRow }
  | { state: "banned"; ban: Ban; viewer: Viewer }
  | { state: "bot_not_found" };

export async function createPaymentSubmission(
  input: CreateSubmissionInput,
): Promise<CreateSubmissionResult> {
  if (!/^[1-9]\d{1,18}$/.test(input.viewerTelegramId)) {
    throw new ValidationError("viewerTelegramId noto'g'ri");
  }
  if (!DURATION_DAYS[input.duration]) {
    throw new ValidationError("duration noto'g'ri");
  }
  if (!Number.isInteger(input.amountUzs) || input.amountUzs <= 0) {
    throw new ValidationError("amountUzs noto'g'ri");
  }
  if (input.screenshotFileId !== undefined && input.screenshotFileId !== null) {
    if (
      input.screenshotFileId.length < 20 ||
      input.screenshotFileId.length > 256 ||
      !/^[A-Za-z0-9_\-]+$/.test(input.screenshotFileId)
    ) {
      throw new ValidationError("Skrinshot noto'g'ri");
    }
  }
  const viewerTgId = BigInt(input.viewerTelegramId);

  const [bot] = await db
    .select()
    .from(botsTable)
    .where(eq(botsTable.id, input.botId))
    .limit(1);
  if (!bot) return { state: "bot_not_found" };

  return await db.transaction(async (tx) => {
    const profile = {
      username: input.viewerProfile?.username ?? null,
      firstName: input.viewerProfile?.firstName ?? null,
      lastName: input.viewerProfile?.lastName ?? null,
    };
    const [viewer] = await tx
      .insert(viewersTable)
      .values({ telegramId: viewerTgId, ...profile })
      .onConflictDoUpdate({ target: viewersTable.telegramId, set: profile })
      .returning();

    const [activeBan] = await tx
      .select()
      .from(bansTable)
      .where(
        and(eq(bansTable.botId, input.botId), eq(bansTable.viewerId, viewer.id)),
      )
      .orderBy(desc(bansTable.createdAt))
      .limit(1);
    if (activeBan) {
      const stillBanned =
        activeBan.bannedUntil === null || activeBan.bannedUntil > new Date();
      if (stillBanned) return { state: "banned", ban: activeBan, viewer };
    }

    const [payment] = await tx
      .insert(paymentsTable)
      .values({
        botId: input.botId,
        viewerId: viewer.id,
        amountUzs: input.amountUzs,
        duration: input.duration,
        screenshotFileId: input.screenshotFileId ?? null,
        status: "pending",
      })
      .returning();
    return { state: "ok", payment, viewer, bot };
  });
}

export type DecisionResult<T extends string> =
  | { state: "ok"; payment: Payment; subscription?: PremiumSubscription | null; bannedUntil?: Date | null }
  | { state: "not_found" }
  | { state: "not_pending"; currentStatus: string };

export async function approvePayment(
  paymentId: number,
  adminTelegramId: bigint,
): Promise<DecisionResult<"ok" | "not_found" | "not_pending">> {
  return await db.transaction(async (tx) => {
    const startsAt = new Date();
    const updatedRows = await tx
      .update(paymentsTable)
      .set({
        status: "approved",
        decidedByTelegramId: adminTelegramId,
        decidedAt: startsAt,
      })
      .where(
        and(eq(paymentsTable.id, paymentId), eq(paymentsTable.status, "pending")),
      )
      .returning();
    if (updatedRows.length === 0) {
      const [existing] = await tx
        .select()
        .from(paymentsTable)
        .where(eq(paymentsTable.id, paymentId))
        .limit(1);
      if (!existing) return { state: "not_found" };
      return { state: "not_pending", currentStatus: existing.status };
    }
    const updated = updatedRows[0]!;
    const days = DURATION_DAYS[updated.duration] ?? 30;
    const endsAt = addDays(startsAt, days);

    const [sub] = await tx
      .insert(premiumSubscriptionsTable)
      .values({
        botId: updated.botId,
        viewerId: updated.viewerId,
        paymentId: updated.id,
        duration: updated.duration,
        priceUzs: updated.amountUzs,
        startsAt,
        endsAt,
      })
      .returning();

    await tx
      .insert(botViewersTable)
      .values({
        botId: updated.botId,
        viewerId: updated.viewerId,
        premiumUntil: endsAt,
        premiumPriceLockedUzs: updated.amountUzs,
      })
      .onConflictDoUpdate({
        target: [botViewersTable.botId, botViewersTable.viewerId],
        set: {
          premiumUntil: sql`GREATEST(COALESCE(${botViewersTable.premiumUntil}, ${endsAt.toISOString()}::timestamptz), ${endsAt.toISOString()}::timestamptz)`,
          premiumPriceLockedUzs: updated.amountUzs,
        },
      });

    return { state: "ok", payment: updated, subscription: sub, bannedUntil: null };
  });
}

export async function rejectPayment(
  paymentId: number,
  adminTelegramId: bigint,
  reason: string,
): Promise<DecisionResult<"ok" | "not_found" | "not_pending">> {
  const updatedRows = await db
    .update(paymentsTable)
    .set({
      status: "rejected",
      rejectReason: reason,
      decidedByTelegramId: adminTelegramId,
      decidedAt: new Date(),
    })
    .where(
      and(eq(paymentsTable.id, paymentId), eq(paymentsTable.status, "pending")),
    )
    .returning();
  if (updatedRows.length === 0) {
    const [existing] = await db
      .select()
      .from(paymentsTable)
      .where(eq(paymentsTable.id, paymentId))
      .limit(1);
    if (!existing) return { state: "not_found" };
    return { state: "not_pending", currentStatus: existing.status };
  }
  return { state: "ok", payment: updatedRows[0]! };
}

export async function markPaymentFake(
  paymentId: number,
  adminTelegramId: bigint,
  reason: string,
): Promise<DecisionResult<"ok" | "not_found" | "not_pending">> {
  return await db.transaction(async (tx) => {
    const now = new Date();
    const bannedUntil = addDays(now, 30);
    const updatedRows = await tx
      .update(paymentsTable)
      .set({
        status: "fake",
        rejectReason: reason,
        decidedByTelegramId: adminTelegramId,
        decidedAt: now,
      })
      .where(
        and(eq(paymentsTable.id, paymentId), eq(paymentsTable.status, "pending")),
      )
      .returning();
    if (updatedRows.length === 0) {
      const [existing] = await tx
        .select()
        .from(paymentsTable)
        .where(eq(paymentsTable.id, paymentId))
        .limit(1);
      if (!existing) return { state: "not_found" };
      return { state: "not_pending", currentStatus: existing.status };
    }
    const updated = updatedRows[0]!;
    await tx.insert(bansTable).values({
      botId: updated.botId,
      viewerId: updated.viewerId,
      reason: `Soxta chek: ${reason}`,
      wasPremium: false,
      refundUzs: 0,
      isFalseBan: false,
      penaltyUzs: 0,
      bannedUntil,
    });
    return { state: "ok", payment: updated, bannedUntil };
  });
}

export async function getPaymentWithContext(paymentId: number) {
  const [row] = await db
    .select({
      payment: paymentsTable,
      viewer: viewersTable,
      bot: botsTable,
    })
    .from(paymentsTable)
    .innerJoin(viewersTable, eq(viewersTable.id, paymentsTable.viewerId))
    .innerJoin(botsTable, eq(botsTable.id, paymentsTable.botId))
    .where(eq(paymentsTable.id, paymentId))
    .limit(1);
  return row ?? null;
}

export { DURATION_DAYS };
