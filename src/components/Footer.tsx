import React from 'react';
import { ArrowUp } from 'lucide-react';
import { profileData } from '../data/portfolioData';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t-[2.5px] border-[#252136] dark:border-[#C4B5FD]/40 bg-[#FDFBF7] dark:bg-[#13111C] py-8">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-sm text-[#4A445E] dark:text-[#C9C3DC]">
          <span className="font-pixel text-xs font-bold text-[#1D1B2A] dark:text-[#F4F1FA]">
            {profileData.brandLogo}
          </span>
          <span aria-hidden="true">·</span>
          <span>Designed &amp; crafted by {profileData.name} · 2026</span>
        </div>

        <a
          href="#top"
          className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg text-xs font-pixel bg-[#EFE7FF] hover:bg-[#E1D2FF] dark:bg-[#241E38] dark:hover:bg-[#31294B] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn whitespace-nowrap shrink-0"
        >
          <span>BACK TO TOP</span>
          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
};
