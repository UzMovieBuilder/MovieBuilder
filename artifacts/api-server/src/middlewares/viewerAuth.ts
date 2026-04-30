import type { Request, RequestHandler } from "express";
import { createHmac } from "node:crypto";
import { db, botsTable, viewersTable, botViewersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { decryptSecret } from "../lib/crypto";

export interface ViewerAuthedRequest extends Request {
  bot: {
    id: number;
    ownerId: number;
    botName: string;
    botUsername: string;
    logoUrl: string | null;
    slogan: string | null;
    premiumPriceUzs: number;
  };
  viewer: {
    id: number;
    telegramId: bigint;
    firstName: string | null;
    lastName: string | null;
    username: string | null;
    avatarUrl: string | null;
    lv: number;
    xp: number;
  };
  botViewer: {
    id: number;
    premiumUntil: Date | null;
    isBanned: boolean;
  };
  isPremiumActive: boolean;
}

interface InitUser {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  photo_url?: string;
}

/**
 * Verify Telegram WebApp initData signature.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 *
 * Returns the parsed user when valid; null otherwise.
 */
export function verifyInitData(
  initData: string,
  botToken: string,
): InitUser | null {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");

  const dataCheckString = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join("\n");

  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const computed = createHmac("sha256", secret)
    .update(dataCheckString)
    .digest("hex");

  if (computed !== hash) return null;

  const userJson = params.get("user");
  if (!userJson) return null;
  try {
    return JSON.parse(userJson) as InitUser;
  } catch {
    return null;
  }
}

function devAuthAllowed(): boolean {
  if (process.env.NODE_ENV === "production") {
    return process.env.ALLOW_DEV_AUTH === "1";
  }
  return true;
}

/**
 * Parse {botId} from req.params, load bot+token, verify initData (or dev
 * X-Telegram-Id), upsert viewer + bot_viewer rows, attach context to req.
 */
export const requireViewer: RequestHandler = async (req, res, next) => {
  const botIdRaw = req.params["botId"];
  const botId = Number(botIdRaw);
  if (!Number.isInteger(botId) || botId <= 0) {
    res.status(400).json({ error: "bad_request", message: "Invalid botId" });
    return;
  }

  try {
    const [bot] = await db
      .select()
      .from(botsTable)
      .where(eq(botsTable.id, botId))
      .limit(1);
    if (!bot) {
      res.status(404).json({ error: "not_found", message: "Bot topilmadi" });
      return;
    }

    let user: InitUser | null = null;

    const initData = req.header("x-telegram-init-data");
    if (initData) {
      const token = decryptSecret(bot.botTokenEncrypted);
      user = verifyInitData(initData, token);
      if (!user) {
        res.status(401).json({
          error: "unauthenticated",
          message: "Invalid initData signature",
        });
        return;
      }
    } else if (devAuthAllowed()) {
      const devTg = req.header("x-telegram-id");
      if (!devTg) {
        res.status(401).json({
          error: "unauthenticated",
          message: "X-Telegram-Init-Data or X-Telegram-Id header required",
        });
        return;
      }
      let tg: number;
      try {
        tg = Number(BigInt(devTg));
      } catch {
        res
          .status(401)
          .json({ error: "unauthenticated", message: "Invalid telegram id" });
        return;
      }
      const devName = req.header("x-telegram-first-name") ?? "Dev";
      user = {
        id: tg,
        first_name: devName,
        ...(req.header("x-telegram-username")
          ? { username: req.header("x-telegram-username")! }
          : {}),
      };
    } else {
      res.status(401).json({
        error: "unauthenticated",
        message: "Init data missing",
      });
      return;
    }

    const tgBig = BigInt(user.id);

    // Upsert viewer
    let [viewer] = await db
      .select()
      .from(viewersTable)
      .where(eq(viewersTable.telegramId, tgBig))
      .limit(1);

    if (!viewer) {
      [viewer] = await db
        .insert(viewersTable)
        .values({
          telegramId: tgBig,
          username: user.username ?? null,
          firstName: user.first_name ?? null,
          lastName: user.last_name ?? null,
          avatarUrl: user.photo_url ?? null,
        })
        .returning();
    } else {
      // Refresh display fields on each request (cheap, single row)
      const newAvatar = user.photo_url ?? viewer.avatarUrl;
      const newUsername = user.username ?? viewer.username;
      const newFirst = user.first_name ?? viewer.firstName;
      const newLast = user.last_name ?? viewer.lastName;
      if (
        newAvatar !== viewer.avatarUrl ||
        newUsername !== viewer.username ||
        newFirst !== viewer.firstName ||
        newLast !== viewer.lastName
      ) {
        [viewer] = await db
          .update(viewersTable)
          .set({
            avatarUrl: newAvatar,
            username: newUsername,
            firstName: newFirst,
            lastName: newLast,
          })
          .where(eq(viewersTable.id, viewer.id))
          .returning();
      }
    }

    if (!viewer) {
      res
        .status(500)
        .json({ error: "internal_error", message: "Viewer upsert failed" });
      return;
    }

    // Upsert bot_viewer
    let [botViewer] = await db
      .select()
      .from(botViewersTable)
      .where(
        and(
          eq(botViewersTable.botId, bot.id),
          eq(botViewersTable.viewerId, viewer.id),
        ),
      )
      .limit(1);

    if (!botViewer) {
      [botViewer] = await db
        .insert(botViewersTable)
        .values({ botId: bot.id, viewerId: viewer.id })
        .returning();
    }

    if (!botViewer) {
      res
        .status(500)
        .json({ error: "internal_error", message: "Bot-viewer upsert failed" });
      return;
    }

    if (botViewer.isBanned) {
      res.status(403).json({
        error: "banned",
        message: "Siz ushbu botda bloklangansiz",
      });
      return;
    }

    const isPremiumActive = !!(
      botViewer.premiumUntil && botViewer.premiumUntil.getTime() > Date.now()
    );

    const ctx = req as ViewerAuthedRequest;
    ctx.bot = {
      id: bot.id,
      ownerId: bot.ownerId,
      botName: bot.botName,
      botUsername: bot.botUsername,
      logoUrl: bot.logoUrl,
      slogan: bot.slogan,
      premiumPriceUzs: bot.premiumPriceUzs,
    };
    ctx.viewer = {
      id: viewer.id,
      telegramId: viewer.telegramId,
      firstName: viewer.firstName,
      lastName: viewer.lastName,
      username: viewer.username,
      avatarUrl: viewer.avatarUrl,
      lv: viewer.lv,
      xp: viewer.xp,
    };
    ctx.botViewer = {
      id: botViewer.id,
      premiumUntil: botViewer.premiumUntil,
      isBanned: botViewer.isBanned,
    };
    ctx.isPremiumActive = isPremiumActive;

    next();
  } catch (err) {
    next(err);
  }
};

export function viewerCtx(req: Request): ViewerAuthedRequest {
  return req as ViewerAuthedRequest;
}
