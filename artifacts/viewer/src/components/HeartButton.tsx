import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useViewerToggleFavorite,
  useViewerRemoveFavorite,
  getViewerListFavoritesQueryKey,
  getViewerHomeQueryKey,
  getViewerMovieDetailQueryKey,
  getViewerSeriesDetailQueryKey,
  type FavoriteItemType,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { hapticImpact, hapticNotify } from "@/lib/telegram";

const SPARKLE_DOTS = 6;

export function HeartButton({
  botId,
  itemType,
  itemId,
  isFavorite,
  variant = "icon",
}: {
  botId: number;
  itemType: FavoriteItemType;
  itemId: number;
  isFavorite: boolean;
  variant?: "icon" | "button";
}) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const [sparkle, setSparkle] = useState(0);

  const active = optimistic ?? isFavorite;

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getViewerListFavoritesQueryKey(botId) });
    qc.invalidateQueries({ queryKey: getViewerHomeQueryKey(botId) });
    if (itemType === "movie") {
      qc.invalidateQueries({
        queryKey: getViewerMovieDetailQueryKey(botId, itemId),
      });
    } else {
      qc.invalidateQueries({
        queryKey: getViewerSeriesDetailQueryKey(botId, itemId),
      });
    }
  };

  const addMut = useViewerToggleFavorite({
    mutation: {
      onSuccess: (res) => {
        if (res.state === "limit_reached") {
          setOptimistic(false);
          hapticNotify("warning");
          toast({
            title: "Cheklov to'lib bo'ldi",
            description: `Bugun ${res.usedToday}/${res.dailyLimit ?? 10} ishlatildi. Premium oling.`,
          });
        } else {
          hapticNotify("success");
          setSparkle((s) => s + 1);
        }
        invalidate();
      },
      onError: () => {
        setOptimistic(null);
        hapticNotify("error");
        toast({ title: "Xatolik. Qayta urinib ko'ring." });
      },
    },
  });

  const removeMut = useViewerRemoveFavorite({
    mutation: {
      onSuccess: () => {
        hapticImpact("light");
        invalidate();
      },
      onError: () => {
        setOptimistic(null);
        hapticNotify("error");
        toast({ title: "Xatolik. Qayta urinib ko'ring." });
      },
    },
  });

  const pending = addMut.isPending || removeMut.isPending;

  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (pending) return;
    if (active) {
      setOptimistic(false);
      removeMut.mutate({ botId, itemType, itemId });
    } else {
      setOptimistic(true);
      hapticImpact("medium");
      addMut.mutate({ botId, data: { itemType, itemId } });
    }
  };

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className={`relative inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-colors ${
          active
            ? "border-[#FF5470]/60 bg-[#FF5470]/15 text-[#FF7A8E]"
            : "border-border bg-card text-foreground/85 hover:bg-secondary"
        }`}
        data-testid={`button-favorite-${itemType}-${itemId}`}
      >
        <Heart
          className={`h-4 w-4 transition-transform ${active ? "fill-[#FF5470] text-[#FF5470]" : ""}`}
          strokeWidth={2.2}
        />
        {active ? "Saqlangan" : "Sevimli"}
        <Sparkles trigger={sparkle} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition-transform active:scale-90"
      data-testid={`button-favorite-${itemType}-${itemId}`}
      aria-label={active ? "Sevimlilardan olib tashlash" : "Sevimliga qo'shish"}
    >
      <Heart
        className={`h-4 w-4 transition-transform ${active ? "fill-[#FF5470] text-[#FF5470] scale-110" : ""}`}
        strokeWidth={2.2}
      />
      <Sparkles trigger={sparkle} />
    </button>
  );
}

function Sparkles({ trigger }: { trigger: number }) {
  return (
    <AnimatePresence>
      {trigger > 0 ? (
        <motion.div
          key={trigger}
          className="pointer-events-none absolute inset-0"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.7 }}
          exit={{ opacity: 0 }}
        >
          {Array.from({ length: SPARKLE_DOTS }).map((_, i) => {
            const angle = (i / SPARKLE_DOTS) * Math.PI * 2;
            const dx = Math.cos(angle) * 26;
            const dy = Math.sin(angle) * 26;
            return (
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF5470]"
                initial={{ x: 0, y: 0, scale: 0.6, opacity: 1 }}
                animate={{ x: dx, y: dy, scale: 0, opacity: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            );
          })}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
