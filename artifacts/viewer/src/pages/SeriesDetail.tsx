import { useCallback, useState } from "react";
import { useLocation, useParams } from "wouter";
import { motion } from "framer-motion";
import { ChevronLeft, Lock, Tv, Star, Play } from "lucide-react";
import {
  useViewerSeriesDetail,
  getViewerSeriesDetailQueryKey,
} from "@workspace/api-client-react";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useBotId } from "@/lib/use-bot-id";
import { hapticImpact, useBackButton } from "@/lib/telegram";
import { HeartButton } from "@/components/HeartButton";
import { ShimmerBox } from "@/components/Skeletons";
import { ErrorState, EmptyState } from "@/components/ErrorState";

export default function SeriesDetailPage() {
  const botId = useBotId();
  const params = useParams<{ seriesId?: string }>();
  const seriesId = Number(params.seriesId);
  const [, navigate] = useLocation();
  const [comingSoonOpen, setComingSoonOpen] = useState(false);

  const goBack = useCallback(() => {
    if (window.history.length > 1) window.history.back();
    else navigate(`/${botId}`);
  }, [botId, navigate]);
  useBackButton(true, goBack);

  const q = useViewerSeriesDetail(botId, seriesId, {
    query: {
      enabled: botId > 0 && Number.isFinite(seriesId) && seriesId > 0,
      queryKey: getViewerSeriesDetailQueryKey(botId, seriesId),
    },
  });

  if (q.isLoading) {
    return (
      <div className="space-y-4 px-4 pt-4">
        <ShimmerBox className="aspect-[16/10] w-full rounded-2xl" />
        <ShimmerBox className="h-12 rounded-xl" />
        <ShimmerBox className="h-40 rounded-xl" />
      </div>
    );
  }
  if (q.error || !q.data) return <ErrorState onRetry={() => q.refetch()} />;

  const { series, isFavorite, isLocked, seasons } = q.data;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      <div className="relative">
        <div className="relative h-56 w-full overflow-hidden">
          {series.posterUrl ? (
            <img
              src={series.posterUrl}
              alt=""
              aria-hidden
              className="h-full w-full scale-110 object-cover blur-xl opacity-50"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#1C2238] to-[#A855F7]/30" />
          )}
          <div
            className="absolute inset-0"
            style={{
              background: "linear-gradient(180deg, rgba(10,14,26,0.4) 0%, #0A0E1A 95%)",
            }}
          />
          <button
            type="button"
            onClick={goBack}
            className="absolute left-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur"
            data-testid="button-back"
            aria-label="Orqaga"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="absolute right-3 top-3">
            <HeartButton
              botId={botId}
              itemType="series"
              itemId={series.id}
              isFavorite={isFavorite}
            />
          </div>
        </div>

        <div className="-mt-20 flex gap-4 px-4">
          <div className="h-44 w-28 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#131829] shadow-2xl">
            {series.posterUrl ? (
              <img src={series.posterUrl} alt={series.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Tv className="h-7 w-7 text-muted-foreground/60" />
              </div>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-end pb-1">
            <h1 className="text-xl font-bold leading-tight" data-testid="text-series-title">
              {series.title}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
              {series.year ? <Pill>{series.year}</Pill> : null}
              {series.rating ? (
                <Pill>
                  <Star className="mr-0.5 inline h-2.5 w-2.5 fill-[#FFD15C] text-[#FFD15C]" />
                  {series.rating}
                </Pill>
              ) : null}
              {series.isCompleted ? <Pill>Tugagan</Pill> : null}
            </div>
            {series.genres && series.genres.length > 0 ? (
              <p className="mt-1.5 line-clamp-1 text-xs text-muted-foreground">
                {series.genres.join(" · ")}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-5 flex gap-2 px-4">
        <HeartButton
          botId={botId}
          itemType="series"
          itemId={series.id}
          isFavorite={isFavorite}
          variant="button"
        />
      </div>

      {series.description ? (
        <p className="px-4 pt-5 text-sm leading-relaxed text-foreground/90" data-testid="text-series-description">
          {series.description}
        </p>
      ) : null}

      <div className="px-4 pt-6">
        <h2 className="mb-3 text-sm font-semibold tracking-tight text-muted-foreground">
          Fasllar
        </h2>
        {seasons.length === 0 ? (
          <EmptyState title="Hozircha fasl yo'q" />
        ) : (
          <Accordion type="single" collapsible defaultValue={`s-${seasons[0].season.id}`}>
            {seasons.map(({ season, episodes }) => (
              <AccordionItem
                key={season.id}
                value={`s-${season.id}`}
                className="border-border"
              >
                <AccordionTrigger className="text-left" data-testid={`accordion-season-${season.seasonNumber}`}>
                  <span className="flex flex-1 items-center justify-between pr-2">
                    <span className="text-sm font-semibold">
                      {season.seasonNumber}-fasl
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {episodes.length} qism
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-1.5">
                    {episodes.map((ep) => (
                      <li key={ep.id}>
                        <button
                          type="button"
                          onClick={() => {
                            hapticImpact("light");
                            setComingSoonOpen(true);
                          }}
                          className="flex w-full items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-left active:scale-[0.99]"
                          data-testid={`row-episode-${ep.id}`}
                        >
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-bold text-muted-foreground">
                            {ep.episodeNumber}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm">
                            {ep.title || `Qism ${ep.episodeNumber}`}
                          </span>
                          {ep.durationMin ? (
                            <span className="text-[11px] text-muted-foreground">
                              {ep.durationMin} min
                            </span>
                          ) : null}
                          {isLocked ? (
                            <Lock className="h-3.5 w-3.5 text-[#FFD15C]" />
                          ) : (
                            <Play className="h-3.5 w-3.5 text-primary" />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>

      <Dialog open={comingSoonOpen} onOpenChange={setComingSoonOpen}>
        <DialogContent className="max-w-sm" data-testid="modal-coming-soon">
          <DialogHeader>
            <DialogTitle>Yaqinda qo'shiladi</DialogTitle>
            <DialogDescription>
              Video chiqishi tez orada tayyor bo'ladi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setComingSoonOpen(false)} data-testid="button-modal-close">
              Yopish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 backdrop-blur">
      {children}
    </span>
  );
}
