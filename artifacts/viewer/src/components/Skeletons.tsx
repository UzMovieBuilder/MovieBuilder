export function ShimmerBox({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-md bg-[#1C2238] ${className}`}
    >
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite] bg-gradient-to-r from-transparent via-[#2A3149] to-transparent" />
    </div>
  );
}

export function PosterSkeleton() {
  return (
    <div className="w-32 shrink-0 space-y-2">
      <ShimmerBox className="aspect-[2/3] w-full rounded-lg" />
      <ShimmerBox className="h-3 w-3/4" />
      <ShimmerBox className="h-2 w-1/2" />
    </div>
  );
}

export function CarouselSkeleton({ title }: { title: string }) {
  return (
    <section className="space-y-3">
      <h2 className="px-4 text-base font-semibold tracking-tight">{title}</h2>
      <div className="flex gap-3 overflow-x-auto px-4 pb-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <PosterSkeleton key={i} />
        ))}
      </div>
    </section>
  );
}

export function HeaderSkeleton() {
  return (
    <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-border/60 bg-background/85 px-4 py-2 backdrop-blur">
      <ShimmerBox className="h-10 w-10 rounded-full" />
      <div className="flex-1 space-y-1.5">
        <ShimmerBox className="h-3 w-1/2" />
        <ShimmerBox className="h-2 w-1/3" />
      </div>
    </div>
  );
}
