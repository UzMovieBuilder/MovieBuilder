import { useLocation } from "wouter";
import { Home, Tv, Search, Heart, User, type LucideIcon } from "lucide-react";
import { useViewerBrand, getViewerBrandQueryKey } from "@workspace/api-client-react";
import { useBotId } from "@/lib/use-bot-id";
import { hapticSelection } from "@/lib/telegram";

type Tab = {
  key: string;
  label: string;
  icon: LucideIcon;
  to: (botId: number) => string;
  match: (path: string, botId: number) => boolean;
  serialOnly?: boolean;
};

const TABS: Tab[] = [
  {
    key: "home",
    label: "Bosh",
    icon: Home,
    to: (botId) => `/${botId}`,
    match: (p, botId) => p === `/${botId}` || p === `/${botId}/`,
  },
  {
    key: "serial",
    label: "Serial",
    icon: Tv,
    to: (botId) => `/${botId}/serial`,
    match: (p, botId) => p.startsWith(`/${botId}/serial`),
    serialOnly: true,
  },
  {
    key: "search",
    label: "Qidirish",
    icon: Search,
    to: (botId) => `/${botId}/search`,
    match: (p, botId) => p.startsWith(`/${botId}/search`),
  },
  {
    key: "favorites",
    label: "Sevimli",
    icon: Heart,
    to: (botId) => `/${botId}/favorites`,
    match: (p, botId) => p.startsWith(`/${botId}/favorites`),
  },
  {
    key: "profile",
    label: "Profil",
    icon: User,
    to: (botId) => `/${botId}/profile`,
    match: (p, botId) => p.startsWith(`/${botId}/profile`),
  },
];

export function BottomNav() {
  const botId = useBotId();
  const [location, navigate] = useLocation();
  const { data: brand } = useViewerBrand(botId, {
    query: { enabled: botId > 0, queryKey: getViewerBrandQueryKey(botId) },
  });
  const hasSeries = brand?.hasSeries ?? false;
  const visibleTabs = TABS.filter((t) => !t.serialOnly || hasSeries);

  return (
    <nav
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-40 border-t border-white/10 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2"
      style={{
        background: "rgba(19,24,41,0.78)",
        backdropFilter: "blur(20px) saturate(180%)",
        WebkitBackdropFilter: "blur(20px) saturate(180%)",
      }}
      data-testid="nav-bottom"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around gap-1">
        {visibleTabs.map((tab) => {
          const isActive = botId > 0 && tab.match(location, botId);
          const Icon = tab.icon;
          return (
            <li key={tab.key} className="flex-1">
              <button
                type="button"
                onClick={() => {
                  if (botId === 0) return;
                  hapticSelection();
                  navigate(tab.to(botId));
                }}
                className={`flex w-full flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-medium transition-colors ${
                  isActive
                    ? "text-[#3DCFEC]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-testid={`tab-bottom-${tab.key}`}
              >
                <Icon
                  className={`h-5 w-5 ${isActive ? "drop-shadow-[0_0_6px_rgba(61,207,236,0.6)]" : ""}`}
                  strokeWidth={isActive ? 2.4 : 2}
                />
                <span>{tab.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
