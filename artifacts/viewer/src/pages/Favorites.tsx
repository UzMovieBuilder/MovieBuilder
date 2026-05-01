import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Heart, X, Crown } from "lucide-react";
import {
  useViewerListFavorites,
  useViewerRemoveFavorite,
  getViewerListFavoritesQueryKey,
  getViewerHomeQueryKey,
  getViewerMovieDetailQueryKey,
  getViewerSeriesDetailQueryKey,
  type FavoriteItemType,
} from "@workspace/api-client-react";
import { useBotId } from "@/lib/use-bot-id";
import { MovieCard } from "@/components/MovieCard";
import { SeriesCard } from "@/components/SeriesCard";
import { ShimmerBox } from "@/components/Skeletons";
import { ErrorState, EmptyState } from "@/components/ErrorState";
import { hapticImpact } from "@/lib/telegram";

export default function FavoritesPage() {
  const botId = useBotId();
  const qc = useQueryClient();
  const q = useViewerListFavorites(botId, {
    query: {
      enabled: botId > 0,
      queryKey: getViewerListFavoritesQueryKey(botId),
    },
  });
  const removeMut = useViewerRemoveFavorite({
    mutation: {
      onSuccess: (_data, variables) => {
        hapticImpact("light");
        qc.invalidateQueries({ queryKey: getViewerListFavoritesQueryKey(botId) });
        qc.invalidateQueries({ queryKey: getViewerHomeQueryKey(botId) });
        if (variables.itemType === "movie") {
          qc.invalidateQueries({
            queryKey: getViewerMovieDetailQueryKey(botId, variables.itemId),
          });
        } else if (variables.itemType === "series") {
          qc.invalidateQueries({
            queryKey: getViewerSeriesDetailQueryKey(botId, variables.itemId),
          });
        }
      },
    },
  });

  const handleRemove = (itemType: FavoriteItemType, itemId: number) => {
    removeMut.mutate({ botId, itemType, itemId });
  };

  if (q.isLoading) {
    return (
      <div className="px-4 pt-4">
        <ShimmerBox className="mb-4 h-12 rounded-xl" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <ShimmerBox key={i} className="aspect-[2/3] rounded-lg" />
          ))}
        </div>
      </div>
    );
  }
  if (q.error || !q.data) return <ErrorState onRetry={() => q.refetch()} />;

  const { isPremium, dailyLimit, usedToday, premiumStoreEnabled, movies, series } = q.data;
  const limit = dailyLimit ?? 10;
  const atLimit = !isPremium && usedToday >= limit;
  const isEmpty = movies.length === 0 && series.length === 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="px-4 pt-4"
    >
      <h1 className="mb-3 text-lg font-semibold tracking-tight">Sevimlilar</h1>

      <div className="mb-5">
        {isPremium ? (
          <div
            className="flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#3a2a00]"
            style={{
              background: "linear-gradient(135deg, #FFD15C 0%, #FFA947 100%)",
              boxShadow: "0 0 14px rgba(255,209,92,0.35)",
            }}
            data-testid="badge-favorites-premium"
          >
            <Crown className="h-3.5 w-3.5" />
            Premium — cheksiz
          </div>
        ) : (
          <div className="space-y-1.5" data-testid="meter-favorites">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Bugungi sevimlilar</span>
              <span className="font-semibold text-foreground" data-testid="text-favorites-count">
                {usedToday}/{limit}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C2238]">
              <div
                className="h-full transition-all"
                style={{
                  width: `${Math.min(100, (usedToday / limit) * 100)}%`,
                  background: atLimit
                    ? "linear-gradient(90deg, #FFB547, #FF5470)"
                    : "linear-gradient(90deg, #1FB6E0, #3DCFEC)",
                  boxShadow: atLimit
                    ? "0 0 10px rgba(255,84,112,0.5)"
                    : "0 0 10px rgba(31,182,224,0.5)",
                }}
                data-testid="bar-progress-favorites"
              />
            </div>
            {atLimit ? (
              <p className="text-[11px] text-[#FFB547]">
                {premiumStoreEnabled
                  ? "Cheklov to'lib bo'ldi. Premium bilan cheksiz."
                  : "Cheklov to'lib bo'ldi. Ertaga qaytib keling."}
              </p>
            ) : null}
          </div>
        )}
      </div>

      {isEmpty ? (
        <EmptyState
          title="Hozircha sevimli yo'q"
          hint="Yurakni bosib shu yerda saqlang"
          icon={Heart}
        />
      ) : (
        <div className="space-y-6">
          {movies.length > 0 ? (
            <section>
              <h2 className="mb-3 text-sm font-semibold tracking-tight text-muted-foreground">
                Kinolar
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {movies.map((m) => (
                  <FavWrap key={m.id} onRemove={() => handleRemove("movie", m.id)} testId={`button-remove-fav-movie-${m.id}`}>
                    <MovieCard movie={m} size="lg" />
                  </FavWrap>
                ))}
              </div>
            </section>
          ) : null}
          {series.length > 0 ? (
            <section>
              <h2 className="mb-3 text-sm font-semibold tracking-tight text-muted-foreground">
                Seriallar
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {series.map((s) => (
                  <FavWrap key={s.id} onRemove={() => handleRemove("series", s.id)} testId={`button-remove-fav-series-${s.id}`}>
                    <SeriesCard series={s} size="lg" />
                  </FavWrap>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </motion.div>
  );
}

function FavWrap({
  children,
  onRemove,
  testId,
}: {
  children: React.ReactNode;
  onRemove: () => void;
  testId: string;
}) {
  return (
    <div className="relative">
      {children}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="absolute right-1.5 top-1.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur transition-transform active:scale-90"
        data-testid={testId}
        aria-label="Olib tashlash"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
