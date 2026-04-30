import { motion } from "framer-motion";
import { Tv } from "lucide-react";
import {
  useViewerSeriesList,
  getViewerSeriesListQueryKey,
} from "@workspace/api-client-react";
import { useBotId } from "@/lib/use-bot-id";
import { SeriesCard } from "@/components/SeriesCard";
import { ShimmerBox } from "@/components/Skeletons";
import { ErrorState, EmptyState } from "@/components/ErrorState";

export default function SerialListPage() {
  const botId = useBotId();
  const q = useViewerSeriesList(botId, {
    query: { enabled: botId > 0, queryKey: getViewerSeriesListQueryKey(botId) },
  });

  if (q.isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 px-4 pt-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <ShimmerBox key={i} className="aspect-[2/3] w-full rounded-lg" />
        ))}
      </div>
    );
  }
  if (q.error || !q.data) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.data.length === 0)
    return <EmptyState title="Hozircha serial yo'q" icon={Tv} />;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="px-4 pt-4"
    >
      <h1 className="mb-3 text-lg font-semibold tracking-tight">Seriallar</h1>
      <div className="grid grid-cols-2 gap-3">
        {q.data.map((s, i) => (
          <motion.div
            key={s.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="w-full"
          >
            <SeriesCard series={s} size="lg" />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
