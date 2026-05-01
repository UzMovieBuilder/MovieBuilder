import { Link, useLocation } from "wouter";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { LogOut } from "lucide-react";

const NAV = [
  { href: "/dashboard", label: "Oilam" },
  { href: "/tariff", label: "Tarif" },
  { href: "/settings", label: "Sozlamalar" },
];

export function Topbar() {
  const [loc] = useLocation();
  const { owner, logout } = useAuth();
  return (
    <header className="sticky top-0 z-40 glass border-b border-white/5">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <Logo size="md" />
        {owner ? (
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => {
              const active = loc === n.href || loc.startsWith(n.href + "/");
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={[
                    "px-3 py-1.5 rounded-md text-sm transition",
                    active
                      ? "text-[#1FB6E0] bg-white/5"
                      : "text-[#9BA3B7] hover:text-white hover:bg-white/5",
                  ].join(" ")}
                  data-testid={`nav-${n.href.replace(/\//g, "")}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
        ) : null}
        <div className="flex items-center gap-2">
          {owner ? (
            <>
              <span className="hidden sm:inline text-xs text-[#9BA3B7]">
                @{owner.username ?? owner.firstName ?? owner.telegramId}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void logout()}
                data-testid="btn-logout"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <Link href="/login">
              <Button
                size="sm"
                className="gradient-cyan text-[#0A0E1A] font-semibold glow-cyan-soft"
                data-testid="btn-login"
              >
                Telegram orqali kirish
              </Button>
            </Link>
          )}
        </div>
      </div>
      {owner ? (
        <nav className="md:hidden border-t border-white/5 px-4 py-2 flex items-center gap-1 overflow-x-auto">
          {NAV.map((n) => {
            const active = loc === n.href || loc.startsWith(n.href + "/");
            return (
              <Link
                key={n.href}
                href={n.href}
                className={[
                  "px-3 py-1.5 rounded-md text-sm whitespace-nowrap",
                  active
                    ? "text-[#1FB6E0] bg-white/5"
                    : "text-[#9BA3B7] hover:text-white",
                ].join(" ")}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </header>
  );
}
