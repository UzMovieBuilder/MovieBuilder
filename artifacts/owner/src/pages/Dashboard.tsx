import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Topbar } from "@/components/Topbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import {
  useOwnerStudioListBots,
  useOwnerStudioAddBot,
  getOwnerStudioListBotsQueryKey,
} from "@workspace/api-client-react";
import type { OwnerStudioBot } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { fmtUzs, tariffLabel } from "@/lib/tariffs";
import {
  Plus,
  Bot as BotIcon,
  Users,
  Wallet,
  Film,
  ArrowRight,
  AlertCircle,
  Loader2,
} from "lucide-react";

export default function Dashboard() {
  const [, setLoc] = useLocation();
  const { owner, tariffLimits, botCount, loading } = useAuth();
  const botsQ = useOwnerStudioListBots({
    query: { queryKey: getOwnerStudioListBotsQueryKey(), enabled: !!owner },
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[#9BA3B7]">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }
  if (!owner) {
    setLoc("/login");
    return null;
  }

  const max = tariffLimits?.maxBots ?? 1;
  const remaining = Math.max(0, max - botCount);
  const atLimit = remaining === 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 py-10">
          <div className="flex items-end justify-between gap-4 flex-wrap mb-2">
            <div>
              <div className="text-xs text-[#5A6378] uppercase tracking-wider">
                Oilam
              </div>
              <h1 className="text-3xl font-bold mt-1">Botlaringiz</h1>
            </div>
            <AddBotDialog
              disabled={atLimit}
              currentCount={botCount}
              maxBots={max}
            />
          </div>

          <div className="text-sm text-[#9BA3B7] mb-8 flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#1FB6E0]/15 text-[#1FB6E0] text-xs font-semibold">
              {tariffLabel(owner.tariff)}
            </span>
            <span>
              {botCount} / {max === Number.MAX_SAFE_INTEGER ? "∞" : max} bot
              ishlatilmoqda
              {!atLimit && remaining > 0 ? ` — ${remaining} ta qoldi` : ""}
            </span>
          </div>

          {atLimit && (owner.tariff !== "BUSINESS") && (
            <div className="mb-6 rounded-xl border border-[#FFB547]/30 bg-[#FFB547]/5 p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#FFB547] mt-0.5 shrink-0" />
              <div className="flex-1">
                <div className="font-semibold text-white">
                  Limit to'ldi
                </div>
                <div className="text-sm text-[#9BA3B7] mt-0.5">
                  Yana bot qo'shish uchun yuqoriroq tarifga o'ting.
                </div>
              </div>
              <Link href="/tariff">
                <Button
                  size="sm"
                  className="gradient-cyan text-[#0A0E1A] font-semibold"
                  data-testid="btn-upgrade-from-limit"
                >
                  Tarifni yangilash
                </Button>
              </Link>
            </div>
          )}

          {botsQ.isLoading ? (
            <div className="text-[#9BA3B7]">Yuklanmoqda...</div>
          ) : botsQ.data && botsQ.data.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {botsQ.data.map((b) => (
                <BotCard key={b.id} bot={b} />
              ))}
            </div>
          ) : (
            <EmptyState />
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function BotCard({ bot }: { bot: OwnerStudioBot }) {
  return (
    <Link href={`/bot/${bot.id}`}>
      <div
        className="glass rounded-2xl p-5 hover-elevate cursor-pointer transition group"
        data-testid={`card-bot-${bot.id}`}
      >
        <div className="flex items-center gap-3 mb-4">
          {bot.logoUrl ? (
            <img
              src={bot.logoUrl}
              alt=""
              className="w-12 h-12 rounded-xl object-cover"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl gradient-cyan flex items-center justify-center font-bold text-[#0A0E1A]">
              {bot.botName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="font-semibold truncate">{bot.botName}</div>
            <div className="text-xs text-[#9BA3B7] truncate">
              @{bot.botUsername}
            </div>
          </div>
          <span
            className={[
              "text-[10px] px-2 py-0.5 rounded-full",
              bot.isActive
                ? "bg-[#22D67D]/15 text-[#22D67D]"
                : "bg-white/5 text-[#9BA3B7]",
            ].join(" ")}
          >
            {bot.isActive ? "Aktiv" : "To'xtatilgan"}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center mb-4">
          <Stat icon={Users} value={bot.viewerCount} label="Tomoshabin" />
          <Stat icon={Film} value={bot.contentCount} label="Kontent" />
          <Stat
            icon={Wallet}
            value={fmtUzs(bot.monthlyRevenueUzs)}
            label="30 kun"
          />
        </div>
        <div className="flex items-center justify-between text-sm text-[#1FB6E0] group-hover:text-[#3DCFEC]">
          <span>Boshqarish</span>
          <ArrowRight className="w-4 h-4" />
        </div>
      </div>
    </Link>
  );
}

function Stat({
  icon: Icon,
  value,
  label,
}: {
  icon: typeof Users;
  value: number | string;
  label: string;
}) {
  return (
    <div className="rounded-lg bg-white/5 px-2 py-2.5">
      <Icon className="w-4 h-4 text-[#9BA3B7] mx-auto mb-1" />
      <div className="text-sm font-semibold">{value}</div>
      <div className="text-[10px] text-[#5A6378]">{label}</div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="glass rounded-2xl p-12 text-center">
      <div className="w-16 h-16 rounded-2xl gradient-cyan mx-auto flex items-center justify-center mb-4 glow-cyan-soft">
        <BotIcon className="w-7 h-7 text-[#0A0E1A]" />
      </div>
      <h3 className="text-xl font-semibold mb-2">
        Hali botlaringiz yo'q
      </h3>
      <p className="text-[#9BA3B7] mb-6 max-w-sm mx-auto">
        Birinchi botingizni qo'shing — @BotFather'dan tokenni olishni unutmang.
      </p>
    </div>
  );
}

function AddBotDialog({
  disabled,
  currentCount,
  maxBots,
}: {
  disabled: boolean;
  currentCount: number;
  maxBots: number;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const addM = useOwnerStudioAddBot();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const t = token.trim();
    if (!/^\d+:[A-Za-z0-9_-]{30,}$/.test(t)) {
      setError("Token formati noto'g'ri. (Misol: 123456789:ABC...)");
      return;
    }
    try {
      await addM.mutateAsync({ data: { botToken: t } });
      await qc.invalidateQueries({ queryKey: getOwnerStudioListBotsQueryKey() });
      setOpen(false);
      setToken("");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="lg"
          className="gradient-cyan text-[#0A0E1A] font-semibold glow-cyan-soft"
          disabled={disabled}
          data-testid="btn-open-add-bot"
        >
          <Plus className="w-4 h-4 mr-1" /> Yangi bot qo'shish
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-[#131829] border-white/10">
        <DialogHeader>
          <DialogTitle>Yangi bot qo'shish</DialogTitle>
          <DialogDescription className="text-[#9BA3B7]">
            @BotFather'dan olgan tokenni quyiga joylashtiring. Tariflingizda{" "}
            {currentCount}/{maxBots === Number.MAX_SAFE_INTEGER ? "∞" : maxBots}{" "}
            bot ishlatilmoqda.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <div>
            <Label htmlFor="bot-token">BotFather tokeni</Label>
            <Input
              id="bot-token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="123456789:ABCdefGHIjklMNO..."
              autoFocus
              data-testid="input-bot-token"
              className="mt-2 font-mono text-sm"
            />
          </div>
          {error && (
            <div className="text-sm text-[#FF5470] bg-[#FF5470]/10 p-2 rounded">
              {error}
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="border-white/15"
              onClick={() => setOpen(false)}
            >
              Bekor qilish
            </Button>
            <Button
              type="submit"
              disabled={addM.isPending}
              className="gradient-cyan text-[#0A0E1A] font-semibold"
              data-testid="btn-submit-bot"
            >
              {addM.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Qo'shish"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
