let sharedAudioCtx: AudioContext | null = null;
let globalVolume = 1.0;
let globalSfxEnabled = true;
let ambientTimer: number | null = null;
let ambientStep = 0;

export function setAudioSettings(volumePct: number, sfxEnabled: boolean): void {
  globalVolume = Math.max(0, Math.min(1, volumePct / 100));
  globalSfxEnabled = sfxEnabled;
}

export function triggerHaptic(enabled: boolean, durationMs = 25): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // Ignore vibration errors on unsupported platforms
  }
}

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function playRetroTone(
  muted: boolean,
  freq: number,
  duration = 0.11,
  type: OscillatorType = 'square',
  endFreq?: number,
  volume = 0.055,
  bypassSfxToggle = false
): void {
  if (muted || (!bypassSfxToggle && !globalSfxEnabled) || globalVolume <= 0.01) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const scaledVol = Math.max(0.002, volume * globalVolume);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(scaledVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

export function playNoiseBurst(muted: boolean, duration = 0.14, volume = 0.05): void {
  if (muted || !globalSfxEnabled || globalVolume <= 0.01) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const scaledVol = Math.max(0.002, volume * globalVolume);
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(scaledVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  } catch {
    // Ignore audio errors
  }
}

export function playDualHorn(
  muted: boolean,
  f1 = 277.18,
  f2 = 349.23,
  duration = 0.35,
  type: OscillatorType = 'sawtooth',
  volume = 0.045
): void {
  if (muted || !globalSfxEnabled || globalVolume <= 0.01) return;
  playRetroTone(muted, f1, duration, type, f1 * 0.99, volume);
  playRetroTone(muted, f2, duration, type, f2 * 0.99, volume * 0.9);
}

const AMBIENT_CHORDS: Record<string, number[]> = {
  'turbo-kart': [261.63, 329.63, 392.0, 523.25],
  'drift-park': [220.0, 261.63, 329.63, 392.0],
  'grand-archery': [293.66, 369.99, 440.0, 587.33],
  'metro-express': [246.94, 311.13, 369.99, 493.88],
  'zen-pottery': [261.63, 293.66, 392.0, 440.0],
};

export function stopAmbientMusic(): void {
  if (ambientTimer !== null) {
    window.clearInterval(ambientTimer);
    ambientTimer = null;
  }
}

export function syncAmbientMusic(active: boolean, gameId: string, volumePct: number, muted: boolean): void {
  stopAmbientMusic();
  if (!active || muted || volumePct <= 1) return;
  const notes = AMBIENT_CHORDS[gameId] ?? AMBIENT_CHORDS['turbo-kart'];
  ambientTimer = window.setInterval(() => {
    const f = notes[ambientStep % notes.length];
    ambientStep += 1;
    // Soft ambient pad note bypasses SFX toggle so music toggle works independently
    playRetroTone(false, f, 0.38, 'sine', f * 1.005, 0.014, true);
  }, 620);
}
