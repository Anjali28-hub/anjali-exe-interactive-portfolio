import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Flame, Lock, Palette, Pause, Play, RotateCcw, Sparkles, Trophy, Volume2, VolumeX, Wand2 } from 'lucide-react';
import type { ProjectLevel } from '../../data/portfolioData';
import { PixelImage } from '../PixelImage';
import { playRetroTone, setAudioSettings, stopAmbientMusic, syncAmbientMusic, triggerHaptic } from './audioFx';
import { GameCustomizeModal } from './GameCustomizeModal';
import { getThemePalette, loadGameCustomConfig, type GameCustomConfig } from './gameCustomization';

type GameState = 'READY' | 'STUDIO_SHOP' | 'SCULPT' | 'FIRING' | 'PAINT' | 'SHOWCASE' | 'PAUSED';
type ClayId = 'terracotta' | 'porcelain' | 'stoneware' | 'goldclay';
type StampKind = 'none' | 'flower' | 'wave' | 'star';

interface Props {
  project: ProjectLevel;
  bestScore: number;
  isCleared: boolean;
  onProgress: (score: number, cleared: boolean) => void;
  onBackToPortfolio: () => void;
}

const W = 640;
const H = 380;
const SLICES = 20;
const SAVE_KEY = 'anjali-zen-pottery-v1';

const CLAYS: Array<{ id: ClayId; name: string; wet: string; fired: string; hi: string; cost: number }> = [
  { id: 'terracotta', name: 'Warm Terracotta', wet: '#C26D4A', fired: '#D98A6C', hi: '#F6C2A8', cost: 0 },
  { id: 'porcelain', name: 'Ivory Porcelain', wet: '#E2DDD5', fired: '#F8F6F2', hi: '#FFFFFF', cost: 110 },
  { id: 'stoneware', name: 'Speckled Clay', wet: '#A89F91', fired: '#C7BFB3', hi: '#EFECE6', cost: 180 },
  { id: 'goldclay', name: 'Sunlit Ochre', wet: '#D9A441', fired: '#EAB308', hi: '#FEF08A', cost: 260 },
];

const GLAZES = [
  { id: 'celadon', name: 'Celadon', hex: '#86EFAC', cost: 0 },
  { id: 'sakura', name: 'Sakura', hex: '#F9A8D4', cost: 0 },
  { id: 'butter', name: 'Butter', hex: '#FDE047', cost: 0 },
  { id: 'cobalt', name: 'Cobalt', hex: '#3B82F6', cost: 90 },
  { id: 'obsidian', name: 'Obsidian', hex: '#1E293B', cost: 130 },
  { id: 'gold', name: 'Gold Trim', hex: '#FACC15', cost: 190 },
];

const TEMPLATES: Array<{ id: string; name: string; radii: number[] }> = [
  {
    id: 'bowl',
    name: 'Tea Bowl',
    radii: [42, 48, 56, 65, 73, 80, 84, 86, 86, 85, 83, 80, 77, 74, 72, 70, 68, 67, 66, 66],
  },
  {
    id: 'amphora',
    name: 'Amphora Vase',
    radii: [34, 42, 54, 66, 74, 78, 76, 70, 62, 52, 42, 34, 30, 29, 32, 38, 46, 52, 56, 58],
  },
  {
    id: 'tulip',
    name: 'Tulip Pitcher',
    radii: [40, 48, 58, 68, 74, 76, 74, 68, 60, 52, 45, 41, 40, 44, 52, 60, 68, 74, 78, 80],
  },
  {
    id: 'free',
    name: 'Free-Create',
    radii: Array.from({ length: SLICES }, () => 56),
  },
];

interface SavedPot {
  radii: number[];
  bandColors: (string | null)[];
  clayId: ClayId;
  value: number;
}

interface PotterySave {
  coins: number;
  bestScore: number;
  unlockedClays: ClayId[];
  unlockedGlazes: string[];
  shelf: SavedPot[];
}

function loadSave(): PotterySave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return {
        coins: 50,
        bestScore: 0,
        unlockedClays: ['terracotta'],
        unlockedGlazes: ['celadon', 'sakura', 'butter'],
        shelf: [],
      };
    }
    const p = JSON.parse(raw) as Partial<PotterySave>;
    return {
      coins: Number(p.coins) || 0,
      bestScore: Number(p.bestScore) || 0,
      unlockedClays: Array.isArray(p.unlockedClays) && p.unlockedClays.length ? (p.unlockedClays as ClayId[]) : ['terracotta'],
      unlockedGlazes: Array.isArray(p.unlockedGlazes) && p.unlockedGlazes.length ? p.unlockedGlazes : ['celadon', 'sakura', 'butter'],
      shelf: Array.isArray(p.shelf) ? p.shelf.slice(-4) : [],
    };
  } catch {
    return {
      coins: 50,
      bestScore: 0,
      unlockedClays: ['terracotta'],
      unlockedGlazes: ['celadon', 'sakura', 'butter'],
      shelf: [],
    };
  }
}

function persistSave(data: PotterySave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export const ZenPotteryGame: React.FC<Props> = ({
  project,
  bestScore,
  isCleared,
  onProgress,
  onBackToPortfolio,
}) => {
  const [save, setSave] = useState<PotterySave>(() => loadSave());
  const [gameState, setGameState] = useState<GameState>('READY');
  const [prevState, setPrevState] = useState<GameState>('SCULPT');
  const [templateIdx, setTemplateIdx] = useState(0);
  const [clayId, setClayId] = useState<ClayId>('terracotta');
  const [glazeHex, setGlazeHex] = useState('#86EFAC');
  const [stamp, setStamp] = useState<StampKind>('none');
  const [matchPct, setMatchPct] = useState(55);
  const [kilnTemp, setKilnTemp] = useState(25);
  const [auctionCoins, setAuctionCoins] = useState(0);
  const [muted, setMuted] = useState(false);
  const [customConfig, setCustomConfig] = useState<GameCustomConfig>(() => loadGameCustomConfig('zen-pottery'));
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>('READY');
  const mutedRef = useRef(false);
  const customRef = useRef<GameCustomConfig>(customConfig);
  const customizeOpenRef = useRef(false);
  const onProgressRef = useRef(onProgress);
  const draggingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const lastSliceRef = useRef<number | null>(null);
  const lastSoundRef = useRef(0);
  const kilnTempRef = useRef(25);

  const potRef = useRef({
    radii: Array.from({ length: SLICES }, () => 56),
    potHeight: 190,
    bandColors: Array.from({ length: SLICES }, () => null as string | null),
    stamps: [] as Array<{ slice: number; kind: StampKind; color: string }>,
    spinAngle: 0,
  });

  useEffect(() => {
    stateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    customRef.current = customConfig;
    setAudioSettings(customConfig.settings.volume, customConfig.settings.sfxEnabled);
  }, [customConfig]);

  useEffect(() => {
    customizeOpenRef.current = customizeOpen;
  }, [customizeOpen]);

  useEffect(() => {
    const activeAudio = ['SCULPT', 'FIRING', 'PAINT'].includes(gameState);
    syncAmbientMusic(
      activeAudio && customConfig.settings.musicEnabled,
      'zen-pottery',
      customConfig.settings.volume,
      muted
    );
    return () => stopAmbientMusic();
  }, [gameState, customConfig.settings.musicEnabled, customConfig.settings.volume, muted]);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  const computeMatch = useCallback((radii: number[], tmplIdx: number) => {
    const tmpl = TEMPLATES[tmplIdx] ?? TEMPLATES[0];
    if (tmpl.id === 'free') return 95;
    let diffSum = 0;
    for (let i = 0; i < SLICES; i++) {
      diffSum += Math.abs(radii[i] - tmpl.radii[i]);
    }
    const avgDiff = diffSum / SLICES;
    return Math.max(15, Math.min(100, Math.round(100 - avgDiff * 2.1)));
  }, []);

  const startStudio = useCallback(() => {
    potRef.current = {
      radii: Array.from({ length: SLICES }, () => 56),
      potHeight: 190,
      bandColors: Array.from({ length: SLICES }, () => null),
      stamps: [],
      spinAngle: 0,
    };
    setMatchPct(computeMatch(potRef.current.radii, templateIdx));
    kilnTempRef.current = 25;
    setKilnTemp(25);
    stateRef.current = 'SCULPT';
    setGameState('SCULPT');
    playRetroTone(mutedRef.current, 440, 0.14, 'sine', 660);
  }, [computeMatch, templateIdx]);

  const startKilnFiring = useCallback(() => {
    stateRef.current = 'FIRING';
    setGameState('FIRING');
    kilnTempRef.current = 180;
    setKilnTemp(180);
    playRetroTone(mutedRef.current, 294, 0.25, 'triangle', 587);
  }, []);

  const finishAndAuction = useCallback(() => {
    const pot = potRef.current;
    const match = computeMatch(pot.radii, templateIdx);
    const paintedSlices = pot.bandColors.filter(Boolean).length;
    const artistryBonus = Math.min(80, paintedSlices * 5 + pot.stamps.length * 14);
    const totalValue = Math.round(match * 2.2 + artistryBonus);

    setMatchPct(match);
    setAuctionCoins(totalValue);
    onProgressRef.current(totalValue, true);

    setSave((prev) => {
      const nextShelf: SavedPot[] = [
        ...prev.shelf,
        { radii: [...pot.radii], bandColors: [...pot.bandColors], clayId, value: totalValue },
      ].slice(-4);
      const updated: PotterySave = {
        ...prev,
        coins: prev.coins + Math.round(totalValue * 0.55),
        bestScore: Math.max(prev.bestScore, totalValue),
        shelf: nextShelf,
      };
      persistSave(updated);
      return updated;
    });

    stateRef.current = 'SHOWCASE';
    setGameState('SHOWCASE');
    playRetroTone(mutedRef.current, 659, 0.22, 'triangle', 1046);
    triggerHaptic(customRef.current.settings.vibrationEnabled, 30);
  }, [clayId, computeMatch, templateIdx]);

  const togglePause = useCallback(() => {
    if (stateRef.current === 'SCULPT' || stateRef.current === 'PAINT') {
      setPrevState(stateRef.current);
      stateRef.current = 'PAUSED';
      setGameState('PAUSED');
    } else if (stateRef.current === 'PAUSED') {
      stateRef.current = prevState;
      setGameState(prevState);
    }
  }, [prevState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (customizeOpenRef.current) return;
      if (!['SCULPT', 'PAINT', 'PAUSED'].includes(stateRef.current)) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'p' || e.key === 'P') {
        togglePause();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        togglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        startStudio();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [startStudio, togglePause]);

  // Kiln Firing Progression
  useEffect(() => {
    if (gameState !== 'FIRING') return;
    const timer = window.setInterval(() => {
      setKilnTemp((t) => {
        if (t >= 1050) {
          window.clearInterval(timer);
          kilnTempRef.current = 1050;
          stateRef.current = 'PAINT';
          setGameState('PAINT');
          playRetroTone(mutedRef.current, 587, 0.18, 'sine', 880);
          triggerHaptic(customRef.current.settings.vibrationEnabled, 35);
          return 1050;
        }
        const nextT = t + 75;
        kilnTempRef.current = nextT;
        return nextT;
      });
    }, 95);
    return () => window.clearInterval(timer);
  }, [gameState]);

  // 60 FPS Studio Wheel Render Loop
  useEffect(() => {
    if (gameState === 'READY' || gameState === 'STUDIO_SHOP') return;
    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetW = Math.round(W * dpr);
          const targetH = Math.round(H * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          ctx.setTransform(targetW / W, 0, 0, targetH / H, 0, 0);

          const cfg = customRef.current;
          const themePal = getThemePalette(cfg.theme);
          const pot = potRef.current;
          if (stateRef.current !== 'PAUSED') {
            pot.spinAngle += dt * (stateRef.current === 'SCULPT' ? 5.2 : 2.6) * cfg.settings.speedScale;
          }

          // Sunlit Craft Studio Backdrop (or custom theme preset)
          const wallGrad = ctx.createLinearGradient(0, 0, 0, H);
          if (cfg.theme !== 'default') {
            wallGrad.addColorStop(0, themePal.skyTop);
            wallGrad.addColorStop(0.65, themePal.skyBot);
            wallGrad.addColorStop(1, themePal.ground);
          } else {
            wallGrad.addColorStop(0, '#FEF3C7');
            wallGrad.addColorStop(0.65, '#FDE68A');
            wallGrad.addColorStop(1, '#F59E0B');
          }
          ctx.fillStyle = wallGrad;
          ctx.fillRect(0, 0, W, H);

          // Soft Sunlit Window Shafts
          ctx.fillStyle = cfg.theme === 'neon-glow' || cfg.theme === 'midnight-galaxy' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.28)';
          ctx.beginPath();
          ctx.moveTo(40, 0);
          ctx.lineTo(185, 0);
          ctx.lineTo(295, H);
          ctx.lineTo(110, H);
          ctx.closePath();
          ctx.fill();

          // Material palette for bench & wheel
          const benchMat =
            cfg.skin === 'slate'
              ? { body: '#334155', edge: '#475569', rim: '#1E293B', face: '#CBD5E1' }
              : cfg.skin === 'pastel'
                ? { body: '#DDD6FE', edge: '#C4B5FD', rim: '#A78BFA', face: '#FCE7F3' }
                : cfg.skin === 'walnut'
                  ? { body: '#451A03', edge: '#78350F', rim: '#292524', face: '#D6D3D1' }
                  : { body: '#78350F', edge: '#92400E', rim: '#475569', face: '#94A3B8' };

          // Display Shelf with Previously Crafted Vessels (Top Left)
          ctx.fillStyle = benchMat.edge;
          ctx.fillRect(24, 118, 155, 10);
          save.shelf.forEach((sp, idx) => {
            const sx = 46 + idx * 36;
            const sy = 118;
            ctx.fillStyle = CLAYS.find((c) => c.id === sp.clayId)?.fired ?? '#D98A6C';
            for (let i = 0; i < SLICES; i += 2) {
              const w = sp.radii[i] * 0.26;
              ctx.fillStyle = sp.bandColors[i] ?? (CLAYS.find((c) => c.id === sp.clayId)?.fired ?? '#D98A6C');
              ctx.fillRect(sx - w, sy - 4 - i * 2.1, w * 2, 4.4);
            }
          });

          // Wooden Studio Workbench & Potter's Wheel
          ctx.fillStyle = benchMat.body;
          ctx.fillRect(0, H - 72, W, 72);
          ctx.fillStyle = benchMat.edge;
          ctx.fillRect(0, H - 72, W, 10);

          const cx = W / 2 + 20;
          const baseY = H - 74;

          // Spinning Metal/Wood Wheel Head
          ctx.fillStyle = benchMat.rim;
          ctx.beginPath();
          ctx.ellipse(cx, baseY + 6, 128, 22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = benchMat.face;
          ctx.beginPath();
          ctx.ellipse(cx, baseY, 124, 18, 0, 0, Math.PI * 2);
          ctx.fill();
          // Rotating wheel grain dot
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(pot.spinAngle) * 92, baseY + Math.sin(pot.spinAngle) * 10, 4.5, 0, Math.PI * 2);
          ctx.fill();

          // Target Silhouette Guide (during SCULPT step)
          const tmpl = TEMPLATES[templateIdx] ?? TEMPLATES[0];
          const sliceH = pot.potHeight / SLICES;
          if (gameState === 'SCULPT' && tmpl.id !== 'free') {
            ctx.strokeStyle = cfg.theme === 'neon-glow' || cfg.theme === 'midnight-galaxy' ? 'rgba(255, 255, 255, 0.45)' : 'rgba(29, 27, 42, 0.36)';
            ctx.setLineDash([5, 5]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < SLICES; i++) {
              const py = baseY - (i + 0.5) * sliceH;
              const px = cx - tmpl.radii[i];
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            for (let i = SLICES - 1; i >= 0; i--) {
              const py = baseY - (i + 0.5) * sliceH;
              ctx.lineTo(cx + tmpl.radii[i], py);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // 3D-Shaded Spinning Clay / Ceramic Vessel!
          const clayCfg = CLAYS.find((c) => c.id === clayId) ?? CLAYS[0];
          const isBaked = gameState !== 'SCULPT';
          const customClay = cfg.primaryColor !== 'default' ? cfg.primaryColor : null;

          for (let i = 0; i < SLICES; i++) {
            const r = pot.radii[i];
            const sy = baseY - (i + 1) * sliceH;
            const baseCol = pot.bandColors[i] ?? customClay ?? (isBaked ? clayCfg.fired : clayCfg.wet);
            const sheenStop =
              cfg.secondaryStyle === 'matte'
                ? baseCol
                : cfg.secondaryStyle === 'pearl'
                  ? '#FFFFFF'
                  : isBaked
                    ? '#FEF3C7'
                    : clayCfg.hi;

            const grad = ctx.createLinearGradient(cx - r, sy, cx + r, sy);
            grad.addColorStop(0, '#451A03');
            grad.addColorStop(0.28, baseCol);
            grad.addColorStop(0.55, sheenStop);
            grad.addColorStop(0.85, baseCol);
            grad.addColorStop(1, '#292524');

            ctx.fillStyle = grad;
            ctx.fillRect(cx - r, sy, r * 2, sliceH + 1.2);
          }

          // Decorative Stamps rotating around the pot!
          for (const st of pot.stamps) {
            const sy = baseY - (st.slice + 0.5) * sliceH;
            const r = pot.radii[st.slice] * 0.72;
            const sx = cx + Math.sin(pot.spinAngle + st.slice * 0.4) * r;
            ctx.fillStyle = st.color;
            ctx.font = 'bold 13px Silkscreen, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(st.kind === 'flower' ? '✿' : st.kind === 'wave' ? '≈' : '★', sx, sy + 4);
          }

          // Top Rim Opening Elliptical Shading
          const topR = pot.radii[SLICES - 1];
          const topY = baseY - pot.potHeight;
          ctx.fillStyle = '#292524';
          ctx.beginPath();
          ctx.ellipse(cx, topY, Math.max(8, topR - 5), 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = customClay ?? clayCfg.hi;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(cx, topY, topR, 9, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Ambient Floating Studio Motes / Petals
          if (cfg.trailStyle !== 'none') {
            const fxCount = cfg.settings.fxIntensity === 'high' ? 16 : cfg.settings.fxIntensity === 'low' ? 4 : 9;
            const tSec = now / 1000;
            ctx.save();
            ctx.fillStyle = cfg.effectColor;
            for (let i = 0; i < fxCount; i++) {
              const px = (70 + i * 58 + Math.sin(tSec * 0.8 + i) * 26) % (W - 30);
              const py = 36 + ((tSec * 22 + i * 37) % (H - 120));
              ctx.globalAlpha = 0.55 + Math.sin(tSec * 2 + i) * 0.25;
              if (cfg.trailStyle === 'petals') {
                ctx.beginPath();
                ctx.ellipse(px, py, 4.5, 2.5, tSec + i, 0, Math.PI * 2);
                ctx.fill();
              } else {
                ctx.beginPath();
                ctx.arc(px, py, 2.6, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.restore();
          }

          // Kiln Glow Overlay during FIRING
          if (gameState === 'FIRING') {
            ctx.fillStyle = 'rgba(249, 115, 22, 0.36)';
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(19, 17, 28, 0.84)';
            ctx.fillRect(W / 2 - 150, 20, 300, 44);
            ctx.fillStyle = '#FFE885';
            ctx.font = 'bold 12px Silkscreen, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`FIRING KILN: ${kilnTempRef.current}°C`, W / 2, 46);
          }
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [clayId, gameState, save.shelf, templateIdx]);

  const applyStudioPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) return;
    const pot = potRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    const cx = W / 2 + 20;
    const baseY = H - 74;
    const sliceH = pot.potHeight / SLICES;
    const rawIdx = Math.floor((baseY - y) / sliceH);
    if (rawIdx < -1 || rawIdx > SLICES) return;
    const sliceIdx = Math.max(0, Math.min(SLICES - 1, rawIdx));

    const prevSlice = lastSliceRef.current ?? sliceIdx;
    const startSlice = Math.min(prevSlice, sliceIdx);
    const endSlice = Math.max(prevSlice, sliceIdx);
    lastSliceRef.current = sliceIdx;

    const now = performance.now();

    if (gameState === 'SCULPT') {
      const targetR = Math.max(22, Math.min(108, Math.abs(x - cx)));
      for (let s = startSlice; s <= endSlice; s++) {
        for (let d = -2; d <= 2; d++) {
          const idx = s + d;
          if (idx >= 0 && idx < SLICES) {
            const weight = d === 0 ? 0.42 : d === -1 || d === 1 ? 0.22 : 0.08;
            pot.radii[idx] += (targetR - pot.radii[idx]) * weight;
          }
        }
      }
      // Subtle height adjust when dragging top slices
      if (sliceIdx >= SLICES - 2) {
        pot.potHeight = Math.max(135, Math.min(230, baseY - y + 10));
      }
      setMatchPct(computeMatch(pot.radii, templateIdx));
      if (now - lastSoundRef.current > 110) {
        lastSoundRef.current = now;
        playRetroTone(mutedRef.current, 180 + sliceIdx * 6, 0.05, 'sine', undefined, 0.02);
      }
    } else if (gameState === 'PAINT') {
      if (stamp !== 'none') {
        if (!pot.stamps.some((s) => s.slice === sliceIdx && s.kind === stamp)) {
          pot.stamps.push({ slice: sliceIdx, kind: stamp, color: glazeHex });
          playRetroTone(mutedRef.current, 660, 0.08, 'triangle', 880);
        }
      } else {
        for (let s = startSlice; s <= endSlice; s++) {
          pot.bandColors[s] = glazeHex;
          if (s + 1 < SLICES) pot.bandColors[s + 1] = glazeHex;
        }
        if (now - lastSoundRef.current > 110) {
          lastSoundRef.current = now;
          playRetroTone(mutedRef.current, 320 + sliceIdx * 8, 0.04, 'triangle', undefined, 0.02);
        }
      }
    }
  };

  const unlockClay = (id: ClayId, cost: number) => {
    if (save.unlockedClays.includes(id)) {
      setClayId(id);
      return;
    }
    if (save.coins < cost) return;
    const updated: PotterySave = { ...save, coins: save.coins - cost, unlockedClays: [...save.unlockedClays, id] };
    setSave(updated);
    persistSave(updated);
    setClayId(id);
    playRetroTone(muted, 784, 0.14, 'square', 1174);
  };

  const unlockGlaze = (id: string, hex: string, cost: number) => {
    if (save.unlockedGlazes.includes(id)) {
      setGlazeHex(hex);
      return;
    }
    if (save.coins < cost) return;
    const updated: PotterySave = { ...save, coins: save.coins - cost, unlockedGlazes: [...save.unlockedGlazes, id] };
    setSave(updated);
    persistSave(updated);
    setGlazeHex(hex);
    playRetroTone(muted, 784, 0.14, 'square', 1174);
  };

  return (
    <div className="border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/40 bg-[#FFFBEB] dark:bg-[#151221]">
      {gameState === 'READY' || gameState === 'STUDIO_SHOP' ? (
        <div className="relative min-h-[370px] sm:min-h-[395px] sm:aspect-[16/10] w-full overflow-hidden flex flex-col">
          <PixelImage
            src={project.thumbnail}
            alt={project.title}
            title={project.title}
            tone={project.tone}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="relative flex-1 bg-gradient-to-t from-[#1D140E]/96 via-[#1D140E]/68 to-[#1D140E]/25 flex flex-col justify-between gap-3 p-3.5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-pixel text-[11px] px-2.5 py-1 rounded-md bg-[#1D1B2A]/90 text-[#FFE885] border border-[#FFE885]/50">
                <Palette className="w-3.5 h-3.5" />
                <span>ZEN POTTERY · {save.coins} COINS · {save.shelf.length} SHELF</span>
              </span>
              {(isCleared || Math.max(bestScore, save.bestScore) > 0) && (
                <span className="inline-flex items-center gap-1.5 font-pixel text-[11px] px-2.5 py-1 rounded-md bg-[#A6F0CC] text-[#12261D] border border-[#252136]">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{isCleared ? `CLEARED · BEST ${Math.max(bestScore, save.bestScore)}` : `BEST ${Math.max(bestScore, save.bestScore)}`}</span>
                </span>
              )}
            </div>

            {gameState === 'STUDIO_SHOP' ? (
              <div className="bg-[#1D1B2A]/92 border border-[#FFE885]/40 rounded-xl p-3 space-y-2.5 my-auto">
                <p className="font-pixel text-[10px] text-[#FFE885]">CLAY &amp; GLAZE STUDIO SHOP</p>
                <div className="flex flex-wrap gap-2">
                  {CLAYS.map((c) => {
                    const owned = save.unlockedClays.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={!owned && save.coins < c.cost}
                        onClick={() => unlockClay(c.id, c.cost)}
                        className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg text-[10px] font-pixel border touch-manipulation ${
                          clayId === c.id
                            ? 'bg-[#FFE885] text-[#1D1B2A] border-white'
                            : owned
                              ? 'bg-[#2E2647] text-white border-white/25'
                              : 'bg-[#1D1B2A] text-white/75 border-white/15 disabled:opacity-45'
                        }`}
                      >
                        {!owned && <Lock className="w-2.5 h-2.5" />}
                        <span>{c.name}{!owned ? ` (${c.cost})` : ''}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  {GLAZES.map((g) => {
                    const owned = save.unlockedGlazes.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        disabled={!owned && save.coins < g.cost}
                        onClick={() => unlockGlaze(g.id, g.hex, g.cost)}
                        className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg text-[10px] font-pixel border touch-manipulation ${
                          owned ? 'bg-[#2E2647] text-white border-white/30' : 'bg-[#1D1B2A] text-white/75 border-white/15 disabled:opacity-45'
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full inline-block border border-white" style={{ backgroundColor: g.hex }} />
                        <span>{g.name}{!owned ? ` (${g.cost})` : ''}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-[#1D1B2A]/85 border border-[#FFE885]/40 rounded-xl p-3 space-y-2 my-auto max-w-lg">
                <p className="font-pixel text-[10px] text-[#FFE885]">CHOOSE CERAMIC SILHOUETTE</p>
                <div className="flex flex-wrap gap-2">
                  {TEMPLATES.map((t, idx) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTemplateIdx(idx)}
                      className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-[10px] font-pixel border touch-manipulation ${
                        templateIdx === idx
                          ? 'bg-[#FFE885] text-[#1D1B2A] border-white'
                          : 'bg-[#2E2647] text-white border-white/25'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="text-white space-y-0.5 max-w-md">
                <p className="text-xs sm:text-sm font-semibold">
                  Sculpt spinning clay, fire it in the kiln, paint glossy glazes &amp; auction your art!
                </p>
                <p className="text-[11px] text-white/80">
                  Drag finger or cursor gently along the spinning clay to shape &amp; glaze.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-pixel bg-[#A6F0CC] hover:bg-[#8CE8BC] text-[#12261D] pixel-btn touch-manipulation cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>CUSTOMIZE</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGameState((s) => (s === 'STUDIO_SHOP' ? 'READY' : 'STUDIO_SHOP'))}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-pixel bg-[#D9C4FF] text-[#1D1B2A] pixel-btn touch-manipulation cursor-pointer"
                >
                  {gameState === 'STUDIO_SHOP' ? 'SILHOUETTES' : 'SHOP'}
                </button>
                <button
                  type="button"
                  onClick={startStudio}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-xl text-xs sm:text-sm font-pixel bg-[#FFE885] hover:bg-[#FFD952] text-[#1D1B2A] pixel-btn whitespace-nowrap touch-manipulation cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>SPIN WHEEL</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="px-3 sm:px-4 py-2 bg-[#FFF5C4] dark:bg-[#312B16] border-b-2 border-[#252136]/25 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-pixel text-[10px] sm:text-xs">
              <span className="text-[#7D5E00] dark:text-[#FFE994]">
                {gameState === 'SCULPT' ? 'STEP 1: SCULPT' : gameState === 'FIRING' ? 'KILN FIRING' : gameState === 'PAINT' ? 'STEP 2: GLAZE' : 'AUCTION'}
              </span>
              <span className="text-[#126E47] dark:text-[#9CF3C8]">MATCH: {matchPct}%</span>
              <span className="hidden sm:inline text-[#1D1B2A] dark:text-[#FFFFFF]">COINS: {save.coins}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  if (gameState === 'SCULPT' || gameState === 'PAINT') togglePause();
                  setCustomizeOpen(true);
                }}
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#D9C4FF] text-[#1D1B2A] border-2 border-[#252136] touch-manipulation cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                <span>CUSTOMIZE</span>
              </button>
              <button
                type="button"
                onClick={togglePause}
                disabled={gameState === 'FIRING' || gameState === 'SHOWCASE'}
                aria-label={gameState === 'PAUSED' ? 'Resume studio' : 'Pause studio'}
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#FFFFFF] text-[#1D1B2A] border-2 border-[#252136] disabled:opacity-50 touch-manipulation cursor-pointer"
              >
                {gameState === 'PAUSED' ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={startStudio}
                aria-label="Restart clay vessel"
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#A6F0CC] text-[#12261D] border-2 border-[#252136] touch-manipulation cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label="Toggle sound"
                className="inline-flex items-center justify-center w-8 h-8 sm:w-7 sm:h-7 rounded-md bg-[#FFFFFF] text-[#1D1B2A] border-2 border-[#252136] touch-manipulation cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="relative w-full bg-[#291D14] flex items-center justify-center">
            <div
              className="relative w-full max-w-[min(100%,calc(55dvh*32/19))] aspect-[32/19] select-none touch-none"
              style={{ WebkitTouchCallout: 'none' }}
              onContextMenu={(e) => e.preventDefault()}
            >
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => {
                  if (gameState !== 'SCULPT' && gameState !== 'PAINT') return;
                  e.preventDefault();
                  if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) return;
                  activePointerIdRef.current = e.pointerId;
                  lastSliceRef.current = null;
                  draggingRef.current = true;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore synthetic events
                  }
                  applyStudioPointer(e);
                }}
                onPointerMove={(e) => {
                  if (draggingRef.current) applyStudioPointer(e);
                }}
                onPointerUp={(e) => {
                  if (activePointerIdRef.current === e.pointerId) {
                    activePointerIdRef.current = null;
                  }
                  draggingRef.current = false;
                  lastSliceRef.current = null;
                  try {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                  } catch {
                    // Ignore synthetic events
                  }
                }}
                onPointerCancel={(e) => {
                  if (activePointerIdRef.current === e.pointerId) {
                    activePointerIdRef.current = null;
                  }
                  draggingRef.current = false;
                  lastSliceRef.current = null;
                }}
                onPointerLeave={(e) => {
                  try {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  } catch {
                    // Ignore synthetic events
                  }
                  if (activePointerIdRef.current === e.pointerId) {
                    activePointerIdRef.current = null;
                  }
                  draggingRef.current = false;
                  lastSliceRef.current = null;
                }}
                className="w-full h-full block cursor-pointer touch-none select-none"
                style={{ WebkitTouchCallout: 'none' }}
              />

              {gameState === 'PAUSED' && (
                <div className="absolute inset-0 bg-[#13111C]/78 flex flex-col items-center justify-center gap-3 p-4 text-center overflow-y-auto">
                  <p className="font-pixel text-base sm:text-xl text-[#FFE885]">STUDIO PAUSED</p>
                  <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3">
                    <button type="button" onClick={togglePause} className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#A6F0CC] text-[#12261D] pixel-btn touch-manipulation">
                      RESUME
                    </button>
                    <button type="button" onClick={startStudio} className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#FFFFFF] text-[#1D1B2A] pixel-btn touch-manipulation">
                      NEW CLAY
                    </button>
                  </div>
                </div>
              )}

              {gameState === 'SHOWCASE' && (
                <div className="absolute inset-0 bg-[#1D140E]/86 flex flex-col items-center justify-center gap-2 sm:gap-3 p-3 sm:p-6 text-center overflow-y-auto">
                  <p className="font-pixel text-base sm:text-2xl text-[#A6F0CC]">MASTERPIECE SOLD!</p>
                  <p className="font-pixel text-xs sm:text-sm text-[#FFE885]">
                    SHAPE MATCH: {matchPct}% · AUCTION VALUE: {auctionCoins} PTS
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 sm:gap-3 pt-1">
                    <button type="button" onClick={startStudio} className="inline-flex items-center gap-2 min-h-[42px] sm:min-h-[44px] px-4 sm:px-5 py-2 rounded-xl text-[11px] sm:text-xs font-pixel bg-[#FFE885] text-[#1D1B2A] pixel-btn touch-manipulation">
                      <RotateCcw className="w-4 h-4" />
                      <span>CRAFT ANOTHER</span>
                    </button>
                    <button type="button" onClick={() => setGameState('STUDIO_SHOP')} className="inline-flex items-center gap-1.5 min-h-[42px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-pixel bg-[#D9C4FF] text-[#1D1B2A] pixel-btn touch-manipulation">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>STUDIO SHOP</span>
                    </button>
                    <button type="button" onClick={onBackToPortfolio} className="inline-flex items-center gap-2 min-h-[42px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-pixel bg-[#FFFFFF] text-[#1D1B2A] pixel-btn touch-manipulation">
                      <ArrowLeft className="w-4 h-4" />
                      <span>BACK TO PORTFOLIO</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Step-Specific Crafting Controls */}
          <div className="px-2.5 sm:px-3 py-2.5 bg-[#FFFFFF] dark:bg-[#1D192B] border-t-2 border-[#252136]/20 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
            {gameState === 'SCULPT' ? (
              <>
                <span className="text-xs text-[#4A445E] dark:text-[#C9C3DC]">
                  Drag along clay to sculpt silhouette ({TEMPLATES[templateIdx].name})
                </span>
                <button
                  type="button"
                  onClick={startKilnFiring}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] w-full sm:w-auto px-4 rounded-lg font-pixel text-xs bg-[#FB923C] active:bg-[#F97316] text-[#1D1B2A] border-2 border-[#252136] sm:ml-auto touch-manipulation cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>FIRE IN KILN</span>
                </button>
              </>
            ) : gameState === 'PAINT' ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {GLAZES.filter((g) => save.unlockedGlazes.includes(g.id)).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      title={g.name}
                      aria-label={`Select ${g.name} glaze`}
                      onClick={() => {
                        setGlazeHex(g.hex);
                        setStamp('none');
                      }}
                      className={`w-9 h-9 sm:w-8 sm:h-8 rounded-full border-2 touch-manipulation cursor-pointer ${
                        glazeHex === g.hex && stamp === 'none' ? 'border-[#1D1B2A] dark:border-white scale-110 ring-2 ring-[#FFE885]' : 'border-[#252136]/40'
                      }`}
                      style={{ backgroundColor: g.hex }}
                    />
                  ))}
                  {(['flower', 'wave', 'star'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      aria-label={`Select ${st} stamp`}
                      onClick={() => setStamp((cur) => (cur === st ? 'none' : st))}
                      className={`min-w-[40px] min-h-[40px] px-2.5 py-1 rounded-lg text-xs font-pixel border-2 touch-manipulation cursor-pointer ${
                        stamp === st ? 'bg-[#FFE885] text-[#1D1B2A] border-[#252136]' : 'bg-[#EFE7FF] text-[#1D1B2A] border-[#252136]/40'
                      }`}
                    >
                      {st === 'flower' ? '✿' : st === 'wave' ? '≈' : '★'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={finishAndAuction}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] w-full sm:w-auto px-4 rounded-lg font-pixel text-xs bg-[#A6F0CC] active:bg-[#7DE4B4] text-[#12261D] border-2 border-[#252136] sm:ml-auto touch-manipulation cursor-pointer"
                >
                  <span>SHOWCASE &amp; SELL</span>
                </button>
              </>
            ) : (
              <span className="text-xs text-[#4A445E] dark:text-[#C9C3DC]">Kiln firing your ceramic piece...</span>
            )}
          </div>
        </div>
      )}

      <GameCustomizeModal
        open={customizeOpen}
        gameId="zen-pottery"
        gameTitle="Zen Pottery & Glaze Studio"
        initialConfig={customConfig}
        muted={muted}
        onApply={(next) => setCustomConfig(next)}
        onClose={() => setCustomizeOpen(false)}
      />
    </div>
  );
};
