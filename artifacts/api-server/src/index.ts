import app from "./app";
import { logger } from "./lib/logger";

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

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});
