let sharedAudioCtx: AudioContext | null = null;

export function playRetroTone(
  muted: boolean,
  freq: number,
  duration = 0.11,
  type: OscillatorType = 'square',
  endFreq?: number,
  volume = 0.055
): void {
  if (muted) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }

    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

export function playNoiseBurst(muted: boolean, duration = 0.14, volume = 0.05): void {
  if (muted) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }

    const bufferSize = Math.max(1, Math.floor(sharedAudioCtx.sampleRate * duration));
    const buffer = sharedAudioCtx.createBuffer(1, bufferSize, sharedAudioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = sharedAudioCtx.createBufferSource();
    noise.buffer = buffer;
    const gain = sharedAudioCtx.createGain();
    const now = sharedAudioCtx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(gain);
    gain.connect(sharedAudioCtx.destination);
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
  if (muted) return;
  playRetroTone(muted, f1, duration, type, f1 * 0.99, volume);
  playRetroTone(muted, f2, duration, type, f2 * 0.99, volume * 0.9);
}

