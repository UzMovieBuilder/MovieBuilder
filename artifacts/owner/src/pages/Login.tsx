import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import {
  useOwnerAuthStart,
  ownerAuthPoll,
} from "@workspace/api-client-react";
import type {
  OwnerAuthStartResponse,
  OwnerAuthPollResponse,
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { ArrowRight, Loader2, Check } from "lucide-react";

export default function Login() {
  const [, setLoc] = useLocation();
  const { owner, refresh } = useAuth();
  const startM = useOwnerAuthStart();
  const [session, setSession] = useState<OwnerAuthStartResponse | null>(null);
  const [status, setStatus] = useState<OwnerAuthPollResponse["status"] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (owner) {
      setLoc("/dashboard");
    }
  }, [owner, setLoc]);

  // poll while session is pending
  useEffect(() => {
    if (!session) return;
    if (status === "approved" || status === "expired" || status === "rejected") return;
    let stopped = false;
    const tick = async () => {
      try {
        const r = await ownerAuthPoll(session.sessionId);
        if (stopped) return;
        setStatus(r.status);
        if (r.status === "approved") {
          await refresh();
          setLoc("/dashboard");
        }
      } catch (e) {
        if (!stopped) setError((e as Error).message);
      }
    };
    void tick();
    const id = setInterval(tick, 1500);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [session, status, refresh, setLoc]);

  const start = async () => {
    setError(null);
    setStatus(null);
    try {
      const r = await startM.mutateAsync();
      setSession(r);
      // Try open the deep link automatically
      window.open(r.deepLinkUrl, "_blank", "noopener,noreferrer");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <main className="flex-1 grid place-items-center px-4 py-12">
        <div className="w-full max-w-md glass rounded-2xl p-8 text-center">
          <div className="mb-6">
            <div className="w-16 h-16 rounded-2xl gradient-cyan mx-auto flex items-center justify-center glow-cyan">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M21.05 4.31 18 18.4c-.23 1.02-.84 1.27-1.7.79l-4.7-3.46-2.27 2.18c-.25.25-.46.46-.94.46l.34-4.79 8.7-7.86c.38-.34-.08-.53-.59-.19L5.07 11.12 0 9.5 21.05 4.31Z"
                  fill="#0A0E1A"
                  transform="translate(1.5 0)"
                />
              </svg>
            </div>
            <h1 className="mt-5 text-2xl font-bold">Telegram orqali kirish</h1>
            <p className="mt-2 text-sm text-[#9BA3B7]">
              Hech qanday parol yoki kod kiritmaysiz. Bot ichida bir bosishda
              tasdiqlaysiz.
            </p>
          </div>

          {!session ? (
            <Button
              size="lg"
              className="w-full gradient-cyan text-[#0A0E1A] font-bold glow-cyan-soft"
              onClick={() => void start()}
              disabled={startM.isPending}
              data-testid="btn-start-auth"
            >
              {startM.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Botni ochish
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          ) : (
            <div className="space-y-4">
              <div className="text-xs text-[#9BA3B7]">
                Agar Telegram avtomatik ochilmagan bo'lsa, quyidagi tugmani
                bosing:
              </div>
              <a
                href={session.deepLinkUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                <Button
                  size="lg"
                  className="w-full gradient-cyan text-[#0A0E1A] font-semibold"
                  data-testid="btn-open-bot"
                >
                  @{session.botUsername} botini ochish
                </Button>
              </a>

              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-left">
                {status === "approved" ? (
                  <div className="flex items-center gap-2 text-[#22D67D]">
                    <Check className="w-4 h-4" />
                    Tasdiqlandi. Yo'naltirilmoqda...
                  </div>
                ) : status === "expired" ? (
                  <div className="text-[#FF5470] text-sm">
                    Sessiya muddati tugadi. Qaytadan urinib ko'ring.
                  </div>
                ) : status === "rejected" ? (
                  <div className="text-[#FF5470] text-sm">
                    Bekor qilindi.
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-[#9BA3B7] text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Bot ichida tasdiqlash kutilmoqda...
                  </div>
                )}
              </div>

              {(status === "expired" || status === "rejected") && (
                <Button
                  variant="outline"
                  className="w-full border-white/15"
                  onClick={() => {
                    setSession(null);
                    setStatus(null);
                  }}
                  data-testid="btn-retry"
                >
                  Qaytadan boshlash
                </Button>
              )}
            </div>
          )}

          {error ? (
            <div className="mt-4 text-sm text-[#FF5470]">{error}</div>
          ) : null}

          <div className="mt-6 text-xs text-[#5A6378]">
            <Link href="/" className="hover:text-[#1FB6E0]">
              ← Bosh sahifaga qaytish
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
