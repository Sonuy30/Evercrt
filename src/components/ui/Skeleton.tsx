export function PosterGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="space-y-2.5">
          <div className="aspect-[2/3] w-full animate-pulse rounded-lg bg-[#14171E]" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-white/[0.07]" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.04]" />
        </div>
      ))}
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-20 pb-8 sm:px-6 lg:px-8 space-y-12">
      <div className="h-[520px] sm:h-[580px] w-full animate-pulse rounded-xl bg-[#111318]" />
      {[1, 2].map((section) => (
        <div key={section} className="space-y-4">
          <div className="h-6 w-52 animate-pulse rounded bg-white/[0.08]" />
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {[1, 2, 3, 4, 5, 6].map((c) => (
              <div key={c} className="space-y-2">
                <div className="aspect-[2/3] animate-pulse rounded-lg bg-[#14171E]" />
                <div className="h-3.5 w-3/4 animate-pulse rounded bg-white/[0.06]" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
