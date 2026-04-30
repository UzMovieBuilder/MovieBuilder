import { Router, type IRouter, type Response } from "express";
import { db, botsTable, ownersTable, botChannelsTable, type Bot } from "@workspace/db";
import { CreateBotBody, UpdateBotBody, AddBotChannelBody } from "@workspace/api-zod";
import { and, eq } from "drizzle-orm";
import { requireOwner, authed, type AuthedRequest } from "../middlewares/auth";
import { encryptSecret } from "../lib/crypto";
import { getBotInfo } from "../lib/telegram";
import { serializeBot, serializeBotChannel } from "../lib/serialize";

const router: IRouter = Router();

const TARIFF_BOT_LIMIT: Record<string, number> = {
  BEPUL: 1,
  CORE: 3,
  PLUS: 5,
  BUSINESS: 10,
};

const TARIFF_CHANNEL_LIMIT: Record<string, number> = {
  BEPUL: 1,
  CORE: 3,
  PLUS: 5,
  BUSINESS: 10,
};

router.use("/bots", requireOwner);

router.get("/bots", async (req, res) => {
  const a = authed(req);
  const rows = await db.select().from(botsTable).where(eq(botsTable.ownerId, a.ownerId));
  res.json(rows.map(serializeBot));
});

router.post("/bots", async (req, res) => {
  const a = authed(req);
  const parse = CreateBotBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "bad_request", message: parse.error.message });
    return;
  }
  const { botToken } = parse.data;

  const [owner] = await db
    .select()
    .from(ownersTable)
    .where(eq(ownersTable.id, a.ownerId))
    .limit(1);
  if (!owner) {
    res.status(401).json({ error: "unauthenticated", message: "Owner not found" });
    return;
  }

  const limit = TARIFF_BOT_LIMIT[owner.tariff] ?? 1;
  const existing = await db.select().from(botsTable).where(eq(botsTable.ownerId, owner.id));
  if (existing.length >= limit) {
    res.status(400).json({
      error: "quota_exceeded",
      message: `Tarif ${owner.tariff} bo'yicha ${limit} ta bot ruxsat etilgan`,
    });
    return;
  }

  const info = await getBotInfo(botToken);
  if (!info) {
    res.status(400).json({
      error: "invalid_token",
      message: "Bot token noto'g'ri yoki Telegram orqali tekshirib bo'lmadi",
    });
    return;
  }

  const dup = existing.find((b) => b.botUsername.toLowerCase() === info.username.toLowerCase());
  if (dup) {
    res.status(400).json({ error: "duplicate_bot", message: "Bu bot avval qo'shilgan" });
    return;
  }

  const [created] = await db
    .insert(botsTable)
    .values({
      ownerId: owner.id,
      botTokenEncrypted: encryptSecret(botToken),
      botUsername: info.username,
      botName: info.firstName,
      premiumPriceUzs: 15000,
      defaultStartMode: "mini_app",
    })
    .returning();
  res.status(201).json(serializeBot(created));
});

async function loadOwnedBot(req: AuthedRequest, res: Response): Promise<Bot | null> {
  const id = Number(req.params.botId);
  if (!Number.isFinite(id)) {
    res.status(404).json({ error: "not_found", message: "Bot topilmadi" });
    return null;
  }
  const [bot] = await db.select().from(botsTable).where(eq(botsTable.id, id)).limit(1);
  if (!bot || bot.ownerId !== req.ownerId) {
    res.status(404).json({ error: "not_found", message: "Bot topilmadi" });
    return null;
  }
  return bot;
}

router.get("/bots/:botId", async (req, res) => {
  const bot = await loadOwnedBot(authed(req), res);
  if (!bot) return;
  res.json(serializeBot(bot));
});

router.patch("/bots/:botId", async (req, res) => {
  const bot = await loadOwnedBot(authed(req), res);
  if (!bot) return;
  const parse = UpdateBotBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "bad_request", message: parse.error.message });
    return;
  }
  const patch = parse.data;
  const [updated] = await db
    .update(botsTable)
    .set({
      botName: patch.botName ?? bot.botName,
      logoUrl: patch.logoUrl === undefined ? bot.logoUrl : patch.logoUrl,
      slogan: patch.slogan === undefined ? bot.slogan : patch.slogan,
      premiumPriceUzs: patch.premiumPriceUzs ?? bot.premiumPriceUzs,
      defaultStartMode: patch.defaultStartMode ?? bot.defaultStartMode,
      greetingText: patch.greetingText === undefined ? bot.greetingText : patch.greetingText,
    })
    .where(eq(botsTable.id, bot.id))
    .returning();
  res.json(serializeBot(updated));
});

router.get("/bots/:botId/channels", async (req, res) => {
  const bot = await loadOwnedBot(authed(req), res);
  if (!bot) return;
  const rows = await db
    .select()
    .from(botChannelsTable)
    .where(eq(botChannelsTable.botId, bot.id));
  res.json(rows.map(serializeBotChannel));
});

router.post("/bots/:botId/channels", async (req, res) => {
  const bot = await loadOwnedBot(authed(req), res);
  if (!bot) return;
  const parse = AddBotChannelBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "bad_request", message: parse.error.message });
    return;
  }
  const [owner] = await db
    .select({ tariff: ownersTable.tariff })
    .from(ownersTable)
    .where(eq(ownersTable.id, bot.ownerId))
    .limit(1);
  const limit = TARIFF_CHANNEL_LIMIT[owner?.tariff ?? "BEPUL"] ?? 1;
  const existing = await db
    .select()
    .from(botChannelsTable)
    .where(eq(botChannelsTable.botId, bot.id));
  if (existing.length >= limit) {
    res.status(400).json({
      error: "quota_exceeded",
      message: `Tarif bo'yicha ${limit} ta kanal ruxsat etilgan`,
    });
    return;
  }

  let channelId: bigint;
  try {
    channelId = BigInt(parse.data.telegramChannelId);
  } catch {
    res.status(400).json({ error: "bad_request", message: "Kanal id noto'g'ri" });
    return;
  }

  const [created] = await db
    .insert(botChannelsTable)
    .values({
      botId: bot.id,
      telegramChannelId: channelId,
      channelTitle: parse.data.channelTitle,
      channelUsername: parse.data.channelUsername ?? null,
    })
    .returning();
  res.status(201).json(serializeBotChannel(created));
});

router.delete("/bots/:botId/channels/:channelId", async (req, res) => {
  const bot = await loadOwnedBot(authed(req), res);
  if (!bot) return;
  const cid = Number(req.params.channelId);
  if (!Number.isFinite(cid)) {
    res.status(404).json({ error: "not_found", message: "Kanal topilmadi" });
    return;
  }
  await db
    .delete(botChannelsTable)
    .where(and(eq(botChannelsTable.botId, bot.id), eq(botChannelsTable.id, cid)));
  res.status(204).end();
});

export default router;
