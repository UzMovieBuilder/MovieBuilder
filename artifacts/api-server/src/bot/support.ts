import { Telegraf, Markup } from "telegraf";
import { message } from "telegraf/filters";
import { eq } from "drizzle-orm";
import { db, ownersTable, botsTable } from "@workspace/db";
import { logger } from "../lib/logger";
import {
  createPaymentSubmission,
  approvePayment,
  rejectPayment,
  markPaymentFake,
  getPaymentWithContext,
  ValidationError,
  DURATION_DAYS,
} from "../lib/paymentService";
import { approveAuthSession, rejectAuthSession } from "../routes/owner-auth";
import { approveTariffPayment, rejectTariffPayment } from "../routes/owner-tariff";

// ---------- Constants ----------

const HUMO_CARD = "9860 1766 0919 4467";
const CARD_HOLDER = "MovieBuilder rasmiy kartasi";
const STATE_TTL_MS = 30 * 60 * 1000; // 30 min
const STATE_SWEEP_INTERVAL_MS = 5 * 60 * 1000;

// ---------- In-memory state ----------

type ViewerState =
  | { stage: "tariff"; botId: number; updatedAt: number }
  | { stage: "screenshot"; botId: number; duration: string; amountUzs: number; updatedAt: number };

type AdminState =
  | { stage: "reject_reason"; paymentId: number; updatedAt: number }
  | { stage: "fake_reason"; paymentId: number; updatedAt: number };

const viewerStates = new Map<bigint, ViewerState>();
const adminStates = new Map<bigint, AdminState>();
// In-flight photo submissions to prevent duplicate pending payments
// from rapid double-uploads.
const viewerSubmitting = new Set<bigint>();

type ViewerStateInput =
  | { stage: "tariff"; botId: number }
  | { stage: "screenshot"; botId: number; duration: string; amountUzs: number };
type AdminStateInput =
  | { stage: "reject_reason"; paymentId: number }
  | { stage: "fake_reason"; paymentId: number };

function setViewerState(tg: bigint, s: ViewerStateInput) {
  viewerStates.set(tg, { ...s, updatedAt: Date.now() } as ViewerState);
}
function setAdminState(tg: bigint, s: AdminStateInput) {
  adminStates.set(tg, { ...s, updatedAt: Date.now() } as AdminState);
}

function sweepStates() {
  const cutoff = Date.now() - STATE_TTL_MS;
  for (const [k, v] of viewerStates) if (v.updatedAt < cutoff) viewerStates.delete(k);
  for (const [k, v] of adminStates) if (v.updatedAt < cutoff) adminStates.delete(k);
}

// ---------- Founder lookup ----------

let founderTelegramIds: Set<string> = new Set();
let founderRefreshTimer: NodeJS.Timeout | null = null;

async function refreshFounders() {
  const rows = await db
    .select({ tg: ownersTable.telegramId })
    .from(ownersTable)
    .where(eq(ownersTable.isFounder, true));
  founderTelegramIds = new Set(rows.map((r) => r.tg.toString()));
  logger.info({ count: founderTelegramIds.size }, "Support bot: refreshed founders");
}

function isFounder(tg: bigint | undefined): boolean {
  if (tg === undefined) return false;
  return founderTelegramIds.has(tg.toString());
}

// ---------- Keyboards ----------

function tariffKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("1 oy", "tariff:1m"), Markup.button.callback("3 oy", "tariff:3m")],
    [Markup.button.callback("6 oy", "tariff:6m"), Markup.button.callback("12 oy", "tariff:12m")],
    [Markup.button.callback("Bekor qilish", "tariff:cancel")],
  ]);
}

function adminReviewKeyboard(paymentId: number) {
  return Markup.inlineKeyboard([
    [Markup.button.callback("Tasdiqlash", `pay:approve:${paymentId}`)],
    [Markup.button.callback("Rad etish", `pay:reject:${paymentId}`)],
    [Markup.button.callback("Soxta — 30 kun blok", `pay:fake:${paymentId}`)],
  ]);
}

// ---------- Helpers ----------

function fmtUzs(n: number): string {
  return n.toLocaleString("uz-UZ");
}

function priceForDuration(basePriceUzs: number, duration: string): number {
  // Simple per-month multiplier; can be tuned later.
  const months = { "1m": 1, "3m": 3, "6m": 6, "12m": 12 }[duration] ?? 1;
  return basePriceUzs * months;
}

function durationLabel(d: string): string {
  return { "1m": "1 oy", "3m": "3 oy", "6m": "6 oy", "12m": "12 oy" }[d] ?? d;
}

// ---------- Handlers ----------

export function buildSupportBot(token: string): Telegraf {
  const bot = new Telegraf(token);

  // /start [pay_<botId>_<kind>_<id>] | [auth_<nonce>]
  bot.start(async (ctx) => {
    const tg = BigInt(ctx.from.id);
    const payload = ctx.startPayload?.trim() ?? "";

    // Studio web login deep link: auth_<nonce>
    if (payload.startsWith("auth_")) {
      const nonce = payload.slice(5);
      if (!nonce) {
        await ctx.reply("Login havolasi noto'g'ri.");
        return;
      }
      await ctx.reply(
        [
          "Studio'ga kirish.",
          "",
          "Telegram hisobingiz bilan saytga kirishni xohlaysizmi?",
          "Agar siz bu havolani bosmagan bo'lsangiz, «Bekor qilish» tugmasini bosing.",
        ].join("\n"),
        Markup.inlineKeyboard([
          [Markup.button.callback("Tasdiqlash", `auth:approve:${nonce}`)],
          [Markup.button.callback("Bekor qilish", `auth:reject:${nonce}`)],
        ]),
      );
      return;
    }

    // Founder admin onboarding
    if (isFounder(tg)) {
      await ctx.reply(
        "Salom! Siz administrator sifatida kirdingiz.\nKeladigan to'lovlarni shu yerda ko'rasiz.",
      );
      return;
    }

    let botId: number | null = null;
    if (payload.startsWith("pay_")) {
      const parts = payload.split("_");
      const id = Number(parts[1]);
      if (Number.isFinite(id) && id > 0) botId = id;
    }

    if (!botId) {
      await ctx.reply(
        "Salom! To'lov uchun bot ichidan «To'lov qilish» tugmasini bosing.",
      );
      return;
    }

    const [botRow] = await db
      .select()
      .from(botsTable)
      .where(eq(botsTable.id, botId))
      .limit(1);
    if (!botRow) {
      await ctx.reply("Bot topilmadi.");
      return;
    }

    setViewerState(tg, { stage: "tariff", botId });
    const lines = [
      `Bot: ${botRow.botName}`,
      "",
      "Tarifni tanlang:",
      `1 oy — ${fmtUzs(priceForDuration(botRow.premiumPriceUzs, "1m"))} UZS`,
      `3 oy — ${fmtUzs(priceForDuration(botRow.premiumPriceUzs, "3m"))} UZS`,
      `6 oy — ${fmtUzs(priceForDuration(botRow.premiumPriceUzs, "6m"))} UZS`,
      `12 oy — ${fmtUzs(priceForDuration(botRow.premiumPriceUzs, "12m"))} UZS`,
    ];
    await ctx.reply(lines.join("\n"), tariffKeyboard());
  });

  // Tariff selection
  bot.action(/^tariff:(.+)$/, async (ctx) => {
    const tg = BigInt(ctx.from.id);
    const choice = ctx.match[1]!;
    if (choice === "cancel") {
      viewerStates.delete(tg);
      await ctx.answerCbQuery("Bekor qilindi");
      try { await ctx.editMessageText("Bekor qilindi."); } catch {}
      return;
    }
    if (!DURATION_DAYS[choice]) {
      await ctx.answerCbQuery("Noto'g'ri tanlov");
      return;
    }
    const cur = viewerStates.get(tg);
    if (!cur || cur.stage !== "tariff") {
      await ctx.answerCbQuery("Sessiya tugadi. /start ni qaytadan bosing.", { show_alert: true });
      return;
    }
    const [botRow] = await db
      .select()
      .from(botsTable)
      .where(eq(botsTable.id, cur.botId))
      .limit(1);
    if (!botRow) {
      await ctx.answerCbQuery("Bot topilmadi", { show_alert: true });
      return;
    }
    const amount = priceForDuration(botRow.premiumPriceUzs, choice);
    setViewerState(tg, { stage: "screenshot", botId: cur.botId, duration: choice, amountUzs: amount });
    await ctx.answerCbQuery("Tanlandi");
    const lines = [
      `Tanlandi: ${durationLabel(choice)}`,
      `Summa: ${fmtUzs(amount)} UZS`,
      "",
      `Karta: <code>${HUMO_CARD}</code>`,
      CARD_HOLDER,
      "",
      "Pul o'tkazgach, chek skrinshotini shu yerga rasm sifatida yuboring.",
    ];
    try {
      await ctx.editMessageText(lines.join("\n"), { parse_mode: "HTML" });
    } catch {
      await ctx.reply(lines.join("\n"), { parse_mode: "HTML" });
    }
  });

  // Photo (screenshot) from viewer
  bot.on(message("photo"), async (ctx) => {
    const tg = BigInt(ctx.from.id);
    const cur = viewerStates.get(tg);
    if (!cur || cur.stage !== "screenshot") {
      await ctx.reply("Avval /start ni bosing va tarifni tanlang.");
      return;
    }
    if (viewerSubmitting.has(tg)) {
      await ctx.reply("Skrinshot yuborilmoqda, kuting…");
      return;
    }
    viewerSubmitting.add(tg);
    try {
    const photos = ctx.message.photo;
    const best = photos[photos.length - 1]!;
    const fileId = best.file_id;

    let result;
    try {
      result = await createPaymentSubmission({
        botId: cur.botId,
        viewerTelegramId: ctx.from.id.toString(),
        viewerProfile: {
          username: ctx.from.username ?? null,
          firstName: ctx.from.first_name ?? null,
          lastName: ctx.from.last_name ?? null,
        },
        amountUzs: cur.amountUzs,
        duration: cur.duration,
        screenshotFileId: fileId,
      });
    } catch (err) {
      if (err instanceof ValidationError) {
        await ctx.reply(`Xato: ${err.message}`);
        viewerStates.delete(tg);
        return;
      }
      logger.error({ err, viewerTg: tg.toString() }, "Support: createPaymentSubmission failed");
      await ctx.reply("Server xatosi. Birozdan keyin urinib ko'ring.");
      viewerStates.delete(tg);
      return;
    }

    if (result.state === "bot_not_found") {
      await ctx.reply("Bot topilmadi.");
      viewerStates.delete(tg);
      return;
    }
    if (result.state === "banned") {
      await ctx.reply(
        result.ban.bannedUntil
          ? `Siz ${result.ban.bannedUntil.toISOString().slice(0, 10)} gacha to'lov yubora olmaysiz.`
          : "Siz bu botdan bloklangansiz.",
      );
      viewerStates.delete(tg);
      return;
    }

    // Success → notify viewer + forward to admins
    viewerStates.delete(tg);
    await ctx.reply(
      [
        "Skrinshot qabul qilindi.",
        `Summa: ${fmtUzs(cur.amountUzs)} UZS, ${durationLabel(cur.duration)}`,
        "",
        "Administrator tekshiradi (odatda 1 soat ichida).",
      ].join("\n"),
    );

    const caption = [
      `Yangi to'lov #${result.payment.id}`,
      `Bot: ${result.bot.botName} (@${result.bot.botUsername})`,
      `Foydalanuvchi: ${ctx.from.first_name ?? ""} ${ctx.from.last_name ?? ""}`.trim(),
      ctx.from.username ? `Username: @${ctx.from.username}` : "",
      `Telegram ID: ${ctx.from.id}`,
      `Summa: ${fmtUzs(cur.amountUzs)} UZS`,
      `Tarif: ${durationLabel(cur.duration)}`,
    ]
      .filter(Boolean)
      .join("\n");

    for (const adminTg of founderTelegramIds) {
      try {
        await bot.telegram.sendPhoto(adminTg, fileId, {
          caption,
          ...adminReviewKeyboard(result.payment.id),
        });
      } catch (err) {
        logger.warn({ err, adminTg, paymentId: result.payment.id }, "Failed to notify admin");
      }
    }
    } finally {
      viewerSubmitting.delete(tg);
    }
  });

  // Admin actions
  bot.action(/^pay:(approve|reject|fake):(\d+)$/, async (ctx) => {
    const tg = BigInt(ctx.from.id);
    if (!isFounder(tg)) {
      await ctx.answerCbQuery("Ruxsat yo'q", { show_alert: true });
      return;
    }
    const action = ctx.match[1]!;
    const paymentId = Number(ctx.match[2]!);

    if (action === "approve") {
      const result = await approvePayment(paymentId, tg);
      if (result.state === "not_found") {
        await ctx.answerCbQuery("To'lov topilmadi", { show_alert: true });
        return;
      }
      if (result.state === "not_pending") {
        await ctx.answerCbQuery(`Allaqachon ${result.currentStatus}`, { show_alert: true });
        try { await ctx.editMessageReplyMarkup(undefined); } catch {}
        return;
      }
      await ctx.answerCbQuery("Tasdiqlandi");
      try {
        const prevCaption =
          ctx.callbackQuery.message && "caption" in ctx.callbackQuery.message
            ? ctx.callbackQuery.message.caption ?? ""
            : "";
        await ctx.editMessageCaption(prevCaption + `\n\nTasdiqlandi`);
      } catch {}
      try { await ctx.editMessageReplyMarkup(undefined); } catch {}
      // Notify viewer
      const ctxRow = await getPaymentWithContext(paymentId);
      if (ctxRow) {
        const endsAt = result.subscription?.endsAt;
        const lines = [
          "To'lov tasdiqlandi.",
          `Bot: ${ctxRow.bot.botName}`,
          endsAt ? `Premium amal qiladi: ${endsAt.toISOString().slice(0, 10)} gacha` : "",
        ].filter(Boolean);
        try {
          await bot.telegram.sendMessage(ctxRow.viewer.telegramId.toString(), lines.join("\n"));
        } catch (err) {
          logger.warn({ err, viewerTg: ctxRow.viewer.telegramId.toString() }, "Failed to notify viewer of approval");
        }
      }
      return;
    }

    if (action === "reject") {
      setAdminState(tg, { stage: "reject_reason", paymentId });
      await ctx.answerCbQuery("Sabab yozing");
      await ctx.reply(
        `To'lov #${paymentId} rad etilmoqda.\nSababni yozing (foydalanuvchiga yuboriladi):`,
      );
      return;
    }

    if (action === "fake") {
      setAdminState(tg, { stage: "fake_reason", paymentId });
      await ctx.answerCbQuery("Sabab yozing");
      await ctx.reply(
        `To'lov #${paymentId} soxta deb belgilanmoqda.\nSababni yozing (foydalanuvchi 30 kunga bloklanadi):`,
      );
      return;
    }
  });

  // Text handler — for admin reasons and unknown viewer messages
  bot.on(message("text"), async (ctx) => {
    const tg = BigInt(ctx.from.id);
    const adminCur = adminStates.get(tg);
    const text = ctx.message.text.trim();

    if (adminCur && isFounder(tg)) {
      if (text.length < 3 || text.length > 500) {
        await ctx.reply("Sabab 3-500 belgi bo'lishi kerak.");
        return;
      }
      adminStates.delete(tg);

      if (adminCur.stage === "reject_reason") {
        const result = await rejectPayment(adminCur.paymentId, tg, text);
        if (result.state === "not_found") {
          await ctx.reply("To'lov topilmadi.");
          return;
        }
        if (result.state === "not_pending") {
          await ctx.reply(`To'lov allaqachon ${result.currentStatus}.`);
          return;
        }
        await ctx.reply(`To'lov #${adminCur.paymentId} rad etildi.`);
        const ctxRow = await getPaymentWithContext(adminCur.paymentId);
        if (ctxRow) {
          try {
            await bot.telegram.sendMessage(
              ctxRow.viewer.telegramId.toString(),
              [`To'lov rad etildi.`, `Sabab: ${text}`, "", "Qaytadan urinib ko'rishingiz mumkin."].join("\n"),
            );
          } catch (err) {
            logger.warn({ err }, "Failed to notify viewer of rejection");
          }
        }
        return;
      }

      if (adminCur.stage === "fake_reason") {
        const result = await markPaymentFake(adminCur.paymentId, tg, text);
        if (result.state === "not_found") {
          await ctx.reply("To'lov topilmadi.");
          return;
        }
        if (result.state === "not_pending") {
          await ctx.reply(`To'lov allaqachon ${result.currentStatus}.`);
          return;
        }
        await ctx.reply(
          `To'lov #${adminCur.paymentId} soxta deb belgilandi. Foydalanuvchi 30 kunga bloklandi.`,
        );
        const ctxRow = await getPaymentWithContext(adminCur.paymentId);
        if (ctxRow) {
          try {
            await bot.telegram.sendMessage(
              ctxRow.viewer.telegramId.toString(),
              [
                `To'lov soxta deb topildi.`,
                `Sabab: ${text}`,
                "",
                `Siz ${result.bannedUntil!.toISOString().slice(0, 10)} gacha bu botdan bloklandingiz.`,
              ].join("\n"),
            );
          } catch (err) {
            logger.warn({ err }, "Failed to notify viewer of fake");
          }
        }
        return;
      }
    }

    // Non-admin or unrelated text
    if (isFounder(tg)) {
      await ctx.reply("Yangi to'lovlar shu yerda ko'rinadi.");
      return;
    }
    const cur = viewerStates.get(tg);
    if (cur?.stage === "screenshot") {
      await ctx.reply("Iltimos, chek SKRINSHOTINI rasm sifatida yuboring.");
    } else {
      await ctx.reply("To'lov uchun bot ichidan «To'lov qilish» tugmasini bosing.");
    }
  });

  // Studio web login: approve / reject
  bot.action(/^auth:(approve|reject):(.+)$/, async (ctx) => {
    const tg = BigInt(ctx.from.id);
    const action = ctx.match[1]!;
    const nonce = ctx.match[2]!;

    if (action === "reject") {
      await rejectAuthSession(nonce);
      await ctx.answerCbQuery("Bekor qilindi");
      try {
        await ctx.editMessageText("Login bekor qilindi.");
      } catch {}
      return;
    }

    let owner = (
      await db.select().from(ownersTable).where(eq(ownersTable.telegramId, tg)).limit(1)
    )[0];
    if (!owner) {
      const fromUsername = ctx.from.username ?? null;
      const firstName = ctx.from.first_name ?? null;
      const lastName = ctx.from.last_name ?? null;
      const [created] = await db
        .insert(ownersTable)
        .values({
          telegramId: tg,
          username: fromUsername,
          firstName,
          lastName,
          tariff: "BEPUL",
        })
        .returning();
      if (!created) {
        await ctx.answerCbQuery("Xatolik. Qaytadan urinib ko'ring.", { show_alert: true });
        return;
      }
      owner = created;
      // newly registered owner: notify support group? skip for now.
    }

    const r = await approveAuthSession({ nonce, ownerId: owner.id });
    if (!r.ok) {
      const msg =
        r.reason === "expired"
          ? "Sessiya muddati tugadi. Saytda «Telegram orqali kirish» tugmasini qaytadan bosing."
          : r.reason === "already"
            ? "Bu havola allaqachon ishlatilgan."
            : "Sessiya topilmadi.";
      await ctx.answerCbQuery(msg, { show_alert: true });
      try {
        await ctx.editMessageText(msg);
      } catch {}
      return;
    }
    await ctx.answerCbQuery("Tasdiqlandi");
    try {
      await ctx.editMessageText("Studio'ga kirildi. Sayt avtomatik ravishda yangilanadi.");
    } catch {}
  });

  // Admin: tariff payment approve / reject
  bot.action(/^tarpay:(approve|reject):(\d+)$/, async (ctx) => {
    const tg = BigInt(ctx.from.id);
    if (!isFounder(tg)) {
      await ctx.answerCbQuery("Ruxsat yo'q", { show_alert: true });
      return;
    }
    const action = ctx.match[1]!;
    const paymentId = Number(ctx.match[2]!);
    if (action === "approve") {
      const r = await approveTariffPayment(paymentId, tg);
      if (!r.ok) {
        await ctx.answerCbQuery(r.reason === "already" ? "Allaqachon ko'rib chiqilgan" : "Topilmadi", {
          show_alert: true,
        });
        try { await ctx.editMessageReplyMarkup(undefined); } catch {}
        return;
      }
      await ctx.answerCbQuery("Tasdiqlandi");
      try {
        const prev =
          ctx.callbackQuery.message && "caption" in ctx.callbackQuery.message
            ? ctx.callbackQuery.message.caption ?? ""
            : "";
        await ctx.editMessageCaption(prev + "\n\nTasdiqlandi");
      } catch {}
      try { await ctx.editMessageReplyMarkup(undefined); } catch {}
    } else {
      const r = await rejectTariffPayment(paymentId, "Admin tomonidan rad etildi", tg);
      if (!r.ok) {
        await ctx.answerCbQuery(r.reason === "already" ? "Allaqachon ko'rib chiqilgan" : "Topilmadi", {
          show_alert: true,
        });
        try { await ctx.editMessageReplyMarkup(undefined); } catch {}
        return;
      }
      await ctx.answerCbQuery("Rad etildi");
      try {
        const prev =
          ctx.callbackQuery.message && "caption" in ctx.callbackQuery.message
            ? ctx.callbackQuery.message.caption ?? ""
            : "";
        await ctx.editMessageCaption(prev + "\n\nRad etildi");
      } catch {}
      try { await ctx.editMessageReplyMarkup(undefined); } catch {}
    }
  });

  bot.catch((err, ctx) => {
    logger.error({ err, updateType: ctx.updateType }, "Support bot handler error");
  });

  return bot;
}

// ---------- External notifications ----------

function fmtUzs2(n: number): string {
  return n.toLocaleString("en-US").replace(/,/g, " ");
}

export async function notifyAdminTariffPayment(input: {
  paymentId: number;
  ownerId: number;
  ownerLabel: string;
  fromTariff: string;
  toTariff: string;
  amountUzs: number;
  receiptUrl: string;
}): Promise<void> {
  if (!supportBot) {
    logger.warn({ paymentId: input.paymentId }, "Support bot not running, skip tariff notify");
    return;
  }
  if (founderTelegramIds.size === 0) await refreshFounders();
  const caption = [
    "Yangi tarif to'lovi",
    `Egasi: ${input.ownerLabel} (#${input.ownerId})`,
    `${input.fromTariff} → ${input.toTariff}`,
    `Summa: ${fmtUzs2(input.amountUzs)} UZS`,
  ].join("\n");
  const kb = Markup.inlineKeyboard([
    [Markup.button.callback("Tasdiqlash", `tarpay:approve:${input.paymentId}`)],
    [Markup.button.callback("Rad etish", `tarpay:reject:${input.paymentId}`)],
  ]);
  for (const adminTg of founderTelegramIds) {
    try {
      // receiptUrl can be a Telegram file_id, an http(s) URL, or a data URL.
      if (/^https?:\/\//i.test(input.receiptUrl)) {
        await supportBot.telegram.sendPhoto(adminTg, input.receiptUrl, { caption, ...kb });
      } else if (input.receiptUrl.startsWith("data:")) {
        const m = /^data:[^;]+;base64,(.+)$/.exec(input.receiptUrl);
        if (m && m[1]) {
          const buf = Buffer.from(m[1], "base64");
          await supportBot.telegram.sendPhoto(
            adminTg,
            { source: buf },
            { caption, ...kb },
          );
        } else {
          await supportBot.telegram.sendMessage(adminTg, caption, kb);
        }
      } else {
        // Assume Telegram file_id
        try {
          await supportBot.telegram.sendPhoto(adminTg, input.receiptUrl, { caption, ...kb });
        } catch {
          await supportBot.telegram.sendMessage(
            adminTg,
            `${caption}\n\nChek: ${input.receiptUrl}`,
            kb,
          );
        }
      }
    } catch (err) {
      logger.warn({ err, adminTg, paymentId: input.paymentId }, "Failed to notify admin tariff");
    }
  }
}

// ---------- Lifecycle ----------

let supportBot: Telegraf | null = null;
let stateSweepTimer: NodeJS.Timeout | null = null;

export async function startSupportBot(): Promise<void> {
  const token = process.env["SUPPORT_BOT_TOKEN"];
  if (!token) {
    logger.warn("SUPPORT_BOT_TOKEN not set; support bot disabled");
    return;
  }
  await refreshFounders();
  founderRefreshTimer = setInterval(() => {
    refreshFounders().catch((err) =>
      logger.error({ err }, "Failed to refresh founders"),
    );
  }, 60_000);
  founderRefreshTimer.unref();

  stateSweepTimer = setInterval(sweepStates, STATE_SWEEP_INTERVAL_MS);
  stateSweepTimer.unref();

  supportBot = buildSupportBot(token);
  supportBot
    .launch({ dropPendingUpdates: true })
    .then(() => logger.info("Support bot loop ended"))
    .catch((err) => logger.error({ err }, "Support bot launch failed"));
  logger.info("Support bot starting (long-polling)");
}

export async function stopSupportBot(): Promise<void> {
  if (founderRefreshTimer) clearInterval(founderRefreshTimer);
  if (stateSweepTimer) clearInterval(stateSweepTimer);
  if (supportBot) {
    try {
      supportBot.stop("SIGTERM");
    } catch (err) {
      logger.warn({ err }, "Failed to stop support bot cleanly");
    }
    supportBot = null;
  }
}

// Exported for tests
export const __testing = {
  refreshFounders,
  isFounder,
  viewerStates,
  adminStates,
  buildSupportBot,
};

