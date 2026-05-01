import { motion } from "framer-motion";
import { Crown, Heart, Film, History, Star } from "lucide-react";
import { useLocation } from "wouter";
import {
  useViewerProfile,
  getViewerProfileQueryKey,
  type ViewerWatchHistoryEntry,
} from "@workspace/api-client-react";
import { useBotId } from "@/lib/use-bot-id";
import { ShimmerBox } from "@/components/Skeletons";
import { ErrorState } from "@/components/ErrorState";
import { closeWebApp, hapticImpact } from "@/lib/telegram";
import { useToast } from "@/hooks/use-toast";

export default function ProfilePage() {
  const botId = useBotId();
  const { toast } = useToast();
  const q = useViewerProfile(botId, {
    query: { enabled: botId > 0, queryKey: getViewerProfileQueryKey(botId) },
  });

  if (q.isLoading) {
    return (
      <div className="space-y-4 px-4 pt-4">
        <ShimmerBox className="h-24 rounded-2xl" />
        <ShimmerBox className="h-20 rounded-2xl" />
        <ShimmerBox className="h-32 rounded-2xl" />
      </div>
    );
  }
  if (q.error || !q.data) return <ErrorState onRetry={() => q.refetch()} />;

  const p = q.data;
  const xpPct =
    p.xpToNext > 0
      ? Math.max(2, Math.min(100, Math.round((p.xp / p.xpToNext) * 100)))
      : 100;
  const isLegend = p.level >= 50;

  const fullName = [p.firstName, p.lastName].filter(Boolean).join(" ") || "Tomoshabin";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="space-y-5 px-4 pt-4"
    >
      <div
        className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4"
        data-testid="card-profile-header"
      >
        {p.avatarUrl ? (
          <img
            src={p.avatarUrl}
            alt={fullName}
            className="h-16 w-16 rounded-full object-cover ring-2 ring-primary/40"
            data-testid="img-avatar"
          />
        ) : (
          <div
            className="flex h-16 w-16 items-center justify-center rounded-full text-xl font-bold text-white"
            style={{
              background:
                "linear-gradient(135deg, #1FB6E0 0%, #3DCFEC 100%)",
            }}
          >
            {fullName.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold" data-testid="text-fullname">
            {fullName}
          </h1>
          {p.username ? (
            <p className="truncate text-xs text-muted-foreground" data-testid="text-username">
              @{p.username}
            </p>
          ) : null}
        </div>
      </div>

      <div
        className="rounded-2xl border border-border bg-card p-4"
        data-testid="card-level"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isLegend ? <Crown className="h-5 w-5 text-[#FFD15C]" /> : <Star className="h-5 w-5 text-primary" />}
            <span
              className="text-2xl font-extrabold tracking-tight"
              style={{
                background: isLegend
                  ? "linear-gradient(135deg, #FFD15C, #FFA947)"
                  : "linear-gradient(135deg, #1FB6E0, #3DCFEC)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
              data-testid={`text-level-${p.level}`}
            >
              {p.level}-daraja
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            {p.xp}/{p.xpToNext} ball
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#1C2238]">
          <motion.div
            className="h-full"
            style={{
              background: isLegend
                ? "linear-gradient(90deg, #FFD15C, #FFA947)"
                : "linear-gradient(90deg, #1FB6E0, #3DCFEC)",
              boxShadow: isLegend
                ? "0 0 10px rgba(255,209,92,0.5)"
                : "0 0 10px rgba(31,182,224,0.5)",
            }}
            initial={{ width: 0 }}
            animate={{ width: `${xpPct}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard
          icon={Film}
          label="Tomosha qilingan"
          value={p.totalWatched}
          testId="stat-watched"
        />
        <StatCard
          icon={Heart}
          label="Sevimlilar"
          value={p.totalFavorites}
          testId="stat-favorites"
        />
      </div>

      {p.premium.isActive ? (
        <div
          className="flex items-center justify-between rounded-2xl p-4 text-[#3a2a00]"
          style={{
            background: "linear-gradient(135deg, #FFD15C 0%, #FFA947 100%)",
            boxShadow: "0 0 18px rgba(255,209,92,0.4)",
          }}
          data-testid="card-premium-active"
        >
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5" />
            <div>
              <p className="text-sm font-bold">Premium faol</p>
              {typeof p.premium.daysLeft === "number" ? (
                <p className="text-xs opacity-80">{p.premium.daysLeft} kun qoldi</p>
              ) : null}
            </div>
          </div>
        </div>
      ) : p.premiumStoreEnabled ? (
        <button
          type="button"
          onClick={() => {
            hapticImpact("medium");
            toast({
              title: "Botda /premium buyrug'ini bosing",
              description: "Premium olish uchun botga qayting.",
            });
            setTimeout(() => closeWebApp(), 1500);
          }}
          className="flex w-full items-center justify-between rounded-2xl border border-border bg-card p-4 text-left active:scale-[0.99]"
          data-testid="card-premium-cta"
        >
          <div>
            <p className="text-sm font-semibold">Premium emas</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Cheksiz sevimli va premium kontent
            </p>
          </div>
          <span
            className="rounded-full px-3 py-1.5 text-xs font-bold text-primary-foreground"
            style={{
              background: "linear-gradient(135deg, #1FB6E0 0%, #3DCFEC 100%)",
              boxShadow: "0 4px 14px rgba(31,182,224,0.45)",
            }}
          >
            Premium oling
          </span>
        </button>
      ) : (
        <div
          className="rounded-2xl border border-dashed border-border/70 bg-card/50 p-4"
          data-testid="card-premium-disabled"
        >
          <p className="text-sm font-semibold text-muted-foreground">
            Premium hozircha sotilmaydi
          </p>
          <p className="mt-1 text-xs text-muted-foreground/80">
            Bot egasi yetarlicha kontent yuklaganidan keyin yoqiladi.
          </p>
        </div>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold tracking-tight text-muted-foreground">
          So'nggi tomoshalar
        </h2>
        {p.recentHistory.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border/70 px-6 py-8 text-center">
            <History className="h-6 w-6 text-muted-foreground/60" />
            <p className="text-xs text-muted-foreground">Hozircha tarix yo'q</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {p.recentHistory.map((h) => (
              <HistoryRow key={h.id} entry={h} botId={botId} />
            ))}
          </ul>
        )}
      </section>
    </motion.div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  testId,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  testId: string;
}) {
  return (
    <div
      className="rounded-2xl border border-border bg-card p-3"
      data-testid={testId}
    >
      <Icon className="mb-1.5 h-4 w-4 text-primary" />
      <p className="text-2xl font-bold tracking-tight">{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

function HistoryRow({
  entry,
  botId,
}: {
  entry: ViewerWatchHistoryEntry;
  botId: number;
}) {
  const [, navigate] = useLocation();
  const pct =
    entry.durationSeconds && entry.durationSeconds > 0
      ? Math.min(100, (entry.positionSeconds / entry.durationSeconds) * 100)
      : entry.completed
      ? 100
      : 0;

  const target =
    entry.itemType === "movie"
      ? `/${botId}/movie/${entry.itemId}`
      : `/${botId}`;

  return (
    <li>
      <button
        type="button"
        onClick={() => navigate(target)}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-2 text-left active:scale-[0.99]"
        data-testid={`row-history-${entry.id}`}
      >
        <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-[#1C2238]">
          {entry.posterUrl ? (
            <img
              src={entry.posterUrl}
              alt={entry.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Film className="h-4 w-4 text-muted-foreground/50" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{entry.title}</p>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#1C2238]">
            <div
              className="h-full bg-primary"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        {entry.completed ? (
          <span className="rounded-full bg-[#22D67D]/15 px-2 py-0.5 text-[10px] font-semibold text-[#22D67D]">
            Tugagan
          </span>
        ) : null}
      </button>
    </li>
  );
}
