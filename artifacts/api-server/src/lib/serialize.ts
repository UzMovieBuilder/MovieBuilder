import type {
  Owner,
  Bot,
  BotChannel,
  Movie,
  Series,
  SeriesSeason,
  SeriesEpisode,
  Payment,
  PremiumSubscription,
} from "@workspace/db";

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

export function serializeMovie(m: Movie) {
  return {
    id: m.id,
    botId: m.botId,
    title: m.title,
    description: m.description,
    year: m.year,
    country: m.country,
    language: m.language,
    durationMin: m.durationMin,
    genres: m.genres,
    rating: m.rating,
    tmdbId: m.tmdbId,
    posterFileId: m.posterFileId,
    posterUrl: m.posterUrl,
    trailerUrl: m.trailerUrl,
    videoFileId: m.videoFileId,
    videoQuality: m.videoQuality,
    isPremium: m.isPremium,
    isPremiumLockedByOwner: m.isPremiumLockedByOwner,
    viewsCount: m.viewsCount,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

export function serializeSeries(s: Series) {
  return {
    id: s.id,
    botId: s.botId,
    title: s.title,
    description: s.description,
    year: s.year,
    country: s.country,
    language: s.language,
    genres: s.genres,
    rating: s.rating,
    tmdbId: s.tmdbId,
    posterFileId: s.posterFileId,
    posterUrl: s.posterUrl,
    isPremium: s.isPremium,
    isCompleted: s.isCompleted,
    nextEpisodeAt: s.nextEpisodeAt ? s.nextEpisodeAt.toISOString() : null,
    viewsCount: s.viewsCount,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}

export function serializeSeason(s: SeriesSeason) {
  return {
    id: s.id,
    seriesId: s.seriesId,
    seasonNumber: s.seasonNumber,
    title: s.title,
    posterFileId: s.posterFileId,
    posterUrl: s.posterUrl,
    createdAt: s.createdAt.toISOString(),
  };
}

export function serializeEpisode(e: SeriesEpisode) {
  return {
    id: e.id,
    seasonId: e.seasonId,
    episodeNumber: e.episodeNumber,
    title: e.title,
    videoFileId: e.videoFileId,
    durationMin: e.durationMin,
    posterFileId: e.posterFileId,
    posterUrl: e.posterUrl,
    createdAt: e.createdAt.toISOString(),
  };
}

export function serializePayment(p: Payment) {
  return {
    id: p.id,
    botId: p.botId,
    viewerId: p.viewerId,
    amountUzs: p.amountUzs,
    duration: p.duration as "1m" | "3m" | "6m" | "12m",
    screenshotFileId: p.screenshotFileId,
    status: p.status as "pending" | "approved" | "rejected" | "fake",
    rejectReason: p.rejectReason,
    decidedByTelegramId: p.decidedByTelegramId ? p.decidedByTelegramId.toString() : null,
    decidedAt: p.decidedAt ? p.decidedAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
  };
}

export function serializePremiumSubscription(s: PremiumSubscription) {
  return {
    id: s.id,
    botId: s.botId,
    viewerId: s.viewerId,
    paymentId: s.paymentId,
    duration: s.duration as "1m" | "3m" | "6m" | "12m",
    priceUzs: s.priceUzs,
    startsAt: s.startsAt.toISOString(),
    endsAt: s.endsAt.toISOString(),
    createdAt: s.createdAt.toISOString(),
  };
}
