import { Telegraf } from "telegraf";
import { db, botsTable, botChannelsTable, type Bot as BotRow, type BotChannel } from "@workspace/db";
import { eq } from "drizzle-orm";
import { decryptSecret } from "../lib/crypto";
import { logger } from "../lib/logger";
import { attachHandlers } from "./handlers";

type BotState = "starting" | "running" | "failed";

interface ActiveBot {
  bot: Telegraf;
  runtimeRef: { current: { row: BotRow; channels: BotChannel[] } };
  username: string;
  state: BotState;
  failureCount: number;
  lastFailureAt: Date | null;
  updatedAt: Date;
}

const REFRESH_INTERVAL_MS = 30_000;
const FAILURE_BACKOFF_MS = 60_000;

export class BotManager {
  private active = new Map<number, ActiveBot>();
  private refreshTimer: NodeJS.Timeout | null = null;
  private refreshing: Promise<void> | null = null;
  private stopping = false;

  async start(): Promise<void> {
    await this.refresh();
    this.refreshTimer = setInterval(() => {
      this.refresh().catch((err) => logger.error({ err }, "BotManager refresh failed"));
    }, REFRESH_INTERVAL_MS);
    logger.info(
      { activeBots: this.active.size, refreshIntervalMs: REFRESH_INTERVAL_MS },
      "BotManager started",
    );
  }

  refresh(): Promise<void> {
    // Singleflight: if a refresh is already in flight, return the same promise
    // so concurrent timers don't double-start pollers.
    if (this.refreshing) return this.refreshing;
    this.refreshing = this._refresh().finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  private async _refresh(): Promise<void> {
    if (this.stopping) return;
    const rows = await db.select().from(botsTable).where(eq(botsTable.isActive, true));
    const seen = new Set<number>();
    const now = Date.now();

    for (const row of rows) {
      seen.add(row.id);
      const channels = await db
        .select()
        .from(botChannelsTable)
        .where(eq(botChannelsTable.botId, row.id));

      const existing = this.active.get(row.id);
      if (!existing) {
        await this.startBot(row, channels);
        continue;
      }
      if (existing.state === "failed") {
        const cooled =
          existing.lastFailureAt &&
          now - existing.lastFailureAt.getTime() >= FAILURE_BACKOFF_MS * existing.failureCount;
        if (cooled) {
          logger.info(
            { botId: row.id, username: existing.username, attempt: existing.failureCount + 1 },
            "Retrying previously failed bot",
          );
          this.active.delete(row.id);
          await this.startBot(row, channels, existing.failureCount);
        }
        continue;
      }
      // Hot-update channels and config without restarting Telegraf
      existing.runtimeRef.current = { row, channels };
      existing.updatedAt = new Date();
    }

    // Stop bots that no longer exist or were deactivated
    for (const [id, active] of this.active) {
      if (!seen.has(id)) {
        try {
          active.bot.stop("removed");
          logger.info({ botId: id, username: active.username }, "Stopped removed bot");
        } catch (err) {
          logger.warn({ err, botId: id }, "Failed to stop removed bot cleanly");
        }
        this.active.delete(id);
      }
    }
  }

  private async startBot(
    row: BotRow,
    channels: BotChannel[],
    priorFailures = 0,
  ): Promise<void> {
    let token: string;
    try {
      token = decryptSecret(row.botTokenEncrypted);
    } catch (err) {
      logger.error({ err, botId: row.id }, "Failed to decrypt bot token; marking failed");
      this.markFailed(row, channels, priorFailures + 1);
      return;
    }

    const bot = new Telegraf(token);
    const runtimeRef = { current: { row, channels } };
    attachHandlers(bot, runtimeRef);

    bot.catch((err, ctx) => {
      logger.error(
        { err, botId: row.id, updateType: ctx.updateType },
        "Telegraf handler error",
      );
    });

    const entry: ActiveBot = {
      bot,
      runtimeRef,
      username: row.botUsername,
      state: "starting",
      failureCount: priorFailures,
      lastFailureAt: null,
      updatedAt: new Date(),
    };
    this.active.set(row.id, entry);

    // Launch resolves only when the bot stops; do NOT await.
    bot
      .launch({ dropPendingUpdates: true })
      .then(() => {
        logger.info({ botId: row.id, username: row.botUsername }, "Bot loop ended");
        if (this.active.get(row.id) === entry) this.active.delete(row.id);
      })
      .catch((err) => {
        logger.error(
          { err, botId: row.id, username: row.botUsername },
          "Bot launch failed; will retry with backoff",
        );
        entry.state = "failed";
        entry.failureCount = priorFailures + 1;
        entry.lastFailureAt = new Date();
      });

    // Telegraf doesn't expose a "ready" promise; assume running shortly after launch.
    // If launch fails almost immediately the catch above will mark it failed.
    setTimeout(() => {
      if (entry.state === "starting") entry.state = "running";
    }, 1000).unref();

    logger.info(
      { botId: row.id, username: row.botUsername },
      "Bot starting (long-polling)",
    );
  }

  private markFailed(row: BotRow, channels: BotChannel[], failureCount: number) {
    this.active.set(row.id, {
      // Placeholder bot instance; never launched
      bot: new Telegraf("0:placeholder"),
      runtimeRef: { current: { row, channels } },
      username: row.botUsername,
      state: "failed",
      failureCount,
      lastFailureAt: new Date(),
      updatedAt: new Date(),
    });
  }

  async stop(): Promise<void> {
    this.stopping = true;
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    for (const [id, active] of this.active) {
      try {
        active.bot.stop("SIGTERM");
        logger.info({ botId: id }, "Bot stopped on shutdown");
      } catch (err) {
        logger.warn({ err, botId: id }, "Failed to stop bot cleanly");
      }
    }
    this.active.clear();
  }

  getActiveCount(): number {
    return Array.from(this.active.values()).filter((b) => b.state !== "failed").length;
  }

  /**
   * Returns the live Telegraf instance for a bot if it is currently running.
   * Used by viewer routes that need to send a video into the viewer's chat.
   */
  getBot(botId: number): Telegraf | null {
    const entry = this.active.get(botId);
    if (!entry) return null;
    if (entry.state !== "running" && entry.state !== "starting") return null;
    return entry.bot;
  }
}

export const botManager = new BotManager();
