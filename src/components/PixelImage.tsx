import React, { useState } from 'react';
import { PixelStar } from './PixelIcons';
import { PASTEL_THEMES, type PastelTone } from '../data/portfolioData';

interface PixelImageProps {
  src: string;
  alt: string;
  title: string;
  tone?: PastelTone;
  className?: string;
}

export const PixelImage: React.FC<PixelImageProps> = ({
  src,
  alt,
  title,
  tone = 'lavender',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const theme = PASTEL_THEMES[tone];

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-3 p-6 text-center ${theme.surface} ${className}`}
      >
        <PixelStar className="w-10 h-10 text-[#252136] dark:text-[#C4B5FD]" />
        <span className="font-pixel text-xs tracking-wide text-[#252136] dark:text-[#F4F1FA]">
          {title}
        </span>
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
      loading="lazy"
    />
  );
};
