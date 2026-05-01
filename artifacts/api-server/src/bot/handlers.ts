import type { Context, Telegraf } from "telegraf";
import { Markup } from "telegraf";
import {
  db,
  ownersTable,
  viewersTable,
  botViewersTable,
  moviesTable,
  seriesTable,
  seriesSeasonsTable,
  seriesEpisodesTable,
  type Bot as BotRow,
  type BotChannel,
  type Movie,
  type Series,
} from "@workspace/db";
import { and, asc, desc, eq, ilike, sql } from "drizzle-orm";
import { logger } from "../lib/logger";

interface BotRuntime {
  row: BotRow;
  channels: BotChannel[];
}

const PAGE_SIZE = 10;

// ---------------- shared helpers ----------------

async function upsertViewer(ctx: Context, runtime: BotRuntime) {
  const tgUser = ctx.from;
  if (!tgUser) return null;
  const tgId = BigInt(tgUser.id);
  const profile = {
    username: tgUser.username ?? null,
    firstName: tgUser.first_name ?? null,
    lastName: tgUser.last_name ?? null,
  };

  const [viewer] = await db
    .insert(viewersTable)
    .values({ telegramId: tgId, ...profile })
    .onConflictDoUpdate({ target: viewersTable.telegramId, set: profile })
    .returning();

  await db
    .insert(botViewersTable)
    .values({ botId: runtime.row.id, viewerId: viewer.id })
    .onConflictDoNothing({
      target: [botViewersTable.botId, botViewersTable.viewerId],
    });

  return { viewer };
}

async function isOwner(ctx: Context, runtime: BotRuntime): Promise<boolean> {
  const tgUser = ctx.from;
  if (!tgUser) return false;
  const [owner] = await db
    .select({ telegramId: ownersTable.telegramId })
    .from(ownersTable)
    .where(eq(ownersTable.id, runtime.row.ownerId))
    .limit(1);
  return !!owner && owner.telegramId === BigInt(tgUser.id);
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

function miniAppBaseUrl(): string {
  const explicit = process.env.MINI_APP_BASE_URL?.replace(/\/$/, "");
  if (explicit) return explicit;
  const domains = (process.env.REPLIT_DOMAINS ?? "")
    .split(",")
    .map((d) => d.trim())
    .filter(Boolean);
  if (domains.length > 0) return `https://${domains[0]}`;
  return "https://moviebuilder.example";
}

function viewerUrlForBot(botRowId: number): string {
  return `${miniAppBaseUrl()}/viewer/${botRowId}`;
}

function welcomeKeyboard(runtime: BotRuntime) {
  return Markup.inlineKeyboard([
    [Markup.button.webApp("🎬 Kinolarni ko'rish", viewerUrlForBot(runtime.row.id))],
  ]);
}

function supportBotUsername(): string {
  return (
    process.env.SUPPORT_BOT_USERNAME?.replace(/^@/, "") ?? "MovieBuilderSupport_Bot"
  );
}

function communityGroupUrl(): string | null {
  const url = process.env.COMMUNITY_GROUP_URL?.trim();
  if (!url) return null;
  return url;
}

function premiumKeyboard(runtime: BotRuntime, kind: "movie" | "series", id: number) {
  // Deep-link to support bot with payload identifying bot+content for the
  // payment flow. Support bot will read it via /start <payload>.
  const payload = `pay_${runtime.row.id}_${kind}_${id}`;
  const url = `https://t.me/${supportBotUsername()}?start=${payload}`;
  return Markup.inlineKeyboard([
    [Markup.button.url("💳 To'lov qilish", url)],
  ]);
}

function premiumMessage(runtime: BotRuntime): string {
  const price = runtime.row.premiumPriceUzs;
  return [
    "🔒 Bu kontent Premium.",
    "",
    `Narxi: ${price.toLocaleString("uz-UZ")} UZS / 1 oy`,
    "",
    "💳 Karta: <code>9860 1766 0919 4467</code>",
    "MovieBuilder rasmiy kartasi",
    "",
    "Pul o'tkazgach, skrinshot yuborish uchun pastdagi tugmani bosing.",
  ].join("\n");
}

async function ensureSubscribed(
  ctx: Context,
  runtime: BotRuntime,
): Promise<boolean> {
  const sub = await checkChannelMembership(ctx, runtime.channels);
  if (sub.allJoined) return true;
  const lines = [
    "Davom etish uchun quyidagi kanal(lar)ga obuna bo'ling:",
    "",
    ...sub.missing.map((c) => `• ${c.channelTitle}`),
  ];
  await ctx.reply(lines.join("\n"), subscribeKeyboard(sub.missing));
  return false;
}

// ---------------- /start & content list ----------------

async function listContentForStart(ctx: Context, runtime: BotRuntime) {
  const movies = await db
    .select()
    .from(moviesTable)
    .where(eq(moviesTable.botId, runtime.row.id))
    .orderBy(desc(moviesTable.id))
    .limit(PAGE_SIZE);
  const series = await db
    .select()
    .from(seriesTable)
    .where(eq(seriesTable.botId, runtime.row.id))
    .orderBy(desc(seriesTable.id))
    .limit(PAGE_SIZE);

  if (movies.length === 0 && series.length === 0) {
    await ctx.reply(
      `🎬 ${runtime.row.botName}\n\nHozircha kontent yo'q.\n\nQidirish uchun nom yozing.`,
    );
    return;
  }

  const buttons: ReturnType<typeof Markup.button.callback>[][] = [];
  for (const m of movies) {
    buttons.push([
      Markup.button.callback(
        `${m.isPremium ? "🔒 " : "🎬 "}${m.title}`,
        `view_movie:${m.id}`,
      ),
    ]);
  }
  for (const s of series) {
    buttons.push([
      Markup.button.callback(
        `${s.isPremium ? "🔒 " : "📺 "}${s.title}`,
        `view_series:${s.id}`,
      ),
    ]);
  }
  await ctx.reply(
    `🎬 ${runtime.row.botName}\n\nKontent ro'yxati:`,
    Markup.inlineKeyboard(buttons),
  );
}

async function handleStart(ctx: Context, runtime: BotRuntime) {
  await upsertViewer(ctx, runtime);
  if (!(await ensureSubscribed(ctx, runtime))) return;

  const mode = runtime.row.defaultStartMode;
  if (mode === "greeting" && runtime.row.greetingText) {
    await ctx.reply(runtime.row.greetingText, welcomeKeyboard(runtime));
    return;
  }
  if (mode === "content_list") {
    await listContentForStart(ctx, runtime);
    return;
  }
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

// ---------------- Search ----------------

async function handleSearch(ctx: Context, runtime: BotRuntime, query: string) {
  if (!(await ensureSubscribed(ctx, runtime))) return;
  const q = query.trim();
  if (q.length < 2) {
    await ctx.reply("Qidirish uchun kamida 2 ta harf yozing.");
    return;
  }
  const pattern = `%${q.replace(/[%_\\]/g, (m) => "\\" + m)}%`;
  const movies = await db
    .select()
    .from(moviesTable)
    .where(and(eq(moviesTable.botId, runtime.row.id), ilike(moviesTable.title, pattern)))
    .limit(PAGE_SIZE);
  const series = await db
    .select()
    .from(seriesTable)
    .where(and(eq(seriesTable.botId, runtime.row.id), ilike(seriesTable.title, pattern)))
    .limit(PAGE_SIZE);

  if (movies.length === 0 && series.length === 0) {
    await ctx.reply(`"${q}" bo'yicha hech narsa topilmadi.`);
    return;
  }

  const buttons: ReturnType<typeof Markup.button.callback>[][] = [];
  for (const m of movies) {
    buttons.push([
      Markup.button.callback(`🎬 ${m.title}`, `view_movie:${m.id}`),
    ]);
  }
  for (const s of series) {
    buttons.push([
      Markup.button.callback(`📺 ${s.title}`, `view_series:${s.id}`),
    ]);
  }
  await ctx.reply(`🔎 "${q}" natijalari:`, Markup.inlineKeyboard(buttons));
}

// ---------------- View / Watch ----------------

function movieCaption(m: Movie): string {
  const lines = [`🎬 ${m.title}`];
  if (m.year) lines.push(`📅 ${m.year}`);
  if (m.country) lines.push(`🌍 ${m.country}`);
  if (m.durationMin) lines.push(`⏱ ${m.durationMin} daqiqa`);
  if (m.rating) lines.push(`⭐ ${m.rating}`);
  if (m.genres && m.genres.length > 0) lines.push(`🏷 ${m.genres.join(", ")}`);
  if (m.description) lines.push("", m.description);
  return lines.join("\n");
}

function seriesCaption(s: Series): string {
  const lines = [`📺 ${s.title}`];
  if (s.year) lines.push(`📅 ${s.year}`);
  if (s.country) lines.push(`🌍 ${s.country}`);
  if (s.rating) lines.push(`⭐ ${s.rating}`);
  if (s.genres && s.genres.length > 0) lines.push(`🏷 ${s.genres.join(", ")}`);
  if (s.description) lines.push("", s.description);
  return lines.join("\n");
}

async function handleViewMovie(ctx: Context, runtime: BotRuntime, movieId: number) {
  const [m] = await db
    .select()
    .from(moviesTable)
    .where(and(eq(moviesTable.id, movieId), eq(moviesTable.botId, runtime.row.id)))
    .limit(1);
  if (!m) {
    await ctx.answerCbQuery("Topilmadi");
    return;
  }
  await ctx.answerCbQuery();
  const buttons = [
    [Markup.button.callback("▶️ Tomosha qilish", `watch_movie:${m.id}`)],
  ];
  if (m.posterUrl) {
    await ctx.replyWithPhoto(m.posterUrl, {
      caption: movieCaption(m),
      ...Markup.inlineKeyboard(buttons),
    });
  } else {
    await ctx.reply(movieCaption(m), Markup.inlineKeyboard(buttons));
  }
}

async function handleWatchMovie(ctx: Context, runtime: BotRuntime, movieId: number) {
  const [m] = await db
    .select()
    .from(moviesTable)
    .where(and(eq(moviesTable.id, movieId), eq(moviesTable.botId, runtime.row.id)))
    .limit(1);
  if (!m) {
    await ctx.answerCbQuery("Topilmadi");
    return;
  }
  if (m.isPremium) {
    await ctx.answerCbQuery();
    await ctx.reply(premiumMessage(runtime), {
      parse_mode: "HTML",
      ...premiumKeyboard(runtime, "movie", m.id),
    });
    return;
  }
  if (!m.videoFileId) {
    await ctx.answerCbQuery("Video hali yuklanmagan", { show_alert: true });
    return;
  }
  await ctx.answerCbQuery();
  try {
    await ctx.replyWithVideo(m.videoFileId, { caption: m.title });
    await db
      .update(moviesTable)
      .set({ viewsCount: sql`${moviesTable.viewsCount} + 1` })
      .where(eq(moviesTable.id, m.id));
  } catch (err) {
    logger.error({ err, movieId: m.id }, "Failed to send movie video");
    await ctx.reply("Video yuborishda xatolik. Adminga xabar bering.");
  }
}

async function handleViewSeries(ctx: Context, runtime: BotRuntime, seriesId: number) {
  const [s] = await db
    .select()
    .from(seriesTable)
    .where(and(eq(seriesTable.id, seriesId), eq(seriesTable.botId, runtime.row.id)))
    .limit(1);
  if (!s) {
    await ctx.answerCbQuery("Topilmadi");
    return;
  }
  const seasons = await db
    .select()
    .from(seriesSeasonsTable)
    .where(eq(seriesSeasonsTable.seriesId, s.id))
    .orderBy(asc(seriesSeasonsTable.seasonNumber));
  await ctx.answerCbQuery();
  const buttons = seasons.map((sn) => [
    Markup.button.callback(
      `Mavsum ${sn.seasonNumber}${sn.title ? ` — ${sn.title}` : ""}`,
      `view_season:${sn.id}`,
    ),
  ]);
  if (buttons.length === 0) {
    await ctx.reply(seriesCaption(s) + "\n\nMavsumlar hali qo'shilmagan.");
    return;
  }
  if (s.posterUrl) {
    await ctx.replyWithPhoto(s.posterUrl, {
      caption: seriesCaption(s),
      ...Markup.inlineKeyboard(buttons),
    });
  } else {
    await ctx.reply(seriesCaption(s), Markup.inlineKeyboard(buttons));
  }
}

async function handleViewSeason(ctx: Context, runtime: BotRuntime, seasonId: number) {
  const [season] = await db
    .select()
    .from(seriesSeasonsTable)
    .where(eq(seriesSeasonsTable.id, seasonId))
    .limit(1);
  if (!season) {
    await ctx.answerCbQuery("Topilmadi");
    return;
  }
  // ownership: the season's series must belong to this bot
  const [series] = await db
    .select({ botId: seriesTable.botId, isPremium: seriesTable.isPremium })
    .from(seriesTable)
    .where(eq(seriesTable.id, season.seriesId))
    .limit(1);
  if (!series || series.botId !== runtime.row.id) {
    await ctx.answerCbQuery("Topilmadi");
    return;
  }
  const episodes = await db
    .select()
    .from(seriesEpisodesTable)
    .where(eq(seriesEpisodesTable.seasonId, season.id))
    .orderBy(asc(seriesEpisodesTable.episodeNumber));
  await ctx.answerCbQuery();
  if (episodes.length === 0) {
    await ctx.reply("Bu mavsumda hali qism yo'q.");
    return;
  }
  const buttons = episodes.map((ep) => [
    Markup.button.callback(
      `${series.isPremium ? "🔒 " : "▶️ "}Qism ${ep.episodeNumber}${ep.title ? ` — ${ep.title}` : ""}`,
      `watch_ep:${ep.id}`,
    ),
  ]);
  await ctx.reply(`Mavsum ${season.seasonNumber}`, Markup.inlineKeyboard(buttons));
}

async function handleWatchEpisode(ctx: Context, runtime: BotRuntime, episodeId: number) {
  const [ep] = await db
    .select()
    .from(seriesEpisodesTable)
    .where(eq(seriesEpisodesTable.id, episodeId))
    .limit(1);
  if (!ep) {
    await ctx.answerCbQuery("Topilmadi");
    return;
  }
  const [season] = await db
    .select({ seriesId: seriesSeasonsTable.seriesId })
    .from(seriesSeasonsTable)
    .where(eq(seriesSeasonsTable.id, ep.seasonId))
    .limit(1);
  if (!season) {
    await ctx.answerCbQuery("Topilmadi");
    return;
  }
  const [s] = await db
    .select()
    .from(seriesTable)
    .where(eq(seriesTable.id, season.seriesId))
    .limit(1);
  if (!s || s.botId !== runtime.row.id) {
    await ctx.answerCbQuery("Topilmadi");
    return;
  }
  if (s.isPremium) {
    await ctx.answerCbQuery();
    await ctx.reply(premiumMessage(runtime), {
      parse_mode: "HTML",
      ...premiumKeyboard(runtime, "series", s.id),
    });
    return;
  }
  if (!ep.videoFileId) {
    await ctx.answerCbQuery("Video hali yuklanmagan", { show_alert: true });
    return;
  }
  await ctx.answerCbQuery();
  try {
    await ctx.replyWithVideo(ep.videoFileId, {
      caption: `${s.title} — Qism ${ep.episodeNumber}`,
    });
    await db
      .update(seriesTable)
      .set({ viewsCount: sql`${seriesTable.viewsCount} + 1` })
      .where(eq(seriesTable.id, s.id));
  } catch (err) {
    logger.error({ err, episodeId: ep.id }, "Failed to send episode video");
    await ctx.reply("Video yuborishda xatolik. Adminga xabar bering.");
  }
}

// ---------------- Owner: admin panel ----------------

async function handleAdminPanel(ctx: Context, runtime: BotRuntime) {
  if (ctx.chat?.type !== "private") {
    await ctx.reply("Admin panel faqat shaxsiy chatda ochiladi.");
    return;
  }
  if (!(await isOwner(ctx, runtime))) {
    await ctx.reply("Bu komanda faqat bot egasi uchun.");
    return;
  }

  const url = viewerUrlForBot(runtime.row.id);
  const escapeHtml = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const [movieStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      withVideo: sql<number>`count(*) filter (where ${moviesTable.videoFileId} is not null)::int`,
      premium: sql<number>`count(*) filter (where ${moviesTable.isPremium} = true)::int`,
    })
    .from(moviesTable)
    .where(eq(moviesTable.botId, runtime.row.id));

  const [seriesStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      premium: sql<number>`count(*) filter (where ${seriesTable.isPremium} = true)::int`,
    })
    .from(seriesTable)
    .where(eq(seriesTable.botId, runtime.row.id));

  const lines = [
    `🎛 <b>Admin panel</b> — ${escapeHtml(runtime.row.botName)}`,
    "",
    `🎬 Kinolar: <b>${movieStats?.total ?? 0}</b> (videoli: ${movieStats?.withVideo ?? 0}, premium: ${movieStats?.premium ?? 0})`,
    `📺 Seriallar: <b>${seriesStats?.total ?? 0}</b> (premium: ${seriesStats?.premium ?? 0})`,
    "",
    `🌐 <b>Mini App havola:</b>`,
    `<code>${url}</code>`,
    "",
    `<b>Bu havolani botingizga ulash:</b>`,
    `1) @BotFather'ga o'ting`,
    `2) /setmenubutton yuboring`,
    `3) Botingizni tanlang`,
    `4) Tugma matni: <code>Kino</code>`,
    `5) URL: yuqoridagi havolani qo'ying`,
    "",
    `📥 Video qo'shish: videoni botga yuboring va caption sifatida <code>/movie ID</code> yozing.`,
  ];

  await ctx.reply(lines.join("\n"), {
    parse_mode: "HTML",
    ...Markup.inlineKeyboard([
      [Markup.button.webApp("🎬 Mini App'ni ochish", url)],
      [Markup.button.callback("📋 URL'ni nusxalash", `copy_url:${runtime.row.id}`)],
      [Markup.button.url("❓ Yordam", `https://t.me/${supportBotUsername()}`)],
    ]),
  });
}

async function handleCopyUrlCallback(ctx: Context, runtime: BotRuntime) {
  if (!(await isOwner(ctx, runtime))) {
    await ctx.answerCbQuery("Faqat bot egasi uchun.", { show_alert: true });
    return;
  }
  const url = viewerUrlForBot(runtime.row.id);
  // Send the URL as a standalone message so the owner can tap-and-hold to copy
  // it cleanly (without surrounding panel text). Also reply with a small hint.
  await ctx.answerCbQuery("URL pastda yuborildi");
  await ctx.reply(url, {
    reply_markup: {
      inline_keyboard: [
        [{ text: "🎬 Mini App'ni ochish", web_app: { url } }],
      ],
    },
  });
}

// ---------------- Owner: /jamoa (community supergroup) ----------------

async function handleJamoa(ctx: Context, runtime: BotRuntime) {
  if (ctx.chat?.type !== "private") {
    await ctx.reply("Bu komanda faqat shaxsiy chatda ishlaydi.");
    return;
  }
  if (!(await isOwner(ctx, runtime))) {
    await ctx.reply("Bu komanda faqat bot egasi uchun.");
    return;
  }
  const url = communityGroupUrl();
  if (!url) {
    await ctx.reply(
      "MovieBuilder Hamjamiyat hali sozlanmagan. Tez orada e'lon qilamiz.",
    );
    return;
  }
  await ctx.reply(
    "MovieBuilder Hamjamiyat — barcha owner'lar va asoschisi bir joyda.\nQuyidagi tugma orqali qo'shiling:",
    Markup.inlineKeyboard([[Markup.button.url("Hamjamiyatga qo'shilish", url)]]),
  );
}

// ---------------- Owner: video upload ----------------

const MOVIE_CMD = /^\/movie\s+(\d+)\b/i;
const EPISODE_CMD = /^\/episode\s+(\d+)\s+(\d+)\b/i;

async function handleOwnerVideo(ctx: Context, runtime: BotRuntime) {
  if (ctx.message?.chat.type !== "private") return false;
  const owner = await isOwner(ctx, runtime);
  if (!owner) return false;
  const msg = ctx.message;
  if (!msg || !("video" in msg) || !msg.video) return false;
  const fileId = msg.video.file_id;
  const caption = "caption" in msg ? msg.caption ?? "" : "";

  const movieMatch = caption.match(MOVIE_CMD);
  if (movieMatch) {
    const movieId = Number(movieMatch[1]);
    const [m] = await db
      .select()
      .from(moviesTable)
      .where(and(eq(moviesTable.id, movieId), eq(moviesTable.botId, runtime.row.id)))
      .limit(1);
    if (!m) {
      await ctx.reply(`❌ Kino #${movieId} topilmadi.`);
      return true;
    }
    await db
      .update(moviesTable)
      .set({ videoFileId: fileId })
      .where(eq(moviesTable.id, m.id));
    await ctx.reply(`✅ "${m.title}" videosi saqlandi.\n\nfile_id: <code>${fileId}</code>`, {
      parse_mode: "HTML",
    });
    return true;
  }

  const epMatch = caption.match(EPISODE_CMD);
  if (epMatch) {
    const seasonId = Number(epMatch[1]);
    const epNum = Number(epMatch[2]);
    const [season] = await db
      .select()
      .from(seriesSeasonsTable)
      .where(eq(seriesSeasonsTable.id, seasonId))
      .limit(1);
    if (!season) {
      await ctx.reply(`❌ Mavsum #${seasonId} topilmadi.`);
      return true;
    }
    const [s] = await db
      .select({ botId: seriesTable.botId, title: seriesTable.title })
      .from(seriesTable)
      .where(eq(seriesTable.id, season.seriesId))
      .limit(1);
    if (!s || s.botId !== runtime.row.id) {
      await ctx.reply(`❌ Mavsum #${seasonId} bu botga tegishli emas.`);
      return true;
    }
    const [existing] = await db
      .select()
      .from(seriesEpisodesTable)
      .where(
        and(
          eq(seriesEpisodesTable.seasonId, seasonId),
          eq(seriesEpisodesTable.episodeNumber, epNum),
        ),
      )
      .limit(1);
    if (existing) {
      await db
        .update(seriesEpisodesTable)
        .set({ videoFileId: fileId })
        .where(eq(seriesEpisodesTable.id, existing.id));
      await ctx.reply(`✅ "${s.title}" — Mavsum ${season.seasonNumber}, Qism ${epNum} yangilandi.`);
    } else {
      await db.insert(seriesEpisodesTable).values({
        seasonId,
        episodeNumber: epNum,
        videoFileId: fileId,
      });
      await ctx.reply(`✅ "${s.title}" — Mavsum ${season.seasonNumber}, Qism ${epNum} qo'shildi.`);
    }
    return true;
  }

  // No matching caption — just echo file_id back
  const help = [
    "📥 Video qabul qilindi.",
    "",
    `<code>${fileId}</code>`,
    "",
    "Bog'lash uchun caption yozing:",
    "<code>/movie &lt;ID&gt;</code> — kinoga bog'lash",
    "<code>/episode &lt;mavsumID&gt; &lt;qism&gt;</code> — qismga bog'lash",
  ].join("\n");
  await ctx.reply(help, { parse_mode: "HTML" });
  return true;
}

// ---------------- Wire up ----------------

const safe = (
  fn: (ctx: Context, r: BotRuntime) => Promise<unknown>,
  name: string,
  runtimeRef: { current: BotRuntime },
) => async (ctx: Context) => {
  try {
    await fn(ctx, runtimeRef.current);
  } catch (err) {
    logger.error({ err, botId: runtimeRef.current.row.id, handler: name }, "handler failed");
    try {
      if ("answerCbQuery" in ctx && typeof (ctx as any).answerCbQuery === "function") {
        await (ctx as any).answerCbQuery("Xatolik").catch(() => undefined);
      } else {
        await ctx.reply("Xatolik. Birozdan keyin urinib ko'ring.");
      }
    } catch {
      /* ignore */
    }
  }
};

function parseCallbackId(data: string, prefix: string): number | null {
  if (!data.startsWith(prefix + ":")) return null;
  const n = Number(data.slice(prefix.length + 1));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function attachHandlers(bot: Telegraf, runtimeRef: { current: BotRuntime }) {
  bot.start(safe(handleStart, "/start", runtimeRef));
  bot.action("check_subscription", safe(handleCheckSubscription, "check_subscription", runtimeRef));
  bot.action(/^copy_url:\d+$/, safe(handleCopyUrlCallback, "copy_url", runtimeRef));

  // Owner commands (real implementations come in KUN 6-7)
  bot.command("admin", safe(handleAdminPanel, "/admin", runtimeRef));
  bot.command("panel", safe(handleAdminPanel, "/panel", runtimeRef));
  bot.command("jamoa", safe(handleJamoa, "/jamoa", runtimeRef));
  bot.command("broadcast", (ctx) => ctx.reply("📢 Broadcast — tez orada"));
  bot.command("stats", (ctx) => ctx.reply("📊 Statistika — tez orada"));
  bot.command("admins", (ctx) => ctx.reply("👥 Adminlar — tez orada"));
  bot.command("yordam", (ctx) =>
    ctx.reply("❓ Yordam\n\nSavollar uchun: @MovieBuilderSupport"),
  );

  // Owner upload hint — /movie or /episode without an attached video
  const uploadHint = [
    "📥 Bu komandani video bilan ishlatish kerak.",
    "",
    "Videoni botga forward qiling va caption sifatida yozing:",
    "<code>/movie &lt;ID&gt;</code> — kinoga bog'lash",
    "<code>/episode &lt;mavsumID&gt; &lt;qism&gt;</code> — qismga bog'lash",
  ].join("\n");
  bot.command("movie", (ctx) => ctx.reply(uploadHint, { parse_mode: "HTML" }));
  bot.command("episode", (ctx) => ctx.reply(uploadHint, { parse_mode: "HTML" }));

  // Owner video forward → file_id (private chat only)
  bot.on("video", async (ctx) => {
    try {
      const handled = await handleOwnerVideo(ctx, runtimeRef.current);
      if (!handled && ctx.message?.chat.type === "private") {
        // Non-owner in private chat sent a video — ignore silently
      }
    } catch (err) {
      logger.error({ err, botId: runtimeRef.current.row.id }, "video handler failed");
    }
  });

  // Content callbacks
  bot.on("callback_query", async (ctx) => {
    const data =
      ctx.callbackQuery && "data" in ctx.callbackQuery
        ? ctx.callbackQuery.data
        : null;
    if (!data) {
      try {
        await ctx.answerCbQuery();
      } catch {
        /* ignore */
      }
      return;
    }
    if (data === "check_subscription") return; // handled by bot.action above
    if (data.startsWith("copy_url:")) return; // handled by bot.action above
    try {
      const movieId = parseCallbackId(data, "view_movie");
      if (movieId) return await handleViewMovie(ctx, runtimeRef.current, movieId);
      const watchId = parseCallbackId(data, "watch_movie");
      if (watchId) return await handleWatchMovie(ctx, runtimeRef.current, watchId);
      const seriesId = parseCallbackId(data, "view_series");
      if (seriesId) return await handleViewSeries(ctx, runtimeRef.current, seriesId);
      const seasonId = parseCallbackId(data, "view_season");
      if (seasonId) return await handleViewSeason(ctx, runtimeRef.current, seasonId);
      const epId = parseCallbackId(data, "watch_ep");
      if (epId) return await handleWatchEpisode(ctx, runtimeRef.current, epId);
      await ctx.answerCbQuery();
    } catch (err) {
      logger.error(
        { err, botId: runtimeRef.current.row.id, data },
        "callback_query failed",
      );
      try {
        await ctx.answerCbQuery("Xatolik");
      } catch {
        /* ignore */
      }
    }
  });

  // Plain text → search (only in private chat, only non-command text)
  bot.on("text", async (ctx) => {
    try {
      if (ctx.message.chat.type !== "private") return;
      const text = ctx.message.text;
      if (!text || text.startsWith("/")) return;
      await handleSearch(ctx, runtimeRef.current, text);
    } catch (err) {
      logger.error({ err, botId: runtimeRef.current.row.id }, "search failed");
    }
  });
}
