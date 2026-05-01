import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useParams } from "wouter";
import { motion } from "framer-motion";
import { ChevronLeft, Lock, Tv, Star, Play, Loader2 } from "lucide-react";
import {
  useViewerSeriesDetail,
  useViewerPlay,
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
import {
  hapticImpact,
  hapticNotify,
  useBackButton,
  closeWebApp,
} from "@/lib/telegram";
import { useToast } from "@/hooks/use-toast";
import { HeartButton } from "@/components/HeartButton";
import { ShimmerBox } from "@/components/Skeletons";
import { ErrorState, EmptyState } from "@/components/ErrorState";

export default function SeriesDetailPage() {
  const botId = useBotId();
  const params = useParams<{ seriesId?: string }>();
  const seriesId = Number(params.seriesId);
  const [, navigate] = useLocation();
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [sendingEpisodeId, setSendingEpisodeId] = useState<number | null>(null);
  const { toast } = useToast();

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

  const playMutation = useViewerPlay();

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    },
    [],
  );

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

  const { series, isFavorite, isLocked, premiumStoreEnabled, seasons } = q.data;

  const onEpisodeTap = (episodeId: number) => {
    if (sendingEpisodeId !== null) return;
    hapticImpact("medium");
    if (isLocked) {
      setPremiumOpen(true);
      return;
    }
    setSendingEpisodeId(episodeId);
    playMutation.mutate(
      {
        botId,
        data: { itemType: "episode", itemId: episodeId, mode: "stream" },
      },
      {
        onSuccess: (resp) => {
          setSendingEpisodeId(null);
          if (resp.status === "sent") {
            hapticNotify("success");
            toast({
              title: "Botga yuborildi",
              description: "Qism botda ochildi.",
            });
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
            closeTimerRef.current = setTimeout(() => closeWebApp(), 600);
          } else if (resp.status === "premium_required") {
            setPremiumOpen(true);
          } else if (resp.status === "no_video") {
            hapticNotify("warning");
            toast({
              title: "Video tayyor emas",
              description: "Egasi hali bu qismni yuklamagan.",
              variant: "destructive",
            });
          } else {
            hapticNotify("error");
            toast({
              title: "Xatolik",
              description: "Yuborib bo'lmadi.",
              variant: "destructive",
            });
          }
        },
        onError: (err) => {
          setSendingEpisodeId(null);
          hapticNotify("error");
          const status = (err as { status?: number })?.status;
          if (status === 429) {
            toast({
              title: "Juda tez bosildi",
              description: "Bir ozdan keyin urinib ko'ring.",
            });
          } else {
            toast({
              title: "Xatolik",
              description: "Yuborib bo'lmadi.",
              variant: "destructive",
            });
          }
        },
      },
    );
  };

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
                    {episodes.map((ep) => {
                      const isThisSending = sendingEpisodeId === ep.id;
                      const anySending = sendingEpisodeId !== null;
                      return (
                        <li key={ep.id}>
                          <button
                            type="button"
                            onClick={() => onEpisodeTap(ep.id)}
                            disabled={anySending}
                            className="flex w-full items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-left active:scale-[0.99] disabled:opacity-70"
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
                            {isThisSending ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            ) : isLocked ? (
                              <Lock className="h-3.5 w-3.5 text-[#FFD15C]" />
                            ) : (
                              <Play className="h-3.5 w-3.5 text-primary" />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>

      <Dialog open={premiumOpen} onOpenChange={setPremiumOpen}>
        <DialogContent className="max-w-sm" data-testid="modal-premium-required">
          <DialogHeader>
            <DialogTitle>
              {premiumStoreEnabled ? "Premium kerak" : "Premium hozircha sotilmaydi"}
            </DialogTitle>
            <DialogDescription>
              {premiumStoreEnabled
                ? "Bu serial premium uchun. Botda /premium buyrug'ini bosing."
                : "Bot egasi yetarlicha kontent yuklamagan. Keyinroq qaytib keling."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setPremiumOpen(false)} data-testid="button-modal-close">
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
