import { and, eq, gte, lt, sum } from "drizzle-orm";
import {
  db,
  ownersTable,
  ownerPayoutsTable,
  paymentsTable,
  botsTable,
} from "@workspace/db";
import { logger } from "./logger";

const COMMISSION_BY_TARIFF: Record<string, number> = {
  BEPUL: 20,
  CORE: 15,
  PLUS: 10,
  BUSINESS: 7,
};
const FOUNDER_COMMISSION = 5;

function commissionPctFor(tariff: string, isFounder: boolean): number {
  if (isFounder) return FOUNDER_COMMISSION;
  return COMMISSION_BY_TARIFF[tariff] ?? COMMISSION_BY_TARIFF["BEPUL"]!;
}

function periodForToday(now: Date): { start: Date; end: Date } | null {
  const day = now.getUTCDate();
  if (day !== 1 && day !== 15) return null;
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), day));
  const start = new Date(end);
  if (day === 1) {
    start.setUTCMonth(start.getUTCMonth() - 1);
    start.setUTCDate(15);
  } else {
    start.setUTCDate(1);
  }
  return { start, end };
}

export async function runPayoutCommission(now: Date = new Date()): Promise<number> {
  const period = periodForToday(now);
  if (!period) return 0;

  const owners = await db.select().from(ownersTable);
  let created = 0;

  for (const owner of owners) {
    const [agg] = await db
      .select({ gross: sum(paymentsTable.amountUzs) })
      .from(paymentsTable)
      .innerJoin(botsTable, eq(paymentsTable.botId, botsTable.id))
      .where(
        and(
          eq(botsTable.ownerId, owner.id),
          eq(paymentsTable.status, "approved"),
          gte(paymentsTable.createdAt, period.start),
          lt(paymentsTable.createdAt, period.end),
        ),
      );

    const gross = Number(agg?.gross ?? 0);
    if (gross <= 0) continue;

    const pct = commissionPctFor(owner.tariff, owner.isFounder);
    const commission = Math.floor((gross * pct) / 100);
    const net = gross - commission;

    // Idempotent at the DB level via the (owner_id, period_start, period_end)
    // unique index. onConflictDoNothing makes concurrent scheduler runs / a
    // multi-instance deployment safe — only one row per owner per period.
    const inserted = await db
      .insert(ownerPayoutsTable)
      .values({
        ownerId: owner.id,
        periodStart: period.start,
        periodEnd: period.end,
        grossUzs: gross,
        commissionPct: pct,
        commissionUzs: commission,
        netUzs: net,
        cardLast4: owner.humoCardLast4 ?? null,
        status: "pending",
      })
      .onConflictDoNothing({
        target: [
          ownerPayoutsTable.ownerId,
          ownerPayoutsTable.periodStart,
          ownerPayoutsTable.periodEnd,
        ],
      })
      .returning({ id: ownerPayoutsTable.id });
    if (inserted.length > 0) created += 1;
  }

  if (created > 0) {
    logger.info({ created, period }, "Generated owner payouts");
  }
  return created;
}

let timer: NodeJS.Timeout | null = null;
const HOUR_MS = 60 * 60 * 1000;

export function startPayoutScheduler(): void {
  if (timer) return;
  timer = setInterval(() => {
    runPayoutCommission().catch((err) => {
      logger.error({ err }, "Payout commission run failed");
    });
  }, HOUR_MS);
  runPayoutCommission().catch((err) => {
    logger.error({ err }, "Initial payout commission run failed");
  });
  logger.info({ intervalMs: HOUR_MS }, "Payout scheduler started");
}

export function stopPayoutScheduler(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
