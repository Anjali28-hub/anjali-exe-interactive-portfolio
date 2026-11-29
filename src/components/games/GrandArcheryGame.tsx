import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Crosshair, Lock, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, Wand2 } from 'lucide-react';
import type { ProjectLevel } from '../../data/portfolioData';
import { PixelImage } from '../PixelImage';
import { playNoiseBurst, playRetroTone, setAudioSettings, stopAmbientMusic, syncAmbientMusic, triggerHaptic } from './audioFx';
import { GameCustomizeModal } from './GameCustomizeModal';
import { getThemePalette, loadGameCustomConfig, type GameCustomConfig } from './gameCustomization';

type GameState = 'READY' | 'ARMORY' | 'PLAYING' | 'PAUSED' | 'WON' | 'GAME_OVER';
type RangeId = 'meadow' | 'forest' | 'stadium';

interface Props {
  project: ProjectLevel;
  bestScore: number;
  isCleared: boolean;
  onProgress: (score: number, cleared: boolean) => void;
  onBackToPortfolio: () => void;
}

const W = 640;
const H = 380;
const SAVE_KEY = 'anjali-grand-archery-v1';

interface ArcherySave {
  coins: number;
  unlockedBows: string[];
  bestScore: number;
}

const BOWS = [
  { id: 'ash', name: 'Classic Ash', sway: 1.0, windRes: 1.0, cost: 0, color: '#D97706' },
  { id: 'carbon', name: 'Recurve Carbon', sway: 0.65, windRes: 0.72, cost: 80, color: '#38BDF8' },
  { id: 'olympic', name: 'Olympic Pro', sway: 0.35, windRes: 0.45, cost: 160, color: '#F43F5E' },
];

const RANGES: Array<{ id: RangeId; name: string; windMax: number; moving: boolean; aiBase: number }> = [
  { id: 'meadow', name: 'Sunlit Meadow', windMax: 6, moving: false, aiBase: 6 },
  { id: 'forest', name: 'Misty Pine Forest', windMax: 11, moving: true, aiBase: 7 },
  { id: 'stadium', name: 'Olympic Stadium', windMax: 15, moving: true, aiBase: 8 },
];

function loadSave(): ArcherySave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { coins: 40, unlockedBows: ['ash'], bestScore: 0 };
    const p = JSON.parse(raw) as Partial<ArcherySave>;
    return {
      coins: Number(p.coins) || 0,
      unlockedBows: Array.isArray(p.unlockedBows) && p.unlockedBows.length ? p.unlockedBows : ['ash'],
      bestScore: Number(p.bestScore) || 0,
    };
  } catch {
    return { coins: 40, unlockedBows: ['ash'], bestScore: 0 };
  }
}

function persistSave(data: ArcherySave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export const GrandArcheryGame: React.FC<Props> = ({
  project,
  bestScore,
  isCleared,
  onProgress,
  onBackToPortfolio,
}) => {
  const [save, setSave] = useState<ArcherySave>(() => loadSave());
  const [gameState, setGameState] = useState<GameState>('READY');
  const [rangeId, setRangeId] = useState<RangeId>('meadow');
  const [bowId, setBowId] = useState('ash');
  const [round, setRound] = useState(1);
  const [playerWins, setPlayerWins] = useState(0);
  const [aiWins, setAiWins] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [windMph, setWindMph] = useState(0);
  const [muted, setMuted] = useState(false);
  const [customConfig, setCustomConfig] = useState<GameCustomConfig>(() => loadGameCustomConfig('grand-archery'));
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>('READY');
  const mutedRef = useRef(false);
  const customRef = useRef<GameCustomConfig>(customConfig);
  const customizeOpenRef = useRef(false);
  const onProgressRef = useRef(onProgress);
  const keysRef = useRef({ up: false, down: false, draw: false });
  const activePointerIdRef = useRef<number | null>(null);
  const simRef = useRef<any>(null);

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
    syncAmbientMusic(
      gameState === 'PLAYING' && customConfig.settings.musicEnabled,
      'grand-archery',
      customConfig.settings.volume,
      muted
    );
    return () => stopAmbientMusic();
  }, [gameState, customConfig.settings.musicEnabled, customConfig.settings.volume, muted]);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  const rollWind = (rId: RangeId) => {
    const r = RANGES.find((x) => x.id === rId) ?? RANGES[0];
    const diffMult =
      customRef.current.settings.difficulty === 'easy'
        ? 0.7
        : customRef.current.settings.difficulty === 'hard'
          ? 1.25
          : 1;
    return Math.round((Math.random() * 2 - 1) * r.windMax * diffMult);
  };

  const createSim = useCallback((rId: RangeId, bId: string) => {
    const range = RANGES.find((x) => x.id === rId) ?? RANGES[0];
    const bow = BOWS.find((b) => b.id === bId) ?? BOWS[0];
    const w = rollWind(rId);
    return {
      range,
      bow,
      round: 1,
      playerWins: 0,
      aiWins: 0,
      score: 0,
      combo: 0,
      wind: w, // negative = headwind/upward lift, positive = tailwind/downward push
      aimAngle: -0.18,
      drawing: false,
      drawPower: 0,
      bowX: 92,
      bowY: 235,
      targetX: 525,
      targetY: 215,
      targetBaseY: 215,
      bonusY: 96,
      bonusHit: false,
      arrow: null as null | { x: number; y: number; vx: number; vy: number; angle: number },
      arrowTrail: [] as Array<{ x: number; y: number }>,
      stuckArrows: [] as Array<{ dx: number; dy: number; angle: number }>,
      slowMoTimer: 0,
      zoomFactor: 1,
      roundCooldown: 0,
      elapsed: 0,
      bannerText: 'Round 1: Pull & Release to Shoot!',
      bannerTimer: 2.4,
      particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
      hitRings: [] as Array<{ x: number; y: number; radius: number; life: number; color: string }>,
      grass: Array.from({ length: 34 }, (_, i) => ({ x: i * 20, h: 14 + (i % 4) * 6, phase: i * 0.4 })),
    };
  }, []);

  const startMatch = useCallback(() => {
    const sim = createSim(rangeId, bowId);
    simRef.current = sim;
    setRound(1);
    setPlayerWins(0);
    setAiWins(0);
    setScore(0);
    setCombo(0);
    setWindMph(sim.wind);
    stateRef.current = 'PLAYING';
    setGameState('PLAYING');
    playRetroTone(mutedRef.current, 440, 0.12, 'triangle', 660);
  }, [bowId, createSim, rangeId]);

  const releaseArrow = useCallback(() => {
    const sim = simRef.current;
    if (!sim || stateRef.current !== 'PLAYING' || !sim.drawing || sim.arrow || sim.roundCooldown > 0) return;
    sim.drawing = false;
    const pwr = Math.max(0.28, sim.drawPower);
    sim.drawPower = 0;
    const swayOffset = Math.sin(sim.elapsed * 3.1) * 0.045 * sim.bow.sway;
    const ang = sim.aimAngle + swayOffset;
    const speed = (340 + pwr * 470) * customRef.current.settings.speedScale;
    sim.arrowTrail = [];
    sim.arrow = {
      x: sim.bowX + Math.cos(ang) * 26,
      y: sim.bowY + Math.sin(ang) * 26,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      angle: ang,
    };
    playRetroTone(mutedRef.current, 290, 0.12, 'triangle', 120);
  }, []);

  const togglePause = useCallback(() => {
    keysRef.current = { up: false, down: false, draw: false };
    if (stateRef.current === 'PLAYING') {
      stateRef.current = 'PAUSED';
      setGameState('PAUSED');
    } else if (stateRef.current === 'PAUSED') {
      stateRef.current = 'PLAYING';
      setGameState('PLAYING');
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (customizeOpenRef.current) return;
      if (stateRef.current !== 'PLAYING' && stateRef.current !== 'PAUSED') return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (['ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = true;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = true;
      else if (e.key === ' ' && !e.repeat) {
        const sim = simRef.current;
        if (sim && !sim.arrow && sim.roundCooldown <= 0) sim.drawing = true;
      } else if (e.key === 'p' || e.key === 'P') {
        togglePause();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        togglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        startMatch();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = false;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = false;
      else if (e.key === ' ') releaseArrow();
    };
    const onBlur = () => {
      keysRef.current = { up: false, down: false, draw: false };
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [releaseArrow, startMatch, togglePause]);

  useEffect(() => {
    if (gameState === 'READY' || gameState === 'ARMORY') return;
    let rafId = 0;
    let lastTime = performance.now();

    const finishMatch = (won: boolean) => {
      const sim = simRef.current;
      const next: GameState = won ? 'WON' : 'GAME_OVER';
      stateRef.current = next;
      setGameState(next);
      setScore(sim.score);
      onProgressRef.current(sim.score, won);
      setSave((prev) => {
        const updated: ArcherySave = {
          ...prev,
          coins: prev.coins + Math.max(20, Math.floor(sim.score / 3) + (won ? 55 : 0)),
          bestScore: Math.max(prev.bestScore, sim.score),
        };
        persistSave(updated);
        return updated;
      });
      playRetroTone(mutedRef.current, won ? 587 : 195, 0.25, won ? 'square' : 'sawtooth', won ? 1174 : 90);
    };

    const resolveRound = (sim: any, playerRingScore: number) => {
      const diffOffset =
        customRef.current.settings.difficulty === 'easy'
          ? -1
          : customRef.current.settings.difficulty === 'hard'
            ? 1
            : 0;
      const aiScore = Math.min(10, Math.max(3, sim.range.aiBase + diffOffset + Math.floor(Math.random() * 4) - 1));
      if (playerRingScore >= aiScore && playerRingScore > 0) {
        sim.playerWins += 1;
        setPlayerWins(sim.playerWins);
        sim.bannerText = `Round ${sim.round}: You ${playerRingScore} vs Rival ${aiScore} — WIN!`;
      } else {
        sim.aiWins += 1;
        setAiWins(sim.aiWins);
        sim.bannerText = `Round ${sim.round}: You ${playerRingScore} vs Rival ${aiScore} — RIVAL`;
      }
      sim.bannerTimer = 2.4;

      if (sim.playerWins >= 3 || sim.aiWins >= 3 || sim.round >= 5) {
        sim.roundCooldown = 1.6;
      } else {
        sim.round += 1;
        sim.bonusHit = false;
        sim.wind = rollWind(sim.range.id);
        setRound(sim.round);
        setWindMph(sim.wind);
        sim.roundCooldown = 1.2;
      }
    };

    const update = (rawDt: number) => {
      const sim = simRef.current;
      if (!sim) return;
      const timeScale = sim.slowMoTimer > 0 ? 0.35 : 1;
      const dt = rawDt * timeScale;
      if (sim.slowMoTimer > 0) {
        sim.slowMoTimer = Math.max(0, sim.slowMoTimer - rawDt);
        sim.zoomFactor += (1.28 - sim.zoomFactor) * Math.min(1, rawDt * 8);
      } else {
        sim.zoomFactor += (1 - sim.zoomFactor) * Math.min(1, rawDt * 6);
      }

      sim.elapsed += dt;
      if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - rawDt);

      if (sim.roundCooldown > 0) {
        sim.roundCooldown = Math.max(0, sim.roundCooldown - rawDt);
        if (sim.roundCooldown === 0 && (sim.playerWins >= 3 || sim.aiWins >= 3 || (sim.round >= 5 && sim.playerWins + sim.aiWins >= 5))) {
          finishMatch(sim.playerWins >= sim.aiWins);
          return;
        }
      }

      if (keysRef.current.up) sim.aimAngle = Math.max(-0.95, sim.aimAngle - 0.75 * dt);
      if (keysRef.current.down) sim.aimAngle = Math.min(0.45, sim.aimAngle + 0.75 * dt);

      if (sim.drawing) {
        sim.drawPower = Math.min(1, sim.drawPower + dt * 1.15);
      }

      if (sim.range.moving) {
        sim.targetY = sim.targetBaseY + Math.sin(sim.elapsed * 2.1) * 46;
      }
      sim.bonusY = 92 + Math.sin(sim.elapsed * 2.8) * 14;

      const cfg = customRef.current;
      const fxCount = cfg.settings.fxIntensity === 'high' ? 18 : cfg.settings.fxIntensity === 'low' ? 6 : 11;
      const confettiPalette = ['#F472B6', '#A6F0CC', '#FFE885', '#38BDF8'];
      const spawnHitBurst = (hx: number, hy: number, isBullseye: boolean) => {
        for (let i = 0; i < fxCount; i++) {
          const pCol =
            cfg.effectColor === 'confetti'
              ? confettiPalette[i % confettiPalette.length]
              : cfg.effectColor === 'ring'
                ? '#38BDF8'
                : '#FFE885';
          sim.particles.push({
            x: hx,
            y: hy,
            vx: (Math.random() - 0.5) * (isBullseye ? 210 : 160),
            vy: (Math.random() - 0.5) * (isBullseye ? 210 : 160),
            life: 0.48,
            color: pCol,
          });
        }
        if (cfg.effectColor === 'ring' || isBullseye) {
          sim.hitRings.push({
            x: hx,
            y: hy,
            radius: 6,
            life: 0.45,
            color: cfg.effectColor === 'ring' ? '#38BDF8' : '#FFE885',
          });
        }
      };

      if (sim.arrow) {
        const a = sim.arrow;
        const speedMult = cfg.settings.speedScale;
        const windAccel = sim.wind * 11 * sim.bow.windRes;
        a.vy += (360 * speedMult * speedMult + windAccel * 0.45) * dt;
        a.vx += windAccel * 0.35 * dt;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.angle = Math.atan2(a.vy, a.vx);
        sim.arrowTrail.push({ x: a.x, y: a.y });
        if (sim.arrowTrail.length > 16) sim.arrowTrail.shift();

        // Bonus suspended Lantern / Fruit target at (435, sim.bonusY)
        if (!sim.bonusHit && Math.hypot(a.x - 435, a.y - sim.bonusY) < 18) {
          sim.bonusHit = true;
          sim.score += 35;
          sim.combo += 1;
          setScore(sim.score);
          setCombo(sim.combo);
          playRetroTone(mutedRef.current, 784, 0.14, 'square', 1174);
          triggerHaptic(cfg.settings.vibrationEnabled, 25);
          spawnHitBurst(435, sim.bonusY, false);
        }

        // Check Target Board Hit Plane (x near targetX = 525, radius = 48)
        if (a.x >= sim.targetX - 8 && a.x <= sim.targetX + 18 && Math.abs(a.y - sim.targetY) <= 48) {
          const offset = Math.abs(a.y - sim.targetY);
          const ringScore =
            offset < 9 ? 10 : offset < 18 ? 8 : offset < 28 ? 6 : offset < 38 ? 4 : 2;
          sim.stuckArrows.push({ dx: 0, dy: a.y - sim.targetY, angle: a.angle });
          sim.arrow = null;
          sim.arrowTrail = [];
          if (ringScore === 10) {
            sim.combo += 1;
            sim.slowMoTimer = 0.85;
            playRetroTone(mutedRef.current, 880, 0.22, 'square', 1318);
            triggerHaptic(cfg.settings.vibrationEnabled, 45);
            spawnHitBurst(sim.targetX, a.y, true);
          } else {
            sim.combo = ringScore >= 8 ? sim.combo + 1 : 0;
            playNoiseBurst(mutedRef.current, 0.08, 0.05);
            triggerHaptic(cfg.settings.vibrationEnabled, 18);
            if (cfg.effectColor === 'ring') spawnHitBurst(sim.targetX, a.y, false);
          }
          const earned = ringScore * 10 + sim.combo * 8;
          sim.score += earned;
          setScore(sim.score);
          setCombo(sim.combo);
          resolveRound(sim, ringScore);
        } else if (a.x > W + 30 || a.y > H + 20) {
          sim.arrow = null;
          sim.arrowTrail = [];
          sim.combo = 0;
          setCombo(0);
          playNoiseBurst(mutedRef.current, 0.06, 0.03);
          resolveRound(sim, 0);
        }
      }

      sim.particles = sim.particles
        .map((p: any) => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, life: p.life - dt }))
        .filter((p: any) => p.life > 0);
      sim.hitRings = sim.hitRings
        .map((r: any) => ({ ...r, radius: r.radius + 95 * dt, life: r.life - dt }))
        .filter((r: any) => r.life > 0);
    };

    const render = () => {
      const canvas = canvasRef.current;
      const sim = simRef.current;
      if (!canvas || !sim) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(W * dpr);
      const targetH = Math.round(H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(targetW / W, 0, 0, targetH / H, 0, 0);

      ctx.save();
      if (sim.zoomFactor > 1.01) {
        ctx.translate(sim.targetX, sim.targetY);
        ctx.scale(sim.zoomFactor, sim.zoomFactor);
        ctx.translate(-sim.targetX, -sim.targetY);
      }

      const cfg = customRef.current;
      const themePal = getThemePalette(cfg.theme);

      // Scenic Background by Range (or custom theme preset)
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      if (cfg.theme !== 'default') {
        sky.addColorStop(0, themePal.skyTop);
        sky.addColorStop(0.7, themePal.skyBot);
        sky.addColorStop(1, themePal.ground);
      } else if (sim.range.id === 'meadow') {
        sky.addColorStop(0, '#7DD3FC');
        sky.addColorStop(0.68, '#FEF9C3');
        sky.addColorStop(1, '#86EFAC');
      } else if (sim.range.id === 'forest') {
        sky.addColorStop(0, '#334155');
        sky.addColorStop(0.6, '#64748B');
        sky.addColorStop(1, '#1E293B');
      } else {
        sky.addColorStop(0, '#1E1B4B');
        sky.addColorStop(0.65, '#312E81');
        sky.addColorStop(1, '#0F172A');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Layered Silhouettes (Hills / Pines / Stadium Crowd)
      if (sim.range.id === 'forest') {
        ctx.fillStyle = '#0F172A';
        for (let i = 0; i < 12; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 60, H - 55);
          ctx.lineTo(i * 60 + 28, 120 + (i % 3) * 28);
          ctx.lineTo(i * 60 + 56, H - 55);
          ctx.closePath();
          ctx.fill();
        }
      } else if (sim.range.id === 'stadium') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(0, 180, W, 140);
      }

      // Grass Ground & Swaying Blades
      ctx.fillStyle = cfg.theme !== 'default' ? themePal.ground : sim.range.id === 'forest' ? '#14532D' : '#16A34A';
      ctx.fillRect(0, H - 56, W, 56);
      ctx.strokeStyle = cfg.theme !== 'default' ? themePal.accent : '#4ADE80';
      ctx.lineWidth = 2;
      for (const g of sim.grass) {
        const sway = Math.sin(sim.elapsed * 2.6 + g.phase) * (3 + Math.abs(sim.wind) * 0.4);
        ctx.beginPath();
        ctx.moveTo(g.x, H - 56);
        ctx.lineTo(g.x + sway, H - 56 - g.h);
        ctx.stroke();
      }

      // Fluttering Wind Flag
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(298, 28, 4, 70);
      ctx.fillStyle = '#FB7185';
      const flagDir = sim.wind >= 0 ? 1 : -1;
      const flagLen = 14 + Math.abs(sim.wind) * 2.2;
      ctx.beginPath();
      ctx.moveTo(300, 32);
      ctx.lineTo(300 + flagDir * flagLen, 40 + Math.sin(sim.elapsed * 10) * 4);
      ctx.lineTo(300, 52);
      ctx.closePath();
      ctx.fill();

      // Bonus Suspended Lantern
      if (!sim.bonusHit) {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(435, 0);
        ctx.lineTo(435, sim.bonusY - 12);
        ctx.stroke();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(435, sim.bonusY, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFE885';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Wooden Target Stand + Depth Shadow + Concentric Target Board
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(sim.targetX + 8, sim.targetY);
      ctx.lineTo(sim.targetX - 10, H - 50);
      ctx.moveTo(sim.targetX + 8, sim.targetY);
      ctx.lineTo(sim.targetX + 26, H - 50);
      ctx.stroke();

      const rings = [
        { r: 48, col: '#F8FAFC' },
        { r: 38, col: '#1E293B' },
        { r: 28, col: '#38BDF8' },
        { r: 18, col: '#EF4444' },
        { r: 9, col: '#FACC15' },
      ];
      for (const rg of rings) {
        ctx.fillStyle = rg.col;
        ctx.beginPath();
        ctx.ellipse(sim.targetX, sim.targetY, rg.r * 0.36, rg.r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Stuck Arrows
      const fletchColor = cfg.secondaryStyle || '#FB7185';
      for (const sa of sim.stuckArrows) {
        ctx.save();
        ctx.translate(sim.targetX + sa.dx, sim.targetY + sa.dy);
        ctx.rotate(sa.angle);
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-26, 0);
        ctx.lineTo(4, 0);
        ctx.stroke();
        ctx.fillStyle = fletchColor;
        ctx.fillRect(-26, -3, 7, 6);
        ctx.restore();
      }

      // Archer Silhouette & Flexing Bow
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(sim.bowX - 18, sim.bowY - 6, 16, 48);
      ctx.beginPath();
      ctx.arc(sim.bowX - 10, sim.bowY - 18, 11, 0, Math.PI * 2);
      ctx.fill();

      const swayOffset = Math.sin(sim.elapsed * 3.1) * 0.045 * sim.bow.sway;
      const aimA = sim.aimAngle + swayOffset;
      const bowLimbColor = cfg.primaryColor === 'default' ? sim.bow.color : cfg.primaryColor;
      ctx.save();
      ctx.translate(sim.bowX, sim.bowY);
      ctx.rotate(aimA);
      // Bow Limbs
      ctx.strokeStyle = bowLimbColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-8, 0, 30, -1.05, 1.05);
      ctx.stroke();
      // Bow Skin Accessories
      if (cfg.skin === 'sight') {
        ctx.fillStyle = '#FFE885';
        ctx.fillRect(14, -14, 10, 3);
        ctx.beginPath();
        ctx.arc(24, -12.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (cfg.skin === 'carbon') {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(14, 4);
        ctx.lineTo(34, 8);
        ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(32, 6, 5, 4);
      } else if (cfg.skin === 'royal') {
        ctx.fillStyle = '#FFE885';
        ctx.fillRect(16, -7, 7, 14);
      }
      // Bowstring
      const pullDist = sim.drawing ? sim.drawPower * 18 : 0;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(8, -26);
      ctx.lineTo(8 - pullDist, 0);
      ctx.lineTo(8, 26);
      ctx.stroke();
      // Nocked Arrow & Subtle Aim Guide
      if (!sim.arrow && sim.roundCooldown <= 0) {
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(8 - pullDist, 0);
        ctx.lineTo(36 - pullDist, 0);
        ctx.stroke();
        ctx.fillStyle = fletchColor;
        ctx.fillRect(8 - pullDist, -2.5, 6, 5);
        if (sim.drawing) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(36, 0);
          ctx.lineTo(130, 0);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.restore();

      if (sim.drawing) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(16, 16, 108, 16);
        ctx.fillStyle = sim.drawPower > 0.75 ? '#A6F0CC' : '#FFE885';
        ctx.fillRect(18, 18, Math.round(104 * sim.drawPower), 12);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(16, 16, 108, 16);
        ctx.restore();
      }

      // Arrow Flight Trail
      if (sim.arrow && cfg.trailStyle !== 'none' && sim.arrowTrail.length > 1) {
        ctx.save();
        ctx.strokeStyle = cfg.trailStyle === 'comet' ? '#FFE885' : fletchColor;
        ctx.lineWidth = cfg.trailStyle === 'ribbon' ? 3.5 : cfg.trailStyle === 'comet' ? 2.5 : 1.5;
        ctx.globalAlpha = cfg.trailStyle === 'crisp' ? 0.45 : 0.72;
        ctx.beginPath();
        sim.arrowTrail.forEach((pt: { x: number; y: number }, idx: number) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        if (cfg.trailStyle === 'comet') {
          ctx.fillStyle = '#FFE885';
          for (let i = 0; i < sim.arrowTrail.length; i += 3) {
            ctx.fillRect(sim.arrowTrail[i].x - 1.5, sim.arrowTrail[i].y - 1.5, 3, 3);
          }
        }
        ctx.restore();
      }

      // Flying Arrow
      if (sim.arrow) {
        ctx.save();
        ctx.translate(sim.arrow.x, sim.arrow.y);
        ctx.rotate(sim.arrow.angle);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.fillStyle = fletchColor;
        ctx.fillRect(-20, -3, 7, 6);
        ctx.restore();
      }

      for (const r of sim.hitRings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.life / 0.45);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.radius * 0.45, r.radius, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of sim.particles) {
        ctx.globalAlpha = Math.max(0, p.life / 0.48);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 4, 4);
      }
      ctx.globalAlpha = 1;

      if (sim.bannerTimer > 0) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        ctx.fillRect(W / 2 - 210, 14, 420, 26);
        ctx.fillStyle = '#FFE885';
        ctx.font = 'bold 10px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(sim.bannerText, W / 2, 31);
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (stateRef.current === 'PLAYING') update(dt);
      render();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [gameState]);

  const unlockBow = (id: string, cost: number) => {
    if (save.unlockedBows.includes(id)) {
      setBowId(id);
      return;
    }
    if (save.coins < cost) return;
    const updated: ArcherySave = { ...save, coins: save.coins - cost, unlockedBows: [...save.unlockedBows, id] };
    setSave(updated);
    persistSave(updated);
    setBowId(id);
    playRetroTone(muted, 784, 0.14, 'square', 1174);
  };

  const aimWithPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (!sim || stateRef.current !== 'PLAYING') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cx = ((e.clientX - rect.left) / rect.width) * W;
    const cy = ((e.clientY - rect.top) / rect.height) * H;
    // Direct forward aim when touching/dragging ahead of the bow; natural slingshot aim when pulling left
    const ang =
      cx < sim.bowX - 10
        ? Math.atan2(sim.bowY - cy, Math.max(24, sim.bowX - cx))
        : Math.atan2(cy - sim.bowY, Math.max(40, cx - sim.bowX));
    sim.aimAngle = Math.max(-0.95, Math.min(0.45, ang));
  };

  return (
    <div className="border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/40 bg-[#FFF3F8] dark:bg-[#151221]">
      {gameState === 'READY' || gameState === 'ARMORY' ? (
        <div className="relative min-h-[360px] sm:min-h-[395px] sm:aspect-[16/10] w-full overflow-hidden flex flex-col">
          <PixelImage
            src={project.thumbnail}
            alt={project.title}
            title={project.title}
            tone={project.tone}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="relative flex-1 bg-gradient-to-t from-[#13111C]/96 via-[#13111C]/72 to-[#13111C]/30 flex flex-col justify-between gap-3 p-3.5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-pixel text-[11px] px-2.5 py-1 rounded-md bg-[#1D1B2A]/90 text-[#A6F0CC] border border-[#A6F0CC]/50">
                <Crosshair className="w-3.5 h-3.5" />
                <span>GRAND ARCHERY CLUB · {save.coins} CR</span>
              </span>
              {(isCleared || Math.max(bestScore, save.bestScore) > 0) && (
                <span className="inline-flex items-center gap-1.5 font-pixel text-[11px] px-2.5 py-1 rounded-md bg-[#A6F0CC] text-[#12261D] border border-[#252136]">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{isCleared ? `CLEARED · BEST ${Math.max(bestScore, save.bestScore)}` : `BEST ${Math.max(bestScore, save.bestScore)}`}</span>
                </span>
              )}
            </div>

            {gameState === 'ARMORY' ? (
              <div className="bg-[#1D1B2A]/92 border border-[#D9C4FF]/40 rounded-xl p-3 space-y-2.5 my-auto">
                <p className="font-pixel text-[10px] text-[#FFE885]">PRO BOW SHOP (STABILITY &amp; WIND RESISTANCE)</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {BOWS.map((b) => {
                    const owned = save.unlockedBows.includes(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={!owned && save.coins < b.cost}
                        onClick={() => unlockBow(b.id, b.cost)}
                        className={`p-2.5 rounded-lg text-left border text-[10px] font-pixel ${
                          bowId === b.id
                            ? 'bg-[#FFE885] text-[#1D1B2A] border-white'
                            : owned
                              ? 'bg-[#2E2647] text-white border-white/25'
                              : 'bg-[#1D1B2A] text-white/75 border-white/15 disabled:opacity-45'
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          {!owned && <Lock className="w-3 h-3" />}
                          <span>{b.name}</span>
                        </div>
                        <div className="text-[9px] mt-1 opacity-85">{owned ? 'EQUIPPED / OWNED' : `${b.cost} CR`}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-[#1D1B2A]/85 border border-[#A6F0CC]/40 rounded-xl p-3 space-y-2 my-auto max-w-lg">
                <p className="font-pixel text-[10px] text-[#FFE885]">SELECT TOURNAMENT RANGE</p>
                <div className="flex flex-wrap gap-2">
                  {RANGES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRangeId(r.id)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-pixel border ${
                        rangeId === r.id
                          ? 'bg-[#FFE885] text-[#1D1B2A] border-white'
                          : 'bg-[#2E2647] text-white border-white/25'
                      }`}
                    >
                      {r.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="text-white space-y-0.5 max-w-md">
                <p className="text-xs sm:text-sm font-semibold">
                  Pull &amp; aim against wind physics to beat the AI rival in a Best-of-5 match!
                </p>
                <p className="text-[11px] text-white/80">
                  Hold &amp; Drag Mouse/Touch (or Up/Down + Hold Space) to shoot!
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-pixel bg-[#A6F0CC] hover:bg-[#8CE8BC] text-[#12261D] pixel-btn cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>CUSTOMIZE</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGameState((s) => (s === 'ARMORY' ? 'READY' : 'ARMORY'))}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-pixel bg-[#D9C4FF] text-[#1D1B2A] pixel-btn cursor-pointer"
                >
                  {gameState === 'ARMORY' ? 'RANGES' : 'BOW SHOP'}
                </button>
                <button
                  type="button"
                  onClick={startMatch}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-xl text-xs sm:text-sm font-pixel bg-[#FFE885] hover:bg-[#FFD952] text-[#1D1B2A] pixel-btn whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>START MATCH</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="px-3 sm:px-4 py-2 bg-[#FFE4F0] dark:bg-[#281822] border-b-2 border-[#252136]/25 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-pixel text-[11px] sm:text-xs">
              <span className="text-[#126E47] dark:text-[#9CF3C8]">RD {round}/5</span>
              <span className="text-[#5B35B5] dark:text-[#D5C2FF]">YOU {playerWins}-{aiWins} AI</span>
              <span className="text-[#1D1B2A] dark:text-[#FFE885]">PTS:{score}</span>
              <span className="text-[#0369A1] dark:text-[#7DD3FC]">
                WIND:{Math.abs(windMph)}mph {windMph >= 0 ? '→' : '←'}
              </span>
              {combo > 1 && <span className="text-[#DB2777]">{combo}x</span>}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  if (gameState === 'PLAYING') togglePause();
                  setCustomizeOpen(true);
                }}
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#D9C4FF] text-[#1D1B2A] border-2 border-[#252136] cursor-pointer touch-manipulation"
              >
                <Wand2 className="w-3 h-3" />
                <span>CUSTOMIZE</span>
              </button>
              <button
                type="button"
                onClick={togglePause}
                disabled={gameState === 'WON' || gameState === 'GAME_OVER'}
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#FFFFFF] text-[#1D1B2A] border-2 border-[#252136] disabled:opacity-50 touch-manipulation"
              >
                {gameState === 'PAUSED' ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
                <span>{gameState === 'PAUSED' ? 'RESUME' : 'PAUSE'}</span>
              </button>
              <button
                type="button"
                onClick={startMatch}
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#A6F0CC] text-[#12261D] border-2 border-[#252136] touch-manipulation"
              >
                <RotateCcw className="w-3 h-3" />
                <span>RESTART</span>
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label="Toggle sound"
                className="inline-flex items-center justify-center w-8 h-[34px] sm:w-7 sm:h-[30px] rounded-md bg-[#FFFFFF] text-[#1D1B2A] border-2 border-[#252136] touch-manipulation"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="relative w-full bg-[#0F172A] flex items-center justify-center select-none touch-none">
            <div className="w-full max-w-[min(100%,calc(56dvh*32/19))] aspect-[32/19]">
              <canvas
                ref={canvasRef}
                onContextMenu={(e) => e.preventDefault()}
                style={{ WebkitTouchCallout: 'none' }}
                onPointerDown={(e) => {
                  if (gameState !== 'PLAYING') return;
                  e.preventDefault();
                  activePointerIdRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore capture errors on synthetic events
                  }
                  aimWithPointer(e);
                  const sim = simRef.current;
                  if (sim && !sim.arrow && sim.roundCooldown <= 0) sim.drawing = true;
                }}
                onPointerMove={(e) => {
                  if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;
                  if (simRef.current?.drawing) aimWithPointer(e);
                }}
                onPointerUp={(e) => {
                  if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;
                  activePointerIdRef.current = null;
                  try {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                  } catch {
                    // Ignore capture errors
                  }
                  releaseArrow();
                }}
                onPointerCancel={(e) => {
                  activePointerIdRef.current = null;
                  try {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                  } catch {
                    // Ignore capture errors
                  }
                  if (simRef.current?.drawing) releaseArrow();
                }}
                className="w-full h-full block cursor-crosshair touch-none select-none"
              />
            </div>

            {gameState === 'PAUSED' && (
              <div className="absolute inset-0 bg-[#13111C]/78 overflow-y-auto flex flex-col items-center justify-center gap-3 p-4 text-center">
                <p className="font-pixel text-lg sm:text-xl text-[#FFE885]">MATCH PAUSED</p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button type="button" onClick={togglePause} className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#A6F0CC] text-[#12261D] pixel-btn touch-manipulation">
                    RESUME
                  </button>
                  <button type="button" onClick={startMatch} className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#FFFFFF] text-[#1D1B2A] pixel-btn touch-manipulation">
                    RESTART
                  </button>
                </div>
              </div>
            )}

            {(gameState === 'WON' || gameState === 'GAME_OVER') && (
              <div className="absolute inset-0 bg-[#13111C]/88 overflow-y-auto flex flex-col items-center justify-center gap-2 sm:gap-3 p-3 sm:p-6 text-center">
                <p className={`font-pixel text-base sm:text-2xl ${gameState === 'WON' ? 'text-[#A6F0CC]' : 'text-[#FFBBD9]'}`}>
                  {gameState === 'WON' ? 'TOURNAMENT CHAMPION!' : 'RIVAL WON THE MATCH'}
                </p>
                <p className="font-pixel text-xs sm:text-sm text-[#FFE885]">
                  FINAL: {playerWins}-{aiWins} · SCORE: {score}
                </p>
                <div className="flex flex-wrap justify-center gap-2 sm:gap-3 pt-1">
                  <button type="button" onClick={startMatch} className="inline-flex items-center gap-2 min-h-[42px] sm:min-h-[44px] px-4 sm:px-5 py-2 rounded-xl text-xs font-pixel bg-[#FFE885] text-[#1D1B2A] pixel-btn touch-manipulation">
                    <RotateCcw className="w-4 h-4" />
                    <span>REMATCH</span>
                  </button>
                  <button type="button" onClick={() => setGameState('ARMORY')} className="min-h-[42px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-pixel bg-[#D9C4FF] text-[#1D1B2A] pixel-btn touch-manipulation">
                    BOW SHOP
                  </button>
                  <button type="button" onClick={onBackToPortfolio} className="inline-flex items-center gap-2 min-h-[42px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-pixel bg-[#FFFFFF] text-[#1D1B2A] pixel-btn touch-manipulation">
                    <ArrowLeft className="w-4 h-4" />
                    <span>BACK TO PORTFOLIO</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="px-3 sm:px-4 py-2.5 bg-[#FFFFFF] dark:bg-[#1D192B] border-t-2 border-[#252136]/20 flex flex-wrap items-center justify-between gap-2">
            <span className="hidden sm:inline text-xs text-[#4A445E] dark:text-[#C9C3DC]">
              Hold &amp; Drag Canvas (or Up/Down + Hold Space) to Draw &amp; Shoot
            </span>
            {customConfig.settings.controlPref !== 'keyboard' && (
              <div className="grid grid-cols-3 sm:flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ WebkitTouchCallout: 'none' }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                    keysRef.current.up = true;
                  }}
                  onPointerUp={() => { keysRef.current.up = false; }}
                  onPointerCancel={() => { keysRef.current.up = false; }}
                  className="min-w-[54px] min-h-[46px] sm:min-h-[40px] px-2 rounded-lg font-pixel text-xs bg-[#EFE7FF] active:bg-[#D9C4FF] text-[#1D1B2A] border-2 border-[#252136] touch-none select-none"
                >
                  AIM ▲
                </button>
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ WebkitTouchCallout: 'none' }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                    keysRef.current.down = true;
                  }}
                  onPointerUp={() => { keysRef.current.down = false; }}
                  onPointerCancel={() => { keysRef.current.down = false; }}
                  className="min-w-[54px] min-h-[46px] sm:min-h-[40px] px-2 rounded-lg font-pixel text-xs bg-[#EFE7FF] active:bg-[#D9C4FF] text-[#1D1B2A] border-2 border-[#252136] touch-none select-none"
                >
                  AIM ▼
                </button>
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ WebkitTouchCallout: 'none' }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                    const sim = simRef.current;
                    if (sim && !sim.arrow && sim.roundCooldown <= 0) sim.drawing = true;
                  }}
                  onPointerUp={releaseArrow}
                  onPointerCancel={releaseArrow}
                  className="min-w-[104px] min-h-[46px] sm:min-h-[40px] px-3 rounded-lg font-pixel text-[11px] bg-[#FFE885] active:bg-[#FFD952] text-[#1D1B2A] border-2 border-[#252136] touch-none select-none"
                >
                  HOLD &amp; SHOOT
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <GameCustomizeModal
        open={customizeOpen}
        gameId="grand-archery"
        gameTitle="Grand Archery Club"
        initialConfig={customConfig}
        muted={muted}
        onApply={(next) => setCustomConfig(next)}
        onClose={() => setCustomizeOpen(false)}
      />
    </div>
  );
};
