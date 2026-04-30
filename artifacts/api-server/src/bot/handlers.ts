import type { Context, Telegraf } from "telegraf";
import { Markup } from "telegraf";
import {
  db,
  viewersTable,
  botViewersTable,
  type Bot as BotRow,
  type BotChannel,
} from "@workspace/db";
import { logger } from "../lib/logger";

interface BotRuntime {
  row: BotRow;
  channels: BotChannel[];
}

async function upsertViewer(ctx: Context, runtime: BotRuntime) {
  const tgUser = ctx.from;
  if (!tgUser) return null;
  const tgId = BigInt(tgUser.id);
  const profile = {
    username: tgUser.username ?? null,
    firstName: tgUser.first_name ?? null,
    lastName: tgUser.last_name ?? null,
  };

  // Atomic upsert — single round trip, race-safe with concurrent /start updates.
  const [viewer] = await db
    .insert(viewersTable)
    .values({ telegramId: tgId, ...profile })
    .onConflictDoUpdate({
      target: viewersTable.telegramId,
      set: profile,
    })
    .returning();

  // bot_viewers has a unique index on (bot_id, viewer_id)
  await db
    .insert(botViewersTable)
    .values({ botId: runtime.row.id, viewerId: viewer.id })
    .onConflictDoNothing({
      target: [botViewersTable.botId, botViewersTable.viewerId],
    });

  return { viewer };
}

async function checkChannelMembership(
  ctx: Context,
  channels: BotChannel[],
): Promise<{ allJoined: boolean; missing: BotChannel[] }> {
  if (channels.length === 0) return { allJoined: true, missing: [] };
  const tgUser = ctx.from;
  if (!tgUser) return { allJoined: false, missing: channels };

  const missing: BotChannel[] = [];
  for (const ch of channels) {
    try {
      const member = await ctx.telegram.getChatMember(
        Number(ch.telegramChannelId),
        tgUser.id,
      );
      if (!["creator", "administrator", "member"].includes(member.status)) {
        missing.push(ch);
      }
    } catch (err) {
      logger.warn(
        { err, channelId: ch.telegramChannelId.toString(), botId: ch.botId },
        "Failed to check channel membership; assuming not joined",
      );
      missing.push(ch);
    }
  }
  return { allJoined: missing.length === 0, missing };
}

function subscribeKeyboard(missing: BotChannel[]) {
  const rows: ReturnType<typeof Markup.button.url | typeof Markup.button.callback>[][] = missing.map(
    (ch) => {
      const url = ch.channelUsername
        ? `https://t.me/${ch.channelUsername.replace(/^@/, "")}`
        : `https://t.me/c/${ch.telegramChannelId.toString().replace(/^-100/, "")}`;
      return [Markup.button.url(`📢 ${ch.channelTitle}`, url)];
    },
  );
  rows.push([Markup.button.callback("✅ Tekshirish", "check_subscription")]);
  return Markup.inlineKeyboard(rows);
}

function welcomeKeyboard(_runtime: BotRuntime) {
  // TODO (KUN 11-13): build per-bot Mini App URL from a configured base + bot username
  const miniAppUrl =
    process.env.MINI_APP_URL ?? "https://moviebuilder.example/mini";
  return Markup.inlineKeyboard([
    [Markup.button.webApp("🎬 Kinolarni ko'rish", miniAppUrl)],
  ]);
}

async function handleStart(ctx: Context, runtime: BotRuntime) {
  await upsertViewer(ctx, runtime);

  const sub = await checkChannelMembership(ctx, runtime.channels);
  if (!sub.allJoined) {
    const lines = [
      "👋 Salom!",
      "",
      "Davom etish uchun quyidagi kanal(lar)ga obuna bo'ling:",
      "",
      ...sub.missing.map((c) => `• ${c.channelTitle}`),
    ];
    await ctx.reply(lines.join("\n"), subscribeKeyboard(sub.missing));
    return;
  }

  const mode = runtime.row.defaultStartMode;
  if (mode === "greeting" && runtime.row.greetingText) {
    await ctx.reply(runtime.row.greetingText, welcomeKeyboard(runtime));
    return;
  }
  if (mode === "content_list") {
    await ctx.reply(
      `🎬 ${runtime.row.botName}\n\nKontent ro'yxati tez orada.`,
      welcomeKeyboard(runtime),
    );
    return;
  }
  // mini_app (default)
  const greeting = runtime.row.slogan ?? `${runtime.row.botName}'ga xush kelibsiz!`;
  await ctx.reply(`🎬 ${greeting}`, welcomeKeyboard(runtime));
}

async function handleCheckSubscription(ctx: Context, runtime: BotRuntime) {
  const sub = await checkChannelMembership(ctx, runtime.channels);
  if (!sub.allJoined) {
    await ctx.answerCbQuery("Hali obuna bo'lmagansiz", { show_alert: true });
    return;
  }
  await ctx.answerCbQuery("✅ Tasdiqlandi!");
  try {
    await ctx.deleteMessage();
  } catch {
    /* ignore */
  }
  await handleStart(ctx, runtime);
}

export function attachHandlers(bot: Telegraf, runtimeRef: { current: BotRuntime }) {
  bot.start(async (ctx) => {
    try {
      await handleStart(ctx, runtimeRef.current);
    } catch (err) {
      logger.error({ err, botId: runtimeRef.current.row.id }, "/start failed");
      try {
        await ctx.reply("Xatolik yuz berdi. Birozdan keyin urinib ko'ring.");
      } catch {
        /* ignore */
      }
    }
  });

  bot.action("check_subscription", async (ctx) => {
    try {
      await handleCheckSubscription(ctx, runtimeRef.current);
    } catch (err) {
      logger.error({ err, botId: runtimeRef.current.row.id }, "check_subscription failed");
      try {
        await ctx.answerCbQuery("Xatolik");
      } catch {
        /* ignore */
      }
    }
  });

  // Owner stub commands (real implementations come in KUN 5-7)
  bot.command("admin", (ctx) => ctx.reply("🎛 Admin panel — tez orada"));
  bot.command("broadcast", (ctx) => ctx.reply("📢 Broadcast — tez orada"));
  bot.command("stats", (ctx) => ctx.reply("📊 Statistika — tez orada"));
  bot.command("admins", (ctx) => ctx.reply("👥 Adminlar — tez orada"));
  bot.command("yordam", (ctx) =>
    ctx.reply(
      "❓ Yordam\n\nSavollar uchun: @MovieBuilderSupport\n\nTez orada to'liq yordam bo'limi qo'shiladi.",
    ),
  );
}
