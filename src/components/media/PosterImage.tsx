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
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#2B352D] to-[#1C231E] p-4 text-center ${className}`}
      >
        <Film className="h-6 w-6 text-[#A3B9A4]/60 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-[#B8C1B6] line-clamp-2">{titleFallback}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
