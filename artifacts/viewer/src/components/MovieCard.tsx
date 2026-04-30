import { useLocation } from "wouter";
import { Film, Star } from "lucide-react";
import type { ViewerMovieCard } from "@workspace/api-client-react";
import { useBotId } from "@/lib/use-bot-id";
import { hapticSelection } from "@/lib/telegram";
import { PremiumBadge } from "./PremiumBadge";

export function MovieCard({
  movie,
  size = "md",
}: {
  movie: ViewerMovieCard;
  size?: "sm" | "md" | "lg";
}) {
  const [, navigate] = useLocation();
  const botId = useBotId();
  const widthClass =
    size === "lg" ? "w-40 sm:w-44" : size === "sm" ? "w-28" : "w-32 sm:w-36";

  return (
    <button
      type="button"
      onClick={() => {
        hapticSelection();
        navigate(`/${botId}/movie/${movie.id}`);
      }}
      className={`group relative shrink-0 ${widthClass} overflow-hidden rounded-lg bg-[#131829] text-left transition-transform active:scale-[0.97]`}
      data-testid={`card-movie-${movie.id}`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#1C2238]">
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1C2238] to-[#0E8FB8]/40">
            <Film className="h-8 w-8 text-muted-foreground/60" />
          </div>
        )}

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, transparent 40%, rgba(10,14,26,0.95) 100%)",
          }}
        />

        {movie.videoQuality ? (
          <span
            className="absolute left-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white backdrop-blur"
            data-testid={`chip-quality-${movie.id}`}
          >
            {movie.videoQuality}
          </span>
        ) : null}

        {movie.isPremium ? (
          <div className="absolute right-2 top-2">
            <PremiumBadge />
          </div>
        ) : null}

        <div className="absolute inset-x-0 bottom-0 space-y-1 p-2">
          <h3
            className="line-clamp-1 text-sm font-semibold text-white drop-shadow"
            data-testid={`text-movie-title-${movie.id}`}
          >
            {movie.title}
          </h3>
          <div className="flex items-center gap-1.5 text-[11px] text-white/80">
            {movie.year ? <span>{movie.year}</span> : null}
            {movie.durationMin ? (
              <>
                <span className="opacity-50">•</span>
                <span>{movie.durationMin} min</span>
              </>
            ) : null}
            {movie.rating ? (
              <>
                <span className="opacity-50">•</span>
                <span className="inline-flex items-center gap-0.5">
                  <Star className="h-3 w-3 fill-[#FFD15C] text-[#FFD15C]" />
                  {movie.rating}
                </span>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </button>
  );
}
