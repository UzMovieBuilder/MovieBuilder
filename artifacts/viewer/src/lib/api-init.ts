import { setExtraHeadersGetter } from "@workspace/api-client-react";
import { getInitData, initTelegram } from "./telegram";

// Initialize Telegram SDK styles and setup
initTelegram();

const DEV_TG_KEY = "moviebuilder.dev_telegram_id";

// Persist ?dev_telegram_id=... from the initial URL into sessionStorage so the
// header survives client-side navigation (wouter's pushState drops the query
// string, which would otherwise drop our auth fallback on every navigation).
if (typeof window !== "undefined") {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("dev_telegram_id");
    if (fromUrl) {
      window.sessionStorage.setItem(DEV_TG_KEY, fromUrl);
    }
  } catch {
    /* sessionStorage may be unavailable */
  }
}

function getDevTelegramId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("dev_telegram_id");
    if (fromUrl) return fromUrl;
    return window.sessionStorage.getItem(DEV_TG_KEY);
  } catch {
    return null;
  }
}

setExtraHeadersGetter(() => {
  const data = getInitData();
  const headers: Record<string, string> = {};
  if (data) {
    headers["X-Telegram-Init-Data"] = data;
    return headers;
  }

  const dev = getDevTelegramId();
  if (dev) headers["X-Telegram-Id"] = dev;
  return headers;
});
