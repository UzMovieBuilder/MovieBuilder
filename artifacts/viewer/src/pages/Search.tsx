import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search as SearchIcon, X } from "lucide-react";
import {
  useViewerSearch,
  getViewerSearchQueryKey,
  ViewerSearchKind,
  type ViewerSearchKind as ViewerSearchKindT,
} from "@workspace/api-client-react";
import { useBotId } from "@/lib/use-bot-id";
import { MovieCard } from "@/components/MovieCard";
import { SeriesCard } from "@/components/SeriesCard";
import { ShimmerBox } from "@/components/Skeletons";
import { EmptyState, ErrorState } from "@/components/ErrorState";

const FILTERS: { value: ViewerSearchKindT; label: string }[] = [
  { value: ViewerSearchKind.all, label: "Hammasi" },
  { value: ViewerSearchKind.movie, label: "Kino" },
  { value: ViewerSearchKind.series, label: "Serial" },
];

export default function SearchPage() {
  const botId = useBotId();
  const [raw, setRaw] = useState("");
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<ViewerSearchKindT>(ViewerSearchKind.all);

  useEffect(() => {
    const t = setTimeout(() => setQ(raw.trim()), 300);
    return () => clearTimeout(t);
  }, [raw]);

  const params = useMemo(() => ({ q, kind }), [q, kind]);
  const enabled = botId > 0 && q.length >= 2;

  const search = useViewerSearch(botId, params, {
    query: {
      enabled,
      queryKey: getViewerSearchQueryKey(botId, params),
    },
  });

  const results = search.data;
  const total = (results?.movies.length ?? 0) + (results?.series.length ?? 0);

  return (
    <div className="px-4 pt-4">
      <div className="relative mb-3">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          inputMode="search"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="Kino yoki serial nomi"
          className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          data-testid="input-search"
        />
        {raw ? (
          <button
            type="button"
            onClick={() => setRaw("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:bg-secondary"
            data-testid="button-clear-search"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="mb-4 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setKind(f.value)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              kind === f.value
                ? "bg-primary text-primary-foreground shadow-[0_4px_14px_rgba(31,182,224,0.35)]"
                : "border border-border bg-card text-muted-foreground hover:bg-secondary"
            }`}
            data-testid={`chip-filter-${f.value}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {!enabled ? (
        <EmptyState
          title="Kamida 2 ta harf yozing"
          hint="Qidirish uchun nom kiriting"
          icon={SearchIcon}
        />
      ) : search.isLoading ? (
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ShimmerBox key={i} className="aspect-[2/3] rounded-lg" />
          ))}
        </div>
      ) : search.error ? (
        <ErrorState onRetry={() => search.refetch()} />
      ) : total === 0 ? (
        <EmptyState
          title="Topilmadi"
          hint="Boshqa nom bilan urinib ko'ring"
          icon={SearchIcon}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-2 gap-3"
        >
          {results?.movies.map((m, i) => (
            <motion.div
              key={`m-${m.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <MovieCard movie={m} size="lg" />
            </motion.div>
          ))}
          {results?.series.map((s, i) => (
            <motion.div
              key={`s-${s.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (i + (results?.movies.length ?? 0)) * 0.03 }}
            >
              <SeriesCard series={s} size="lg" />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
