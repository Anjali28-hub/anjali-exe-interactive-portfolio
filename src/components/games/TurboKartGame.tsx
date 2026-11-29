import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Flame, Lock, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, Wand2 } from 'lucide-react';
import type { ProjectLevel } from '../../data/portfolioData';
import { PixelImage } from '../PixelImage';
import { playRetroTone, setAudioSettings, stopAmbientMusic, syncAmbientMusic, triggerHaptic } from './audioFx';
import { GameCustomizeModal } from './GameCustomizeModal';
import { getThemePalette, loadGameCustomConfig, type GameCustomConfig } from './gameCustomization';

type GameState = 'READY' | 'PLAYING' | 'PAUSED' | 'WON' | 'GAME_OVER';

interface Props {
  project: ProjectLevel;
  bestScore: number;
  isCleared: boolean;
  onProgress: (score: number, cleared: boolean) => void;
  onBackToPortfolio: () => void;
}

interface KartDef {
  id: string;
  name: string;
  color: string;
  trim: string;
  topSpeed: number;
  accel: number;
  nitroRate: number;
  unlockHint: string;
}

interface TrackDef {
  id: string;
  name: string;
  grassBg: string;
  roadColor: string;
  curbA: string;
  curbB: string;
  unlockHint: string;
}

const KARTS: KartDef[] = [
  {
    id: 'mint-comet',
    name: 'Mint Comet',
    color: '#A6F0CC',
    trim: '#126E47',
    topSpeed: 295,
    accel: 240,
    nitroRate: 26,
    unlockHint: 'Starter Kart',
  },
  {
    id: 'bubblegum-turbo',
    name: 'Bubblegum Turbo',
    color: '#FFBBD9',
    trim: '#A8205D',
    topSpeed: 325,
    accel: 255,
    nitroRate: 28,
    unlockHint: 'Win 1 race to unlock',
  },
  {
    id: 'lavender-bolt',
    name: 'Lavender Bolt',
    color: '#D9C4FF',
    trim: '#5B35B5',
    topSpeed: 315,
    accel: 285,
    nitroRate: 40,
    unlockHint: 'Win on Starlight Speedway',
  },
];

const TRACKS: TrackDef[] = [
  {
    id: 'pastel-circuit',
    name: 'Pastel Circuit',
    grassBg: '#DCFAEB',
    roadColor: '#3B364F',
    curbA: '#FFBBD9',
    curbB: '#FFFFFF',
    unlockHint: 'Unlocked',
  },
  {
    id: 'starlight-speedway',
    name: 'Starlight Speedway',
    grassBg: '#231B38',
    roadColor: '#352D52',
    curbA: '#FFE885',
    curbB: '#A6F0CC',
    unlockHint: 'Finish Top 2 on Pastel Circuit',
  },
];

const UNLOCK_STORAGE_KEY = 'anjali-turbo-kart-unlocks-v1';

interface Unlocks {
  karts: string[];
  tracks: string[];
}

function loadUnlocks(): Unlocks {
  try {
    const raw = localStorage.getItem(UNLOCK_STORAGE_KEY);
    if (!raw) return { karts: ['mint-comet'], tracks: ['pastel-circuit'] };
    const parsed = JSON.parse(raw) as Unlocks;
    return {
      karts: Array.isArray(parsed.karts) ? parsed.karts : ['mint-comet'],
      tracks: Array.isArray(parsed.tracks) ? parsed.tracks : ['pastel-circuit'],
    };
  } catch {
    return { karts: ['mint-comet'], tracks: ['pastel-circuit'] };
  }
}

function saveUnlocks(u: Unlocks): void {
  try {
    localStorage.setItem(UNLOCK_STORAGE_KEY, JSON.stringify(u));
  } catch {
    // Ignore storage errors
  }
}

const W = 640;
const H = 400;
const WORLD_W = 1100;
const WORLD_H = 740;
const CX = WORLD_W / 2;
const CY = WORLD_H / 2;
const RX = 390;
const RY = 240;
const ROAD_HALF_W = 68;
const TOTAL_LAPS = 3;

function trackPoint(theta: number, offset = 0): { x: number; y: number } {
  return {
    x: CX + (RX + offset) * Math.cos(theta),
    y: CY + (RY + offset) * Math.sin(theta),
  };
}

export const TurboKartGame: React.FC<Props> = ({
  project,
  bestScore,
  isCleared,
  onProgress,
  onBackToPortfolio,
}) => {
  const [gameState, setGameState] = useState<GameState>('READY');
  const [unlocks, setUnlocks] = useState<Unlocks>(() => loadUnlocks());
  const [selectedKartId, setSelectedKartId] = useState('mint-comet');
  const [selectedTrackId, setSelectedTrackId] = useState('pastel-circuit');

  const [lap, setLap] = useState(1);
  const [position, setPosition] = useState(1);
  const [coins, setCoins] = useState(0);
  const [nitro, setNitro] = useState(100);
  const [raceTime, setRaceTime] = useState(0);
  const [finalRank, setFinalRank] = useState(1);
  const [score, setScore] = useState(0);
  const [muted, setMuted] = useState(false);
  const [customConfig, setCustomConfig] = useState<GameCustomConfig>(() => loadGameCustomConfig('turbo-kart'));
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [steerSide, setSteerSide] = useState<'left' | 'right' | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>('READY');
  const mutedRef = useRef(false);
  const customRef = useRef<GameCustomConfig>(customConfig);
  const customizeOpenRef = useRef(false);
  const onProgressRef = useRef(onProgress);
  const keysRef = useRef({ left: false, right: false, up: false, down: false, nitro: false });
  const activeButtonPointersRef = useRef<Map<number, 'left' | 'right' | 'up' | 'down' | 'nitro'>>(new Map());
  const steerPointerIdRef = useRef<number | null>(null);
  const canvasDragRef = useRef<{ id: number; startX: number; left: boolean; right: boolean; up: boolean } | null>(null);
  const simRef = useRef<any>(null);

  const clearAllInputs = useCallback(() => {
    keysRef.current = { left: false, right: false, up: false, down: false, nitro: false };
    activeButtonPointersRef.current.clear();
    steerPointerIdRef.current = null;
    canvasDragRef.current = null;
    setSteerSide(null);
  }, []);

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
      'turbo-kart',
      customConfig.settings.volume,
      muted
    );
    return () => stopAmbientMusic();
  }, [gameState, customConfig.settings.musicEnabled, customConfig.settings.volume, muted]);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  const createSim = useCallback(() => {
    const kartDef = KARTS.find((k) => k.id === selectedKartId) ?? KARTS[0];
    const trackDef = TRACKS.find((t) => t.id === selectedTrackId) ?? TRACKS[0];

    // Start near theta = 0 (right side of oval, heading downward clockwise)
    const startPt = trackPoint(0, -18);
    const aiConfigs = [
      { name: 'Peach', color: '#FFC5A1', theta: -0.08, lane: 18, speed: 242 },
      { name: 'Sky', color: '#B3DBFF', theta: -0.15, lane: -24, speed: 264 },
      { name: 'Berry', color: '#FFE885', theta: -0.22, lane: 24, speed: 282 },
    ];

    const coinsList = Array.from({ length: 14 }, (_, i) => {
      const th = (Math.PI * 2 * i) / 14 + 0.15;
      const offset = (i % 3 - 1) * 26;
      const pt = trackPoint(th, offset);
      return { id: i, x: pt.x, y: pt.y, cooldown: 0 };
    });

    const obstacles = Array.from({ length: 6 }, (_, i) => {
      const th = (Math.PI * 2 * i) / 6 + 0.45;
      const offset = i % 2 === 0 ? 32 : -32;
      const pt = trackPoint(th, offset);
      return { x: pt.x, y: pt.y, radius: 13 };
    });

    return {
      kartDef,
      trackDef,
      px: startPt.x,
      py: startPt.y,
      angle: Math.PI / 2,
      speed: 0,
      nitro: 100,
      boosting: false,
      lap: 1,
      quadrant: 0,
      progressScore: 0,
      coins: 0,
      elapsed: 0,
      hitSlowTimer: 0,
      ais: aiConfigs.map((ai) => ({
        ...ai,
        lap: 1,
        prevTheta: ai.theta,
        totalProgress: ai.theta,
      })),
      coinsList,
      obstacles,
      particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
    };
  }, [selectedKartId, selectedTrackId]);

  const startRace = useCallback(() => {
    clearAllInputs();
    simRef.current = createSim();
    setLap(1);
    setPosition(4);
    setCoins(0);
    setNitro(100);
    setRaceTime(0);
    setScore(0);
    stateRef.current = 'PLAYING';
    setGameState('PLAYING');
    playRetroTone(mutedRef.current, 440, 0.14, 'square', 880);
  }, [clearAllInputs, createSim]);

  const togglePause = useCallback(() => {
    clearAllInputs();
    if (stateRef.current === 'PLAYING') {
      stateRef.current = 'PAUSED';
      setGameState('PAUSED');
      playRetroTone(mutedRef.current, 392, 0.08, 'triangle');
    } else if (stateRef.current === 'PAUSED') {
      stateRef.current = 'PLAYING';
      setGameState('PLAYING');
      playRetroTone(mutedRef.current, 523, 0.08, 'triangle', 659);
    }
  }, [clearAllInputs]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (customizeOpenRef.current) return;
      if (stateRef.current !== 'PLAYING' && stateRef.current !== 'PAUSED') return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = true;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = true;
      else if (e.key === ' ' || e.key === 'Shift') keysRef.current.nitro = true;
      else if (e.key === 'p' || e.key === 'P') togglePause();
      else if (e.key === 'r' || e.key === 'R') startRace();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = false;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = false;
      else if (e.key === ' ' || e.key === 'Shift') keysRef.current.nitro = false;
    };
    const onBlur = () => {
      clearAllInputs();
    };
    const onVisibilityChange = () => {
      clearAllInputs();
      if (document.hidden && stateRef.current === 'PLAYING') {
        stateRef.current = 'PAUSED';
        setGameState('PAUSED');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('orientationchange', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('orientationchange', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [clearAllInputs, startRace, togglePause]);

  useEffect(() => {
    if (gameState === 'READY') return;
    let rafId = 0;
    let lastTime = performance.now();
    let hudAccumulator = 0;

    const finishRace = (rank: number, earnedCoins: number, totalTime: number) => {
      const won = rank <= 2;
      const computedScore = Math.max(100, (5 - rank) * 220 + earnedCoins * 25 - Math.floor(totalTime * 2));
      setFinalRank(rank);
      setScore(computedScore);
      setCoins(earnedCoins);
      setRaceTime(totalTime);
      stateRef.current = won ? 'WON' : 'GAME_OVER';
      setGameState(won ? 'WON' : 'GAME_OVER');
      onProgressRef.current(computedScore, won);

      if (won) {
        setUnlocks((prev) => {
          const nextKarts = new Set(prev.karts);
          const nextTracks = new Set(prev.tracks);
          if (rank === 1) nextKarts.add('bubblegum-turbo');
          if (simRef.current.trackDef.id === 'pastel-circuit') nextTracks.add('starlight-speedway');
          if (simRef.current.trackDef.id === 'starlight-speedway' && rank === 1) {
            nextKarts.add('lavender-bolt');
          }
          const updated = { karts: Array.from(nextKarts), tracks: Array.from(nextTracks) };
          saveUnlocks(updated);
          return updated;
        });
        playRetroTone(mutedRef.current, 587, 0.24, 'square', 1174);
      } else {
        playRetroTone(mutedRef.current, 210, 0.28, 'sawtooth', 95);
      }
    };

    const update = (dt: number) => {
      const sim = simRef.current;
      if (!sim) return;
      sim.elapsed += dt;
      if (sim.hitSlowTimer > 0) sim.hitSlowTimer = Math.max(0, sim.hitSlowTimer - dt);

      // Combine keyboard, multi-touch buttons, and optional canvas drag input cleanly
      let btnLeft = false;
      let btnRight = false;
      let btnUp = false;
      let btnDown = false;
      let btnNitro = false;
      for (const act of activeButtonPointersRef.current.values()) {
        if (act === 'left') btnLeft = true;
        else if (act === 'right') btnRight = true;
        else if (act === 'up') btnUp = true;
        else if (act === 'down') btnDown = true;
        else if (act === 'nitro') {
          btnNitro = true;
          btnUp = true;
        }
      }
      const drag = canvasDragRef.current;
      const leftHeld = keysRef.current.left || btnLeft || Boolean(drag?.left);
      const rightHeld = keysRef.current.right || btnRight || Boolean(drag?.right);
      const upHeld = keysRef.current.up || btnUp || Boolean(drag?.up);
      const downHeld = keysRef.current.down || btnDown;
      const nitroHeld = keysRef.current.nitro || btnNitro;

      // Steering & Speed
      const turnRate = 2.75;
      if (leftHeld) sim.angle -= turnRate * dt;
      if (rightHeld) sim.angle += turnRate * dt;

      const cfg = customRef.current;
      const fxCount = cfg.settings.fxIntensity === 'low' ? 0 : cfg.settings.fxIntensity === 'high' ? 2 : 1;

      const usingNitro = nitroHeld && sim.nitro > 4 && (upHeld || sim.speed > 60);
      sim.boosting = usingNitro;
      if (usingNitro) {
        sim.nitro = Math.max(0, sim.nitro - 38 * dt);
        for (let k = 0; k < Math.max(1, fxCount); k++) {
          sim.particles.push({
            x: sim.px - Math.cos(sim.angle) * 16,
            y: sim.py - Math.sin(sim.angle) * 16,
            vx: -Math.cos(sim.angle) * 80 + (Math.random() - 0.5) * 40,
            vy: -Math.sin(sim.angle) * 80 + (Math.random() - 0.5) * 40,
            life: 0.25,
            color: cfg.effectColor,
          });
        }
      } else {
        sim.nitro = Math.min(100, sim.nitro + sim.kartDef.nitroRate * 0.45 * dt);
        if (cfg.trailStyle !== 'none' && fxCount > 0 && Math.abs(sim.speed) > 110 && Math.random() < 0.45 * fxCount) {
          sim.particles.push({
            x: sim.px - Math.cos(sim.angle) * 15,
            y: sim.py - Math.sin(sim.angle) * 15,
            vx: (Math.random() - 0.5) * 24,
            vy: (Math.random() - 0.5) * 24,
            life: cfg.trailStyle === 'ribbon' ? 0.34 : 0.2,
            color: cfg.trailStyle === 'stars' ? '#FFE885' : cfg.effectColor,
          });
        }
      }

      // Check if on road using normalized ellipse distance
      const nx = (sim.px - CX) / RX;
      const ny = (sim.py - CY) / RY;
      const radialDist = Math.hypot(nx, ny);
      const offRoad = radialDist < 0.78 || radialDist > 1.24;

      const maxSpd =
        (usingNitro ? sim.kartDef.topSpeed * 1.32 : sim.kartDef.topSpeed) *
        cfg.settings.speedScale *
        (offRoad ? 0.58 : 1) *
        (sim.hitSlowTimer > 0 ? 0.52 : 1);

      if (upHeld) {
        sim.speed = Math.min(maxSpd, sim.speed + sim.kartDef.accel * dt);
      } else if (downHeld) {
        sim.speed = Math.max(-110, sim.speed - sim.kartDef.accel * 1.2 * dt);
      } else {
        sim.speed *= Math.pow(0.28, dt);
      }
      if (sim.speed > maxSpd) {
        sim.speed -= 280 * dt;
      }

      sim.px = Math.max(30, Math.min(WORLD_W - 30, sim.px + Math.cos(sim.angle) * sim.speed * dt));
      sim.py = Math.max(30, Math.min(WORLD_H - 30, sim.py + Math.sin(sim.angle) * sim.speed * dt));

      // Lap & Checkpoint tracking (angle around ellipse in 0..2PI)
      let rawTheta = Math.atan2((sim.py - CY) / RY, (sim.px - CX) / RX);
      if (rawTheta < 0) rawTheta += Math.PI * 2;
      const q = Math.floor((rawTheta / (Math.PI * 2)) * 4);
      if (sim.quadrant === 0 && q === 1) sim.quadrant = 1;
      else if (sim.quadrant === 1 && q === 2) sim.quadrant = 2;
      else if (sim.quadrant === 2 && q === 3) sim.quadrant = 3;
      else if (sim.quadrant === 3 && q === 0) {
        sim.quadrant = 0;
        if (sim.lap >= TOTAL_LAPS) {
          const rank =
            1 + sim.ais.filter((ai: any) => ai.totalProgress > (sim.lap - 1) * Math.PI * 2 + Math.PI * 2).length;
          finishRace(rank, sim.coins, sim.elapsed);
          return;
        }
        sim.lap += 1;
        setLap(sim.lap);
        playRetroTone(mutedRef.current, 659, 0.14, 'square', 987);
      }

      const playerTotalProgress = (sim.lap - 1) * Math.PI * 2 + (sim.quadrant * Math.PI) / 2 + (rawTheta % (Math.PI / 2));

      // Coins pickup
      for (const c of sim.coinsList) {
        if (c.cooldown > 0) {
          c.cooldown = Math.max(0, c.cooldown - dt);
          continue;
        }
        if (Math.hypot(sim.px - c.x, sim.py - c.y) < 24) {
          c.cooldown = 6;
          sim.coins += 1;
          sim.nitro = Math.min(100, sim.nitro + 18);
          playRetroTone(mutedRef.current, 784, 0.08, 'square', 1046);
        }
      }

      // Obstacles collision
      for (const ob of sim.obstacles) {
        if (Math.hypot(sim.px - ob.x, sim.py - ob.y) < ob.radius + 12 && sim.hitSlowTimer <= 0) {
          sim.hitSlowTimer = 0.9;
          sim.speed *= 0.45;
          playRetroTone(mutedRef.current, 180, 0.16, 'sawtooth', 90);
          triggerHaptic(customRef.current.settings.vibrationEnabled, 45);
        }
      }

      // AI Opponents
      const diffMult =
        customRef.current.settings.difficulty === 'easy'
          ? 0.88
          : customRef.current.settings.difficulty === 'hard'
            ? 1.08
            : 1.0;
      for (const ai of sim.ais) {
        const angularVel = (ai.speed * diffMult * customRef.current.settings.speedScale) / 315;
        ai.theta += angularVel * dt;
        if (ai.theta >= Math.PI * 2) {
          ai.theta -= Math.PI * 2;
          ai.lap += 1;
        }
        ai.totalProgress = (ai.lap - 1) * Math.PI * 2 + ai.theta;
      }

      // Particles
      sim.particles = sim.particles
        .map((p: any) => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, life: p.life - dt }))
        .filter((p: any) => p.life > 0);

      hudAccumulator += dt;
      if (hudAccumulator >= 0.1) {
        hudAccumulator = 0;
        const rank = 1 + sim.ais.filter((ai: any) => ai.totalProgress > playerTotalProgress).length;
        setPosition(rank);
        setCoins(sim.coins);
        setNitro(Math.round(sim.nitro));
        setRaceTime(sim.elapsed);
      }
    };

    const drawKart = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      angle: number,
      color: string,
      trim: string,
      isPlayer = false
    ) => {
      const cfg = customRef.current;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      // Wheels
      const wheelCol =
        isPlayer && cfg.secondaryStyle === 'neon'
          ? cfg.effectColor
          : isPlayer && cfg.secondaryStyle === 'chrome'
            ? '#E2E8F0'
            : '#1D1B2A';
      ctx.fillStyle = wheelCol;
      ctx.fillRect(-13, -13, 8, 5);
      ctx.fillRect(5, -13, 8, 5);
      ctx.fillRect(-13, 8, 8, 5);
      ctx.fillRect(5, 8, 8, 5);
      // Body
      ctx.fillStyle = color;
      ctx.fillRect(-15, -9, 30, 18);
      ctx.strokeStyle = '#252136';
      ctx.lineWidth = 2;
      ctx.strokeRect(-15, -9, 30, 18);
      // Skin overlays for player kart
      if (isPlayer) {
        if (cfg.skin === 'stripes') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(-15, -3, 30, 2);
          ctx.fillRect(-15, 1, 30, 2);
        } else if (cfg.skin === 'flames') {
          ctx.fillStyle = cfg.effectColor;
          ctx.fillRect(-12, -7, 10, 14);
        } else if (cfg.skin === 'starburst') {
          ctx.fillStyle = '#FFE885';
          ctx.beginPath();
          ctx.arc(6, 0, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Trim & helmet
      ctx.fillStyle = trim;
      ctx.fillRect(4, -6, 8, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-4, -5, 8, 10);
      ctx.restore();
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

      const camX = Math.max(0, Math.min(WORLD_W - W, sim.px - W / 2));
      const camY = Math.max(0, Math.min(WORLD_H - H, sim.py - H / 2));

      const cfg = customRef.current;
      const themePal = cfg.theme === 'default' ? null : getThemePalette(cfg.theme);

      ctx.fillStyle = themePal ? themePal.ground : sim.trackDef.grassBg;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(-Math.round(camX), -Math.round(camY));

      // Outer Curb
      ctx.strokeStyle = themePal ? themePal.curbA : sim.trackDef.curbA;
      ctx.lineWidth = ROAD_HALF_W * 2 + 14;
      ctx.beginPath();
      ctx.ellipse(CX, CY, RX, RY, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Road Surface
      ctx.strokeStyle = themePal ? themePal.road : sim.trackDef.roadColor;
      ctx.lineWidth = ROAD_HALF_W * 2;
      ctx.beginPath();
      ctx.ellipse(CX, CY, RX, RY, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Center Dashed Line
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.setLineDash([18, 18]);
      ctx.beginPath();
      ctx.ellipse(CX, CY, RX, RY, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Checkered Finish Line (at theta = 0, right side)
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 10; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#1D1B2A';
          ctx.fillRect(CX + RX - ROAD_HALF_W + c * 13.6, CY - 10 + r * 10, 13.6, 10);
        }
      }

      // Obstacles (Traffic Cones)
      for (const ob of sim.obstacles) {
        ctx.fillStyle = '#FB7185';
        ctx.beginPath();
        ctx.arc(ob.x, ob.y, ob.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Coins
      for (const c of sim.coinsList) {
        if (c.cooldown > 0) continue;
        ctx.fillStyle = '#FFE885';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#252136';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Nitro Particles
      for (const p of sim.particles) {
        ctx.globalAlpha = Math.max(0, p.life / 0.25);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 6, 6);
      }
      ctx.globalAlpha = 1;

      // AI Karts
      for (const ai of sim.ais) {
        const pt = trackPoint(ai.theta, ai.lane);
        const nextPt = trackPoint(ai.theta + 0.05, ai.lane);
        const aiAngle = Math.atan2(nextPt.y - pt.y, nextPt.x - pt.x);
        drawKart(ctx, pt.x, pt.y, aiAngle, ai.color, '#252136', false);
      }

      // Player Kart
      const playerColor = cfg.primaryColor === 'default' ? sim.kartDef.color : cfg.primaryColor;
      drawKart(ctx, sim.px, sim.py, sim.angle, playerColor, sim.kartDef.trim, true);

      ctx.restore();

      // Minimap in corner
      const mmW = 104;
      const mmH = 70;
      const mmX = W - mmW - 12;
      const mmY = H - mmH - 12;
      ctx.fillStyle = 'rgba(19, 17, 28, 0.72)';
      ctx.fillRect(mmX, mmY, mmW, mmH);
      ctx.strokeStyle = '#D9C4FF';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mmX, mmY, mmW, mmH);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(mmX + mmW / 2, mmY + mmH / 2, 36, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#A6F0CC';
      ctx.beginPath();
      ctx.arc(mmX + (sim.px / WORLD_W) * mmW, mmY + (sim.py / WORLD_H) * mmH, 3.5, 0, Math.PI * 2);
      ctx.fill();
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

  const bindActionPointer = (action: 'up' | 'down' | 'nitro') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events
      }
      activeButtonPointersRef.current.set(e.pointerId, action);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      activeButtonPointersRef.current.delete(e.pointerId);
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore synthetic events
      }
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      activeButtonPointersRef.current.delete(e.pointerId);
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const updateSteerPadPointer = (pointerId: number, clientX: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = clientX - rect.left;
    const dir = relX < rect.width / 2 ? 'left' : 'right';
    activeButtonPointersRef.current.set(pointerId, dir);
    setSteerSide(dir);
  };

  return (
    <div className="border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/40 bg-[#F0FDF6] dark:bg-[#151221]">
      {gameState === 'READY' ? (
        <div className="relative min-h-[370px] sm:min-h-[395px] sm:aspect-[16/10] w-full overflow-hidden flex flex-col">
          <PixelImage
            src={project.thumbnail}
            alt={project.title}
            title={project.title}
            tone={project.tone}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="relative flex-1 bg-gradient-to-t from-[#13111C]/95 via-[#13111C]/65 to-[#13111C]/25 flex flex-col justify-between gap-3 p-3.5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-pixel text-[11px] px-2.5 py-1 rounded-md bg-[#1D1B2A]/90 text-[#A6F0CC] border border-[#A6F0CC]/50">
                TURBO KART RUSH
              </span>
              {(isCleared || bestScore > 0) && (
                <span className="inline-flex items-center gap-1.5 font-pixel text-[11px] px-2.5 py-1 rounded-md bg-[#A6F0CC] text-[#12261D] border border-[#252136]">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{isCleared ? `CLEARED · BEST ${bestScore}` : `BEST ${bestScore}`}</span>
                </span>
              )}
            </div>

            {/* Kart & Track Garage Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-auto">
              <div className="bg-[#1D1B2A]/85 border border-[#D9C4FF]/40 rounded-xl p-2.5 space-y-1.5">
                <p className="font-pixel text-[10px] text-[#FFE885]">SELECT KART</p>
                <div className="flex flex-wrap gap-1.5">
                  {KARTS.map((k) => {
                    const unlocked = unlocks.karts.includes(k.id);
                    const active = selectedKartId === k.id;
                    return (
                      <button
                        key={k.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => setSelectedKartId(k.id)}
                        title={unlocked ? k.name : k.unlockHint}
                        className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded text-[10px] font-pixel border touch-manipulation cursor-pointer ${
                          active
                            ? 'bg-[#FFE885] text-[#1D1B2A] border-white'
                            : unlocked
                              ? 'bg-[#2E2647] text-white border-white/20'
                              : 'bg-[#1D1B2A] text-white/40 border-white/10 cursor-not-allowed'
                        }`}
                      >
                        {!unlocked && <Lock className="w-2.5 h-2.5" />}
                        <span>{k.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#1D1B2A]/85 border border-[#A6F0CC]/40 rounded-xl p-2.5 space-y-1.5">
                <p className="font-pixel text-[10px] text-[#A6F0CC]">SELECT TRACK</p>
                <div className="flex flex-wrap gap-1.5">
                  {TRACKS.map((t) => {
                    const unlocked = unlocks.tracks.includes(t.id);
                    const active = selectedTrackId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => setSelectedTrackId(t.id)}
                        title={unlocked ? t.name : t.unlockHint}
                        className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded text-[10px] font-pixel border touch-manipulation cursor-pointer ${
                          active
                            ? 'bg-[#A6F0CC] text-[#12261D] border-white'
                            : unlocked
                              ? 'bg-[#2E2647] text-white border-white/20'
                              : 'bg-[#1D1B2A] text-white/40 border-white/10 cursor-not-allowed'
                        }`}
                      >
                        {!unlocked && <Lock className="w-2.5 h-2.5" />}
                        <span>{t.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="text-white space-y-0.5 max-w-md">
                <p className="text-xs sm:text-sm font-semibold">
                  Finish Top 2 across 3 laps, collect coins &amp; fire Nitro Boost to unlock new karts and tracks!
                </p>
                <p className="text-[11px] text-white/80">
                  Touch ◀/▶ + GAS/NITRO or drag track · Keys: Arrow/WASD + Space
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-pixel bg-[#D9C4FF] hover:bg-[#E7D8FF] text-[#1D1B2A] pixel-btn whitespace-nowrap touch-manipulation cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>CUSTOMIZE</span>
                </button>
                <button
                  type="button"
                  onClick={startRace}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-xl text-xs sm:text-sm font-pixel bg-[#FFE885] hover:bg-[#FFD952] text-[#1D1B2A] pixel-btn whitespace-nowrap shrink-0 touch-manipulation cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>START GAME</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          {/* Race HUD */}
          <div className="px-3 sm:px-4 py-2 bg-[#F0FDF6] dark:bg-[#142720] border-b-2 border-[#252136]/25 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-pixel text-[10px] sm:text-xs">
              <span className="text-[#1D1B2A] dark:text-[#FFE885]">POS:{position}/4</span>
              <span className="text-[#126E47] dark:text-[#9CF3C8]">LAP:{lap}/{TOTAL_LAPS}</span>
              <span className="text-[#5B35B5] dark:text-[#D5C2FF]">C:{coins}</span>
              <span className="hidden sm:inline text-[#4A445E] dark:text-[#C9C3DC]">
                {raceTime.toFixed(1)}s
              </span>
              <div className="flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-[#D97706]" />
                <div className="w-12 sm:w-16 h-2.5 bg-[#E5E0EE] border border-[#252136] rounded-xs overflow-hidden">
                  <div className="h-full bg-[#FFE885]" style={{ width: `${nitro}%` }} />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  if (gameState === 'PLAYING') togglePause();
                  setCustomizeOpen(true);
                }}
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2 sm:px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#D9C4FF] text-[#1D1B2A] border-2 border-[#252136] touch-manipulation cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                <span>CUSTOMIZE</span>
              </button>
              <button
                type="button"
                onClick={togglePause}
                disabled={gameState === 'WON' || gameState === 'GAME_OVER'}
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2 sm:px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#FFFFFF] text-[#1D1B2A] border-2 border-[#252136] disabled:opacity-50 touch-manipulation cursor-pointer"
              >
                {gameState === 'PAUSED' ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
                <span>{gameState === 'PAUSED' ? 'RESUME' : 'PAUSE'}</span>
              </button>
              <button
                type="button"
                onClick={startRace}
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2 sm:px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#A6F0CC] text-[#12261D] border-2 border-[#252136] touch-manipulation cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>RESTART</span>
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

          <div className="relative w-full bg-[#13111C] flex items-center justify-center">
            <div
              className="relative w-full max-w-[min(100%,calc(52dvh*16/10))] aspect-[16/10] select-none touch-none"
              style={{ WebkitTouchCallout: 'none' }}
              onContextMenu={(e) => e.preventDefault()}
            >
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => {
                  if (gameState !== 'PLAYING') return;
                  e.preventDefault();
                  if (canvasDragRef.current && canvasDragRef.current.id !== e.pointerId) return;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore synthetic events
                  }
                  canvasDragRef.current = {
                    id: e.pointerId,
                    startX: e.clientX,
                    left: false,
                    right: false,
                    up: true,
                  };
                }}
                onPointerMove={(e) => {
                  const drag = canvasDragRef.current;
                  if (!drag || drag.id !== e.pointerId || gameState !== 'PLAYING') return;
                  const dx = e.clientX - drag.startX;
                  drag.left = dx < -14;
                  drag.right = dx > 14;
                }}
                onPointerUp={(e) => {
                  if (canvasDragRef.current?.id === e.pointerId) {
                    canvasDragRef.current = null;
                  }
                  try {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                  } catch {
                    // Ignore synthetic events
                  }
                }}
                onPointerCancel={(e) => {
                  if (canvasDragRef.current?.id === e.pointerId) {
                    canvasDragRef.current = null;
                  }
                }}
                className="w-full h-full block touch-none select-none"
                style={{ WebkitTouchCallout: 'none' }}
              />
              {gameState === 'PAUSED' && (
                <div className="absolute inset-0 bg-[#13111C]/75 flex flex-col items-center justify-center gap-3 p-4 text-center overflow-y-auto">
                  <p className="font-pixel text-base sm:text-xl text-[#FFE885]">RACE PAUSED</p>
                  <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3">
                    <button type="button" onClick={togglePause} className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#A6F0CC] text-[#12261D] pixel-btn touch-manipulation">
                      RESUME
                    </button>
                    <button type="button" onClick={startRace} className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#FFFFFF] text-[#1D1B2A] pixel-btn touch-manipulation">
                      RESTART
                    </button>
                  </div>
                </div>
              )}
              {(gameState === 'WON' || gameState === 'GAME_OVER') && (
                <div className="absolute inset-0 bg-[#13111C]/85 flex flex-col items-center justify-center gap-2 sm:gap-3 p-3 sm:p-6 text-center overflow-y-auto">
                  <p className={`font-pixel text-base sm:text-2xl ${gameState === 'WON' ? 'text-[#A6F0CC]' : 'text-[#FFBBD9]'}`}>
                    {gameState === 'WON' ? `FINISHED #${finalRank} · PODIUM WIN!` : `FINISHED #${finalRank} · TRY AGAIN!`}
                  </p>
                  <p className="font-pixel text-xs sm:text-sm text-[#FFE885]">
                    SCORE: {score} · TIME: {raceTime.toFixed(1)}s · COINS: {coins}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 sm:gap-3 pt-1">
                    <button type="button" onClick={startRace} className="inline-flex items-center gap-2 min-h-[42px] sm:min-h-[44px] px-4 sm:px-5 py-2 rounded-xl text-[11px] sm:text-xs font-pixel bg-[#FFE885] text-[#1D1B2A] pixel-btn touch-manipulation">
                      <RotateCcw className="w-4 h-4" />
                      <span>RACE AGAIN</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearAllInputs();
                        setGameState('READY');
                      }}
                      className="min-h-[42px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-pixel bg-[#D9C4FF] text-[#1D1B2A] pixel-btn touch-manipulation"
                    >
                      GARAGE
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

          {/* Mobile & Touch Two-Thumb Cockpit Controls */}
          <div className="px-2.5 sm:px-4 py-2.5 bg-[#FFFFFF] dark:bg-[#1D192B] border-t-2 border-[#252136]/20 flex items-center justify-between gap-2">
            {customConfig.settings.controlPref === 'keyboard' ? (
              <span className="text-xs text-[#4A445E] dark:text-[#C9C3DC]">
                Keyboard Controls: Arrow / WASD Steer &amp; Throttle · Space Nitro
              </span>
            ) : (
              <>
                {/* Left Thumb Slide-Capable Steering Pad */}
                <div
                  onPointerDown={(e) => {
                    e.preventDefault();
                    if (steerPointerIdRef.current !== null && steerPointerIdRef.current !== e.pointerId) return;
                    steerPointerIdRef.current = e.pointerId;
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore synthetic events
                    }
                    updateSteerPadPointer(e.pointerId, e.clientX, e.currentTarget);
                  }}
                  onPointerMove={(e) => {
                    if (steerPointerIdRef.current === e.pointerId) {
                      updateSteerPadPointer(e.pointerId, e.clientX, e.currentTarget);
                    }
                  }}
                  onPointerUp={(e) => {
                    if (steerPointerIdRef.current === e.pointerId) {
                      steerPointerIdRef.current = null;
                      setSteerSide(null);
                    }
                    activeButtonPointersRef.current.delete(e.pointerId);
                    try {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // Ignore synthetic events
                    }
                  }}
                  onPointerCancel={(e) => {
                    if (steerPointerIdRef.current === e.pointerId) {
                      steerPointerIdRef.current = null;
                      setSteerSide(null);
                    }
                    activeButtonPointersRef.current.delete(e.pointerId);
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ WebkitTouchCallout: 'none' }}
                  className="grid grid-cols-2 gap-1.5 touch-none select-none shrink-0"
                >
                  <button
                    type="button"
                    aria-label="Steer left"
                    className={`min-w-[52px] sm:min-w-[48px] min-h-[46px] sm:min-h-[38px] rounded-lg font-pixel text-sm border-2 border-[#252136] pointer-events-none select-none transition-colors ${
                      steerSide === 'left'
                        ? 'bg-[#D9C4FF] text-[#1D1B2A]'
                        : 'bg-[#EFE7FF] dark:bg-[#2E2647] text-[#1D1B2A] dark:text-[#F4F1FA]'
                    }`}
                  >
                    ◀
                  </button>
                  <button
                    type="button"
                    aria-label="Steer right"
                    className={`min-w-[52px] sm:min-w-[48px] min-h-[46px] sm:min-h-[38px] rounded-lg font-pixel text-sm border-2 border-[#252136] pointer-events-none select-none transition-colors ${
                      steerSide === 'right'
                        ? 'bg-[#D9C4FF] text-[#1D1B2A]'
                        : 'bg-[#EFE7FF] dark:bg-[#2E2647] text-[#1D1B2A] dark:text-[#F4F1FA]'
                    }`}
                  >
                    ▶
                  </button>
                </div>

                <span className="hidden md:inline text-xs text-[#4A445E] dark:text-[#C9C3DC] text-center">
                  Steer: Arrow / WASD or ◀/▶ · Nitro: Space
                </span>

                {/* Right Thumb Multi-Touch Pedals */}
                <div className="flex items-center gap-1.5 ml-auto touch-none select-none shrink-0">
                  <button
                    type="button"
                    aria-label="Reverse or brake"
                    {...bindActionPointer('down')}
                    style={{ WebkitTouchCallout: 'none' }}
                    className="min-w-[42px] sm:min-w-[44px] min-h-[46px] sm:min-h-[38px] px-1.5 rounded-lg font-pixel text-[10px] bg-[#FFBBD9] active:bg-[#F99AC4] text-[#1D1B2A] border-2 border-[#252136] touch-none select-none cursor-pointer"
                  >
                    REV
                  </button>
                  <button
                    type="button"
                    aria-label="Accelerate"
                    {...bindActionPointer('up')}
                    style={{ WebkitTouchCallout: 'none' }}
                    className="min-w-[56px] sm:min-w-[58px] min-h-[46px] sm:min-h-[38px] px-2 rounded-lg font-pixel text-[10px] bg-[#A6F0CC] active:bg-[#7DE4B4] text-[#12261D] border-2 border-[#252136] touch-none select-none cursor-pointer"
                  >
                    GAS
                  </button>
                  <button
                    type="button"
                    aria-label="Nitro boost"
                    {...bindActionPointer('nitro')}
                    style={{ WebkitTouchCallout: 'none' }}
                    className="min-w-[58px] sm:min-w-[62px] min-h-[46px] sm:min-h-[38px] px-2 rounded-lg font-pixel text-[10px] bg-[#FFE885] active:bg-[#FFD952] text-[#1D1B2A] border-2 border-[#252136] touch-none select-none cursor-pointer"
                  >
                    NITRO
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <GameCustomizeModal
        open={customizeOpen}
        gameId="turbo-kart"
        gameTitle="Turbo Kart Rush"
        initialConfig={customConfig}
        muted={muted}
        onApply={setCustomConfig}
        onClose={() => setCustomizeOpen(false)}
      />
    </div>
  );
};
