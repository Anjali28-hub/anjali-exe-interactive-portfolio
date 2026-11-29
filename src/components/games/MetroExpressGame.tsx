import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Lock, Pause, Play, RotateCcw, TrainFront, Trophy, Volume2, VolumeX, Wand2 } from 'lucide-react';
import type { ProjectLevel } from '../../data/portfolioData';
import { PixelImage } from '../PixelImage';
import { playDualHorn, playNoiseBurst, playRetroTone, setAudioSettings, stopAmbientMusic, syncAmbientMusic, triggerHaptic } from './audioFx';
import { GameCustomizeModal } from './GameCustomizeModal';
import { getThemePalette, loadGameCustomConfig, type GameCustomConfig } from './gameCustomization';

type GameState = 'READY' | 'YARD' | 'PLAYING' | 'PAUSED' | 'WON' | 'GAME_OVER';

interface Props {
  project: ProjectLevel;
  bestScore: number;
  isCleared: boolean;
  onProgress: (score: number, cleared: boolean) => void;
  onBackToPortfolio: () => void;
}

const W = 640;
const H = 380;
const SAVE_KEY = 'anjali-metro-express-v1';

interface MetroSave {
  careerPts: number;
  unlockedTrains: string[];
  bestScore: number;
}

const TRAINS = [
  { id: 'commuter', name: 'Metro Commuter', maxKmh: 95, accel: 26, brakePow: 34, color: '#5EEAD4', stripe: '#0F766E', cost: 0 },
  { id: 'silver', name: 'Silver Arrow', maxKmh: 118, accel: 32, brakePow: 40, color: '#E2E8F0', stripe: '#3B82F6', cost: 400 },
  { id: 'shinkansen', name: 'Pastel Bullet', maxKmh: 140, accel: 38, brakePow: 48, color: '#FFBBD9', stripe: '#DB2777', cost: 900 },
];

const ROUTES = [
  { id: 'city', name: 'City Skyline', dist: 2400, speedLimit: 80, skyTop: '#7DD3FC', skyBot: '#E0F2FE', tunnelAt: -1 },
  { id: 'river', name: 'River Bridge', dist: 2700, speedLimit: 85, skyTop: '#38BDF8', skyBot: '#BAE6FD', tunnelAt: -1 },
  { id: 'mountain', name: 'Mountain Tunnel', dist: 3000, speedLimit: 75, skyTop: '#334155', skyBot: '#94A3B8', tunnelAt: 1150 },
  { id: 'sunset', name: 'Sunset Countryside', dist: 3200, speedLimit: 90, skyTop: '#7C3AED', skyBot: '#FB923C', tunnelAt: -1 },
];

function loadSave(): MetroSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { careerPts: 0, unlockedTrains: ['commuter'], bestScore: 0 };
    const p = JSON.parse(raw) as Partial<MetroSave>;
    return {
      careerPts: Number(p.careerPts) || 0,
      unlockedTrains: Array.isArray(p.unlockedTrains) && p.unlockedTrains.length ? p.unlockedTrains : ['commuter'],
      bestScore: Number(p.bestScore) || 0,
    };
  } catch {
    return { careerPts: 0, unlockedTrains: ['commuter'], bestScore: 0 };
  }
}

function persistSave(data: MetroSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export const MetroExpressGame: React.FC<Props> = ({
  project,
  bestScore,
  isCleared,
  onProgress,
  onBackToPortfolio,
}) => {
  const [save, setSave] = useState<MetroSave>(() => loadSave());
  const [gameState, setGameState] = useState<GameState>('READY');
  const [routeIdx, setRouteIdx] = useState(0);
  const [trainId, setTrainId] = useState('commuter');
  const [throttle, setThrottle] = useState(0);
  const [brake, setBrake] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [distLeft, setDistLeft] = useState(2400);
  const [satisfaction, setSatisfaction] = useState(100);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [boardingPct, setBoardingPct] = useState(0);
  const [score, setScore] = useState(0);
  const [muted, setMuted] = useState(false);
  const [customConfig, setCustomConfig] = useState<GameCustomConfig>(() => loadGameCustomConfig('metro-express'));
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>('READY');
  const mutedRef = useRef(false);
  const customRef = useRef<GameCustomConfig>(customConfig);
  const customizeOpenRef = useRef(false);
  const onProgressRef = useRef(onProgress);
  const simRef = useRef<any>(null);
  const holdActionRef = useRef<'throttle' | 'brake' | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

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
      'metro-express',
      customConfig.settings.volume,
      muted
    );
    return () => stopAmbientMusic();
  }, [gameState, customConfig.settings.musicEnabled, customConfig.settings.volume, muted]);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  const createSim = useCallback((rIdx: number, tId: string) => {
    const route = ROUTES[rIdx] ?? ROUTES[0];
    const train = TRAINS.find((t) => t.id === tId) ?? TRAINS[0];
    return {
      route,
      train,
      pos: 0,
      speed: 0, // km/h
      throttle: 0, // 0..100
      brake: 0, // 0..100
      doorsOpen: false,
      satisfaction: 100,
      score: 0,
      clackTimer: 0,
      overspeedWarnCd: 0,
      elapsed: 0,
      // Station 1 halfway + Final Terminal at route.dist
      stations: [
        { x: Math.round(route.dist * 0.48), name: 'Central Plaza', boarded: false, progress: 0 },
        { x: route.dist, name: 'Grand Terminal', boarded: false, progress: 0 },
      ],
      signals: [
        { x: Math.round(route.dist * 0.28), state: 'yellow' as 'green' | 'yellow' | 'red', timer: 0, penalized: false },
        { x: Math.round(route.dist * 0.72), state: 'red' as 'green' | 'yellow' | 'red', timer: 0, penalized: false },
      ],
      crossings: [
        { x: Math.round(route.dist * 0.18), honked: false },
        { x: Math.round(route.dist * 0.62), honked: false },
      ],
      bannerText: `Departing! Limit ${route.speedLimit} km/h — Horn at Crossings!`,
      bannerTimer: 3.0,
    };
  }, []);

  const startRoute = useCallback(() => {
    const sim = createSim(routeIdx, trainId);
    simRef.current = sim;
    setThrottle(0);
    setBrake(0);
    setSpeed(0);
    setDistLeft(sim.route.dist);
    setSatisfaction(100);
    setDoorsOpen(false);
    setBoardingPct(0);
    setScore(0);
    stateRef.current = 'PLAYING';
    setGameState('PLAYING');
    playRetroTone(mutedRef.current, 523, 0.14, 'triangle', 784);
  }, [createSim, routeIdx, trainId]);

  const blowHorn = useCallback(() => {
    const sim = simRef.current;
    playDualHorn(mutedRef.current, 277.18, 349.23, 0.36, 'sawtooth', 0.045);
    if (!sim || stateRef.current !== 'PLAYING') return;
    for (const cr of sim.crossings) {
      if (!cr.honked && Math.abs(cr.x - sim.pos) < 220) {
        cr.honked = true;
        sim.score += 100;
        setScore(sim.score);
        sim.bannerText = 'Crossing Horn Acknowledged! +100';
        sim.bannerTimer = 2.0;
      }
    }
  }, []);

  const toggleDoors = useCallback(() => {
    const sim = simRef.current;
    if (!sim || stateRef.current !== 'PLAYING') return;
    if (sim.speed > 2) {
      sim.bannerText = 'Stop train completely before opening doors!';
      sim.bannerTimer = 1.8;
      return;
    }
    sim.doorsOpen = !sim.doorsOpen;
    setDoorsOpen(sim.doorsOpen);
    playNoiseBurst(mutedRef.current, 0.15, 0.04);
  }, []);

  const togglePause = useCallback(() => {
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
      const sim = simRef.current;
      if (!sim) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        sim.throttle = Math.min(100, sim.throttle + 15);
        sim.brake = 0;
        setThrottle(sim.throttle);
        setBrake(0);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        sim.brake = Math.min(100, sim.brake + 20);
        sim.throttle = 0;
        setBrake(sim.brake);
        setThrottle(0);
        playNoiseBurst(mutedRef.current, 0.08, 0.03);
      } else if ((e.key === 'h' || e.key === 'H' || e.key === ' ') && !e.repeat) {
        blowHorn();
      } else if ((e.key === 'd' || e.key === 'D' || e.key === 'o' || e.key === 'O') && !e.repeat) {
        toggleDoors();
      } else if (e.key === 'p' || e.key === 'P') {
        togglePause();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        togglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        startRoute();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [blowHorn, startRoute, toggleDoors, togglePause]);

  useEffect(() => {
    if (gameState === 'READY' || gameState === 'YARD') return;
    let rafId = 0;
    let lastTime = performance.now();
    let hudAcc = 0;

    const finishRoute = (won: boolean) => {
      const sim = simRef.current;
      const finalScore = won ? Math.max(200, sim.score + sim.satisfaction * 5) : sim.score;
      sim.score = finalScore;
      setScore(finalScore);
      stateRef.current = won ? 'WON' : 'GAME_OVER';
      setGameState(won ? 'WON' : 'GAME_OVER');
      onProgressRef.current(finalScore, won);
      setSave((prev) => {
        const updated: MetroSave = {
          ...prev,
          careerPts: prev.careerPts + Math.round(finalScore * 0.6),
          bestScore: Math.max(prev.bestScore, finalScore),
        };
        persistSave(updated);
        return updated;
      });
      playRetroTone(mutedRef.current, won ? 587 : 185, 0.25, won ? 'square' : 'sawtooth', won ? 1174 : 90);
    };

    const update = (dt: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (holdActionRef.current === 'throttle') {
        sim.throttle = Math.min(100, sim.throttle + 85 * dt);
        sim.brake = 0;
      } else if (holdActionRef.current === 'brake') {
        sim.brake = Math.min(100, sim.brake + 105 * dt);
        sim.throttle = 0;
      }
      const cfg = customRef.current;
      const paceScale = cfg.settings.speedScale;
      const diff = cfg.settings.difficulty;
      const speedTolerance = diff === 'easy' ? 8 : diff === 'hard' ? 1 : 4;
      const redSignalPenalty = diff === 'easy' ? 18 : diff === 'hard' ? 40 : 30;
      const stationTol = diff === 'easy' ? 95 : diff === 'hard' ? 60 : 78;

      sim.elapsed += dt;
      if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);
      if (sim.overspeedWarnCd > 0) sim.overspeedWarnCd = Math.max(0, sim.overspeedWarnCd - dt);

      // Momentum + Braking physics (cannot move while doors are open)
      if (!sim.doorsOpen) {
        const accelForce = (sim.throttle / 100) * sim.train.accel * paceScale;
        const brakeForce = (sim.brake / 100) * sim.train.brakePow * paceScale;
        const drag = 2.6 + sim.speed * 0.04;
        sim.speed = Math.max(0, Math.min(sim.train.maxKmh, sim.speed + (accelForce - brakeForce - drag) * dt));
      } else {
        sim.speed = 0;
      }

      // 1 km/h ≈ 1.45 distance units/sec scaled by speedScale
      sim.pos += sim.speed * 1.45 * paceScale * dt;

      // Rhythmic railway track clack sound
      if (sim.speed > 10) {
        sim.clackTimer -= dt * (sim.speed / 45);
        if (sim.clackTimer <= 0) {
          sim.clackTimer = 0.55;
          playRetroTone(mutedRef.current, 125, 0.035, 'triangle', 95, 0.025);
        }
      }

      // Speed limit enforcement
      if (sim.speed > sim.route.speedLimit + speedTolerance && sim.overspeedWarnCd <= 0) {
        sim.overspeedWarnCd = 1.4;
        sim.satisfaction = Math.max(0, sim.satisfaction - 8);
        setSatisfaction(sim.satisfaction);
        sim.bannerText = `OVERSPEED! Keep under ${sim.route.speedLimit} km/h!`;
        sim.bannerTimer = 1.6;
        playRetroTone(mutedRef.current, 210, 0.12, 'square');
        triggerHaptic(cfg.settings.vibrationEnabled, 35);
        if (sim.satisfaction <= 0) {
          finishRoute(false);
          return;
        }
      }

      // Signals: Red turns Green if train slows/stops near it; passing Red penalizes satisfaction!
      for (const sig of sim.signals) {
        const dist = sig.x - sim.pos;
        if (sig.state === 'red' && dist < 140 && dist > 0 && sim.speed < 12) {
          sig.timer += dt;
          if (sig.timer >= 1.6) {
            sig.state = 'green';
            sim.score += 120;
            setScore(sim.score);
            sim.bannerText = 'Signal Cleared GREEN! Proceed!';
            sim.bannerTimer = 2.0;
            playRetroTone(mutedRef.current, 659, 0.14, 'triangle', 880);
          }
        }
        if (!sig.penalized && sim.pos > sig.x + 12) {
          sig.penalized = true;
          if (sig.state === 'red') {
            sim.satisfaction = Math.max(0, sim.satisfaction - redSignalPenalty);
            setSatisfaction(sim.satisfaction);
            sim.bannerText = `RAN RED SIGNAL! -${redSignalPenalty}% Safety!`;
            sim.bannerTimer = 2.2;
            playRetroTone(mutedRef.current, 160, 0.25, 'sawtooth', 90);
            triggerHaptic(cfg.settings.vibrationEnabled, 55);
            if (sim.satisfaction <= 0) {
              finishRoute(false);
              return;
            }
          }
        }
      }

      // Station platform stop & passenger boarding!
      let activeBoardPct = 0;
      for (const st of sim.stations) {
        if (st.boarded) continue;
        const offset = Math.abs(sim.pos - st.x);
        if (offset < stationTol && sim.speed < 2) {
          if (!sim.doorsOpen) {
            if (sim.bannerTimer <= 0) {
              sim.bannerText = `At ${st.name}! Press D or OPEN DOORS to board!`;
              sim.bannerTimer = 1.6;
            }
          } else {
            st.progress = Math.min(100, st.progress + dt * 52);
            activeBoardPct = Math.round(st.progress);
            if (st.progress >= 100) {
              st.boarded = true;
              sim.doorsOpen = false;
              setDoorsOpen(false);
              const alignBonus = Math.max(100, Math.round(280 - offset * 2.5));
              sim.score += alignBonus;
              setScore(sim.score);
              playRetroTone(mutedRef.current, 587, 0.18, 'triangle', 1046);
              triggerHaptic(cfg.settings.vibrationEnabled, 25);
              if (st.x === sim.route.dist) {
                finishRoute(true);
                return;
              }
              sim.bannerText = `${st.name} Boarded! +${alignBonus} — Accelerate!`;
              sim.bannerTimer = 2.4;
            }
          }
        }
      }
      setBoardingPct(activeBoardPct);

      // Overshot final terminal!
      if (sim.pos > sim.route.dist + 115) {
        sim.satisfaction = Math.max(0, sim.satisfaction - 40);
        setSatisfaction(sim.satisfaction);
        finishRoute(false);
        return;
      }

      hudAcc += dt;
      if (hudAcc >= 0.08) {
        hudAcc = 0;
        setSpeed(Math.round(sim.speed));
        setDistLeft(Math.max(0, Math.round(sim.route.dist - sim.pos)));
        if (holdActionRef.current !== null) {
          setThrottle(Math.round(sim.throttle));
          setBrake(Math.round(sim.brake));
        }
      }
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

      const cfg = customRef.current;
      const themePal = getThemePalette(cfg.theme);
      const inTunnel = sim.route.tunnelAt > 0 && sim.pos > sim.route.tunnelAt && sim.pos < sim.route.tunnelAt + 550;

      // Sky Gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      if (inTunnel) {
        sky.addColorStop(0, '#090D16');
        sky.addColorStop(1, '#1E293B');
      } else if (cfg.theme !== 'default') {
        sky.addColorStop(0, themePal.skyTop);
        sky.addColorStop(1, themePal.skyBot);
      } else {
        sky.addColorStop(0, sim.route.skyTop);
        sky.addColorStop(1, sim.route.skyBot);
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Parallax Scenery
      const cam = sim.pos;
      if (!inTunnel) {
        if (sim.route.id === 'city') {
          ctx.fillStyle = 'rgba(30, 27, 75, 0.35)';
          for (let i = 0; i < 16; i++) {
            const bx = ((i * 110 - cam * 0.25) % (W + 140) + (W + 140)) % (W + 140) - 70;
            const bh = 95 + (i % 4) * 35;
            ctx.fillRect(bx, 245 - bh, 72, bh);
          }
        } else if (sim.route.id === 'river') {
          ctx.fillStyle = '#0284C7';
          ctx.fillRect(0, 225, W, 65);
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 4;
          for (let i = 0; i < 6; i++) {
            const ax = ((i * 220 - cam * 0.5) % (W + 220) + (W + 220)) % (W + 220) - 110;
            ctx.beginPath();
            ctx.arc(ax + 90, 245, 95, Math.PI, 0);
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = sim.route.id === 'mountain' ? '#334155' : '#4C1D95';
          for (let i = 0; i < 10; i++) {
            const mx = ((i * 150 - cam * 0.2) % (W + 180) + (W + 180)) % (W + 180) - 90;
            ctx.beginPath();
            ctx.moveTo(mx, 250);
            ctx.lineTo(mx + 75, 115 + (i % 2) * 35);
            ctx.lineTo(mx + 150, 250);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Ground & 2.5D Track Bed
      ctx.fillStyle = inTunnel ? '#1E293B' : cfg.theme !== 'default' ? themePal.ground : '#15803D';
      ctx.fillRect(0, 245, W, H - 245);
      ctx.fillStyle = cfg.theme !== 'default' ? themePal.road : '#475569';
      ctx.fillRect(0, 265, W, 54);

      // Scrolling Railway Sleepers
      ctx.fillStyle = '#78350F';
      const offsetTie = -(cam % 34);
      for (let tx = offsetTie; tx < W; tx += 34) {
        ctx.fillRect(tx, 276, 12, 32);
      }
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(0, 279, W, 4);
      ctx.fillRect(0, 302, W, 4);

      // Helper: world X to screen X (train cab nose sits around x = 165)
      const toScreenX = (wx: number) => 165 + (wx - cam);

      // Crossings
      for (const cr of sim.crossings) {
        const sx = toScreenX(cr.x);
        if (sx < -60 || sx > W + 60) continue;
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(sx - 4, 210, 8, 56);
        ctx.fillStyle = cr.honked ? '#4ADE80' : '#FB7185';
        ctx.font = 'bold 9px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('HORN!', sx, 204);
      }

      // Signals
      for (const sig of sim.signals) {
        const sx = toScreenX(sig.x);
        if (sx < -50 || sx > W + 50) continue;
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(sx - 3, 175, 6, 90);
        ctx.fillRect(sx - 12, 165, 24, 34);
        ctx.fillStyle = sig.state === 'red' ? '#EF4444' : sig.state === 'yellow' ? '#FACC15' : '#22C55E';
        ctx.beginPath();
        ctx.arc(sx, 182, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Station Platforms & Stop Alignment Zone + Animated Waiting Passengers
      for (const st of sim.stations) {
        const sx = toScreenX(st.x);
        if (sx < -160 || sx > W + 160) continue;
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(sx - 75, 232, 150, 34);
        ctx.fillStyle = st.boarded ? '#4ADE80' : '#22C55E';
        ctx.fillRect(sx - 50, 260, 100, 7);
        ctx.fillStyle = '#1E293B';
        ctx.font = 'bold 9px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(st.name.toUpperCase(), sx, 224);
        if (!st.boarded) {
          ctx.fillStyle = '#FFE885';
          ctx.fillRect(sx - 34, 198, 68, 16);
          ctx.fillStyle = '#1D1B2A';
          ctx.fillText('STOP ZONE', sx, 209);
          for (let p = 0; p < 5; p++) {
            const bob = Math.sin(sim.elapsed * 5 + p) * 2;
            ctx.fillStyle = p % 2 === 0 ? '#FB7185' : '#8B5CF6';
            ctx.fillRect(sx - 42 + p * 20, 242 + bob, 7, 15);
          }
        }
      }

      // Express Train (2 Coaches + Aerodynamic Cab)
      const trainY = 248;
      const bodyColor = cfg.primaryColor === 'default' ? sim.train.color : cfg.primaryColor;
      const stripeColor = cfg.theme !== 'default' ? themePal.curbA : sim.train.stripe;
      const beamAlpha = inTunnel ? 0.34 : 0.16;
      const beamColor =
        cfg.secondaryStyle === 'daylight'
          ? `rgba(186, 230, 253, ${beamAlpha})`
          : cfg.secondaryStyle === 'pastel'
            ? `rgba(251, 207, 232, ${beamAlpha})`
            : `rgba(254, 240, 138, ${beamAlpha})`;

      // Speed / Rail Spark FX
      if (sim.speed > 18) {
        const fxCount = cfg.settings.fxIntensity === 'high' ? 8 : cfg.settings.fxIntensity === 'low' ? 2 : 5;
        if (cfg.trailStyle === 'lines' || (cfg.trailStyle === 'air' && cfg.settings.fxIntensity !== 'low')) {
          ctx.fillStyle = cfg.trailStyle === 'lines' ? cfg.effectColor : 'rgba(255, 255, 255, 0.35)';
          for (let i = 0; i < fxCount; i++) {
            const lx = 15 + ((sim.elapsed * 220 + i * 38) % 140);
            const ly = trainY - 6 + (i % 4) * 9;
            ctx.fillRect(150 - lx, ly, cfg.trailStyle === 'lines' ? 20 : 12, 2);
          }
        } else if (cfg.trailStyle === 'sparks') {
          ctx.fillStyle = cfg.effectColor;
          const wheels = [28, 70, 100, 148];
          for (let i = 0; i < fxCount; i++) {
            const wx = wheels[i % wheels.length];
            const jitterX = -((sim.elapsed * 160 + i * 19) % 28);
            const jitterY = ((i * 7) % 9) - 4;
            ctx.fillRect(wx + jitterX, trainY + 32 + jitterY, 4, 3);
          }
        }
      }

      // Headlight beam (illuminates tunnels!)
      ctx.fillStyle = beamColor;
      ctx.beginPath();
      ctx.moveTo(165, trainY + 18);
      ctx.lineTo(385, trainY - 22);
      ctx.lineTo(385, trainY + 56);
      ctx.closePath();
      ctx.fill();

      // Rear coach
      ctx.fillStyle = bodyColor;
      ctx.fillRect(14, trainY, 70, 34);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(14, trainY, 70, 34);

      // Lead cab
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(88, trainY);
      ctx.lineTo(148, trainY);
      ctx.lineTo(168, trainY + 34);
      ctx.lineTo(88, trainY + 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Livery Stripes by skin
      ctx.fillStyle = stripeColor;
      if (cfg.skin === 'twin') {
        ctx.fillRect(14, trainY + 17, 70, 3);
        ctx.fillRect(14, trainY + 24, 70, 3);
        ctx.fillRect(88, trainY + 17, 68, 3);
        ctx.fillRect(88, trainY + 24, 72, 3);
      } else if (cfg.skin === 'aero') {
        ctx.fillRect(14, trainY + 6, 70, 10);
        ctx.fillRect(88, trainY + 6, 62, 10);
      } else if (cfg.skin === 'chevron') {
        ctx.fillRect(14, trainY + 20, 70, 6);
        ctx.beginPath();
        ctx.moveTo(132, trainY);
        ctx.lineTo(148, trainY);
        ctx.lineTo(168, trainY + 34);
        ctx.lineTo(150, trainY + 34);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(14, trainY + 20, 70, 6);
        ctx.fillRect(88, trainY + 20, 72, 6);
      }

      // Cab Windshield & Door indicator
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(130, trainY + 5, 22, 12);
      ctx.fillStyle = sim.doorsOpen ? '#4ADE80' : '#38BDF8';
      ctx.fillRect(102, trainY + 6, 14, 24);

      if (sim.bannerTimer > 0) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.fillRect(W / 2 - 210, 14, 420, 24);
        ctx.fillStyle = '#FFE885';
        ctx.font = 'bold 10px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(sim.bannerText, W / 2, 30);
      }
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

  const unlockTrain = (id: string, cost: number) => {
    if (save.unlockedTrains.includes(id)) {
      setTrainId(id);
      return;
    }
    if (save.careerPts < cost) return;
    const updated: MetroSave = { ...save, unlockedTrains: [...save.unlockedTrains, id] };
    setSave(updated);
    persistSave(updated);
    setTrainId(id);
    playRetroTone(muted, 784, 0.14, 'square', 1174);
  };

  const handleHoldStart = (action: 'throttle' | 'brake', e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
    holdActionRef.current = action;
    const sim = simRef.current;
    if (sim && stateRef.current === 'PLAYING') {
      if (action === 'throttle') {
        sim.throttle = Math.min(100, Math.max(20, sim.throttle + 12));
        sim.brake = 0;
      } else {
        sim.brake = Math.min(100, Math.max(25, sim.brake + 18));
        sim.throttle = 0;
        playNoiseBurst(mutedRef.current, 0.08, 0.03);
      }
      setThrottle(Math.round(sim.throttle));
      setBrake(Math.round(sim.brake));
    }
  };

  const handleHoldEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    holdActionRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic events
    }
  };

  return (
    <div className="border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/40 bg-[#FFF5EE] dark:bg-[#151221]">
      {gameState === 'READY' || gameState === 'YARD' ? (
        <div className="relative min-h-[360px] sm:min-h-[395px] sm:aspect-[16/10] w-full overflow-hidden flex flex-col">
          <PixelImage
            src={project.thumbnail}
            alt={project.title}
            title={project.title}
            tone={project.tone}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="relative flex-1 bg-gradient-to-t from-[#13111C]/96 via-[#13111C]/68 to-[#13111C]/26 flex flex-col justify-between gap-3 p-3.5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-pixel text-[11px] px-2.5 py-1 rounded-md bg-[#1D1B2A]/90 text-[#FFC5A1] border border-[#FFC5A1]/50">
                <TrainFront className="w-3.5 h-3.5" />
                <span>METRO EXPRESS · {save.careerPts} CAREER XP</span>
              </span>
              {(isCleared || Math.max(bestScore, save.bestScore) > 0) && (
                <span className="inline-flex items-center gap-1.5 font-pixel text-[11px] px-2.5 py-1 rounded-md bg-[#A6F0CC] text-[#12261D] border border-[#252136]">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{isCleared ? `CLEARED · BEST ${Math.max(bestScore, save.bestScore)}` : `BEST ${Math.max(bestScore, save.bestScore)}`}</span>
                </span>
              )}
            </div>

            {gameState === 'YARD' ? (
              <div className="bg-[#1D1B2A]/92 border border-[#D9C4FF]/40 rounded-xl p-3 space-y-2.5 my-auto">
                <p className="font-pixel text-[10px] text-[#FFE885]">TRAIN DEPOT (UNLOCK WITH CAREER XP)</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {TRAINS.map((t) => {
                    const owned = save.unlockedTrains.includes(t.id);
                    const canUnlock = save.careerPts >= t.cost;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!owned && !canUnlock}
                        onClick={() => unlockTrain(t.id, t.cost)}
                        className={`min-h-[48px] p-2.5 rounded-lg text-left border text-[10px] font-pixel touch-manipulation ${
                          trainId === t.id
                            ? 'bg-[#FFE885] text-[#1D1B2A] border-white'
                            : owned
                              ? 'bg-[#2E2647] text-white border-white/25'
                              : 'bg-[#1D1B2A] text-white/75 border-white/15 disabled:opacity-45'
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          {!owned && <Lock className="w-3 h-3" />}
                          <span>{t.name}</span>
                        </div>
                        <div className="text-[9px] mt-1 opacity-85">
                          {owned ? `MAX ${t.maxKmh} KM/H` : `REQ ${t.cost} XP`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-[#1D1B2A]/85 border border-[#FFC5A1]/40 rounded-xl p-3 space-y-2 my-auto max-w-lg">
                <p className="font-pixel text-[10px] text-[#FFE885]">SELECT RAILWAY ROUTE</p>
                <div className="flex flex-wrap gap-2">
                  {ROUTES.map((r, idx) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRouteIdx(idx)}
                      className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-[10px] font-pixel border touch-manipulation ${
                        routeIdx === idx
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
                  Control throttle &amp; air-brakes, obey railway signals &amp; align at station platforms!
                </p>
                <p className="text-[11px] text-white/80">
                  Touch Throttle/Brake or swipe track · Tap track/Horn · Open Doors at stop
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
                  onClick={() => setGameState((s) => (s === 'YARD' ? 'READY' : 'YARD'))}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-pixel bg-[#D9C4FF] text-[#1D1B2A] pixel-btn touch-manipulation cursor-pointer"
                >
                  {gameState === 'YARD' ? 'ROUTES' : 'TRAINS'}
                </button>
                <button
                  type="button"
                  onClick={startRoute}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-xl text-xs sm:text-sm font-pixel bg-[#FFE885] hover:bg-[#FFD952] text-[#1D1B2A] pixel-btn whitespace-nowrap touch-manipulation cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>DEPART!</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="px-3 sm:px-4 py-2 bg-[#FFE8D9] dark:bg-[#291C14] border-b-2 border-[#252136]/25 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-pixel text-[10px] sm:text-xs">
              <span className="text-[#1D1B2A] dark:text-[#FFE885]">{speed} KM/H</span>
              <span className="text-[#9F3F14] dark:text-[#FFCBA8]">DIST:{distLeft}m</span>
              <span className="text-[#126E47] dark:text-[#9CF3C8]">SAT:{satisfaction}%</span>
              {boardingPct > 0 && <span className="text-[#5B35B5]">BOARD {boardingPct}%</span>}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  if (gameState === 'PLAYING') togglePause();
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
                disabled={gameState === 'WON' || gameState === 'GAME_OVER'}
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#FFFFFF] text-[#1D1B2A] border-2 border-[#252136] disabled:opacity-50 touch-manipulation cursor-pointer"
              >
                {gameState === 'PAUSED' ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
                <span>{gameState === 'PAUSED' ? 'RESUME' : 'PAUSE'}</span>
              </button>
              <button
                type="button"
                onClick={startRoute}
                className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[30px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-pixel bg-[#A6F0CC] text-[#12261D] border-2 border-[#252136] touch-manipulation cursor-pointer"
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

          <div className="relative w-full bg-[#0F172A] flex items-center justify-center">
            <div
              className="relative w-full max-w-[min(100%,calc(52dvh*32/19))] aspect-[32/19] select-none touch-none"
              style={{ WebkitTouchCallout: 'none' }}
              onContextMenu={(e) => e.preventDefault()}
            >
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => {
                  if (gameState !== 'PLAYING') return;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore synthetic events
                  }
                  swipeStartRef.current = { x: e.clientX, y: e.clientY, moved: false };
                }}
                onPointerMove={(e) => {
                  const swipe = swipeStartRef.current;
                  const sim = simRef.current;
                  if (!swipe || !sim || gameState !== 'PLAYING') return;
                  const dx = e.clientX - swipe.x;
                  if (Math.abs(dx) > 22) {
                    swipe.moved = true;
                    swipe.x = e.clientX;
                    if (dx > 0) {
                      sim.throttle = Math.min(100, sim.throttle + 18);
                      sim.brake = 0;
                    } else {
                      sim.brake = Math.min(100, sim.brake + 22);
                      sim.throttle = 0;
                    }
                    setThrottle(Math.round(sim.throttle));
                    setBrake(Math.round(sim.brake));
                  }
                }}
                onPointerUp={(e) => {
                  const swipe = swipeStartRef.current;
                  swipeStartRef.current = null;
                  try {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                  } catch {
                    // Ignore synthetic events
                  }
                  if (swipe && !swipe.moved && gameState === 'PLAYING') {
                    blowHorn();
                  }
                }}
                onPointerCancel={() => {
                  swipeStartRef.current = null;
                }}
                className="w-full h-full block touch-none select-none"
                style={{ WebkitTouchCallout: 'none' }}
              />

              {gameState === 'PAUSED' && (
                <div className="absolute inset-0 bg-[#13111C]/78 flex flex-col items-center justify-center gap-3 p-4 text-center overflow-y-auto">
                  <p className="font-pixel text-base sm:text-xl text-[#FFE885]">ROUTE PAUSED</p>
                  <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3">
                    <button type="button" onClick={togglePause} className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#A6F0CC] text-[#12261D] pixel-btn touch-manipulation">
                      RESUME
                    </button>
                    <button type="button" onClick={startRoute} className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-pixel bg-[#FFFFFF] text-[#1D1B2A] pixel-btn touch-manipulation">
                      RESTART
                    </button>
                  </div>
                </div>
              )}

              {(gameState === 'WON' || gameState === 'GAME_OVER') && (
                <div className="absolute inset-0 bg-[#13111C]/88 flex flex-col items-center justify-center gap-2 sm:gap-3 p-3 sm:p-6 text-center overflow-y-auto">
                  <p className={`font-pixel text-base sm:text-2xl ${gameState === 'WON' ? 'text-[#A6F0CC]' : 'text-[#FFBBD9]'}`}>
                    {gameState === 'WON' ? 'ARRIVED ON SCHEDULE!' : 'SERVICE INTERRUPTED'}
                  </p>
                  <p className="font-pixel text-xs sm:text-sm text-[#FFE885]">
                    SCORE: {score} · SATISFACTION: {satisfaction}%
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 sm:gap-3 pt-1">
                    <button type="button" onClick={startRoute} className="inline-flex items-center gap-2 min-h-[42px] sm:min-h-[44px] px-4 sm:px-5 py-2 rounded-xl text-[11px] sm:text-xs font-pixel bg-[#FFE885] text-[#1D1B2A] pixel-btn touch-manipulation">
                      <RotateCcw className="w-4 h-4" />
                      <span>DRIVE AGAIN</span>
                    </button>
                    <button type="button" onClick={() => setGameState('YARD')} className="min-h-[42px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-pixel bg-[#D9C4FF] text-[#1D1B2A] pixel-btn touch-manipulation">
                      TRAIN DEPOT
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

          {/* Realistic Cockpit Controls Bar: Touch Throttle/Brake Hold + Sliders + Horn & Doors */}
          <div className="px-2.5 sm:px-3 py-2.5 bg-[#FFFFFF] dark:bg-[#1D192B] border-t-2 border-[#252136]/20 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
            {customConfig.settings.controlPref === 'keyboard' ? (
              <span className="text-xs text-[#4A445E] dark:text-[#C9C3DC]">
                Keyboard Controls: W/↑ Throttle · S/↓ Brake · Space/H Horn · D Doors
              </span>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3">
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => handleHoldStart('throttle', e)}
                      onPointerUp={handleHoldEnd}
                      onPointerCancel={handleHoldEnd}
                      onContextMenu={(e) => e.preventDefault()}
                      style={{ WebkitTouchCallout: 'none' }}
                      className="min-h-[42px] px-3 rounded-lg font-pixel text-[10px] bg-[#A6F0CC] active:bg-[#7DE4B4] text-[#12261D] border-2 border-[#252136] touch-none select-none cursor-pointer"
                    >
                      GAS ▲ ({throttle}%)
                    </button>
                    <input
                      aria-label="Throttle level"
                      type="range"
                      min={0}
                      max={100}
                      value={throttle}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setThrottle(v);
                        if (v > 0) setBrake(0);
                        if (simRef.current) {
                          simRef.current.throttle = v;
                          if (v > 0) simRef.current.brake = 0;
                        }
                      }}
                      className="w-full sm:w-28 h-6 touch-none accent-[#22C55E] cursor-pointer"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => handleHoldStart('brake', e)}
                      onPointerUp={handleHoldEnd}
                      onPointerCancel={handleHoldEnd}
                      onContextMenu={(e) => e.preventDefault()}
                      style={{ WebkitTouchCallout: 'none' }}
                      className="min-h-[42px] px-3 rounded-lg font-pixel text-[10px] bg-[#FFBBD9] active:bg-[#F99AC4] text-[#1D1B2A] border-2 border-[#252136] touch-none select-none cursor-pointer"
                    >
                      BRAKE ▼ ({brake}%)
                    </button>
                    <input
                      aria-label="Brake level"
                      type="range"
                      min={0}
                      max={100}
                      value={brake}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setBrake(v);
                        if (v > 0) setThrottle(0);
                        if (simRef.current) {
                          simRef.current.brake = v;
                          if (v > 0) simRef.current.throttle = 0;
                        }
                      }}
                      className="w-full sm:w-28 h-6 touch-none accent-[#EF4444] cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:ml-auto">
                  <button
                    type="button"
                    onClick={blowHorn}
                    className="min-h-[44px] px-3.5 rounded-lg font-pixel text-[10px] bg-[#FFE885] active:bg-[#FFD952] text-[#1D1B2A] border-2 border-[#252136] touch-manipulation select-none cursor-pointer"
                  >
                    HORN
                  </button>
                  <button
                    type="button"
                    onClick={toggleDoors}
                    className={`min-h-[44px] px-3.5 rounded-lg font-pixel text-[10px] border-2 border-[#252136] touch-manipulation select-none cursor-pointer ${
                      doorsOpen ? 'bg-[#A6F0CC] text-[#12261D]' : 'bg-[#D9C4FF] text-[#1D1B2A]'
                    }`}
                  >
                    {doorsOpen ? 'CLOSE DOORS' : 'OPEN DOORS'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <GameCustomizeModal
        open={customizeOpen}
        gameId="metro-express"
        gameTitle="Metro Express Simulator"
        initialConfig={customConfig}
        muted={muted}
        onApply={(next) => setCustomConfig(next)}
        onClose={() => setCustomizeOpen(false)}
      />
    </div>
  );
};
