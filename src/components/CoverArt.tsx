import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';
import { DEFAULT_COVER_URL } from '../utils/audioClassifier';

interface CoverArtProps {
  src?: string;
  alt: string;
  sizeClass?: string;
  roundedClass?: string;
  className?: string;
  spinning?: boolean;
  isPlaying?: boolean;
}

export const CoverArt: React.FC<CoverArtProps> = ({
  src,
  alt,
  sizeClass = 'w-12 h-12',
  roundedClass = 'rounded-xl',
  className = '',
  spinning = false,
  isPlaying = false,
}) => {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = !failed ? src || DEFAULT_COVER_URL : null;

  return (
    <div
      className={`relative overflow-hidden shrink-0 bg-zinc-200 dark:bg-zinc-800/80 ${sizeClass} ${roundedClass} ${className}`}
    >
      {resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-500 ${
            spinning ? (isPlaying ? 'animate-vinyl-slow' : 'animate-vinyl-paused') : ''
          }`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-200 via-zinc-300 to-zinc-200 dark:from-zinc-800 dark:via-zinc-900 dark:to-zinc-800">
          <Disc3 className="w-1/2 h-1/2 text-zinc-400 dark:text-zinc-500" strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
};
