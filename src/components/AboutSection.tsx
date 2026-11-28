import React from 'react';
import { aboutData, PASTEL_THEMES } from '../data/portfolioData';
import { PixelCoin, PixelHeart, PixelStar } from './PixelIcons';
import { PixelImage } from './PixelImage';
import { ScrollReveal } from './ScrollReveal';

export const AboutSection: React.FC = () => {
  return (
    <section id="about" className="py-16 sm:py-20 lg:py-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Dedicated Profile Photo in Retro Arcade Frame */}
          <ScrollReveal className="lg:col-span-5">
            <div className="relative max-w-md mx-auto lg:max-w-none">
              {/* Playful Pixel Decorations */}
              <div
                className="hidden sm:flex absolute -top-4 -right-4 z-20 w-11 h-11 rounded-lg bg-[#FFF5C4] dark:bg-[#312B16] border-2 border-[#252136] dark:border-[#C4B5FD] items-center justify-center animate-float-slow"
                aria-hidden="true"
              >
                <PixelStar className="w-6 h-6 text-[#252136] dark:text-[#F4F1FA]" />
              </div>

              <div
                className="hidden sm:flex absolute -bottom-4 -left-4 z-20 w-11 h-11 rounded-lg bg-[#DCFAEB] dark:bg-[#183128] border-2 border-[#252136] dark:border-[#C4B5FD] items-center justify-center animate-float-gentle"
                aria-hidden="true"
              >
                <PixelHeart className="w-6 h-6 text-[#252136] dark:text-[#F4F1FA]" />
              </div>

              {/* Retro Photo Frame */}
              <div className="pixel-card rounded-2xl bg-[#FFE4F0] dark:bg-[#241E38] overflow-hidden">
                <div className="px-4 py-2.5 bg-[#FFBBD9] dark:bg-[#3A2844] border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/60 flex items-center justify-between">
                  <span className="font-pixel text-xs text-[#1D1B2A] dark:text-[#F4F1FA]">
                    {aboutData.photoFrameTitle}
                  </span>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#FFFFFF] border border-[#252136]" />
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#FFE885] border border-[#252136]" />
                  </div>
                </div>

                <div className="aspect-square w-full bg-[#FFF3F8] dark:bg-[#191526]">
                  <PixelImage
                    src={aboutData.photo}
                    alt={aboutData.photoAlt}
                    title="Meet Player One — Anjali"
                    tone="pink"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Right: Meet Player One Bio & Quick Stats */}
          <ScrollReveal className="lg:col-span-7" delayMs={80}>
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <PixelCoin className="w-5 h-5 text-[#252136] dark:text-[#FFE885]" />
                  <p className="font-pixel text-xs sm:text-sm tracking-wide text-[#126E47] dark:text-[#9CF3C8]">
                    CHARACTER BIO
                  </p>
                </div>

                <h2
                  className="font-display font-extrabold tracking-tight text-[#1D1B2A] dark:text-[#F4F1FA]"
                  style={{ fontSize: 'clamp(1.9rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
                >
                  {aboutData.heading}
                </h2>
              </div>

              <div className="space-y-4 text-base sm:text-lg text-[#4A445E] dark:text-[#C9C3DC] leading-relaxed">
                {aboutData.paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              {/* Player Card Quick Facts Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {aboutData.quickStats.map((stat) => {
                  const theme = PASTEL_THEMES[stat.tone];
                  return (
                    <div
                      key={stat.label}
                      className={`rounded-xl p-4 border-2 border-[#252136] dark:border-[#C4B5FD]/60 ${theme.softBg}`}
                    >
                      <p className={`font-pixel text-[11px] uppercase tracking-wide ${theme.accentText}`}>
                        {stat.label}
                      </p>
                      <p className="font-display text-base sm:text-lg font-bold text-[#1D1B2A] dark:text-[#F4F1FA] mt-1">
                        {stat.value}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
};
