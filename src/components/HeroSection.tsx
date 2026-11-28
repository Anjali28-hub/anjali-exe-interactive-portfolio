import React, { useState } from 'react';
import { ArrowDownRight } from 'lucide-react';
import { profileData } from '../data/portfolioData';
import {
  PixelAvatarSprite,
  PixelCoin,
  PixelGamepad,
  PixelHeart,
  PixelMoon,
  PixelStar,
  PixelSun,
} from './PixelIcons';
import { RetroArcadeGame } from './RetroArcadeGame';

interface HeroSectionProps {
  isDark: boolean;
  onToggleTheme: () => void;
  isModalOpen?: boolean;
}

const AVATAR_GREETINGS = [
  'Press any level below to explore!',
  'Ready for a creative co-op quest?',
  'Powered by iced matcha & pixel craft!',
  'Tip: Try switching Day & Night mode!',
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  isDark,
  onToggleTheme,
  isModalOpen = false,
}) => {
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [isWaving, setIsWaving] = useState(false);

  const handleAvatarInteract = () => {
    setIsWaving(true);
    setGreetingIndex((prev) => (prev + 1) % AVATAR_GREETINGS.length);
    window.setTimeout(() => setIsWaving(false), 900);
  };

  return (
    <section id="top" className="relative overflow-hidden bg-pixel-grid pt-6 pb-12 sm:pt-8 sm:pb-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Game-Style Player Status Bar */}
        <div className="pixel-card rounded-xl bg-[#FFFFFF] dark:bg-[#1D192B] px-4 py-3 mb-8 sm:mb-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <PixelGamepad className="w-5 h-5 text-[#1D1B2A] dark:text-[#F4F1FA] shrink-0" />
              <span className="font-pixel text-[#1D1B2A] dark:text-[#F4F1FA] whitespace-nowrap">
                PLAYER: {profileData.playerStatus.playerName.toUpperCase()}
              </span>
            </div>

            <span className="hidden sm:inline text-[#8D85A6] dark:text-[#7F769E]" aria-hidden="true">
              /
            </span>

            <span className="text-[#4A445E] dark:text-[#C9C3DC] font-medium whitespace-nowrap">
              {profileData.playerStatus.playerClass}
            </span>

            <span className="hidden md:inline text-[#8D85A6] dark:text-[#7F769E]" aria-hidden="true">
              ·
            </span>

            <span className="hidden md:inline font-pixel text-xs text-[#5B35B5] dark:text-[#D5C2FF] whitespace-nowrap">
              {profileData.playerStatus.level}
            </span>

            <span className="hidden lg:inline text-[#8D85A6] dark:text-[#7F769E]" aria-hidden="true">
              ·
            </span>

            <span className="hidden lg:inline text-[#4A445E] dark:text-[#C9C3DC] whitespace-nowrap">
              {profileData.playerStatus.statusText}
            </span>
          </div>

          {/* Working Light / Dark Mode Switch */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Switch to light day mode' : 'Switch to dark arcade mode'}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-pixel bg-[#EFE7FF] hover:bg-[#E1D2FF] dark:bg-[#2E2647] dark:hover:bg-[#3A3059] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8]"
          >
            {isDark ? (
              <>
                <PixelSun className="w-4 h-4 text-[#1D1B2A] dark:text-[#FFE885]" />
                <span>DAY MODE</span>
              </>
            ) : (
              <>
                <PixelMoon className="w-4 h-4 text-[#1D1B2A]" />
                <span>NIGHT MODE</span>
              </>
            )}
          </button>
        </div>

        {/* 2-Column Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: Oversized Typographic Focus + Interactive Sprite */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <p className="font-pixel text-xs sm:text-sm tracking-wide text-[#5B35B5] dark:text-[#D5C2FF]">
                STAGE 00 · WELCOME TO MY PORTFOLIO
              </p>

              <h1
                className="font-display font-extrabold tracking-tight text-[#1D1B2A] dark:text-[#F4F1FA] leading-[1.02]"
                style={{
                  fontSize: 'clamp(2.65rem, 5.2vw, 4.35rem)',
                  textWrap: 'balance',
                }}
              >
                {profileData.headline}
              </h1>

              <p className="text-xl sm:text-2xl font-display font-bold text-[#9A2558] dark:text-[#FFC2DF] leading-snug">
                {profileData.subtitle}
              </p>

              <p className="font-pixel text-xs sm:text-sm tracking-wide text-[#126E47] dark:text-[#9CF3C8]">
                {profileData.tagline}
              </p>

              <p className="text-base sm:text-lg text-[#4A445E] dark:text-[#C9C3DC] leading-relaxed max-w-xl">
                {profileData.heroIntro}
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#levels"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-xl text-base font-semibold bg-[#A6F0CC] hover:bg-[#8CE8BC] text-[#12261D] dark:bg-[#9CF3C8] dark:hover:bg-[#B8F7D8] dark:text-[#0F241A] pixel-btn whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#126E47]"
                >
                  <span>{profileData.heroPrimaryCta}</span>
                  <ArrowDownRight className="w-4 h-4" />
                </a>

                <a
                  href="#contact"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-xl text-base font-semibold bg-[#FFFFFF] hover:bg-[#FFF3F8] dark:bg-[#241E38] dark:hover:bg-[#31294B] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8]"
                >
                  <span>{profileData.heroSecondaryCta}</span>
                </a>
              </div>
            </div>

            {/* Interactive Pixel-Art Character Companion Box */}
            <button
              type="button"
              onClick={handleAvatarInteract}
              className="group text-left pixel-card pixel-card-interactive rounded-xl bg-[#FFF5C4] dark:bg-[#262112] p-4 flex items-center gap-4 w-full sm:max-w-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8]"
            >
              <div className="w-16 h-16 rounded-lg bg-[#FFFFFF] dark:bg-[#1D192B] border-2 border-[#252136] dark:border-[#C4B5FD] flex items-center justify-center shrink-0">
                <PixelAvatarSprite
                  waving={isWaving}
                  className="w-13 h-13 animate-sprite-bob group-hover:scale-105 transition-transform"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[11px] text-[#7D5E00] dark:text-[#FFE994]">
                    PLAYER ONE COMPANION
                  </span>
                  <span className="text-[11px] font-medium text-[#6B5A28] dark:text-[#D9CA94] whitespace-nowrap">
                    Tap to wave
                  </span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-[#1D1B2A] dark:text-[#F4F1FA] mt-1">
                  &ldquo;{AVATAR_GREETINGS[greetingIndex]}&rdquo;
                </p>
              </div>
            </button>
          </div>

          {/* Right Column: Retro Arcade Window Visual + Floating Game Elements */}
          <div className="lg:col-span-6 relative flex">
            {/* Floating Pixel Decorations */}
            <div
              className="hidden sm:flex absolute -top-4 -left-3 z-20 w-11 h-11 rounded-lg bg-[#FFE4F0] dark:bg-[#341E2B] border-2 border-[#252136] dark:border-[#C4B5FD] items-center justify-center animate-float-gentle shadow-sm"
              aria-hidden="true"
            >
              <PixelHeart className="w-6 h-6 text-[#252136] dark:text-[#F4F1FA]" />
            </div>

            <div
              className="hidden sm:flex absolute -bottom-4 -right-3 z-20 w-12 h-12 rounded-lg bg-[#DFF0FF] dark:bg-[#1A293B] border-2 border-[#252136] dark:border-[#C4B5FD] items-center justify-center animate-float-slow shadow-sm"
              aria-hidden="true"
            >
              <PixelStar className="w-7 h-7 text-[#252136] dark:text-[#F4F1FA]" />
            </div>

            <div
              className="hidden md:flex absolute top-14 -right-4 z-20 w-10 h-10 rounded-lg bg-[#FFF5C4] dark:bg-[#312B16] border-2 border-[#252136] dark:border-[#C4B5FD] items-center justify-center animate-float-gentle shadow-sm"
              style={{ animationDelay: '1.1s' }}
              aria-hidden="true"
            >
              <PixelCoin className="w-5 h-5 text-[#252136] dark:text-[#F4F1FA]" />
            </div>

            {/* Retro Desktop Window Frame with Playable Mini-Game */}
            <RetroArcadeGame isDark={isDark} suspended={isModalOpen} />
          </div>
        </div>
      </div>

      {/* Subtle Marquee Section Divider */}
      <div
        className="mt-12 sm:mt-14 border-y-[2.5px] border-[#252136] dark:border-[#C4B5FD]/50 bg-[#FFE4F0] dark:bg-[#241E38] py-3 overflow-hidden"
        aria-hidden="true"
      >
        <div className="flex w-max animate-marquee">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8 px-4 shrink-0">
              {profileData.marqueeItems.map((item, idx) => (
                <div key={`${dup}-${idx}`} className="flex items-center gap-8">
                  <span className="font-pixel text-xs sm:text-sm tracking-wide text-[#1D1B2A] dark:text-[#F4F1FA] whitespace-nowrap">
                    {item.toUpperCase()}
                  </span>
                  <PixelStar className="w-4 h-4 text-[#252136] dark:text-[#FFE885] shrink-0" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
