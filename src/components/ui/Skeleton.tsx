export function MediaCardSkeleton() {
  return (
    <div className="w-[152px] sm:w-[178px] shrink-0 animate-pulse">
      <div className="aspect-[2/3] w-full rounded-xl bg-[#222A24] border border-[rgba(232,238,228,0.08)]" />
      <div className="mt-2.5 h-3.5 w-4/5 rounded bg-[#2B352D]" />
      <div className="mt-1.5 h-3 w-3/5 rounded bg-[#222A24]" />
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative w-full h-[64vh] min-h-[440px] max-h-[620px] animate-pulse bg-[#1C231E] border-b border-[rgba(232,238,228,0.08)]">
      <div className="mx-auto flex h-full max-w-[1380px] flex-col justify-end px-4 sm:px-6 lg:px-10 pb-14">
        <div className="h-4 w-36 rounded bg-[#2B352D] mb-4" />
        <div className="h-10 w-80 max-w-full rounded bg-[#2B352D] mb-3" />
        <div className="h-4 w-[480px] max-w-full rounded bg-[#222A24] mb-6" />
        <div className="flex gap-3">
          <div className="h-11 w-36 rounded-lg bg-[#2B352D]" />
          <div className="h-11 w-32 rounded-lg bg-[#222A24]" />
        </div>
      </div>
    </div>
  );
}

export function PosterGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4 sm:gap-5 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="aspect-[2/3] w-full rounded-xl bg-[#222A24] border border-[rgba(232,238,228,0.08)]" />
          <div className="mt-2.5 h-3.5 w-4/5 rounded bg-[#2B352D]" />
          <div className="mt-1.5 h-3 w-3/5 rounded bg-[#222A24]" />
        </div>
      ))}
    </div>
  );
}

