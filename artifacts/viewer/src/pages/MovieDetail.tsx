import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useParams } from "wouter";
import { motion } from "framer-motion";
import {
  Play,
  Film,
  ChevronLeft,
  Star,
  Clapperboard,
  Share2,
  Lock,
  Download,
  Loader2,
} from "lucide-react";
import {
  useViewerMovieDetail,
  useViewerPlay,
  getViewerMovieDetailQueryKey,
} from "@workspace/api-client-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  openLink,
  switchInlineQuery,
  useBackButton,
  closeWebApp,
} from "@/lib/telegram";
import { useToast } from "@/hooks/use-toast";
import { HeartButton } from "@/components/HeartButton";
import { MovieCard } from "@/components/MovieCard";
import { ShimmerBox } from "@/components/Skeletons";
import { ErrorState, EmptyState } from "@/components/ErrorState";

export default function MovieDetailPage() {
  const botId = useBotId();
  const params = useParams<{ movieId?: string }>();
  const movieId = Number(params.movieId);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [premiumOpen, setPremiumOpen] = useState(false);

  const goBack = useCallback(() => {
    if (window.history.length > 1) window.history.back();
    else navigate(`/${botId}`);
  }, [botId, navigate]);
  useBackButton(true, goBack);

  const q = useViewerMovieDetail(botId, movieId, {
    query: {
      enabled: botId > 0 && Number.isFinite(movieId) && movieId > 0,
      queryKey: getViewerMovieDetailQueryKey(botId, movieId),
    },
  });

  const playMutation = useViewerPlay();
  const isSending = playMutation.isPending;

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

  const { movie, isFavorite, isLocked, premiumStoreEnabled, watchPositionSec, recommended, reviews, averageRating, reviewsCount } = q.data;

  const watchLabel = isLocked
    ? "Premium kerak"
    : (watchPositionSec ?? 0) > 60
    ? "Davom etish"
    : "Tomosha";

  const sendPlay = (mode: "stream" | "download") => {
    if (isSending) return;
    hapticImpact("medium");
    if (isLocked) {
      setPremiumOpen(true);
      return;
    }
    playMutation.mutate(
      { botId, data: { itemType: "movie", itemId: movie.id, mode } },
      {
        onSuccess: (resp) => {
          if (resp.status === "sent") {
            hapticNotify("success");
            toast({
              title: "Botga yuborildi",
              description:
                mode === "download"
                  ? `Video botda. ${Math.round((resp.autoDeleteSec ?? 120) / 60)} daqiqada o'chiriladi.`
                  : "Video botda ochildi.",
            });
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
            closeTimerRef.current = setTimeout(() => closeWebApp(), 600);
          } else if (resp.status === "premium_required") {
            setPremiumOpen(true);
          } else if (resp.status === "no_video") {
            hapticNotify("warning");
            toast({
              title: "Video tayyor emas",
              description: "Egasi hali video yuklamagan.",
              variant: "destructive",
            });
          } else {
            hapticNotify("error");
            toast({
              title: "Xatolik",
              description: "Yuborib bo'lmadi. Qayta urinib ko'ring.",
              variant: "destructive",
            });
          }
        },
        onError: (err) => {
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
              description: "Yuborib bo'lmadi. Qayta urinib ko'ring.",
              variant: "destructive",
            });
          }
        },
      },
    );
  };

  const onWatch = () => sendPlay("stream");
  const onDownload = () => sendPlay("download");

  const onShare = () => {
    hapticImpact("light");
    try {
      switchInlineQuery(`${movie.title}`);
    } catch {
      /* fallback */
    }
    toast({ title: "Ulashish ochildi" });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      <div className="relative">
        <div className="relative h-56 w-full overflow-hidden">
          {movie.posterUrl ? (
            <img
              src={movie.posterUrl}
              alt=""
              aria-hidden
              className="h-full w-full scale-110 object-cover blur-xl opacity-50"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#1C2238] to-[#0E8FB8]/30" />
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
              itemType="movie"
              itemId={movie.id}
              isFavorite={isFavorite}
            />
          </div>
        </div>

        <div className="-mt-20 flex gap-4 px-4">
          <div className="h-44 w-28 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#131829] shadow-2xl">
            {movie.posterUrl ? (
              <img src={movie.posterUrl} alt={movie.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Film className="h-7 w-7 text-muted-foreground/60" />
              </div>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-end pb-1">
            <h1
              className="text-xl font-bold leading-tight"
              data-testid="text-movie-title"
            >
              {movie.title}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
              {movie.year ? <Pill>{movie.year}</Pill> : null}
              {movie.durationMin ? <Pill>{movie.durationMin} min</Pill> : null}
              {movie.videoQuality ? <Pill>{movie.videoQuality}</Pill> : null}
              {movie.rating ? (
                <Pill>
                  <Star className="mr-0.5 inline h-2.5 w-2.5 fill-[#FFD15C] text-[#FFD15C]" />
                  {movie.rating}
                </Pill>
              ) : null}
            </div>
            {movie.genres && movie.genres.length > 0 ? (
              <p className="mt-1.5 line-clamp-1 text-xs text-muted-foreground">
                {movie.genres.join(" · ")}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 px-4">
        <button
          type="button"
          onClick={onWatch}
          disabled={isSending}
          className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold text-white disabled:opacity-70"
          style={{
            background: isLocked
              ? "linear-gradient(135deg, #FFD15C 0%, #FFA947 100%)"
              : "linear-gradient(135deg, #1FB6E0 0%, #3DCFEC 100%)",
            boxShadow: isLocked
              ? "0 8px 24px rgba(255,167,71,0.4)"
              : "0 8px 24px rgba(31,182,224,0.4)",
            color: isLocked ? "#3a2a00" : "#fff",
          }}
          data-testid="button-watch"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isLocked ? (
            <Lock className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4 fill-current" />
          )}
          {isSending ? "Yuborilmoqda..." : watchLabel}
        </button>

        {!isLocked && (
          <button
            type="button"
            onClick={onDownload}
            disabled={isSending}
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium hover:bg-secondary disabled:opacity-70"
            data-testid="button-download"
          >
            <Download className="h-4 w-4" />
            Yuklab olish
          </button>
        )}

        <HeartButton
          botId={botId}
          itemType="movie"
          itemId={movie.id}
          isFavorite={isFavorite}
          variant="button"
        />

        {movie.trailerUrl ? (
          <button
            type="button"
            onClick={() => {
              hapticImpact("light");
              openLink(movie.trailerUrl!);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 py-3 text-sm font-medium hover:bg-secondary"
            data-testid="button-trailer"
          >
            <Clapperboard className="h-4 w-4" />
            Treyler
          </button>
        ) : (
          <button
            type="button"
            onClick={onShare}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 py-3 text-sm font-medium hover:bg-secondary"
            data-testid="button-share"
          >
            <Share2 className="h-4 w-4" />
            Ulashish
          </button>
        )}
      </div>

      <div className="px-4 pt-6">
        <Tabs defaultValue="about">
          <TabsList className="w-full">
            <TabsTrigger value="about" className="flex-1" data-testid="tab-about">
              Haqida
            </TabsTrigger>
            <TabsTrigger value="reviews" className="flex-1" data-testid="tab-reviews">
              Sharhlar
            </TabsTrigger>
            <TabsTrigger value="recommended" className="flex-1" data-testid="tab-recommended">
              Tavsiya
            </TabsTrigger>
          </TabsList>
          <TabsContent value="about" className="pt-4">
            {movie.description ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90" data-testid="text-description">
                {movie.description}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">Tavsif yo'q</p>
            )}
            <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
              {movie.country ? <Meta label="Davlat" value={movie.country} /> : null}
              {movie.language ? <Meta label="Til" value={movie.language} /> : null}
              {movie.year ? <Meta label="Yil" value={String(movie.year)} /> : null}
              {movie.durationMin ? <Meta label="Davomiyligi" value={`${movie.durationMin} daqiqa`} /> : null}
            </dl>
          </TabsContent>
          <TabsContent value="reviews" className="pt-4">
            <div className="mb-4 flex items-baseline justify-between">
              <div>
                <p
                  className="text-3xl font-bold tracking-tight"
                  data-testid="text-average-rating"
                >
                  {averageRating ?? "—"}
                </p>
                <p className="text-[11px] text-muted-foreground">o'rtacha baho</p>
              </div>
              <span className="text-xs text-muted-foreground" data-testid="text-reviews-count">
                {reviewsCount} ta sharh
              </span>
            </div>
            {reviews.length === 0 ? (
              <EmptyState title="Hozircha sharh yo'q" />
            ) : (
              <ul className="space-y-3">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-xl border border-border bg-card p-3" data-testid={`review-${r.id}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{r.viewerName}</span>
                      <span className="inline-flex items-center gap-0.5 text-xs text-[#FFD15C]">
                        <Star className="h-3 w-3 fill-[#FFD15C]" />
                        {r.rating}
                      </span>
                    </div>
                    {r.text ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {r.text}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="recommended" className="pt-4">
            {recommended.length === 0 ? (
              <EmptyState title="Tavsiya yo'q" />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {recommended.map((m) => (
                  <MovieCard key={m.id} movie={m} size="lg" />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={premiumOpen} onOpenChange={setPremiumOpen}>
        <DialogContent className="max-w-sm" data-testid="modal-premium">
          <DialogHeader>
            <DialogTitle>
              {premiumStoreEnabled
                ? "Bu kontent premium uchun"
                : "Premium hozircha sotilmaydi"}
            </DialogTitle>
            <DialogDescription>
              {premiumStoreEnabled
                ? "Premium olish uchun botda /premium buyrug'ini bosing."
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

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-2.5">
      <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{value}</dd>
    </div>
  );
}
