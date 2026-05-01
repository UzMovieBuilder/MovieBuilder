import { Send } from "lucide-react";
import { useViewerBrand, getViewerBrandQueryKey } from "@workspace/api-client-react";
import { useBotId } from "@/lib/use-bot-id";
import { hapticSelection, openTelegramLink } from "@/lib/telegram";

export function Watermark() {
  const botId = useBotId();
  const { data: brand } = useViewerBrand(botId, {
    query: { enabled: botId > 0, queryKey: getViewerBrandQueryKey(botId) },
  });
  const url = brand?.communityGroupUrl ?? null;

  return (
    <div className="flex flex-col items-center gap-1 py-1 select-none">
      {url && (
        <button
          type="button"
          onClick={() => {
            hapticSelection();
            openTelegramLink(url);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-foreground/80 hover:bg-white/10 active:scale-[0.98] transition"
          data-testid="button-community-group"
        >
          <Send className="h-3 w-3 text-primary" />
          <span>Guruh</span>
        </button>
      )}
      <div
        className="text-center text-[10px] tracking-wide text-muted-foreground/60"
        data-testid="text-watermark"
      >
        MovieBuilder bilan ishlangan
      </div>
    </div>
  );
}
