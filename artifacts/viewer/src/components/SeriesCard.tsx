import { useLocation } from "wouter";
import { Tv, Star } from "lucide-react";
import type { ViewerSeriesCard } from "@workspace/api-client-react";
import { useBotId } from "@/lib/use-bot-id";
import { hapticSelection } from "@/lib/telegram";
import { PremiumBadge } from "./PremiumBadge";

export function SeriesCard({
  series,
  size = "md",
}: {
  series: ViewerSeriesCard;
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
        navigate(`/${botId}/series/${series.id}`);
      }}
      className={`group relative shrink-0 ${widthClass} overflow-hidden rounded-lg bg-[#131829] text-left transition-transform active:scale-[0.97]`}
      data-testid={`card-series-${series.id}`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#1C2238]">
        {series.posterUrl ? (
          <img
            src={series.posterUrl}
            alt={series.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1C2238] to-[#A855F7]/30">
            <Tv className="h-8 w-8 text-muted-foreground/60" />
          </div>
        )}

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, transparent 40%, rgba(10,14,26,0.95) 100%)",
          }}
        />

        {series.isCompleted ? (
          <span className="absolute left-2 top-2 rounded-md bg-[#22D67D]/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#062c18]">
            Tugagan
          </span>
        ) : null}

        {series.isPremium ? (
          <div className="absolute right-2 top-2">
            <PremiumBadge />
          </div>
        ) : null}

        <div className="absolute inset-x-0 bottom-0 space-y-1 p-2">
          <h3
            className="line-clamp-1 text-sm font-semibold text-white drop-shadow"
            data-testid={`text-series-title-${series.id}`}
          >
            {series.title}
          </h3>
          <div className="flex items-center gap-1.5 text-[11px] text-white/80">
            <span>{series.seasonsCount} fasl</span>
            {series.year ? (
              <>
                <span className="opacity-50">•</span>
                <span>{series.year}</span>
              </>
            ) : null}
            {series.rating ? (
              <>
                <span className="opacity-50">•</span>
                <span className="inline-flex items-center gap-0.5">
                  <Star className="h-3 w-3 fill-[#FFD15C] text-[#FFD15C]" />
                  {series.rating}
                </span>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </button>
  );
}
