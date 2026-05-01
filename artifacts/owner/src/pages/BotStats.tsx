import { useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { Topbar } from "@/components/Topbar";
import { Footer } from "@/components/Footer";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import {
  useGetBot,
  useOwnerStudioBotStats,
  getGetBotQueryKey,
  getOwnerStudioBotStatsQueryKey,
} from "@workspace/api-client-react";
import type { OwnerBotStats } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { fmtUzs, tariffLabel } from "@/lib/tariffs";
import { ArrowLeft, Lock, Loader2 } from "lucide-react";

const RANGES = [
  { id: "today", label: "Bugun" },
  { id: "week", label: "Hafta" },
  { id: "month", label: "Oy" },
  { id: "quarter", label: "3 oy" },
  { id: "all", label: "Jami" },
] as const;
type Range = (typeof RANGES)[number]["id"];

const COLORS = ["#1FB6E0", "#FFD15C", "#A855F7", "#22D67D", "#FFB547", "#FF5470"];

export default function BotStats() {
  const [, params] = useRoute("/bot/:id/stats");
  const [, setLoc] = useLocation();
  const { owner } = useAuth();
  const botId = Number(params?.id);
  const [range, setRange] = useState<Range>("month");

  const botQ = useGetBot(botId, {
    query: { queryKey: getGetBotQueryKey(botId), enabled: !!owner && !!botId },
  });
  const statsQ = useOwnerStudioBotStats(
    botId,
    { range },
    {
      query: {
        queryKey: getOwnerStudioBotStatsQueryKey(botId, { range }),
        enabled: !!owner && !!botId,
      },
    },
  );

  if (!owner) {
    setLoc("/login");
    return null;
  }
  if (!Number.isFinite(botId)) {
    setLoc("/dashboard");
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <Link
            href={`/bot/${botId}`}
            className="inline-flex items-center gap-1 text-sm text-[#9BA3B7] hover:text-[#1FB6E0] mb-4"
          >
            <ArrowLeft className="w-4 h-4" /> Bot panelga qaytish
          </Link>

          <div className="flex items-end justify-between flex-wrap gap-4 mb-6">
            <div>
              <div className="text-xs text-[#5A6378] uppercase tracking-wider">
                Statistika
              </div>
              <h1 className="text-2xl font-bold mt-1">
                {botQ.data?.botName ?? "..."}
              </h1>
            </div>
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRange(r.id)}
                  data-testid={`range-${r.id}`}
                  className={[
                    "px-3 py-1.5 text-sm rounded-md transition",
                    range === r.id
                      ? "bg-[#1FB6E0] text-[#0A0E1A] font-semibold"
                      : "text-[#9BA3B7] hover:text-white",
                  ].join(" ")}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {statsQ.isLoading ? (
            <div className="flex items-center gap-2 text-[#9BA3B7]">
              <Loader2 className="w-4 h-4 animate-spin" /> Yuklanmoqda...
            </div>
          ) : statsQ.data ? (
            <StatsView stats={statsQ.data} range={range} />
          ) : (
            <div className="text-[#FF5470]">Statistika yuklanmadi.</div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function StatsView({ stats, range }: { stats: OwnerBotStats; range: Range }) {
  const k = stats.kpi;
  const showCharts = stats.tier === "PLUS" || stats.tier === "BUSINESS";
  const showAdvanced = stats.tier === "BUSINESS";

  const viewerByRange: Record<Range, number> = {
    today: k.viewersToday,
    week: k.viewersWeek,
    month: k.viewersMonth,
    quarter: k.viewersQuarter,
    all: k.viewersAll,
  };
  const revByRange: Record<Range, number> = {
    today: k.revenueToday,
    week: k.revenueWeek,
    month: k.revenueMonth,
    quarter: k.revenueQuarter,
    all: k.revenueAll,
  };

  return (
    <div className="space-y-6">
      <div className="text-xs text-[#9BA3B7]">
        Tarif:{" "}
        <span className="px-2 py-0.5 rounded bg-[#1FB6E0]/15 text-[#1FB6E0] font-semibold">
          {tariffLabel(stats.tier)}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi
          label="Tomoshabinlar"
          value={viewerByRange[range].toLocaleString()}
          accent="#1FB6E0"
        />
        <Kpi
          label="Daromad (UZS)"
          value={fmtUzs(revByRange[range])}
          accent="#FFD15C"
        />
        <Kpi
          label="Jami tomoshabinlar"
          value={k.viewersAll.toLocaleString()}
          accent="#22D67D"
        />
        <Kpi
          label="Jami daromad"
          value={fmtUzs(k.revenueAll)}
          accent="#A855F7"
        />
      </div>

      {showCharts ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ChartCard title="Tomoshabinlar dinamikasi">
            {stats.timeline && stats.timeline.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={stats.timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A3149" />
                  <XAxis dataKey="date" stroke="#5A6378" fontSize={11} />
                  <YAxis stroke="#5A6378" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: "#131829",
                      border: "1px solid #2A3149",
                      borderRadius: 8,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="viewers"
                    stroke="#1FB6E0"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </ChartCard>
          <ChartCard title="Daromad dinamikasi (UZS)">
            {stats.timeline && stats.timeline.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={stats.timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A3149" />
                  <XAxis dataKey="date" stroke="#5A6378" fontSize={11} />
                  <YAxis stroke="#5A6378" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: "#131829",
                      border: "1px solid #2A3149",
                      borderRadius: 8,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#FFD15C"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </ChartCard>
        </div>
      ) : (
        <UpgradeBanner
          title="Daromad va tomoshabin grafiklari"
          desc="PLUS yoki BUSINESS tarifda mavjud."
        />
      )}

      {showAdvanced ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <ChartCard title="Janrlar bo'yicha taqsimot">
            {stats.genres && stats.genres.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={stats.genres}
                    dataKey="value"
                    nameKey="label"
                    outerRadius={80}
                    label
                  >
                    {stats.genres.map((_, i) => (
                      <Cell
                        key={i}
                        fill={COLORS[i % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </ChartCard>
          <ChartCard title="Premium konversiya">
            <div className="h-[240px] flex flex-col items-center justify-center">
              <div className="text-5xl font-bold text-[#A855F7]">
                {(stats.premiumConversionPct ?? 0).toFixed(1)}%
              </div>
              <div className="text-sm text-[#9BA3B7] mt-2">
                Tomoshabinlardan premium obunaga
              </div>
            </div>
          </ChartCard>
          <ChartCard title="Faol soatlar">
            {stats.peakHours && stats.peakHours.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={stats.peakHours}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A3149" />
                  <XAxis dataKey="label" stroke="#5A6378" fontSize={11} />
                  <YAxis stroke="#5A6378" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: "#131829",
                      border: "1px solid #2A3149",
                      borderRadius: 8,
                    }}
                  />
                  <Bar dataKey="value" fill="#22D67D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </ChartCard>
        </div>
      ) : showCharts ? (
        <UpgradeBanner
          title="Janrlar, premium konversiya, faol soatlar"
          desc="BUSINESS tarifda mavjud."
        />
      ) : null}
    </div>
  );
}

function Kpi({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="text-xs text-[#9BA3B7] mb-1">{label}</div>
      <div className="text-2xl font-bold" style={{ color: accent }}>
        {value}
      </div>
    </div>
  );
}

function ChartCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="font-semibold mb-3">{title}</div>
      {children}
    </div>
  );
}

function ChartEmpty() {
  return (
    <div className="h-[240px] grid place-items-center text-sm text-[#5A6378]">
      Hali ma'lumot yo'q
    </div>
  );
}

function UpgradeBanner({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-[#FFD15C]/30 bg-gradient-to-br from-[#FFD15C]/10 to-transparent p-6 flex items-center gap-4">
      <div className="w-12 h-12 rounded-xl bg-[#FFD15C]/15 flex items-center justify-center shrink-0">
        <Lock className="w-5 h-5 text-[#FFD15C]" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold">{title}</div>
        <div className="text-sm text-[#9BA3B7]">{desc}</div>
      </div>
      <Link href="/tariff">
        <Button className="gradient-gold text-[#0A0E1A] font-semibold">
          Yangilash
        </Button>
      </Link>
    </div>
  );
}
