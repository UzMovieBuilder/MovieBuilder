import { setExtraHeadersGetter } from "@workspace/api-client-react";
import { getInitData, initTelegram } from "./telegram";

// Initialize Telegram SDK styles and setup
initTelegram();

setExtraHeadersGetter(() => {
  const data = getInitData();
  const headers: Record<string, string> = {};
  if (data) headers["X-Telegram-Init-Data"] = data;
  
  // Dev fallback: when running in a browser without Telegram, use ?dev_telegram_id=...
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const dev = params.get("dev_telegram_id");
    if (!data && dev) {
      headers["X-Telegram-Id"] = dev;
    }
  }
  
  return headers;
});
