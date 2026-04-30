import { useViewerBrand, getViewerBrandQueryKey } from "@workspace/api-client-react";
import { useBotId } from "@/lib/use-bot-id";
import { ShimmerBox } from "./Skeletons";

export function BrandHeader() {
  const botId = useBotId();
  const { data: brand, isLoading } = useViewerBrand(botId, {
    query: { enabled: botId > 0, queryKey: getViewerBrandQueryKey(botId) },
  });

  return (
    <header
      className="sticky top-0 z-30 flex items-center gap-3 border-b border-border/60 bg-background/85 px-4 py-2 backdrop-blur"
      data-testid="header-brand"
    >
      {isLoading || !brand ? (
        <>
          <ShimmerBox className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <ShimmerBox className="h-3 w-1/2" />
            <ShimmerBox className="h-2 w-1/3" />
          </div>
        </>
      ) : (
        <>
          {brand.logoUrl ? (
            <img
              src={brand.logoUrl}
              alt={brand.name}
              className="h-10 w-10 rounded-full object-cover"
              data-testid="img-brand-logo"
            />
          ) : (
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full text-base font-bold text-white"
              style={{
                background:
                  "linear-gradient(135deg, #1FB6E0 0%, #3DCFEC 100%)",
                boxShadow: "0 4px 12px rgba(31,182,224,0.35)",
              }}
            >
              {brand.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1
              className="truncate text-sm font-semibold leading-tight"
              data-testid="text-brand-name"
            >
              {brand.name}
            </h1>
            {brand.slogan ? (
              <p
                className="truncate text-[11px] italic text-muted-foreground"
                data-testid="text-brand-slogan"
              >
                {brand.slogan}
              </p>
            ) : (
              <p className="truncate text-[11px] text-muted-foreground">
                @{brand.username}
              </p>
            )}
          </div>
        </>
      )}
    </header>
  );
}
