import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { profileData } from '../data/portfolioData';
import { PixelMoon, PixelSun } from './PixelIcons';

interface NavbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

const NAV_LINKS = [
  { label: 'Levels', href: '#levels' },
  { label: 'Power-Ups', href: '#skills' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export const Navbar: React.FC<NavbarProps> = ({ isDark, onToggleTheme }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FDFBF7]/95 dark:bg-[#13111C]/95 backdrop-blur-sm border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/40">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Title */}
        <a
          href="#top"
          className="font-pixel text-base sm:text-lg font-bold tracking-tight text-[#1D1B2A] dark:text-[#F4F1FA] hover:text-[#6D3FD8] dark:hover:text-[#D9C4FF] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6D3FD8]"
        >
          {profileData.brandLogo}
        </a>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#4A445E] dark:text-[#C9C3DC] hover:text-[#1D1B2A] dark:hover:text-white underline-offset-4 hover:underline decoration-2 decoration-[#FF8EC0] transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6D3FD8]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action (Desktop) + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#contact"
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold bg-[#FFE885] text-[#1D1B2A] hover:bg-[#FFD952] dark:bg-[#D9C4FF] dark:text-[#13111C] dark:hover:bg-[#E7D8FF] rounded-lg pixel-btn whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8]"
          >
            Let&apos;s Connect
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[#EFE7FF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="md:hidden border-t-[2px] border-[#252136] dark:border-[#C4B5FD]/40 bg-[#FDFBF7] dark:bg-[#13111C] px-4 py-4 space-y-2"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={handleLinkClick}
                className="flex items-center min-h-[44px] px-3 rounded-lg text-base font-medium text-[#1D1B2A] dark:text-[#F4F1FA] hover:bg-[#EFE7FF] dark:hover:bg-[#241E38] transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="pt-3 mt-2 border-t border-[#252136]/15 dark:border-[#C4B5FD]/20 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-pressed={isDark}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold bg-[#DCFAEB] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn whitespace-nowrap shrink-0"
            >
              {isDark ? <PixelSun className="w-4 h-4" /> : <PixelMoon className="w-4 h-4" />}
              <span>{isDark ? 'Day Mode' : 'Night Mode'}</span>
            </button>

            <a
              href="#contact"
              onClick={handleLinkClick}
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-lg text-sm font-semibold bg-[#FFE885] text-[#1D1B2A] dark:bg-[#D9C4FF] dark:text-[#13111C] pixel-btn whitespace-nowrap shrink-0"
            >
              Let&apos;s Connect
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
