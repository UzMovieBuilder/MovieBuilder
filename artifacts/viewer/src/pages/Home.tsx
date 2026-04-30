import {
  useViewerHome,
  useViewerBrand,
  getViewerHomeQueryKey,
  getViewerBrandQueryKey,
  type ViewerMovieCard as ViewerMovieCardT,
  type ViewerSeriesCard as ViewerSeriesCardT,
} from "@workspace/api-client-react";
import { Crown, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useBotId } from "@/lib/use-bot-id";
import { MovieCard } from "@/components/MovieCard";
import { SeriesCard } from "@/components/SeriesCard";
import { PremiumBanner } from "@/components/PremiumBanner";
import { CarouselSkeleton } from "@/components/Skeletons";
import { ErrorState, EmptyState } from "@/components/ErrorState";

export default function HomePage() {
  const botId = useBotId();
  const { data: brand } = useViewerBrand(botId, {
    query: { enabled: botId > 0, queryKey: getViewerBrandQueryKey(botId) },
  });
  const homeQ = useViewerHome(botId, {
    query: { enabled: botId > 0, queryKey: getViewerHomeQueryKey(botId) },
  });

  if (homeQ.isLoading) {
    return (
      <div className="space-y-6 pt-3">
        <div className="px-4">
          <div className="h-20 w-full animate-pulse rounded-2xl bg-[#1C2238]" />
        </div>
        <CarouselSkeleton title="Tavsiya etilgan" />
        <CarouselSkeleton title="Eng ko'p tomosha qilingan" />
        <CarouselSkeleton title="Yangi qo'shilgan" />
      </div>
    );
  }

  if (homeQ.error || !homeQ.data) {
    return <ErrorState onRetry={() => homeQ.refetch()} />;
  }

  const { premium, bannerEnabled, recommended, top, new: newMovies, latestSeries } = homeQ.data;

  const allEmpty =
    recommended.length === 0 &&
    top.length === 0 &&
    newMovies.length === 0 &&
    latestSeries.length === 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 pt-3"
    >
      <div className="px-4">
        {premium.isActive ? (
          <div
            className="flex items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#3a2a00]"
            style={{
              background: "linear-gradient(135deg, #FFD15C 0%, #FFA947 100%)",
              boxShadow: "0 0 16px rgba(255,209,92,0.4)",
            }}
            data-testid="text-premium-status"
          >
            <Crown className="h-3.5 w-3.5" />
            Premium faol
            {typeof premium.daysLeft === "number" ? (
              <span>· {premium.daysLeft} kun qoldi</span>
            ) : null}
          </div>
        ) : bannerEnabled ? (
          <PremiumBanner priceUzs={brand?.premiumPriceUzs} />
        ) : null}
      </div>

      {allEmpty ? (
        <EmptyState
          title="Hozircha kontent yo'q"
          hint="Bot egasi tez orada qo'shadi"
          icon={Sparkles}
        />
      ) : (
        <>
          <Carousel title="Tavsiya etilgan" movies={recommended} />
          <Carousel title="Eng ko'p tomosha qilingan" movies={top} />
          <Carousel title="Yangi qo'shilgan" movies={newMovies} />
          {latestSeries.length > 0 ? (
            <SeriesCarousel title="Yangi seriallar" series={latestSeries} />
          ) : null}
        </>
      )}
    </motion.div>
  );
}

function Carousel({ title, movies }: { title: string; movies: ViewerMovieCardT[] }) {
  if (movies.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="px-4 text-base font-semibold tracking-tight" data-testid={`text-section-${title}`}>
        {title}
      </h2>
      <div
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {movies.map((m) => (
          <div key={m.id} className="snap-start">
            <MovieCard movie={m} />
          </div>
        ))}
      </div>
    </section>
  );
}

function SeriesCarousel({ title, series }: { title: string; series: ViewerSeriesCardT[] }) {
  return (
    <section className="space-y-2">
      <h2 className="px-4 text-base font-semibold tracking-tight">{title}</h2>
      <div
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {series.map((s) => (
          <div key={s.id} className="snap-start">
            <SeriesCard series={s} />
          </div>
        ))}
      </div>
    </section>
  );
}
