import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Layers,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { PASTEL_THEMES, type PowerUpSkill } from '../data/portfolioData';
import { PowerUpIcon } from './PixelIcons';
import { playRetroTone } from './games/audioFx';

interface PowerUpModalProps {
  skill: PowerUpSkill | null;
  isEquipped: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onToggleEquip: (skillId: string) => void;
  onClose: () => void;
}

interface SkillDetailMeta {
  tools: string[];
  strengths: string[];
  useCase: string;
  showcaseType: 'design' | 'htmlcss' | 'javascript' | 'strategy';
}

const SKILL_DETAILS: Record<string, SkillDetailMeta> = {
  creativity: {
    tools: ['Figma', 'Procreate', 'Moodboarding', 'Visual Metaphors'],
    strengths: [
      'Translating abstract ideas into cohesive pastel retro worlds',
      'Inventing playful micro-copy and memorable character moments',
      'Blending nostalgia with modern clarity so interfaces feel alive',
    ],
    useCase:
      'Powering the ANJALI.EXE cartridge motif, Player One Companion dialogue, and 5 distinct playable worlds.',
    showcaseType: 'design',
  },
  'ui-ux-design': {
    tools: ['Figma', 'Design Tokens', 'WCAG Contrast', 'User Flows'],
    strengths: [
      'Scannable hierarchy with clear primary vs. secondary actions',
      'Accessible contrast ratios across both Daylight & Starlight modes',
      'Tactile feedback states that confirm every user interaction',
    ],
    useCase:
      'Crafted the dual-theme pastel token system, accessible modal patterns, and level-select portfolio flow.',
    showcaseType: 'design',
  },
  'html-css': {
    tools: ['Semantic HTML5', 'Tailwind CSS', 'CSS Grid & Flex', 'GPU Keyframes'],
    strengths: [
      'Responsive multi-breakpoint grids with zero horizontal overflow',
      'Hardware-accelerated transforms & prefers-reduced-motion support',
      'Custom crisp pixel borders and elevation shadows via CSS tokens',
    ],
    useCase:
      'Drives the pixel-grid background, responsive 2-column level cards, and smooth modal/drawer transitions.',
    showcaseType: 'htmlcss',
  },
  javascript: {
    tools: ['TypeScript', 'React Hooks', 'HTML5 Canvas 2D', 'Web Audio API'],
    strengths: [
      '60 FPS requestAnimationFrame loops with delta-time physics scaling',
      'Procedural Web Audio synthesis with zero external sound file bloat',
      'Resilient localStorage persistence for game scores & unlocks',
    ],
    useCase:
      'Powers all 5 real-time playable games, physics engines, AI rivals, and interactive portfolio state.',
    showcaseType: 'javascript',
  },
  communication: {
    tools: ['Storyboarding', 'Design Critiques', 'UX Writing', 'Async Docs'],
    strengths: [
      'Explaining design trade-offs clearly to engineers and stakeholders',
      'Writing concise, friendly microcopy that eliminates user guesswork',
      'Active listening during usability tests and live product demos',
    ],
    useCase:
      'Guided the step-by-step onboarding cues inside every game HUD and the Mission Big Ideas quest narrative.',
    showcaseType: 'strategy',
  },
  'problem-solving': {
    tools: ['User Testing', 'Root-Cause Triage', 'Edge-Case Auditing', 'Prototyping'],
    strengths: [
      'Breaking ambiguous UX friction into testable, bite-sized steps',
      'Balancing realism with forgiving game feel across touch & desktop',
      'Eliminating dead clicks, keyboard focus traps, and layout shifts',
    ],
    useCase:
      'Solved cross-device control parity by pairing keyboard input with responsive touch HUD buttons across all games.',
    showcaseType: 'strategy',
  },
  teamwork: {
    tools: ['Design Handoff', 'GitHub Workflows', 'Shared Component APIs', 'Co-Op Reviews'],
    strengths: [
      'Bridging visual craft and engineering constraints without friction',
      'Documenting reusable component props and predictable state contracts',
      'Keeping shared design tokens and codebases organized and scalable',
    ],
    useCase:
      'Structured ANJALI.EXE around centralized theme tokens in portfolioData.ts and modular game runners.',
    showcaseType: 'strategy',
  },
  learning: {
    tools: ['Creative Coding', 'Rapid Prototypes', 'Audio Synthesis', '2.5D Math'],
    strengths: [
      'Picking up new APIs fast—from Ackermann steering math to kiln shaders',
      'Iterating quickly from rough sketch to polished interactive demo',
      'Turning curiosity into tangible experiments judges can play live',
    ],
    useCase:
      'Inspired Bonus Round and the custom procedural Web Audio & Canvas renderers built specifically for this portfolio.',
    showcaseType: 'strategy',
  },
};

const COLOR_TOKENS = [
  { name: 'Lavender', hex: '#D9C4FF', textDark: true },
  { name: 'Sakura', hex: '#FFBBD9', textDark: true },
  { name: 'Mint', hex: '#A6F0CC', textDark: true },
  { name: 'Butter', hex: '#FFE885', textDark: true },
  { name: 'Peach', hex: '#FFC5A1', textDark: true },
  { name: 'Sky', hex: '#B3DBFF', textDark: true },
];

export const PowerUpModal: React.FC<PowerUpModalProps> = ({
  skill,
  isEquipped,
  muted,
  onToggleMute,
  onToggleEquip,
  onClose,
}) => {
  // Design showcase state
  const [sliderPct, setSliderPct] = useState(58);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [tactileBoost, setTactileBoost] = useState(true);
  const [highContrastRing, setHighContrastRing] = useState(false);
  const [microClicks, setMicroClicks] = useState(0);

  // HTML/CSS showcase state
  const [layoutMode, setLayoutMode] = useState<'bento' | 'flex' | 'split'>('bento');
  const [animPreview, setAnimPreview] = useState<'idle' | 'float' | 'pop'>('idle');

  // JavaScript showcase state
  const [synthCount, setSynthCount] = useState(0);
  const [liveScore, setLiveScore] = useState(120);

  // Strategy/Soft skill showcase state
  const [strategyTab, setStrategyTab] = useState(0);
  const [coopChecks, setCoopChecks] = useState([true, true, false]);

  useEffect(() => {
    if (!skill) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [skill, onClose]);

  if (!skill) return null;

  const theme = PASTEL_THEMES[skill.tone];
  const details = SKILL_DETAILS[skill.id] ?? SKILL_DETAILS['ui-ux-design'];

  const handleCopyToken = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      // Clipboard API fallback when restricted
    }
    setCopiedHex(hex);
    playRetroTone(muted, 659, 0.09, 'triangle', 987);
    window.setTimeout(() => {
      setCopiedHex((cur) => (cur === hex ? null : cur));
    }, 1800);
  };

  const triggerMicroButton = () => {
    setMicroClicks((c) => c + 1);
    playRetroTone(muted, 523 + (microClicks % 4) * 80, 0.08, 'sine', 880);
  };

  const playSynthNote = (freq: number) => {
    setSynthCount((c) => c + 1);
    setLiveScore((s) => s + 25);
    playRetroTone(muted, freq, 0.14, 'triangle', freq * 1.25);
  };

  const coopReadyPct = Math.round((coopChecks.filter(Boolean).length / coopChecks.length) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="powerup-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#13111C]/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="pixel-card rounded-2xl bg-[#FDFBF7]/95 dark:bg-[#1D192B]/95 backdrop-blur-md w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Chrome Bar */}
        <div
          className={`sticky top-0 z-10 px-5 py-3.5 border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/60 flex items-center justify-between gap-3 ${theme.surface}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-[#1D1B2A] dark:text-[#FFE885] shrink-0" aria-hidden="true" />
            <span className="font-pixel text-xs font-bold text-[#1D1B2A] dark:text-[#F4F1FA] truncate">
              POWER-UP INSPECTOR
            </span>
            <span className="hidden sm:inline-flex font-pixel text-[10px] px-2 py-0.5 rounded bg-[#FFFFFF]/80 dark:bg-[#13111C]/70 text-[#1D1B2A] dark:text-[#FFE885] border border-[#252136]/40">
              LVL {skill.powerPoints} · MASTERED
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute power-up sound effects' : 'Mute power-up sound effects'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FFFFFF] dark:bg-[#2E2647] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close power-up details"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FFFFFF] dark:bg-[#2E2647] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7 space-y-6">
          {/* Header Identity + Mastery Bar */}
          <div className={`rounded-2xl p-5 border-2 border-[#252136] dark:border-[#C4B5FD]/40 ${theme.softBg} space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`w-14 h-14 rounded-xl border-2 border-[#252136] dark:border-[#C4B5FD] flex items-center justify-center shrink-0 ${theme.iconBg}`}
                >
                  <PowerUpIcon type={skill.icon} className="w-8 h-8 text-[#1D1B2A] dark:text-[#F4F1FA]" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      id="powerup-modal-title"
                      className="font-display text-2xl font-extrabold text-[#1D1B2A] dark:text-[#F4F1FA]"
                    >
                      {skill.name}
                    </h3>
                    <span className="font-pixel text-[10px] px-2 py-0.5 rounded bg-[#FFE885] text-[#1D1B2A] border border-[#252136]">
                      {skill.shortTag}
                    </span>
                  </div>
                  <p className={`text-xs sm:text-sm font-semibold mt-0.5 ${theme.accentText}`}>
                    {skill.category} · LVL {skill.powerPoints} / {skill.maxPoints} MASTERED
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleEquip(skill.id)}
                className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-xs font-pixel pixel-btn whitespace-nowrap shrink-0 cursor-pointer ${
                  isEquipped
                    ? 'bg-[#A6F0CC] text-[#12261D]'
                    : 'bg-[#FFE885] hover:bg-[#FFD952] text-[#1D1B2A]'
                }`}
              >
                {isEquipped ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>EQUIPPED</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>EQUIP POWER-UP</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-sm sm:text-base text-[#3D3752] dark:text-[#D7D2E8] leading-relaxed">
              {skill.description}
            </p>

            {/* Mastery Stat Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-pixel text-[#4A445E] dark:text-[#C9C3DC]">
                <span>MASTERY LEVEL</span>
                <span>{skill.powerPoints}% XP</span>
              </div>
              <div className="h-3 w-full rounded-md bg-[#FFFFFF] dark:bg-[#13111C] border-2 border-[#252136]/60 dark:border-[#C4B5FD]/50 overflow-hidden">
                <div
                  className="h-full transition-all duration-500"
                  style={{ width: `${skill.powerPoints}%`, backgroundColor: theme.hex }}
                />
              </div>
            </div>
          </div>

          {/* Core Tools & Strengths */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl p-4 bg-[#FFFFFF] dark:bg-[#241E38]/70 border-2 border-[#252136]/20 dark:border-[#C4B5FD]/25 space-y-2.5">
              <div className="flex items-center gap-2 font-pixel text-[11px] text-[#5B35B5] dark:text-[#D5C2FF]">
                <Wrench className="w-3.5 h-3.5" />
                <span>CORE TOOLS &amp; STACK</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {details.tools.map((tool) => (
                  <span
                    key={tool}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border border-[#252136]/25 dark:border-[#C4B5FD]/30 ${theme.softBg} text-[#1D1B2A] dark:text-[#F4F1FA]`}
                  >
                    {tool}
                  </span>
                ))}
              </div>
              <p className="text-xs text-[#4A445E] dark:text-[#C9C3DC] pt-1 leading-relaxed">
                <span className="font-semibold text-[#1D1B2A] dark:text-white">In ANJALI.EXE: </span>
                {details.useCase}
              </p>
            </div>

            <div className="rounded-xl p-4 bg-[#FFFFFF] dark:bg-[#241E38]/70 border-2 border-[#252136]/20 dark:border-[#C4B5FD]/25 space-y-2">
              <div className="flex items-center gap-2 font-pixel text-[11px] text-[#126E47] dark:text-[#9CF3C8]">
                <Layers className="w-3.5 h-3.5" />
                <span>KEY STRENGTHS</span>
              </div>
              <ul className="space-y-2">
                {details.strengths.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-[#3D3752] dark:text-[#D7D2E8]">
                    <Check className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#126E47] dark:text-[#9CF3C8]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive Live Mini-Showcase */}
          <div className="rounded-2xl p-4 sm:p-5 bg-[#FFFFFF] dark:bg-[#151221] border-2 border-[#252136] dark:border-[#C4B5FD]/50 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-pixel text-xs text-[#1D1B2A] dark:text-[#FFE885]">
                <Sliders className="w-3.5 h-3.5" />
                <span>INTERACTIVE LIVE SHOWCASE</span>
              </span>
              {copiedHex && (
                <span
                  role="status"
                  className="font-pixel text-[10px] px-2.5 py-1 rounded-md bg-[#A6F0CC] text-[#12261D] border border-[#252136]"
                >
                  COPIED {copiedHex}!
                </span>
              )}
            </div>

            {details.showcaseType === 'design' && (
              <div className="space-y-4">
                {/* 1. Before / After Wireframe-to-UI Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-[#4A445E] dark:text-[#C9C3DC]">
                    <span>Wireframe-to-UI Polish Slider</span>
                    <span className="font-pixel text-[10px]">{sliderPct}% UI POLISH</span>
                  </div>

                  <div className="relative h-32 rounded-xl border-2 border-[#252136] dark:border-[#C4B5FD]/60 overflow-hidden select-none bg-[#F1F5F9]">
                    {/* After (Polished Pastel UI Layer) */}
                    <div className="absolute inset-0 bg-gradient-to-br from-[#EFE7FF] via-[#FFF3F8] to-[#DCFAEB] p-3.5 flex items-center justify-between gap-3">
                      <div className="space-y-1.5">
                        <span className="inline-block font-pixel text-[9px] px-2 py-0.5 rounded bg-[#FFE885] text-[#1D1B2A] border border-[#252136]">
                          LEVEL 01 · READY
                        </span>
                        <p className="font-display font-extrabold text-base text-[#1D1B2A]">
                          Pastel Craft UI
                        </p>
                        <p className="text-xs text-[#4A445E]">
                          Crisp hierarchy, WCAG contrast &amp; tactile elevation.
                        </p>
                      </div>
                      <span className="px-3 py-1.5 rounded-lg font-pixel text-[10px] bg-[#A6F0CC] text-[#12261D] border-2 border-[#252136] shadow-[3px_3px_0_#252136] shrink-0">
                        PLAY
                      </span>
                    </div>

                    {/* Before (Raw Wireframe Layer clipped from left) */}
                    <div
                      className="absolute inset-0 bg-[#E2E8F0] p-3.5 flex items-center justify-between gap-3 border-r-2 border-[#252136]"
                      style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
                    >
                      <div className="space-y-2 w-2/3">
                        <div className="h-3 w-20 bg-[#94A3B8] rounded-xs" />
                        <div className="h-4 w-36 bg-[#64748B] rounded-xs" />
                        <div className="h-2.5 w-48 bg-[#94A3B8] rounded-xs" />
                      </div>
                      <div className="w-14 h-8 border-2 border-dashed border-[#475569] flex items-center justify-center text-[10px] font-mono text-[#334155]">
                        [BTN]
                      </div>
                    </div>

                    {/* Divider Handle Line */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#1D1B2A]"
                      style={{ left: `${sliderPct}%` }}
                    />
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPct}
                    aria-label="Compare wireframe and polished UI"
                    onChange={(e) => setSliderPct(Number(e.target.value))}
                    className="w-full accent-[#6D3FD8] cursor-pointer"
                  />
                </div>

                {/* 2. Clickable Color Token Swatches */}
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#4A445E] dark:text-[#C9C3DC]">
                    Click any Pastel Design Token to copy hex:
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {COLOR_TOKENS.map((tok) => (
                      <button
                        key={tok.hex}
                        type="button"
                        onClick={() => handleCopyToken(tok.hex)}
                        className="group p-2 rounded-lg border-2 border-[#252136] text-left cursor-pointer transition-transform hover:-translate-y-0.5"
                        style={{ backgroundColor: tok.hex }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-pixel text-[9px] text-[#1D1B2A]">{tok.name}</span>
                          <Copy className="w-2.5 h-2.5 text-[#1D1B2A]/70 group-hover:text-[#1D1B2A]" />
                        </div>
                        <span className="font-mono text-[10px] font-bold text-[#1D1B2A]/90 block mt-0.5">
                          {tok.hex}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Live Micro-Interaction Toggles & Test Button */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#252136]/15 dark:border-[#C4B5FD]/20">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTactileBoost((v) => !v);
                        playRetroTone(muted, 440, 0.06, 'sine');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border-2 cursor-pointer ${
                        tactileBoost
                          ? 'bg-[#D9C4FF] text-[#1D1B2A] border-[#252136]'
                          : 'bg-[#F3EEF9] text-[#4A445E] border-[#252136]/40'
                      }`}
                    >
                      3D Tactile Depth: {tactileBoost ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHighContrastRing((v) => !v);
                        playRetroTone(muted, 494, 0.06, 'sine');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border-2 cursor-pointer ${
                        highContrastRing
                          ? 'bg-[#A6F0CC] text-[#12261D] border-[#252136]'
                          : 'bg-[#F3EEF9] text-[#4A445E] border-[#252136]/40'
                      }`}
                    >
                      A11y Ring: {highContrastRing ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={triggerMicroButton}
                    className={`px-4 py-1.5 rounded-xl font-pixel text-[11px] bg-[#FFE885] text-[#1D1B2A] cursor-pointer transition-all ${
                      tactileBoost ? 'pixel-btn' : 'border border-[#252136]'
                    } ${highContrastRing ? 'ring-3 ring-[#6D3FD8] ring-offset-2' : ''}`}
                  >
                    TEST PRESS ({microClicks})
                  </button>
                </div>
              </div>
            )}

            {details.showcaseType === 'htmlcss' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(['bento', 'flex', 'split'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setLayoutMode(mode);
                        playRetroTone(muted, 520, 0.07, 'triangle');
                      }}
                      className={`px-3 py-1.5 rounded-lg font-pixel text-[10px] border-2 cursor-pointer ${
                        layoutMode === mode
                          ? 'bg-[#B3DBFF] text-[#1D1B2A] border-[#252136]'
                          : 'bg-[#F2F8FF] dark:bg-[#241E38] text-[#4A445E] dark:text-[#C9C3DC] border-[#252136]/30'
                      }`}
                    >
                      {mode.toUpperCase()} GRID
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setAnimPreview((a) => (a === 'float' ? 'pop' : 'float'));
                      playRetroTone(muted, 660, 0.09, 'sine', 880);
                    }}
                    className="px-3 py-1.5 rounded-lg font-pixel text-[10px] bg-[#FFE885] text-[#1D1B2A] border-2 border-[#252136] ml-auto cursor-pointer"
                  >
                    TRIGGER ANIMATION
                  </button>
                </div>

                <div
                  className={`p-3 rounded-xl border-2 border-[#252136]/30 dark:border-[#C4B5FD]/30 bg-[#F2F8FF] dark:bg-[#191526] gap-2 transition-all ${
                    layoutMode === 'bento'
                      ? 'grid grid-cols-3'
                      : layoutMode === 'split'
                        ? 'grid grid-cols-2'
                        : 'flex flex-wrap'
                  }`}
                >
                  {['HEADER', 'NAV', 'STAGE'].map((label, idx) => (
                    <div
                      key={label}
                      className={`p-2.5 rounded-lg border-2 border-[#252136] font-pixel text-[10px] text-[#1D1B2A] text-center ${
                        idx === 0
                          ? 'bg-[#D9C4FF]'
                          : idx === 1
                            ? 'bg-[#A6F0CC]'
                            : `bg-[#FFE885] ${layoutMode === 'bento' ? 'col-span-3' : ''}`
                      } ${animPreview === 'float' ? 'animate-float-gentle' : animPreview === 'pop' ? 'scale-105' : ''}`}
                    >
                      {label}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {details.showcaseType === 'javascript' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A445E] dark:text-[#C9C3DC]">
                  <span>Live Web Audio Synth &amp; React State Counter:</span>
                  <span className="font-pixel text-[11px] text-[#126E47] dark:text-[#9CF3C8]">
                    SCORE: {liveScore} · NOTES: {synthCount}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'C4', freq: 261.63, bg: 'bg-[#FFE885]' },
                    { label: 'E4', freq: 329.63, bg: 'bg-[#A6F0CC]' },
                    { label: 'G4', freq: 392.0, bg: 'bg-[#B3DBFF]' },
                    { label: 'C5', freq: 523.25, bg: 'bg-[#FFBBD9]' },
                  ].map((note) => (
                    <button
                      key={note.label}
                      type="button"
                      onClick={() => playSynthNote(note.freq)}
                      className={`py-2.5 rounded-xl font-pixel text-xs text-[#1D1B2A] pixel-btn cursor-pointer ${note.bg}`}
                    >
                      ♪ {note.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {details.showcaseType === 'strategy' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {['1. DISCOVERY', '2. PROTOTYPE', '3. SHIP READY'].map((tab, idx) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setStrategyTab(idx);
                        playRetroTone(muted, 440 + idx * 90, 0.07, 'triangle');
                      }}
                      className={`px-3 py-1.5 rounded-lg font-pixel text-[10px] border-2 cursor-pointer ${
                        strategyTab === idx
                          ? 'bg-[#FFE885] text-[#1D1B2A] border-[#252136]'
                          : 'bg-[#F7F3FF] dark:bg-[#241E38] text-[#4A445E] dark:text-[#C9C3DC] border-[#252136]/30'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="p-3 rounded-xl border-2 border-[#252136]/25 dark:border-[#C4B5FD]/30 bg-[#F7F3FF] dark:bg-[#191526] text-xs sm:text-sm text-[#3D3752] dark:text-[#D7D2E8]">
                  {strategyTab === 0 &&
                    'Audited every user path for friction—ensuring mobile touch targets, clear onboarding banners, and zero hidden actions.'}
                  {strategyTab === 1 &&
                    'Built rapid interactive Canvas & DOM prototypes to test feel first, tuning physics curves before finalizing polish.'}
                  {strategyTab === 2 &&
                    'Verified keyboard shortcuts, sound toggles, contrast, and clean React animation cleanup for zero-glitch live demos.'}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-2">
                    {['UX Spec', 'Dev Tokens', 'QA Playtest'].map((lbl, idx) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => {
                          setCoopChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)));
                          playRetroTone(muted, 587, 0.06, 'sine');
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border-2 cursor-pointer ${
                          coopChecks[idx]
                            ? 'bg-[#A6F0CC] text-[#12261D] border-[#252136]'
                            : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#4A445E] dark:text-[#C9C3DC] border-[#252136]/35'
                        }`}
                      >
                        <Check className={`w-3 h-3 ${coopChecks[idx] ? 'opacity-100' : 'opacity-30'}`} />
                        <span>{lbl}</span>
                      </button>
                    ))}
                  </div>
                  <span className="font-pixel text-[10px] text-[#5B35B5] dark:text-[#D5C2FF]">
                    CO-OP SYNC: {coopReadyPct}%
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
