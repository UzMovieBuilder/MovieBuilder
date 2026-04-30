import type { Owner, Bot, BotChannel } from "@workspace/db";

export function serializeOwner(o: Owner) {
  return {
    id: o.id,
    telegramId: o.telegramId.toString(),
    username: o.username,
    firstName: o.firstName,
    lastName: o.lastName,
    tariff: o.tariff,
    humoCardLast4: o.humoCardLast4,
    trialUsedAt: o.trialUsedAt ? o.trialUsedAt.toISOString() : null,
    trialEndsAt: o.trialEndsAt ? o.trialEndsAt.toISOString() : null,
    isFounder: o.isFounder,
    createdAt: o.createdAt.toISOString(),
  };
}

export function serializeBot(b: Bot) {
  return {
    id: b.id,
    ownerId: b.ownerId,
    botUsername: b.botUsername,
    botName: b.botName,
    logoUrl: b.logoUrl,
    slogan: b.slogan,
    premiumPriceUzs: b.premiumPriceUzs,
    defaultStartMode: b.defaultStartMode as "mini_app" | "greeting" | "content_list",
    greetingText: b.greetingText,
    isActive: b.isActive,
    createdAt: b.createdAt.toISOString(),
  };
}

export function serializeBotChannel(c: BotChannel) {
  return {
    id: c.id,
    botId: c.botId,
    telegramChannelId: c.telegramChannelId.toString(),
    channelTitle: c.channelTitle,
    channelUsername: c.channelUsername,
    createdAt: c.createdAt.toISOString(),
  };
}
