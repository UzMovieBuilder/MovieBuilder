import WebApp from "@twa-dev/sdk";
import { useEffect, useState } from "react";

export function initTelegram() {
  if (typeof window !== "undefined") {
    try {
      WebApp.ready();
      WebApp.expand();
      try {
        WebApp.setHeaderColor("#0A0E1A");
        WebApp.setBackgroundColor("#0A0E1A");
      } catch (e) {
        console.warn("Failed to set colors", e);
      }
    } catch (e) {
      console.warn("Telegram WebApp not available", e);
    }
  }
}

export function getInitData(): string {
  try {
    return WebApp.initData || "";
  } catch (e) {
    return "";
  }
}

export function hapticImpact(style: "light" | "medium" | "heavy" | "soft" | "rigid") {
  try {
    WebApp.HapticFeedback.impactOccurred(style);
  } catch (e) {
    // ignore
  }
}

export function hapticNotify(type: "success" | "warning" | "error") {
  try {
    WebApp.HapticFeedback.notificationOccurred(type);
  } catch (e) {
    // ignore
  }
}

export function hapticSelection() {
  try {
    WebApp.HapticFeedback.selectionChanged();
  } catch (e) {
    // ignore
  }
}

export function useBackButton(visible: boolean, onClick: () => void) {
  useEffect(() => {
    try {
      if (visible) {
        WebApp.BackButton.show();
        WebApp.BackButton.onClick(onClick);
      } else {
        WebApp.BackButton.hide();
        WebApp.BackButton.offClick(onClick);
      }
    } catch {
      // ignore — non-Telegram environment
    }
    return () => {
      try {
        WebApp.BackButton.hide();
        WebApp.BackButton.offClick(onClick);
      } catch {
        // ignore
      }
    };
  }, [visible, onClick]);
}

export function getThemeUser(): {
  id?: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
} | null {
  try {
    const u = WebApp.initDataUnsafe?.user;
    if (!u) return null;
    return {
      id: u.id,
      first_name: u.first_name,
      last_name: u.last_name,
      username: u.username,
      photo_url: u.photo_url,
    };
  } catch {
    return null;
  }
}

export function openTelegramLink(url: string) {
  try {
    WebApp.openTelegramLink(url);
  } catch (e) {
    window.open(url, "_blank");
  }
}

export function openLink(url: string) {
  try {
    WebApp.openLink(url);
  } catch (e) {
    window.open(url, "_blank");
  }
}

export function switchInlineQuery(query: string, chatTypes?: Array<"users" | "bots" | "groups" | "channels">) {
  try {
    WebApp.switchInlineQuery(query, chatTypes);
  } catch (e) {
    console.warn("switchInlineQuery not available");
  }
}

export function closeWebApp() {
  try {
    WebApp.close();
  } catch (e) {
    window.close();
  }
}
