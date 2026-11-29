import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import {
  DEFAULT_GAME_CONFIGS,
  getThemePalette,
  resetGameCustomConfig,
  saveGameCustomConfig,
  THEME_PRESETS,
  type ControlPreference,
  type DifficultyLevel,
  type FxIntensity,
  type GameCustomConfig,
  type GameId,
} from './gameCustomization';
import { playRetroTone, setAudioSettings } from './audioFx';

interface GameCustomizeModalProps {
  open: boolean;
  gameId: GameId;
  gameTitle: string;
  initialConfig: GameCustomConfig;
  muted: boolean;
  onApply: (next: GameCustomConfig) => void;
  onClose: () => void;
}

type CategoryTab = 'look' | 'effects' | 'theme' | 'settings';

interface GameOptionCatalog {
  primaryLabel: string;
  primaryColors: Array<{ id: string; label: string; hex: string }>;
  skinLabel: string;
  skins: Array<{ id: string; label: string; desc: string }>;
  secondaryLabel: string;
  secondaries: Array<{ id: string; label: string; swatch?: string }>;
  effectLabel: string;
  effects: Array<{ id: string; label: string; hex?: string }>;
  trailLabel: string;
  trails: Array<{ id: string; label: string }>;
  hasDifficulty: boolean;
  hasSpeed: boolean;
  speedLabel: string;
  hasControlPref: boolean;
}

const CATALOGS: Record<GameId, GameOptionCatalog> = {
  'turbo-kart': {
    primaryLabel: 'Kart Body Color',
    primaryColors: [
      { id: 'default', label: 'Kart Default', hex: '#A6F0CC' },
      { id: '#FFBBD9', label: 'Bubblegum', hex: '#FFBBD9' },
      { id: '#D9C4FF', label: 'Lavender', hex: '#D9C4FF' },
      { id: '#38BDF8', label: 'Cyber Cyan', hex: '#38BDF8' },
      { id: '#FACC15', label: 'Solar Gold', hex: '#FACC15' },
      { id: '#FB923C', label: 'Sunset', hex: '#FB923C' },
      { id: '#1E293B', label: 'Obsidian', hex: '#1E293B' },
    ],
    skinLabel: 'Kart Skin & Decal',
    skins: [
      { id: 'classic', label: 'Classic Trim', desc: 'Clean retro racer' },
      { id: 'stripes', label: 'Twin Stripes', desc: 'Dual center rally bands' },
      { id: 'starburst', label: 'Star Crest', desc: 'Spark emblem hood' },
      { id: 'flames', label: 'Turbo Flare', desc: 'Side speed chevrons' },
    ],
    secondaryLabel: 'Wheel Style',
    secondaries: [
      { id: 'sport', label: 'Sport Grip' },
      { id: 'chrome', label: 'Chrome Rim' },
      { id: 'neon', label: 'Neon Ring' },
    ],
    effectLabel: 'Nitro Flame Color',
    effects: [
      { id: '#FFE885', label: 'Solar Gold', hex: '#FFE885' },
      { id: '#38BDF8', label: 'Plasma Blue', hex: '#38BDF8' },
      { id: '#F472B6', label: 'Candy Pink', hex: '#F472B6' },
      { id: '#A6F0CC', label: 'Mint Ion', hex: '#A6F0CC' },
    ],
    trailLabel: 'Racing Trail',
    trails: [
      { id: 'sparks', label: 'Spark Dust' },
      { id: 'ribbon', label: 'Speed Ribbon' },
      { id: 'stars', label: 'Star Trail' },
      { id: 'none', label: 'Clean Air' },
    ],
    hasDifficulty: true,
    hasSpeed: true,
    speedLabel: 'Race Speed',
    hasControlPref: true,
  },
  'drift-park': {
    primaryLabel: 'Car Paint Color',
    primaryColors: [
      { id: 'default', label: 'Car Default', hex: '#5EEAD4' },
      { id: '#5EEAD4', label: 'Mint Pearl', hex: '#5EEAD4' },
      { id: '#FB7185', label: 'Rose Metallic', hex: '#FB7185' },
      { id: '#60A5FA', label: 'Cobalt Gloss', hex: '#60A5FA' },
      { id: '#FACC15', label: 'Taxi Gold', hex: '#FACC15' },
      { id: '#C084FC', label: 'Violet Silk', hex: '#C084FC' },
      { id: '#F8FAFC', label: 'Arctic White', hex: '#F8FAFC' },
    ],
    skinLabel: 'Paint Finish & Decal',
    skins: [
      { id: 'clean', label: 'Gloss Finish', desc: 'Pure showroom coat' },
      { id: 'rally', label: 'Rally Stripe', desc: 'Hood-to-trunk stripe' },
      { id: 'twotone', label: 'Two-Tone Roof', desc: 'Contrast sport roof' },
      { id: 'checkered', label: 'Apex Trim', desc: 'Checkered side accent' },
    ],
    secondaryLabel: 'Wheel Rim Style',
    secondaries: [
      { id: 'alloy', label: 'Silver Alloy' },
      { id: 'gold', label: 'Gold Mesh' },
      { id: 'stealth', label: 'Stealth Matte' },
    ],
    effectLabel: 'Headlight Tint',
    effects: [
      { id: 'rgba(255, 248, 195, 0.2)', label: 'Warm Xenon', hex: '#FEF08A' },
      { id: 'rgba(125, 211, 252, 0.28)', label: 'Ice Blue', hex: '#7DD3FC' },
      { id: 'rgba(217, 196, 255, 0.28)', label: 'Lavender', hex: '#D9C4FF' },
      { id: 'rgba(253, 224, 71, 0.28)', label: 'Amber Fog', hex: '#FDE047' },
    ],
    trailLabel: 'Tire Skid Style',
    trails: [
      { id: 'rubber', label: 'Realistic Rubber' },
      { id: 'neon', label: 'Neon Drift' },
      { id: 'pastel', label: 'Pastel Chalk' },
    ],
    hasDifficulty: true,
    hasSpeed: true,
    speedLabel: 'Handling Speed',
    hasControlPref: true,
  },
  'grand-archery': {
    primaryLabel: 'Bow Limb Finish',
    primaryColors: [
      { id: 'default', label: 'Bow Default', hex: '#D97706' },
      { id: '#D97706', label: 'Golden Ash', hex: '#D97706' },
      { id: '#38BDF8', label: 'Carbon Sky', hex: '#38BDF8' },
      { id: '#F43F5E', label: 'Crimson Pro', hex: '#F43F5E' },
      { id: '#10B981', label: 'Emerald', hex: '#10B981' },
      { id: '#A855F7', label: 'Royal Violet', hex: '#A855F7' },
      { id: '#FACC15', label: 'Olympic Gold', hex: '#FACC15' },
    ],
    skinLabel: 'Bow Architecture',
    skins: [
      { id: 'classic', label: 'Classic Recurve', desc: 'Traditional clean bow' },
      { id: 'sight', label: 'Pro Sight Pin', desc: 'Equipped precision sight' },
      { id: 'carbon', label: 'Stabilizer Rod', desc: 'Balanced tournament rod' },
      { id: 'royal', label: 'Crest Wrap', desc: 'Ornate grip wrap' },
    ],
    secondaryLabel: 'Arrow Fletching',
    secondaries: [
      { id: '#FB7185', label: 'Sakura', swatch: '#FB7185' },
      { id: '#A6F0CC', label: 'Mint', swatch: '#A6F0CC' },
      { id: '#FACC15', label: 'Gold', swatch: '#FACC15' },
      { id: '#38BDF8', label: 'Cyan', swatch: '#38BDF8' },
    ],
    effectLabel: 'Bullseye Hit Burst',
    effects: [
      { id: 'sparks', label: 'Golden Sparks', hex: '#FFE885' },
      { id: 'confetti', label: 'Pastel Confetti', hex: '#F472B6' },
      { id: 'ring', label: 'Shockwave Ring', hex: '#38BDF8' },
    ],
    trailLabel: 'Arrow Flight Trail',
    trails: [
      { id: 'crisp', label: 'Clean Flight' },
      { id: 'ribbon', label: 'Silk Ribbon' },
      { id: 'comet', label: 'Comet Sparks' },
      { id: 'none', label: 'Stealth Shaft' },
    ],
    hasDifficulty: true,
    hasSpeed: true,
    speedLabel: 'Arrow Velocity',
    hasControlPref: true,
  },
  'metro-express': {
    primaryLabel: 'Train Livery Paint',
    primaryColors: [
      { id: 'default', label: 'Train Default', hex: '#5EEAD4' },
      { id: '#5EEAD4', label: 'Metro Mint', hex: '#5EEAD4' },
      { id: '#E2E8F0', label: 'Silver Bullet', hex: '#E2E8F0' },
      { id: '#FFBBD9', label: 'Sakura Express', hex: '#FFBBD9' },
      { id: '#60A5FA', label: 'Sky Commuter', hex: '#60A5FA' },
      { id: '#FDE047', label: 'Sunburst Line', hex: '#FDE047' },
      { id: '#C084FC', label: 'Twilight Rail', hex: '#C084FC' },
    ],
    skinLabel: 'Livery Stripe Design',
    skins: [
      { id: 'classic', label: 'Classic Band', desc: 'Single crisp horizontal stripe' },
      { id: 'twin', label: 'Twin Express', desc: 'Double speed stripes' },
      { id: 'chevron', label: 'Aero Nose', desc: 'Diagonal nose accent' },
      { id: 'aero', label: 'Window Trim', desc: 'Full tinted window band' },
    ],
    secondaryLabel: 'Headlight Beam',
    secondaries: [
      { id: 'warm', label: 'Warm Halogen', swatch: '#FEF08A' },
      { id: 'daylight', label: 'Cool Daylight', swatch: '#BAE6FD' },
      { id: 'pastel', label: 'Soft Rose', swatch: '#FBCFE8' },
    ],
    effectLabel: 'Track Spark Accent',
    effects: [
      { id: '#FFE885', label: 'Amber Sparks', hex: '#FFE885' },
      { id: '#38BDF8', label: 'Electric Arc', hex: '#38BDF8' },
      { id: '#A6F0CC', label: 'Mint Glow', hex: '#A6F0CC' },
    ],
    trailLabel: 'Speed & Rail FX',
    trails: [
      { id: 'air', label: 'Subtle Airflow' },
      { id: 'lines', label: 'Speed Streaks' },
      { id: 'sparks', label: 'Wheel Sparks' },
    ],
    hasDifficulty: true,
    hasSpeed: true,
    speedLabel: 'Train Pace',
    hasControlPref: true,
  },
  'zen-pottery': {
    primaryLabel: 'Studio Clay Tint',
    primaryColors: [
      { id: 'default', label: 'Clay Default', hex: '#C26D4A' },
      { id: '#C26D4A', label: 'Terracotta', hex: '#C26D4A' },
      { id: '#E2DDD5', label: 'Porcelain', hex: '#E2DDD5' },
      { id: '#A89F91', label: 'Stoneware', hex: '#A89F91' },
      { id: '#D9A441', label: 'Sunlit Ochre', hex: '#D9A441' },
      { id: '#F9A8D4', label: 'Blush Clay', hex: '#F9A8D4' },
      { id: '#86EFAC', label: 'Matcha Clay', hex: '#86EFAC' },
    ],
    skinLabel: 'Wheel & Bench Material',
    skins: [
      { id: 'oak', label: 'Warm Oak', desc: 'Sunlit artisan timber' },
      { id: 'slate', label: 'Slate Studio', desc: 'Cool minimalist stone' },
      { id: 'pastel', label: 'Pastel Bench', desc: 'Soft lavender & cream' },
      { id: 'walnut', label: 'Dark Walnut', desc: 'Rich gallery woodwork' },
    ],
    secondaryLabel: 'Ceramic Sheen',
    secondaries: [
      { id: 'satin', label: 'Satin Sheen' },
      { id: 'pearl', label: 'Lustre Pearl' },
      { id: 'matte', label: 'Artisan Matte' },
    ],
    effectLabel: 'Studio Sparkle Color',
    effects: [
      { id: '#FDE047', label: 'Golden Dust', hex: '#FDE047' },
      { id: '#F9A8D4', label: 'Sakura Petals', hex: '#F9A8D4' },
      { id: '#FB923C', label: 'Kiln Embers', hex: '#FB923C' },
    ],
    trailLabel: 'Ambient Studio FX',
    trails: [
      { id: 'embers', label: 'Warm Floating Motes' },
      { id: 'petals', label: 'Gentle Petals' },
      { id: 'none', label: 'Calm Minimal' },
    ],
    hasDifficulty: false,
    hasSpeed: true,
    speedLabel: 'Wheel Spin Speed',
    hasControlPref: false,
  },
};

export const GameCustomizeModal: React.FC<GameCustomizeModalProps> = ({
  open,
  gameId,
  gameTitle,
  initialConfig,
  muted,
  onApply,
  onClose,
}) => {
  const [draft, setDraft] = useState<GameCustomConfig>(initialConfig);
  const [tab, setTab] = useState<CategoryTab>('look');
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const draftRef = useRef<GameCustomConfig>(initialConfig);
  const supportsVibration = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  useEffect(() => {
    if (open) {
      setDraft(structuredClone(initialConfig));
      setTab('look');
    }
  }, [open, initialConfig]);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  // 60 FPS Live Interactive Canvas Preview
  useEffect(() => {
    if (!open) return;
    let rafId = 0;
    const start = performance.now();

    const drawPreview = (now: number) => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const W = 280;
          const H = 148;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetW = Math.round(W * dpr);
          const targetH = Math.round(H * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          ctx.setTransform(targetW / W, 0, 0, targetH / H, 0, 0);

          const cfg = draftRef.current;
          const pal = getThemePalette(cfg.theme);
          const t = (now - start) / 1000;

          // Theme backdrop
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, cfg.theme === 'default' ? '#1E1B2E' : pal.skyTop);
          bg.addColorStop(1, cfg.theme === 'default' ? '#31294B' : pal.skyBot);
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          const primary =
            cfg.primaryColor === 'default'
              ? CATALOGS[gameId].primaryColors[0].hex
              : cfg.primaryColor;

          if (gameId === 'turbo-kart') {
            ctx.fillStyle = cfg.theme === 'default' ? '#3B364F' : pal.road;
            ctx.fillRect(0, 56, W, 64);
            ctx.fillStyle = cfg.theme === 'default' ? '#FFBBD9' : pal.curbA;
            ctx.fillRect(0, 52, W, 5);
            ctx.fillRect(0, 120, W, 5);

            // Trail
            if (cfg.trailStyle !== 'none') {
              for (let i = 0; i < 6; i++) {
                const px = 112 - i * 16 - ((t * 90) % 16);
                const py = 88 + Math.sin(t * 7 + i) * 4;
                ctx.fillStyle = cfg.effectColor;
                ctx.globalAlpha = 1 - i * 0.14;
                if (cfg.trailStyle === 'stars') {
                  ctx.fillRect(px - 3, py - 3, 6, 6);
                } else {
                  ctx.beginPath();
                  ctx.arc(px, py, 5 - i * 0.5, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
              ctx.globalAlpha = 1;
            }

            // Kart
            const kx = 152;
            const ky = 88 + Math.sin(t * 6) * 1.5;
            ctx.save();
            ctx.translate(kx, ky);
            ctx.fillStyle = cfg.secondaryStyle === 'neon' ? cfg.effectColor : cfg.secondaryStyle === 'chrome' ? '#E2E8F0' : '#111827';
            ctx.fillRect(-20, -19, 12, 7);
            ctx.fillRect(8, -19, 12, 7);
            ctx.fillRect(-20, 12, 12, 7);
            ctx.fillRect(8, 12, 12, 7);
            ctx.fillStyle = primary;
            ctx.fillRect(-22, -13, 44, 26);
            ctx.strokeStyle = '#1D1B2A';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(-22, -13, 44, 26);
            if (cfg.skin === 'stripes') {
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(-22, -4, 44, 3);
              ctx.fillRect(-22, 2, 44, 3);
            } else if (cfg.skin === 'flames') {
              ctx.fillStyle = cfg.effectColor;
              ctx.fillRect(-16, -10, 14, 20);
            } else if (cfg.skin === 'starburst') {
              ctx.fillStyle = '#FFE885';
              ctx.beginPath();
              ctx.arc(6, 0, 5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-6, -6, 10, 12);
            ctx.restore();
          } else if (gameId === 'drift-park') {
            ctx.fillStyle = cfg.theme === 'default' ? '#2B303A' : pal.road;
            ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = '#FFE885';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(190, 44, 64, 58);

            // Skid trail
            ctx.strokeStyle = cfg.trailStyle === 'neon' ? '#22D3EE' : cfg.trailStyle === 'pastel' ? '#F9A8D4' : 'rgba(15,15,20,0.55)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(30, 96);
            ctx.quadraticCurveTo(85, 84, 130, 74);
            ctx.stroke();

            ctx.save();
            ctx.translate(132, 74);
            ctx.rotate(Math.sin(t * 2) * 0.08);
            // Headlight beam
            ctx.fillStyle = cfg.effectColor;
            ctx.beginPath();
            ctx.moveTo(26, -10);
            ctx.lineTo(95, -28);
            ctx.lineTo(95, 28);
            ctx.lineTo(26, 10);
            ctx.closePath();
            ctx.fill();
            // Wheels
            ctx.fillStyle = cfg.secondaryStyle === 'gold' ? '#FACC15' : cfg.secondaryStyle === 'stealth' ? '#090D16' : '#CBD5E1';
            ctx.fillRect(-18, -16, 11, 4);
            ctx.fillRect(8, -16, 11, 4);
            ctx.fillRect(-18, 12, 11, 4);
            ctx.fillRect(8, 12, 11, 4);
            // Body
            ctx.fillStyle = primary;
            ctx.fillRect(-26, -13, 52, 26);
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 2;
            ctx.strokeRect(-26, -13, 52, 26);
            if (cfg.skin === 'rally') {
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(-26, -3, 52, 6);
            } else if (cfg.skin === 'twotone') {
              ctx.fillStyle = '#1E293B';
              ctx.fillRect(-12, -10, 22, 20);
            } else if (cfg.skin === 'checkered') {
              ctx.fillStyle = '#FFE885';
              ctx.fillRect(-24, -12, 10, 24);
            }
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(-8, -9, 20, 18);
            ctx.restore();
          } else if (gameId === 'grand-archery') {
            ctx.fillStyle = cfg.theme === 'default' ? '#16A34A' : pal.ground;
            ctx.fillRect(0, 116, W, 32);

            // Bow
            ctx.save();
            ctx.translate(64, 78);
            ctx.strokeStyle = primary;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(-8, 0, 28, -1.05, 1.05);
            ctx.stroke();
            if (cfg.skin === 'sight') {
              ctx.fillStyle = '#FFE885';
              ctx.fillRect(14, -14, 8, 3);
            } else if (cfg.skin === 'carbon') {
              ctx.strokeStyle = '#E2E8F0';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(14, 4);
              ctx.lineTo(30, 8);
              ctx.stroke();
            }
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(6, -24);
            ctx.lineTo(-4, 0);
            ctx.lineTo(6, 24);
            ctx.stroke();
            ctx.restore();

            // Flying Arrow + Trail
            const ax = 110 + ((t * 95) % 95);
            if (cfg.trailStyle !== 'none') {
              ctx.strokeStyle = cfg.trailStyle === 'comet' ? '#FFE885' : cfg.secondaryStyle;
              ctx.lineWidth = cfg.trailStyle === 'ribbon' ? 3 : 1.5;
              ctx.beginPath();
              ctx.moveTo(ax - 36, 76);
              ctx.lineTo(ax - 6, 76);
              ctx.stroke();
            }
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(ax - 16, 76);
            ctx.lineTo(ax + 12, 76);
            ctx.stroke();
            ctx.fillStyle = cfg.secondaryStyle;
            ctx.fillRect(ax - 18, 73, 7, 6);

            // Target
            const rings = [
              { r: 24, c: '#F8FAFC' },
              { r: 16, c: '#38BDF8' },
              { r: 9, c: '#EF4444' },
              { r: 4, c: '#FACC15' },
            ];
            for (const rg of rings) {
              ctx.fillStyle = rg.c;
              ctx.beginPath();
              ctx.ellipse(235, 76, rg.r * 0.4, rg.r, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (gameId === 'metro-express') {
            ctx.fillStyle = '#475569';
            ctx.fillRect(0, 102, W, 46);
            ctx.fillStyle = '#CBD5E1';
            ctx.fillRect(0, 108, W, 3);
            ctx.fillRect(0, 122, W, 3);

            // Speed trail
            if (cfg.trailStyle !== 'air') {
              for (let i = 0; i < 4; i++) {
                ctx.fillStyle = cfg.effectColor;
                ctx.fillRect(18 + ((t * 140 + i * 32) % 90), 82 + i * 7, 14, 2);
              }
            }

            // Headlight beam
            ctx.fillStyle =
              cfg.secondaryStyle === 'daylight'
                ? 'rgba(186,230,253,0.34)'
                : cfg.secondaryStyle === 'pastel'
                  ? 'rgba(251,207,232,0.34)'
                  : 'rgba(254,240,138,0.28)';
            ctx.beginPath();
            ctx.moveTo(192, 86);
            ctx.lineTo(275, 64);
            ctx.lineTo(275, 110);
            ctx.closePath();
            ctx.fill();

            // Express Train
            ctx.fillStyle = primary;
            ctx.fillRect(62, 68, 72, 34);
            ctx.strokeStyle = '#0F172A';
            ctx.lineWidth = 2;
            ctx.strokeRect(62, 68, 72, 34);
            ctx.beginPath();
            ctx.moveTo(138, 68);
            ctx.lineTo(182, 68);
            ctx.lineTo(198, 102);
            ctx.lineTo(138, 102);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = cfg.theme === 'default' ? '#0F766E' : pal.curbA;
            if (cfg.skin === 'twin') {
              ctx.fillRect(62, 84, 122, 3);
              ctx.fillRect(62, 91, 126, 3);
            } else if (cfg.skin === 'aero') {
              ctx.fillRect(62, 74, 114, 10);
            } else {
              ctx.fillRect(62, 88, 126, 6);
            }
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(166, 73, 18, 10);
          } else if (gameId === 'zen-pottery') {
            ctx.fillStyle = cfg.skin === 'slate' ? '#334155' : cfg.skin === 'pastel' ? '#EFE7FF' : cfg.skin === 'walnut' ? '#451A03' : '#78350F';
            ctx.fillRect(0, 112, W, 36);
            ctx.fillStyle = '#94A3B8';
            ctx.beginPath();
            ctx.ellipse(140, 114, 62, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            const radii = [24, 30, 38, 42, 40, 32, 24, 26, 32];
            for (let i = 0; i < radii.length; i++) {
              const r = radii[i];
              const sy = 104 - i * 8;
              const grad = ctx.createLinearGradient(140 - r, sy, 140 + r, sy);
              grad.addColorStop(0, '#451A03');
              grad.addColorStop(0.3, primary);
              grad.addColorStop(0.55, cfg.secondaryStyle === 'matte' ? primary : cfg.secondaryStyle === 'pearl' ? '#FFFFFF' : '#FEF3C7');
              grad.addColorStop(1, '#292524');
              ctx.fillStyle = grad;
              ctx.fillRect(140 - r, sy, r * 2, 9);
            }

            if (cfg.trailStyle !== 'none') {
              for (let i = 0; i < 6; i++) {
                ctx.fillStyle = cfg.effectColor;
                ctx.beginPath();
                ctx.arc(80 + i * 24, 36 + Math.sin(t * 3 + i) * 10, 2.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }

          // Theme name tag
          ctx.fillStyle = 'rgba(19, 17, 28, 0.78)';
          ctx.fillRect(6, 6, 126, 18);
          ctx.fillStyle = '#FFE885';
          ctx.font = 'bold 9px Silkscreen, monospace';
          ctx.fillText(pal.name.toUpperCase(), 12, 18);
        }
      }
      rafId = window.requestAnimationFrame(drawPreview);
    };

    rafId = window.requestAnimationFrame(drawPreview);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, gameId]);

  if (!open) return null;

  const catalog = CATALOGS[gameId];

  const updateSetting = <K extends keyof GameCustomConfig['settings']>(
    key: K,
    val: GameCustomConfig['settings'][K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        [key]: val,
      },
    }));
  };

  const handleApply = () => {
    saveGameCustomConfig(gameId, draft);
    setAudioSettings(draft.settings.volume, draft.settings.sfxEnabled);
    playRetroTone(muted, 659.25, 0.14, 'triangle', 987.77);
    onApply(draft);
    onClose();
  };

  const handleReset = () => {
    const fresh = resetGameCustomConfig(gameId);
    setDraft(fresh);
    setAudioSettings(fresh.settings.volume, fresh.settings.sfxEnabled);
    playRetroTone(muted, 440, 0.1, 'sine', 330);
    onApply(fresh);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-5 bg-[#13111C]/78 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="pixel-card rounded-2xl bg-[#FDFBF7] dark:bg-[#1D192B] w-full max-w-2xl max-h-[94dvh] overflow-y-auto overscroll-contain flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="sticky top-0 z-10 px-4 sm:px-5 py-3 bg-[#D9C4FF] dark:bg-[#332952] border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Wand2 className="w-4 h-4 text-[#1D1B2A] dark:text-[#FFE885] shrink-0" />
            <h3
              id="customize-modal-title"
              className="font-pixel text-xs sm:text-sm font-bold text-[#1D1B2A] dark:text-[#F4F1FA] truncate"
            >
              CUSTOMIZE · {gameTitle.toUpperCase()}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to game"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#FFFFFF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn shrink-0 cursor-pointer touch-manipulation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Preview + Category Tabs */}
        <div className="p-3.5 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-4 p-3 sm:p-3.5 rounded-xl bg-[#F7F3FF] dark:bg-[#151221] border-2 border-[#252136] dark:border-[#C4B5FD]/40">
            <canvas
              ref={previewCanvasRef}
              className="w-full max-w-[280px] aspect-[280/148] rounded-lg border-2 border-[#252136] shrink-0 block"
            />
            <div className="space-y-1.5 text-center sm:text-left">
              <span className="inline-flex items-center gap-1 font-pixel text-[10px] px-2 py-0.5 rounded bg-[#FFE885] text-[#1D1B2A] border border-[#252136]">
                <Sparkles className="w-3 h-3" />
                <span>LIVE PREVIEW</span>
              </span>
              <p className="font-display font-bold text-base text-[#1D1B2A] dark:text-[#F4F1FA]">
                Personalize Your Style &amp; Rules
              </p>
              <p className="text-xs text-[#4A445E] dark:text-[#C9C3DC] leading-relaxed">
                Changes preview live above and save automatically to your browser when you hit Apply Changes.
              </p>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#EFE7FF] dark:bg-[#151221] border-2 border-[#252136]/40">
            {[
              { id: 'look' as const, label: 'LOOK & SKIN', Icon: Palette },
              { id: 'effects' as const, label: 'TRAILS & FX', Icon: Sparkles },
              { id: 'theme' as const, label: 'THEMES', Icon: Wand2 },
              { id: 'settings' as const, label: 'SETTINGS', Icon: Sliders },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  playRetroTone(muted, 520, 0.05, 'triangle');
                }}
                className={`flex items-center justify-center gap-1.5 min-h-[38px] py-2 px-2 rounded-lg font-pixel text-[9px] sm:text-[10px] cursor-pointer touch-manipulation transition-colors ${
                  tab === id
                    ? 'bg-[#FFE885] text-[#1D1B2A] border-2 border-[#252136]'
                    : 'text-[#4A445E] dark:text-[#C9C3DC] hover:text-[#1D1B2A] dark:hover:text-white border-2 border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {tab === 'look' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="font-pixel text-[11px] text-[#5B35B5] dark:text-[#D5C2FF]">
                  {catalog.primaryLabel.toUpperCase()}
                </p>
                <div className="flex flex-wrap gap-2">
                  {catalog.primaryColors.map((col) => {
                    const selected = draft.primaryColor === col.id;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          setDraft((p) => ({ ...p, primaryColor: col.id }));
                          playRetroTone(muted, 600, 0.05, 'sine');
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 text-xs font-semibold cursor-pointer ${
                          selected
                            ? 'bg-[#FFE885] text-[#1D1B2A] border-[#252136] ring-2 ring-[#6D3FD8]'
                            : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] border-[#252136]/35'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-[#252136] shrink-0"
                          style={{ backgroundColor: col.hex }}
                        />
                        <span>{col.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-pixel text-[11px] text-[#5B35B5] dark:text-[#D5C2FF]">
                  {catalog.skinLabel.toUpperCase()}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {catalog.skins.map((sk) => {
                    const selected = draft.skin === sk.id;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => {
                          setDraft((p) => ({ ...p, skin: sk.id }));
                          playRetroTone(muted, 540, 0.05, 'triangle');
                        }}
                        className={`p-2.5 rounded-xl border-2 text-left cursor-pointer ${
                          selected
                            ? 'bg-[#A6F0CC] text-[#12261D] border-[#252136]'
                            : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] border-[#252136]/30'
                        }`}
                      >
                        <div className="font-pixel text-[10px]">{sk.label}</div>
                        <div className="text-[11px] opacity-80 mt-0.5">{sk.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-pixel text-[11px] text-[#5B35B5] dark:text-[#D5C2FF]">
                  {catalog.secondaryLabel.toUpperCase()}
                </p>
                <div className="flex flex-wrap gap-2">
                  {catalog.secondaries.map((sec) => {
                    const selected = draft.secondaryStyle === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => {
                          setDraft((p) => ({ ...p, secondaryStyle: sec.id }));
                          playRetroTone(muted, 580, 0.05, 'sine');
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 text-xs font-pixel cursor-pointer ${
                          selected
                            ? 'bg-[#FFE885] text-[#1D1B2A] border-[#252136]'
                            : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] border-[#252136]/30'
                        }`}
                      >
                        {sec.swatch && (
                          <span
                            className="w-3 h-3 rounded-full border border-[#252136]"
                            style={{ backgroundColor: sec.swatch }}
                          />
                        )}
                        <span>{sec.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'effects' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="font-pixel text-[11px] text-[#5B35B5] dark:text-[#D5C2FF]">
                  {catalog.effectLabel.toUpperCase()}
                </p>
                <div className="flex flex-wrap gap-2">
                  {catalog.effects.map((ef) => {
                    const selected = draft.effectColor === ef.id;
                    return (
                      <button
                        key={ef.id}
                        type="button"
                        onClick={() => {
                          setDraft((p) => ({ ...p, effectColor: ef.id }));
                          playRetroTone(muted, 620, 0.06, 'sine');
                        }}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-xs font-semibold cursor-pointer ${
                          selected
                            ? 'bg-[#FFE885] text-[#1D1B2A] border-[#252136]'
                            : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] border-[#252136]/30'
                        }`}
                      >
                        {ef.hex && (
                          <span
                            className="w-4 h-4 rounded-full border border-[#252136]"
                            style={{ backgroundColor: ef.hex }}
                          />
                        )}
                        <span>{ef.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-pixel text-[11px] text-[#5B35B5] dark:text-[#D5C2FF]">
                  {catalog.trailLabel.toUpperCase()}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {catalog.trails.map((tr) => {
                    const selected = draft.trailStyle === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          setDraft((p) => ({ ...p, trailStyle: tr.id }));
                          playRetroTone(muted, 640, 0.06, 'triangle');
                        }}
                        className={`p-2.5 rounded-xl border-2 font-pixel text-[10px] text-center cursor-pointer ${
                          selected
                            ? 'bg-[#A6F0CC] text-[#12261D] border-[#252136]'
                            : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] border-[#252136]/30'
                        }`}
                      >
                        {tr.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'theme' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {THEME_PRESETS.map((th) => {
                const selected = draft.theme === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => {
                      setDraft((p) => ({ ...p, theme: th.id }));
                      playRetroTone(muted, 659, 0.07, 'triangle');
                    }}
                    className={`p-3 rounded-xl border-2 text-left cursor-pointer transition-transform hover:-translate-y-0.5 ${
                      selected
                        ? 'bg-[#FFE885] text-[#1D1B2A] border-[#252136] ring-2 ring-[#6D3FD8]'
                        : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] border-[#252136]/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel text-[10px]">{th.name}</span>
                      {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </div>
                    <div className="flex items-center gap-1 mt-2">
                      {[th.skyTop, th.skyBot, th.road, th.curbA, th.accent].map((hex, i) => (
                        <span
                          key={i}
                          className="w-4 h-4 rounded-xs border border-[#252136]/50"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-3.5">
              {catalog.hasDifficulty && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-pixel text-[11px] text-[#1D1B2A] dark:text-[#F4F1FA]">
                    DIFFICULTY
                  </span>
                  <div className="flex gap-1.5">
                    {(['easy', 'normal', 'hard'] as DifficultyLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => updateSetting('difficulty', lvl)}
                        className={`px-3 py-1 rounded-lg font-pixel text-[10px] border-2 cursor-pointer ${
                          draft.settings.difficulty === lvl
                            ? 'bg-[#A6F0CC] text-[#12261D] border-[#252136]'
                            : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#4A445E] dark:text-[#C9C3DC] border-[#252136]/30'
                        }`}
                      >
                        {lvl.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {catalog.hasSpeed && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-pixel text-[11px] text-[#1D1B2A] dark:text-[#F4F1FA]">
                    {catalog.speedLabel.toUpperCase()}
                  </span>
                  <div className="flex gap-1.5">
                    {([0.85, 1, 1.15] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => updateSetting('speedScale', sp)}
                        className={`px-3 py-1 rounded-lg font-pixel text-[10px] border-2 cursor-pointer ${
                          draft.settings.speedScale === sp
                            ? 'bg-[#FFE885] text-[#1D1B2A] border-[#252136]'
                            : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#4A445E] dark:text-[#C9C3DC] border-[#252136]/30'
                        }`}
                      >
                        {sp === 0.85 ? 'CHILL' : sp === 1 ? 'STANDARD' : 'TURBO'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-pixel text-[11px] text-[#1D1B2A] dark:text-[#F4F1FA]">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>VOLUME ({draft.settings.volume}%)</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={draft.settings.volume}
                  aria-label="Sound volume"
                  onChange={(e) => updateSetting('volume', Number(e.target.value))}
                  className="w-full sm:w-40 h-7 touch-none accent-[#6D3FD8] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => updateSetting('musicEnabled', !draft.settings.musicEnabled)}
                  className={`py-2 px-3 rounded-xl font-pixel text-[10px] border-2 cursor-pointer ${
                    draft.settings.musicEnabled
                      ? 'bg-[#A6F0CC] text-[#12261D] border-[#252136]'
                      : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#4A445E] dark:text-[#C9C3DC] border-[#252136]/30'
                  }`}
                >
                  MUSIC: {draft.settings.musicEnabled ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => updateSetting('sfxEnabled', !draft.settings.sfxEnabled)}
                  className={`py-2 px-3 rounded-xl font-pixel text-[10px] border-2 cursor-pointer ${
                    draft.settings.sfxEnabled
                      ? 'bg-[#A6F0CC] text-[#12261D] border-[#252136]'
                      : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#4A445E] dark:text-[#C9C3DC] border-[#252136]/30'
                  }`}
                >
                  SFX: {draft.settings.sfxEnabled ? 'ON' : 'OFF'}
                </button>
                {supportsVibration && (
                  <button
                    type="button"
                    onClick={() => updateSetting('vibrationEnabled', !draft.settings.vibrationEnabled)}
                    className={`py-2 px-3 rounded-xl font-pixel text-[10px] border-2 cursor-pointer ${
                      draft.settings.vibrationEnabled
                        ? 'bg-[#A6F0CC] text-[#12261D] border-[#252136]'
                        : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#4A445E] dark:text-[#C9C3DC] border-[#252136]/30'
                    }`}
                  >
                    VIBRATE: {draft.settings.vibrationEnabled ? 'ON' : 'OFF'}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-pixel text-[11px] text-[#1D1B2A] dark:text-[#F4F1FA]">
                  VISUAL FX INTENSITY
                </span>
                <div className="flex gap-1.5">
                  {(['low', 'medium', 'high'] as FxIntensity[]).map((fx) => (
                    <button
                      key={fx}
                      type="button"
                      onClick={() => updateSetting('fxIntensity', fx)}
                      className={`px-3 py-1 rounded-lg font-pixel text-[10px] border-2 cursor-pointer ${
                        draft.settings.fxIntensity === fx
                          ? 'bg-[#D9C4FF] text-[#1D1B2A] border-[#252136]'
                          : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#4A445E] dark:text-[#C9C3DC] border-[#252136]/30'
                      }`}
                    >
                      {fx.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {catalog.hasControlPref && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-pixel text-[11px] text-[#1D1B2A] dark:text-[#F4F1FA]">
                    CONTROLS HUD
                  </span>
                  <div className="flex gap-1.5">
                    {(['auto', 'keyboard', 'touch'] as ControlPreference[]).map((cp) => (
                      <button
                        key={cp}
                        type="button"
                        onClick={() => updateSetting('controlPref', cp)}
                        className={`px-3 py-1 rounded-lg font-pixel text-[10px] border-2 cursor-pointer ${
                          draft.settings.controlPref === cp
                            ? 'bg-[#B3DBFF] text-[#1D1B2A] border-[#252136]'
                            : 'bg-[#FFFFFF] dark:bg-[#241E38] text-[#4A445E] dark:text-[#C9C3DC] border-[#252136]/30'
                        }`}
                      >
                        {cp.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="px-3.5 sm:px-5 py-3 bg-[#F7F3FF] dark:bg-[#151221] border-t-2 border-[#252136]/20 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl text-[10px] sm:text-[11px] font-pixel bg-[#FFFFFF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn touch-manipulation cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>RESET TO DEFAULT</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-3.5 py-2 rounded-xl text-[10px] sm:text-[11px] font-pixel bg-[#EFE7FF] text-[#1D1B2A] pixel-btn touch-manipulation cursor-pointer"
            >
              BACK TO GAME
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl text-[10px] sm:text-[11px] font-pixel bg-[#A6F0CC] hover:bg-[#8CE8BC] text-[#12261D] pixel-btn touch-manipulation cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>APPLY CHANGES</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export { DEFAULT_GAME_CONFIGS };
