import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Car, Lock, Pause, Play, RotateCcw, Sparkles, Star, Volume2, VolumeX, Wand2 } from 'lucide-react';
import { profileData } from '../data/portfolioData';
import { PixelImage } from './PixelImage';
import { playDualHorn, playNoiseBurst, playRetroTone, setAudioSettings, stopAmbientMusic, syncAmbientMusic, triggerHaptic } from './games/audioFx';
import { GameCustomizeModal } from './games/GameCustomizeModal';
import { getThemePalette, loadGameCustomConfig, type GameCustomConfig } from './games/gameCustomization';

export type GameStatus = 'TITLE_MENU' | 'GARAGE' | 'PLAYING' | 'PAUSED' | 'WON' | 'GAME_OVER';

interface RetroArcadeGameProps {
  isDark: boolean;
  suspended?: boolean;
}

const W = 640;
const H = 480;
const SAVE_KEY = 'anjali-drift-park-v1';

interface CarModel {
  id: 'hatch' | 'coupe' | 'suv';
  name: string;
  w: number;
  h: number;
  wheelbase: number;
  accel: number;
  maxFwd: number;
  maxRev: number;
  color: string;
  accent: string;
  starsNeeded: number;
}

const CARS: CarModel[] = [
  { id: 'hatch', name: 'Mint Hatchback', w: 46, h: 24, wheelbase: 30, accel: 215, maxFwd: 175, maxRev: 95, color: '#5EEAD4', accent: '#0F766E', starsNeeded: 0 },
  { id: 'coupe', name: 'Rose GT Coupe', w: 52, h: 24, wheelbase: 34, accel: 255, maxFwd: 215, maxRev: 105, color: '#FB7185', accent: '#9F1239', starsNeeded: 6 },
  { id: 'suv', name: 'Cobalt SUV', w: 56, h: 28, wheelbase: 37, accel: 205, maxFwd: 168, maxRev: 92, color: '#60A5FA', accent: '#1E40AF', starsNeeded: 14 },
];

interface ObstacleBox {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'curb' | 'car' | 'pillar' | 'cone';
  color?: string;
}

interface LevelDef {
  id: number;
  name: string;
  theme: 'asphalt' | 'mall' | 'coastal';
  parTime: number;
  start: { x: number; y: number; angle: number };
  bay: { x: number; y: number; w: number; h: number; angle: number };
  obstacles: ObstacleBox[];
}

const LEVELS: LevelDef[] = [
  {
    id: 1, name: 'Sunny Lot Entry', theme: 'asphalt', parTime: 18,
    start: { x: 105, y: 365, angle: -Math.PI / 2 },
    bay: { x: 470, y: 120, w: 72, h: 44, angle: 0 },
    obstacles: [
      { x: 455, y: 55, w: 96, h: 36, kind: 'car', color: '#FACC15' },
      { x: 455, y: 182, w: 96, h: 36, kind: 'car', color: '#A78BFA' },
      { x: 240, y: 210, w: 80, h: 28, kind: 'curb' },
    ],
  },
  {
    id: 2, name: 'Angled Mall Bay', theme: 'asphalt', parTime: 22,
    start: { x: 96, y: 110, angle: 0 },
    bay: { x: 495, y: 345, w: 74, h: 44, angle: -Math.PI / 2 },
    obstacles: [
      { x: 255, y: 180, w: 120, h: 26, kind: 'curb' },
      { x: 405, y: 330, w: 46, h: 78, kind: 'car', color: '#38BDF8' },
      { x: 548, y: 330, w: 46, h: 78, kind: 'car', color: '#F472B6' },
      { x: 290, y: 60, w: 48, h: 70, kind: 'car', color: '#94A3B8' },
    ],
  },
  {
    id: 3, name: 'Parallel Curb Test', theme: 'asphalt', parTime: 26,
    start: { x: 120, y: 230, angle: 0 },
    bay: { x: 350, y: 105, w: 76, h: 42, angle: 0 },
    obstacles: [
      { x: 225, y: 84, w: 82, h: 40, kind: 'car', color: '#F59E0B' },
      { x: 432, y: 84, w: 82, h: 40, kind: 'car', color: '#818CF8' },
      { x: 180, y: 325, w: 280, h: 26, kind: 'curb' },
    ],
  },
  {
    id: 4, name: 'Mall Basement B1', theme: 'mall', parTime: 25,
    start: { x: 90, y: 385, angle: 0 },
    bay: { x: 520, y: 108, w: 72, h: 44, angle: 0 },
    obstacles: [
      { x: 210, y: 140, w: 34, h: 170, kind: 'pillar' },
      { x: 380, y: 180, w: 34, h: 170, kind: 'pillar' },
      { x: 495, y: 174, w: 86, h: 38, kind: 'car', color: '#EC4899' },
      { x: 110, y: 80, w: 82, h: 38, kind: 'car', color: '#38BDF8' },
    ],
  },
  {
    id: 5, name: 'S-Curve Ramp', theme: 'mall', parTime: 28,
    start: { x: 96, y: 95, angle: Math.PI / 2 },
    bay: { x: 525, y: 375, w: 74, h: 44, angle: 0 },
    obstacles: [
      { x: 185, y: 50, w: 30, h: 245, kind: 'pillar' },
      { x: 385, y: 185, w: 30, h: 245, kind: 'pillar' },
      { x: 500, y: 295, w: 86, h: 38, kind: 'car', color: '#FACC15' },
      { x: 260, y: 85, w: 78, h: 38, kind: 'car', color: '#60A5FA' },
    ],
  },
  {
    id: 6, name: 'VIP Pillar Alley', theme: 'mall', parTime: 30,
    start: { x: 535, y: 390, angle: Math.PI },
    bay: { x: 115, y: 105, w: 74, h: 44, angle: Math.PI },
    obstacles: [
      { x: 260, y: 120, w: 32, h: 32, kind: 'pillar' },
      { x: 260, y: 275, w: 32, h: 32, kind: 'pillar' },
      { x: 400, y: 195, w: 32, h: 32, kind: 'pillar' },
      { x: 85, y: 168, w: 82, h: 38, kind: 'car', color: '#A78BFA' },
      { x: 195, y: 84, w: 82, h: 38, kind: 'car', color: '#F472B6' },
    ],
  },
  {
    id: 7, name: 'Coastal Boardwalk', theme: 'coastal', parTime: 26,
    start: { x: 96, y: 240, angle: 0 },
    bay: { x: 525, y: 240, w: 72, h: 44, angle: Math.PI },
    obstacles: [
      { x: 240, y: 145, w: 24, h: 24, kind: 'cone' },
      { x: 320, y: 290, w: 24, h: 24, kind: 'cone' },
      { x: 400, y: 145, w: 24, h: 24, kind: 'cone' },
      { x: 495, y: 158, w: 86, h: 38, kind: 'car', color: '#FB7185' },
      { x: 495, y: 290, w: 86, h: 38, kind: 'car', color: '#38BDF8' },
    ],
  },
  {
    id: 8, name: 'Pier Reverse Pocket', theme: 'coastal', parTime: 32,
    start: { x: 100, y: 375, angle: 0 },
    bay: { x: 320, y: 112, w: 74, h: 42, angle: Math.PI },
    obstacles: [
      { x: 195, y: 92, w: 82, h: 40, kind: 'car', color: '#F59E0B' },
      { x: 398, y: 92, w: 82, h: 40, kind: 'car', color: '#5EEAD4' },
      { x: 230, y: 240, w: 185, h: 26, kind: 'curb' },
      { x: 485, y: 220, w: 24, h: 24, kind: 'cone' },
    ],
  },
  {
    id: 9, name: 'Harbor Slalom', theme: 'coastal', parTime: 34,
    start: { x: 88, y: 100, angle: 0 },
    bay: { x: 520, y: 370, w: 74, h: 44, angle: -Math.PI / 2 },
    obstacles: [
      { x: 210, y: 60, w: 28, h: 170, kind: 'curb' },
      { x: 335, y: 220, w: 28, h: 185, kind: 'curb' },
      { x: 455, y: 60, w: 28, h: 175, kind: 'curb' },
      { x: 432, y: 345, w: 44, h: 78, kind: 'car', color: '#A78BFA' },
    ],
  },
  {
    id: 10, name: 'Sunset Pier Finale', theme: 'coastal', parTime: 38,
    start: { x: 96, y: 380, angle: -Math.PI / 2 },
    bay: { x: 530, y: 112, w: 72, h: 44, angle: Math.PI },
    obstacles: [
      { x: 185, y: 130, w: 26, h: 240, kind: 'curb' },
      { x: 315, y: 65, w: 26, h: 240, kind: 'curb' },
      { x: 425, y: 230, w: 24, h: 24, kind: 'cone' },
      { x: 500, y: 170, w: 84, h: 38, kind: 'car', color: '#FACC15' },
      { x: 400, y: 350, w: 86, h: 38, kind: 'car', color: '#60A5FA' },
    ],
  },
];

interface DriftSave {
  stars: Record<number, number>;
  bestScore: number;
  selectedCar: CarModel['id'];
}

function loadSave(): DriftSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { stars: {}, bestScore: 0, selectedCar: 'hatch' };
    const p = JSON.parse(raw) as Partial<DriftSave>;
    return {
      stars: p.stars && typeof p.stars === 'object' ? p.stars : {},
      bestScore: Number(p.bestScore) || 0,
      selectedCar: p.selectedCar === 'coupe' || p.selectedCar === 'suv' ? p.selectedCar : 'hatch',
    };
  } catch {
    return { stars: {}, bestScore: 0, selectedCar: 'hatch' };
  }
}

function persistSave(data: DriftSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export const RetroArcadeGame: React.FC<RetroArcadeGameProps> = ({ isDark, suspended = false }) => {
  const [save, setSave] = useState<DriftSave>(() => loadSave());
  const [status, setStatus] = useState<GameStatus>('TITLE_MENU');
  const [levelIdx, setLevelIdx] = useState(0);
  const [gear, setGear] = useState<'D' | 'R'>('D');
  const [speedKmh, setSpeedKmh] = useState(0);
  const [condition, setCondition] = useState(100);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [earnedStars, setEarnedStars] = useState(3);
  const [runScore, setRunScore] = useState(0);
  const [muted, setMuted] = useState(false);
  const [customConfig, setCustomConfig] = useState<GameCustomConfig>(() => loadGameCustomConfig('drift-park'));
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const totalStars = Object.values(save.stars).reduce((acc, s) => acc + s, 0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef<GameStatus>('TITLE_MENU');
  const mutedRef = useRef(false);
  const isDarkRef = useRef(isDark);
  const suspendedRef = useRef(suspended);
  const saveRef = useRef(save);
  const customRef = useRef<GameCustomConfig>(customConfig);
  const customizeOpenRef = useRef(false);
  const keysRef = useRef({ left: false, right: false, gas: false, brake: false, handbrake: false });

  useEffect(() => {
    customizeOpenRef.current = customizeOpen;
  }, [customizeOpen]);

  const createSim = useCallback((lvlIdx: number, carId: CarModel['id']) => {
    const lvl = LEVELS[lvlIdx] ?? LEVELS[0];
    const car = CARS.find((c) => c.id === carId) ?? CARS[0];
    return {
      lvl,
      car,
      x: lvl.start.x,
      y: lvl.start.y,
      angle: lvl.start.angle,
      speed: 0,
      steer: 0,
      gear: 'D' as 'D' | 'R',
      condition: 100,
      bumpCd: 0,
      parkHold: 0,
      elapsed: 0,
      skids: [] as Array<{ x1: number; y1: number; x2: number; y2: number; alpha: number }>,
      prevRearX: lvl.start.x - Math.cos(lvl.start.angle) * 16,
      prevRearY: lvl.start.y - Math.sin(lvl.start.angle) * 16,
      engineSfxCd: 0,
      brakeSfxCd: 0,
      bannerText: `LVL ${lvl.id}: ${lvl.name}`,
      bannerTimer: 2.4,
    };
  }, []);

  const simRef = useRef(createSim(0, save.selectedCar));

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  useEffect(() => {
    customRef.current = customConfig;
    setAudioSettings(customConfig.settings.volume, customConfig.settings.sfxEnabled);
  }, [customConfig]);

  useEffect(() => {
    syncAmbientMusic(
      status === 'PLAYING' && !suspended && customConfig.settings.musicEnabled,
      'drift-park',
      customConfig.settings.volume,
      muted
    );
    return () => stopAmbientMusic();
  }, [status, suspended, customConfig.settings.musicEnabled, customConfig.settings.volume, muted]);

  useEffect(() => {
    suspendedRef.current = suspended;
    if (suspended && statusRef.current === 'PLAYING') {
      statusRef.current = 'PAUSED';
      setStatus('PAUSED');
      keysRef.current = { left: false, right: false, gas: false, brake: false, handbrake: false };
    }
  }, [suspended]);

  const startLevel = useCallback(
    (idx = levelIdx) => {
      const sim = createSim(idx, saveRef.current.selectedCar);
      simRef.current = sim;
      keysRef.current = { left: false, right: false, gas: false, brake: false, handbrake: false };
      setLevelIdx(idx);
      setGear('D');
      setSpeedKmh(0);
      setCondition(100);
      setElapsedSec(0);
      statusRef.current = 'PLAYING';
      setStatus('PLAYING');
      playRetroTone(mutedRef.current, 330, 0.14, 'triangle', 520);
    },
    [createSim, levelIdx]
  );

  const toggleGear = useCallback(() => {
    const sim = simRef.current;
    if (!sim || statusRef.current !== 'PLAYING') return;
    const next = sim.gear === 'D' ? 'R' : 'D';
    sim.gear = next;
    sim.speed *= 0.25;
    setGear(next);
    playRetroTone(mutedRef.current, next === 'R' ? 440 : 310, 0.08, 'square');
  }, []);

  const honkHorn = useCallback(() => {
    playDualHorn(mutedRef.current, 392, 493.88, 0.24, 'sawtooth', 0.04);
  }, []);

  const pauseGame = useCallback(() => {
    if (statusRef.current === 'PLAYING') {
      statusRef.current = 'PAUSED';
      setStatus('PAUSED');
      keysRef.current = { left: false, right: false, gas: false, brake: false, handbrake: false };
      playRetroTone(mutedRef.current, 392, 0.08, 'triangle');
    }
  }, []);

  const resumeGame = useCallback(() => {
    if (statusRef.current === 'PAUSED') {
      statusRef.current = 'PLAYING';
      setStatus('PLAYING');
      playRetroTone(mutedRef.current, 523, 0.08, 'triangle', 659);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (suspendedRef.current || customizeOpenRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (statusRef.current === 'PLAYING') {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
        else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.gas = true;
        else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.brake = true;
        else if (e.key === ' ') keysRef.current.handbrake = true;
        else if ((e.key === 'Shift' || e.key === 'g' || e.key === 'G') && !e.repeat) toggleGear();
        else if ((e.key === 'h' || e.key === 'H') && !e.repeat) honkHorn();
        else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') pauseGame();
        else if (e.key === 'r' || e.key === 'R') startLevel(levelIdx);
      } else if (statusRef.current === 'PAUSED') {
        if (e.key === 'p' || e.key === 'P' || e.key === 'Escape' || e.key === ' ') {
          e.preventDefault();
          resumeGame();
        } else if (e.key === 'r' || e.key === 'R') {
          startLevel(levelIdx);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.gas = false;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.brake = false;
      else if (e.key === ' ') keysRef.current.handbrake = false;
    };
    const onBlur = () => {
      keysRef.current = { left: false, right: false, gas: false, brake: false, handbrake: false };
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [honkHorn, levelIdx, pauseGame, resumeGame, startLevel, toggleGear]);

  useEffect(() => {
    if (status === 'TITLE_MENU' || status === 'GARAGE') return;
    let rafId = 0;
    let lastTime = performance.now();
    let hudAcc = 0;

    const finishLevel = (won: boolean) => {
      const sim = simRef.current;
      if (won) {
        let stars = 1;
        if (sim.condition >= 90 && sim.elapsed <= sim.lvl.parTime) stars = 3;
        else if (sim.condition >= 60 && sim.elapsed <= sim.lvl.parTime * 1.4) stars = 2;
        const pts = Math.max(150, Math.round(stars * 250 + sim.condition * 4 - sim.elapsed * 5));
        setEarnedStars(stars);
        setRunScore(pts);
        setSave((prev) => {
          const nextStars = { ...prev.stars, [sim.lvl.id]: Math.max(prev.stars[sim.lvl.id] ?? 0, stars) };
          const updated = { ...prev, stars: nextStars, bestScore: Math.max(prev.bestScore, pts) };
          saveRef.current = updated;
          persistSave(updated);
          return updated;
        });
        playRetroTone(mutedRef.current, 587, 0.24, 'square', 1174);
      } else {
        playRetroTone(mutedRef.current, 185, 0.28, 'sawtooth', 85);
      }
      statusRef.current = won ? 'WON' : 'GAME_OVER';
      setStatus(won ? 'WON' : 'GAME_OVER');
    };

    const update = (dt: number) => {
      const sim = simRef.current;
      sim.elapsed += dt;
      if (sim.bumpCd > 0) sim.bumpCd = Math.max(0, sim.bumpCd - dt);
      if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);

      if (sim.engineSfxCd > 0) sim.engineSfxCd = Math.max(0, sim.engineSfxCd - dt);
      if (sim.brakeSfxCd > 0) sim.brakeSfxCd = Math.max(0, sim.brakeSfxCd - dt);

      // Front-wheel steering smoothly tracks input
      const steerTarget = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
      sim.steer += (steerTarget * 0.68 - sim.steer) * Math.min(1, dt * 9);

      // Acceleration / Braking / Reverse
      const cfg = customRef.current;
      const spdScale = cfg.settings.speedScale;
      if (keysRef.current.gas) {
        if (sim.gear === 'D') {
          sim.speed = Math.min(sim.car.maxFwd * spdScale, sim.speed + sim.car.accel * spdScale * dt);
        } else {
          sim.speed = Math.max(-sim.car.maxRev * spdScale, sim.speed - sim.car.accel * 0.78 * spdScale * dt);
        }
        if (sim.engineSfxCd <= 0) {
          sim.engineSfxCd = 0.16;
          const rpmFreq = 68 + Math.abs(sim.speed) * 0.42;
          playRetroTone(mutedRef.current, rpmFreq, 0.14, 'triangle', rpmFreq + 8, 0.018);
        }
      } else if (keysRef.current.brake) {
        if (Math.abs(sim.speed) > 45 && sim.brakeSfxCd <= 0) {
          sim.brakeSfxCd = 0.22;
          playNoiseBurst(mutedRef.current, 0.11, 0.025);
        }
        if (sim.speed > 6) sim.speed = Math.max(0, sim.speed - 360 * dt);
        else if (sim.speed < -6) sim.speed = Math.min(0, sim.speed + 360 * dt);
        else sim.speed = 0;
      } else {
        sim.speed *= Math.pow(0.28, dt);
        if (Math.abs(sim.speed) < 2) sim.speed = 0;
      }

      if (keysRef.current.handbrake) {
        if (Math.abs(sim.speed) > 45 && sim.brakeSfxCd <= 0) {
          sim.brakeSfxCd = 0.2;
          playNoiseBurst(mutedRef.current, 0.12, 0.035);
        }
        sim.speed *= Math.pow(0.05, dt);
      }

      // Realistic Ackermann Bicycle Model (turns accurately in Forward & Reverse!)
      const turnRate = (sim.speed / sim.car.wheelbase) * Math.tan(sim.steer);
      sim.angle += turnRate * dt;

      const nextX = sim.x + Math.cos(sim.angle) * sim.speed * dt;
      const nextY = sim.y + Math.sin(sim.angle) * sim.speed * dt;

      // Skid marks when turning fast or handbraking
      const rearX = nextX - Math.cos(sim.angle) * (sim.car.w * 0.35);
      const rearY = nextY - Math.sin(sim.angle) * (sim.car.w * 0.35);
      const fxAllow = cfg.settings.fxIntensity !== 'low';
      if (fxAllow && ((keysRef.current.handbrake && Math.abs(sim.speed) > 45) || (Math.abs(sim.steer) > 0.45 && Math.abs(sim.speed) > 105))) {
        sim.skids.push({ x1: sim.prevRearX, y1: sim.prevRearY, x2: rearX, y2: rearY, alpha: cfg.settings.fxIntensity === 'high' ? 0.72 : 0.45 });
        if (sim.skids.length > 90) sim.skids.shift();
      }
      sim.prevRearX = rearX;
      sim.prevRearY = rearY;

      // Arena walls & obstacle collision using car's 4 corner samples + center
      const hw = sim.car.w * 0.46;
      const hh = sim.car.h * 0.44;
      const cosA = Math.cos(sim.angle);
      const sinA = Math.sin(sim.angle);
      const pts = [
        { x: nextX + cosA * hw - sinA * hh, y: nextY + sinA * hw + cosA * hh },
        { x: nextX + cosA * hw + sinA * hh, y: nextY + sinA * hw - cosA * hh },
        { x: nextX - cosA * hw - sinA * hh, y: nextY - sinA * hw + cosA * hh },
        { x: nextX - cosA * hw + sinA * hh, y: nextY - sinA * hw - cosA * hh },
      ];

      let collided = false;
      for (const pt of pts) {
        if (pt.x < 16 || pt.x > W - 16 || pt.y < 16 || pt.y > H - 16) {
          collided = true;
          break;
        }
        for (const ob of sim.lvl.obstacles) {
          if (pt.x >= ob.x && pt.x <= ob.x + ob.w && pt.y >= ob.y && pt.y <= ob.y + ob.h) {
            collided = true;
            break;
          }
        }
        if (collided) break;
      }

      if (collided) {
        sim.speed = -sim.speed * 0.35;
        if (sim.bumpCd <= 0) {
          sim.bumpCd = 0.7;
          const dmg = customRef.current.settings.difficulty === 'easy' ? 25 : customRef.current.settings.difficulty === 'hard' ? 50 : 34;
          sim.condition = Math.max(0, sim.condition - dmg);
          setCondition(sim.condition);
          playNoiseBurst(mutedRef.current, 0.14, 0.06);
          triggerHaptic(customRef.current.settings.vibrationEnabled, 55);
          if (sim.condition <= 0) {
            finishLevel(false);
            return;
          }
        }
      } else {
        sim.x = nextX;
        sim.y = nextY;
      }

      // Check Parking Bay alignment!
      const bay = sim.lvl.bay;
      const distToBay = Math.hypot(sim.x - bay.x, sim.y - bay.y);
      const diffAng = Math.abs(Math.atan2(Math.sin(sim.angle - bay.angle), Math.cos(sim.angle - bay.angle)));
      const tol = customRef.current.settings.difficulty === 'easy' ? 24 : customRef.current.settings.difficulty === 'hard' ? 16 : 20;
      const aligned = distToBay < tol && (diffAng < 0.28 || Math.abs(diffAng - Math.PI) < 0.28);

      if (aligned && Math.abs(sim.speed) < 16) {
        sim.parkHold += dt;
        if (sim.parkHold >= 0.55) {
          finishLevel(true);
          return;
        }
      } else {
        sim.parkHold = 0;
      }

      hudAcc += dt;
      if (hudAcc >= 0.12) {
        hudAcc = 0;
        setSpeedKmh(Math.round(Math.abs(sim.speed) * 0.36));
        setElapsedSec(Math.floor(sim.elapsed));
      }
    };

    const render = () => {
      const canvas = canvasRef.current;
      const sim = simRef.current;
      if (!canvas || !sim) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Asphalt / Mall Garage / Coastal Pier surface + Custom Theme
      const cfg = customRef.current;
      const themePal = cfg.theme === 'default' ? null : getThemePalette(cfg.theme);
      const theme = sim.lvl.theme;
      ctx.fillStyle = themePal ? themePal.road : theme === 'asphalt' ? '#2B303A' : theme === 'mall' ? '#232631' : '#334155';
      ctx.fillRect(0, 0, W, H);

      // Subtle asphalt speckle grid
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      for (let gx = 0; gx < W; gx += 32) {
        for (let gy = 0; gy < H; gy += 32) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }

      // Coastal water border for Coastal Pier theme
      if (theme === 'coastal') {
        ctx.fillStyle = themePal ? themePal.skyTop : '#0284C7';
        ctx.fillRect(0, 0, W, 18);
        ctx.fillRect(0, H - 18, W, 18);
      }

      // Outer Curb Boundary
      ctx.strokeStyle = themePal ? themePal.curbA : '#94A3B8';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);

      // Skid Marks
      ctx.lineWidth = 3;
      for (const sk of sim.skids) {
        ctx.strokeStyle =
          cfg.trailStyle === 'neon'
            ? `rgba(34, 211, 238, ${sk.alpha})`
            : cfg.trailStyle === 'pastel'
              ? `rgba(249, 168, 212, ${sk.alpha})`
              : `rgba(15, 15, 20, ${sk.alpha})`;
        ctx.beginPath();
        ctx.moveTo(sk.x1, sk.y1);
        ctx.lineTo(sk.x2, sk.y2);
        ctx.stroke();
      }

      // Painted Parking Bay
      const bay = sim.lvl.bay;
      const insideBay = Math.hypot(sim.x - bay.x, sim.y - bay.y) < 22;
      ctx.save();
      ctx.translate(bay.x, bay.y);
      ctx.rotate(bay.angle);
      ctx.fillStyle = insideBay ? 'rgba(166, 240, 204, 0.25)' : 'rgba(255, 232, 133, 0.14)';
      ctx.fillRect(-bay.w / 2, -bay.h / 2, bay.w, bay.h);
      ctx.strokeStyle = insideBay ? '#4ADE80' : '#FFE885';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(-bay.w / 2, -bay.h / 2, bay.w, bay.h);
      ctx.fillStyle = insideBay ? '#4ADE80' : '#FFE885';
      ctx.font = 'bold 12px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('P', 0, 5);
      ctx.restore();

      // Dynamic Reverse Trajectory Guidelines when in Reverse ('R')!
      if (sim.gear === 'R') {
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        let gx = sim.x;
        let gy = sim.y;
        let ga = sim.angle;
        const step = -18;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        for (let i = 0; i < 6; i++) {
          ga += (step / sim.car.wheelbase) * Math.tan(sim.steer);
          gx += Math.cos(ga) * step;
          gy += Math.sin(ga) * step;
          ctx.lineTo(gx, gy);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Obstacles (Curbs, Pillars, Traffic Cones, Parked Cars)
      for (const ob of sim.lvl.obstacles) {
        if (ob.kind === 'cone') {
          ctx.fillStyle = '#FB923C';
          ctx.beginPath();
          ctx.arc(ob.x + ob.w / 2, ob.y + ob.h / 2, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(ob.x + ob.w / 2, ob.y + ob.h / 2, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (ob.kind === 'car') {
          ctx.fillStyle = ob.color ?? '#94A3B8';
          ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
          ctx.fillRect(ob.x + ob.w * 0.24, ob.y + 5, ob.w * 0.52, ob.h - 10);
        } else {
          ctx.fillStyle = ob.kind === 'pillar' ? '#64748B' : '#CBD5E1';
          ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2;
          ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
        }
      }

      // Player Car with Headlight Cones, Turning Wheels, Brake & Reverse Lights!
      ctx.save();
      ctx.translate(sim.x, sim.y);
      ctx.rotate(sim.angle);

      // Headlight beams
      ctx.fillStyle = cfg.effectColor;
      ctx.beginPath();
      ctx.moveTo(sim.car.w / 2, -sim.car.h / 2 + 4);
      ctx.lineTo(sim.car.w / 2 + 78, -28);
      ctx.lineTo(sim.car.w / 2 + 78, 28);
      ctx.lineTo(sim.car.w / 2, sim.car.h / 2 - 4);
      ctx.closePath();
      ctx.fill();

      // 4 Wheels (front wheels visibly turn!)
      const wheelCol = cfg.secondaryStyle === 'gold' ? '#FACC15' : cfg.secondaryStyle === 'stealth' ? '#090D16' : '#111827';
      const drawWheel = (wx: number, wy: number, ang: number) => {
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(ang);
        ctx.fillStyle = wheelCol;
        ctx.fillRect(-5, -2.5, 10, 5);
        ctx.restore();
      };
      drawWheel(sim.car.w * 0.3, -sim.car.h / 2 - 1, sim.steer);
      drawWheel(sim.car.w * 0.3, sim.car.h / 2 + 1, sim.steer);
      drawWheel(-sim.car.w * 0.3, -sim.car.h / 2 - 1, 0);
      drawWheel(-sim.car.w * 0.3, sim.car.h / 2 + 1, 0);

      // Reflective Car Body
      const bodyColor = cfg.primaryColor === 'default' ? sim.car.color : cfg.primaryColor;
      ctx.fillStyle = bodyColor;
      ctx.fillRect(-sim.car.w / 2, -sim.car.h / 2, sim.car.w, sim.car.h);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-sim.car.w / 2, -sim.car.h / 2, sim.car.w, sim.car.h);

      if (cfg.skin === 'rally') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-sim.car.w / 2, -3, sim.car.w, 6);
      } else if (cfg.skin === 'checkered') {
        ctx.fillStyle = '#FFE885';
        ctx.fillRect(-sim.car.w / 2 + 2, -sim.car.h / 2 + 2, 8, sim.car.h - 4);
      }

      // Cabin & Glossy Windshield
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-sim.car.w * 0.22, -sim.car.h * 0.36, sim.car.w * 0.5, sim.car.h * 0.72);
      ctx.fillStyle = cfg.skin === 'twotone' ? '#1E293B' : sim.car.accent;
      ctx.fillRect(-sim.car.w * 0.14, -sim.car.h * 0.28, sim.car.w * 0.26, sim.car.h * 0.56);

      // Front Headlights
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(sim.car.w / 2 - 3, -sim.car.h / 2 + 3, 4, 5);
      ctx.fillRect(sim.car.w / 2 - 3, sim.car.h / 2 - 8, 4, 5);

      // Rear Brake Lights (bright red when braking) & Reverse White Lights!
      ctx.fillStyle = keysRef.current.brake ? '#EF4444' : '#991B1B';
      ctx.fillRect(-sim.car.w / 2 - 1, -sim.car.h / 2 + 3, 3, 6);
      ctx.fillRect(-sim.car.w / 2 - 1, sim.car.h / 2 - 9, 3, 6);
      if (sim.gear === 'R') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-sim.car.w / 2 - 1, -3, 3, 6);
      }

      ctx.restore();

      // Dynamic On-Screen Rotating Steering Wheel HUD (Bottom Left)
      ctx.save();
      ctx.translate(46, H - 46);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(sim.steer * 2.2);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(18, 0);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 18);
      ctx.stroke();
      ctx.restore();

      if (sim.bannerTimer > 0) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(W / 2 - 170, 14, 340, 24);
        ctx.fillStyle = '#FFE885';
        ctx.font = 'bold 11px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(sim.bannerText, W / 2, 30);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (statusRef.current === 'PLAYING') update(dt);
      render();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [status]);

  return (
    <div className="pixel-card rounded-2xl bg-[#EFE7FF] dark:bg-[#241E38] overflow-hidden flex flex-col w-full">
      <div className="px-4 py-2.5 bg-[#D9C4FF] dark:bg-[#332952] border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-[#1D1B2A] dark:text-[#FFE885] shrink-0" aria-hidden="true" />
          <span className="font-pixel text-xs text-[#1D1B2A] dark:text-[#F4F1FA] truncate">
            {status === 'TITLE_MENU' ? 'WORLD_MAP.PNG' : 'DRIFT_&_PARK_PRO.EXE'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (status === 'PLAYING') pauseGame();
              setCustomizeOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-pixel bg-[#EFE7FF] hover:bg-[#FFF5C4] text-[#1D1B2A] border-2 border-[#252136] whitespace-nowrap cursor-pointer"
          >
            <Wand2 className="w-3 h-3" />
            <span>CUSTOMIZE</span>
          </button>
          {status === 'TITLE_MENU' ? (
            <button
              type="button"
              onClick={() => startLevel(0)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-pixel bg-[#FFE885] hover:bg-[#FFD952] text-[#1D1B2A] border-2 border-[#252136] whitespace-nowrap"
            >
              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
              <span>PLAY</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStatus((s) => (s === 'GARAGE' ? 'PLAYING' : 'GARAGE'))}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-pixel bg-[#FFE885] text-[#1D1B2A] border-2 border-[#252136]"
              >
                <Car className="w-3 h-3" />
                <span>{status === 'GARAGE' ? 'DRIVE' : 'GARAGE'}</span>
              </button>
              <button
                type="button"
                onClick={status === 'PAUSED' ? resumeGame : pauseGame}
                disabled={status === 'GAME_OVER' || status === 'WON' || status === 'GARAGE'}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-pixel bg-[#FFFFFF] hover:bg-[#FFF5C4] disabled:opacity-50 text-[#1D1B2A] border-2 border-[#252136]"
              >
                {status === 'PAUSED' ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
                <span>{status === 'PAUSED' ? 'RESUME' : 'PAUSE'}</span>
              </button>
              <button
                type="button"
                onClick={() => startLevel(levelIdx)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-pixel bg-[#A6F0CC] hover:bg-[#8CE8BC] text-[#12261D] border-2 border-[#252136]"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#FFFFFF] hover:bg-[#FFE4F0] text-[#1D1B2A] border-2 border-[#252136]"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="relative flex-1 min-h-[300px] sm:min-h-[360px] bg-[#FFF5EE] dark:bg-[#191526] flex flex-col">
        {status === 'TITLE_MENU' ? (
          <div className="relative flex-1 min-h-[300px] sm:min-h-[360px]">
            <PixelImage
              src={profileData.heroImage}
              alt={profileData.heroImageAlt}
              title="Anjali's Pastel Studio World"
              tone="lavender"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#1D1B2A]/90 via-[#1D1B2A]/55 to-transparent flex flex-wrap items-center justify-between gap-3">
              <div className="text-white">
                <p className="font-pixel text-[11px] text-[#FFE885]">
                  DRIFT &amp; PARK PRO · ★ {totalStars}/30 · BEST {save.bestScore}
                </p>
                <p className="text-xs sm:text-sm font-medium text-white/95">
                  Precision steering &amp; reverse-camera parking across 10 realistic stages!
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-pixel bg-[#D9C4FF] hover:bg-[#E7D8FF] text-[#1D1B2A] pixel-btn whitespace-nowrap cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>CUSTOMIZE</span>
                </button>
                <button
                  type="button"
                  onClick={() => startLevel(0)}
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-pixel bg-[#FFE885] hover:bg-[#FFD952] text-[#1D1B2A] pixel-btn whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>START GAME</span>
                </button>
              </div>
            </div>
          </div>
        ) : status === 'GARAGE' ? (
          <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-[#1E1B2E] text-white">
            <div className="space-y-2">
              <p className="font-pixel text-xs text-[#FFE885]">SELECT CAR (★ {totalStars} EARNED)</p>
              <div className="grid grid-cols-3 gap-2">
                {CARS.map((c) => {
                  const ok = totalStars >= c.starsNeeded;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={!ok}
                      onClick={() => {
                        const updated = { ...save, selectedCar: c.id };
                        setSave(updated);
                        persistSave(updated);
                      }}
                      className={`p-2 rounded-lg border-2 text-left text-[10px] font-pixel ${
                        save.selectedCar === c.id
                          ? 'bg-[#FFE885] text-[#1D1B2A] border-white'
                          : ok
                            ? 'bg-[#2E2647] text-white border-white/25'
                            : 'bg-[#151221] text-white/45 border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        {!ok && <Lock className="w-3 h-3" />}
                        <span className="truncate">{c.name}</span>
                      </div>
                      <div className="text-[9px] mt-1">{ok ? 'READY' : `${c.starsNeeded} ★`}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-pixel text-xs text-[#A6F0CC]">10 PARKING STAGES</p>
              <div className="grid grid-cols-5 gap-1.5">
                {LEVELS.map((lvl, idx) => {
                  const st = save.stars[lvl.id] ?? 0;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => startLevel(idx)}
                      className="p-2 rounded-lg bg-[#2E2647] hover:bg-[#3B305C] border border-white/25 text-center font-pixel text-[10px]"
                    >
                      <div>L{lvl.id}</div>
                      <div className="text-[#FFE885] text-[9px] mt-0.5">{'★'.repeat(st)}{'☆'.repeat(3 - st)}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col flex-1">
            <div className="px-4 py-2 bg-[#FFFFFF] dark:bg-[#1D192B] border-b-2 border-[#252136]/20 dark:border-[#C4B5FD]/25 flex flex-wrap items-center justify-between gap-2 text-xs font-pixel">
              <div className="flex items-center gap-3">
                <span className="text-[#5B35B5] dark:text-[#D5C2FF]">LVL {levelIdx + 1}/10</span>
                <span className={`px-1.5 py-0.5 rounded border border-[#252136] ${gear === 'R' ? 'bg-[#FFBBD9] text-[#1D1B2A]' : 'bg-[#A6F0CC] text-[#12261D]'}`}>
                  GEAR:{gear}
                </span>
                <span className="text-[#1D1B2A] dark:text-[#FFE885]">{speedKmh} KM/H</span>
                <span className="hidden sm:inline text-[#4A445E] dark:text-[#C9C3DC]">{elapsedSec}s</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#126E47] dark:text-[#9CF3C8]">BODY {condition}%</span>
              </div>
            </div>

            <div className="relative w-full aspect-[4/3] bg-[#1E1B4B] select-none touch-none">
              <canvas ref={canvasRef} className="w-full h-full block" />

              {status === 'PAUSED' && (
                <div className="absolute inset-0 bg-[#13111C]/72 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center gap-4">
                  <p className="font-pixel text-xl text-[#FFE885]">PARKING PAUSED</p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button type="button" onClick={resumeGame} className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-pixel bg-[#A6F0CC] text-[#12261D] pixel-btn">
                      RESUME
                    </button>
                    <button type="button" onClick={() => startLevel(levelIdx)} className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-pixel bg-[#FFFFFF] text-[#1D1B2A] pixel-btn">
                      RESTART
                    </button>
                  </div>
                </div>
              )}

              {(status === 'WON' || status === 'GAME_OVER') && (
                <div className="absolute inset-0 bg-[#13111C]/86 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center gap-3">
                  <p className={`font-pixel text-xl sm:text-2xl ${status === 'WON' ? 'text-[#A6F0CC]' : 'text-[#FFBBD9]'}`}>
                    {status === 'WON' ? 'PERFECT PARK!' : 'CAR SCRAPED!'}
                  </p>
                  {status === 'WON' && (
                    <div className="flex items-center gap-1 text-[#FFE885]">
                      {[1, 2, 3].map((n) => (
                        <Star key={n} className={`w-6 h-6 ${n <= earnedStars ? 'fill-current' : 'opacity-30'}`} />
                      ))}
                    </div>
                  )}
                  <p className="font-pixel text-xs text-white">
                    {status === 'WON' ? `SCORE: ${runScore} · TIME: ${elapsedSec}s` : 'Watch curbs & use Reverse (R)!'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    {status === 'WON' && levelIdx + 1 < LEVELS.length && (
                      <button type="button" onClick={() => startLevel(levelIdx + 1)} className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#A6F0CC] text-[#12261D] pixel-btn">
                        NEXT STAGE
                      </button>
                    )}
                    <button type="button" onClick={() => startLevel(levelIdx)} className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#FFE885] text-[#1D1B2A] pixel-btn">
                      RETRY
                    </button>
                    <button type="button" onClick={() => setStatus('GARAGE')} className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#FFFFFF] text-[#1D1B2A] pixel-btn">
                      GARAGE
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="px-3 py-2.5 bg-[#F7F3FF] dark:bg-[#1D192B] border-t-2 border-[#252136]/20 dark:border-[#C4B5FD]/25 flex items-center justify-between gap-2">
              <span className="hidden sm:inline text-[11px] text-[#4A445E] dark:text-[#C9C3DC]">
                W/S Gas/Brake · A/D Steer · Shift Gear D/R · H Horn
              </span>
              {customConfig.settings.controlPref !== 'keyboard' && (
                <div className="flex items-center justify-center gap-1.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onPointerDown={() => { keysRef.current.left = true; }}
                    onPointerUp={() => { keysRef.current.left = false; }}
                    onPointerLeave={() => { keysRef.current.left = false; }}
                    className="min-w-[42px] min-h-[38px] px-2 rounded-lg font-pixel text-xs bg-[#FFFFFF] text-[#1D1B2A] border-2 border-[#252136]"
                  >
                    ◀
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => { keysRef.current.right = true; }}
                    onPointerUp={() => { keysRef.current.right = false; }}
                    onPointerLeave={() => { keysRef.current.right = false; }}
                    className="min-w-[42px] min-h-[38px] px-2 rounded-lg font-pixel text-xs bg-[#FFFFFF] text-[#1D1B2A] border-2 border-[#252136]"
                  >
                    ▶
                  </button>
                  <button
                    type="button"
                    onClick={toggleGear}
                    className={`min-w-[44px] min-h-[38px] px-2 rounded-lg font-pixel text-xs border-2 border-[#252136] ${gear === 'R' ? 'bg-[#FFBBD9] text-[#1D1B2A]' : 'bg-[#D9C4FF] text-[#1D1B2A]'}`}
                  >
                    {gear}
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => { keysRef.current.brake = true; }}
                    onPointerUp={() => { keysRef.current.brake = false; }}
                    onPointerLeave={() => { keysRef.current.brake = false; }}
                    className="min-w-[54px] min-h-[38px] px-2 rounded-lg font-pixel text-[10px] bg-[#FCA5A5] text-[#1D1B2A] border-2 border-[#252136]"
                  >
                    BRAKE
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => { keysRef.current.gas = true; }}
                    onPointerUp={() => { keysRef.current.gas = false; }}
                    onPointerLeave={() => { keysRef.current.gas = false; }}
                    className="min-w-[54px] min-h-[38px] px-2 rounded-lg font-pixel text-[10px] bg-[#A6F0CC] text-[#12261D] border-2 border-[#252136]"
                  >
                    GAS
                  </button>
                  <button
                    type="button"
                    onClick={honkHorn}
                    className="min-w-[44px] min-h-[38px] px-2 rounded-lg font-pixel text-[10px] bg-[#FFE885] text-[#1D1B2A] border-2 border-[#252136]"
                  >
                    HORN
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <GameCustomizeModal
        open={customizeOpen}
        gameId="drift-park"
        gameTitle="Drift & Park Pro"
        initialConfig={customConfig}
        muted={muted}
        onApply={setCustomConfig}
        onClose={() => setCustomizeOpen(false)}
      />
    </div>
  );
};
