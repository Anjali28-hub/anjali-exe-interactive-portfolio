import React, { useEffect, useState } from 'react';
import { CheckCircle2, Volume2, VolumeX, Zap } from 'lucide-react';
import { PASTEL_THEMES, skillsData, type PowerUpSkill } from '../data/portfolioData';
import { PixelStar, PowerUpIcon } from './PixelIcons';
import { PowerUpModal } from './PowerUpModal';
import { ScrollReveal } from './ScrollReveal';
import { playRetroTone } from './games/audioFx';

interface SkillsSectionProps {
  onModalOpenChange?: (open: boolean) => void;
}

const EQUIPPED_STORAGE_KEY = 'anjali-equipped-powerups-v1';

function loadEquipped(): string[] {
  try {
    const raw = localStorage.getItem(EQUIPPED_STORAGE_KEY);
    if (!raw) return ['creativity', 'ui-ux-design'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : ['creativity', 'ui-ux-design'];
  } catch {
    return ['creativity', 'ui-ux-design'];
  }
}

export const SkillsSection: React.FC<SkillsSectionProps> = ({ onModalOpenChange }) => {
  const [collectedIds, setCollectedIds] = useState<string[]>([
    'creativity',
    'ui-ux-design',
  ]);
  const [equippedIds, setEquippedIds] = useState<string[]>(() => loadEquipped());
  const [activeSkill, setActiveSkill] = useState<PowerUpSkill>(skillsData[0]);
  const [modalSkill, setModalSkill] = useState<PowerUpSkill | null>(null);
  const [justPoppedId, setJustPoppedId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    onModalOpenChange?.(modalSkill !== null);
  }, [modalSkill, onModalOpenChange]);

  const handleSelectPowerUp = (skill: PowerUpSkill) => {
    setActiveSkill(skill);
    setModalSkill(skill);
    setJustPoppedId(skill.id);
    playRetroTone(muted, 523.25, 0.12, 'triangle', 783.99);

    window.setTimeout(() => {
      setJustPoppedId((current) => (current === skill.id ? null : current));
    }, 900);

    setCollectedIds((prev) =>
      prev.includes(skill.id) ? prev : [...prev, skill.id]
    );
  };

  const handleToggleEquip = (skillId: string) => {
    setEquippedIds((prev) => {
      const next = prev.includes(skillId)
        ? prev.filter((id) => id !== skillId)
        : [...prev, skillId];
      try {
        localStorage.setItem(EQUIPPED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      playRetroTone(muted, prev.includes(skillId) ? 392 : 659.25, 0.14, 'square', prev.includes(skillId) ? 293.66 : 987.77);
      return next;
    });
  };

  const handleCollectAll = () => {
    setCollectedIds(skillsData.map((s) => s.id));
    playRetroTone(muted, 587.33, 0.18, 'triangle', 1174.66);
  };

  const activeTheme = PASTEL_THEMES[activeSkill.tone];

  return (
    <section
      id="skills"
      className="py-16 sm:py-20 lg:py-24 bg-[#F7F3FF]/70 dark:bg-[#171424] border-y-[2.5px] border-[#252136]/15 dark:border-[#C4B5FD]/20"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
            <div className="space-y-3 max-w-2xl">
              <p className="font-pixel text-xs sm:text-sm tracking-wide text-[#9A2558] dark:text-[#FFC2DF]">
                POWER-UP INVENTORY
              </p>
              <h2
                className="font-display font-extrabold tracking-tight text-[#1D1B2A] dark:text-[#F4F1FA]"
                style={{ fontSize: 'clamp(1.85rem, 3.6vw, 3rem)', textWrap: 'balance' }}
              >
                Skills as Collectible Power-Ups
              </h2>
              <p className="text-base sm:text-lg text-[#4A445E] dark:text-[#C9C3DC] leading-relaxed">
                Click any power-up badge to inspect how it boosts my creative workflow and collect the full set.
              </p>
            </div>

            {/* Power-Up Collection Counter */}
            <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
              <div className="px-4 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#241E38] border-2 border-[#252136] dark:border-[#C4B5FD]/60 flex items-center gap-2.5">
                <PixelStar className="w-4 h-4 text-[#252136] dark:text-[#FFE885]" />
                <span className="font-pixel text-xs text-[#1D1B2A] dark:text-[#F4F1FA] whitespace-nowrap">
                  {collectedIds.length} / {skillsData.length} COLLECTED
                </span>
              </div>

              {collectedIds.length < skillsData.length && (
                <button
                  type="button"
                  onClick={handleCollectAll}
                  className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#A6F0CC] hover:bg-[#8CE8BC] text-[#12261D] dark:bg-[#9CF3C8] dark:text-[#0F241A] pixel-btn whitespace-nowrap shrink-0 cursor-pointer"
                >
                  COLLECT ALL
                </button>
              )}

              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute power-up sound effects' : 'Mute power-up sound effects'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#FFFFFF] hover:bg-[#FFE4F0] dark:bg-[#241E38] dark:hover:bg-[#31294B] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn shrink-0 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* Power-Up Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {skillsData.map((skill, index) => {
            const theme = PASTEL_THEMES[skill.tone];
            const isSelected = activeSkill.id === skill.id;
            const isEquipped = equippedIds.includes(skill.id);
            const isCollected = collectedIds.includes(skill.id);
            const isPopping = justPoppedId === skill.id;

            return (
              <ScrollReveal key={skill.id} delayMs={index * 45}>
                <button
                  type="button"
                  onClick={() => handleSelectPowerUp(skill)}
                  aria-pressed={isSelected}
                  className={`relative w-full text-left pixel-card pixel-card-interactive cursor-pointer rounded-2xl p-5 flex flex-col justify-between gap-4 h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8] hover:shadow-[0_0_24px_rgba(166,240,204,0.45),7px_8px_0_var(--pixel-shadow)] ${
                    isEquipped
                      ? `${theme.surface} ring-2 ring-[#252136] dark:ring-[#FFE885] shadow-[0_0_20px_rgba(217,196,255,0.55),5px_5px_0_var(--pixel-shadow)]`
                      : isSelected
                        ? `${theme.surface} ring-2 ring-[#252136]/70 dark:ring-[#C4B5FD]`
                        : 'bg-[#FFFFFF] dark:bg-[#1D192B]'
                  }`}
                >
                  {/* +1UP Floating Feedback */}
                  {isPopping && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-3 right-4 font-pixel text-xs px-2 py-0.5 rounded bg-[#FFE885] text-[#1D1B2A] border border-[#252136] animate-pop-up z-10"
                    >
                      +1UP
                    </span>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl border-2 border-[#252136] dark:border-[#C4B5FD] flex items-center justify-center shrink-0 transition-transform duration-200 ${theme.iconBg}`}
                    >
                      <PowerUpIcon
                        type={skill.icon}
                        className="w-7 h-7 text-[#1D1B2A] dark:text-[#F4F1FA]"
                      />
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {isEquipped ? (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-pixel px-2 py-0.5 rounded bg-[#FFE885] text-[#1D1B2A] border border-[#252136] whitespace-nowrap"
                          title="Power-up equipped"
                        >
                          <Zap className="w-3 h-3 fill-current" aria-hidden="true" />
                          <span>EQUIPPED</span>
                        </span>
                      ) : isCollected ? (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-pixel text-[#126E47] dark:text-[#9CF3C8] whitespace-nowrap"
                          title="Power-up collected"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>UNLOCKED</span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-bold text-[#1D1B2A] dark:text-[#F4F1FA]">
                      {skill.name}
                    </h3>
                    <p className={`text-xs font-semibold ${theme.accentText}`}>
                      {skill.category} · {skill.shortTag}
                    </p>
                  </div>

                  {/* Classic Game Stat Bar */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-pixel text-[#4A445E] dark:text-[#C9C3DC]">
                      <span>PWR</span>
                      <span>
                        {skill.powerPoints}/{skill.maxPoints}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-sm bg-[#EFEBF7] dark:bg-[#13111C] border border-[#252136]/40 dark:border-[#C4B5FD]/40 overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${skill.powerPoints}%`,
                          backgroundColor: theme.hex,
                        }}
                      />
                    </div>
                  </div>
                </button>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Active Power-Up Inspector Panel */}
        <ScrollReveal delayMs={120}>
          <div
            className={`mt-8 pixel-card rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 ${activeTheme.softBg}`}
          >
            <div className="flex items-start sm:items-center gap-4">
              <div
                className={`w-14 h-14 rounded-xl border-2 border-[#252136] dark:border-[#C4B5FD] flex items-center justify-center shrink-0 ${activeTheme.iconBg}`}
              >
                <PowerUpIcon
                  type={activeSkill.icon}
                  className="w-8 h-8 text-[#1D1B2A] dark:text-[#F4F1FA]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-pixel text-xs text-[#1D1B2A] dark:text-[#F4F1FA]">
                    EQUIPPED: {activeSkill.name.toUpperCase()}
                  </span>
                  <span className={`text-xs font-semibold ${activeTheme.accentText}`}>
                    · {activeSkill.shortTag}
                  </span>
                </div>
                <p className="text-sm sm:text-base text-[#3D3752] dark:text-[#D7D2E8] max-w-2xl leading-relaxed">
                  {activeSkill.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleSelectPowerUp(activeSkill)}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#FFE885] hover:bg-[#FFD952] text-[#1D1B2A] pixel-btn whitespace-nowrap cursor-pointer"
              >
                INSPECT LAB
              </button>
              <span className="font-pixel text-lg sm:text-xl text-[#1D1B2A] dark:text-[#FFE885] whitespace-nowrap">
                {activeSkill.powerPoints} XP
              </span>
            </div>
          </div>
        </ScrollReveal>
      </div>

      <PowerUpModal
        skill={modalSkill}
        isEquipped={modalSkill ? equippedIds.includes(modalSkill.id) : false}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        onToggleEquip={handleToggleEquip}
        onClose={() => setModalSkill(null)}
      />
    </section>
  );
};
