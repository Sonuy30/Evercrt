import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';

interface PosterImageProps {
  src?: string;
  alt: string;
  titleFallback: string;
  className?: string;
}

export function PosterImage({ src, alt, titleFallback, className = '' }: PosterImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1C1F28] to-[#0B0C0F] p-4 text-center ${className}`}
      >
        <Film className="h-6 w-6 text-orange-400/70 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-zinc-300 line-clamp-2">{titleFallback}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
