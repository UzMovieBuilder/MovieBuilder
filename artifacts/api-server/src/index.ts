import app from "./app";
import { logger } from "./lib/logger";
import { botManager } from "./bot/manager";
import { startSupportBot, stopSupportBot } from "./bot/support";
import { startPayoutScheduler, stopPayoutScheduler } from "./lib/payouts";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

if (!process.env["SESSION_SECRET"]) {
  throw new Error(
    "SESSION_SECRET is required (used to encrypt bot tokens).",
  );
}

if (process.env["NODE_ENV"] === "production" && process.env["ALLOW_DEV_AUTH"] === "1") {
  logger.warn(
    "ALLOW_DEV_AUTH=1 is set in production. X-Telegram-Id header trust is NOT safe for production traffic.",
  );
}

const server = app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  botManager.start().catch((err) => {
    logger.error({ err }, "Failed to start BotManager");
  });

  startSupportBot().catch((err) => {
    logger.error({ err }, "Failed to start support bot");
  });

  startPayoutScheduler();
});

async function shutdown(signal: string) {
  logger.info({ signal }, "Shutting down");
  stopPayoutScheduler();
  await botManager.stop();
  await stopSupportBot();
  server.close(() => process.exit(0));
  // Force-exit if close hangs
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
