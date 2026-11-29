/**
 * Web Audio API synthesizer for raffle sound effects.
 * Requires no external audio files - 100% reliable and instantaneous.
 */

import { WinnerSoundEffect } from '../types';
import { hasOptionalPreferencesConsent } from './privacyConsent';

export interface WinnerSoundOption {
  id: WinnerSoundEffect;
  label: string;
  description: string;
}

export const WINNER_SOUND_OPTIONS: WinnerSoundOption[] = [
  {
    id: 'classic',
    label: 'Clássico',
    description: 'Acorde triunfante e sinos tradicionais',
  },
  {
    id: 'futuristic',
    label: 'Futurista',
    description: 'Sintetizador espacial e arpejos sci-fi',
  },
  {
    id: 'animated',
    label: 'Animado',
    description: 'Melodia alegre, vibrante e festiva',
  },
  {
    id: 'fanfare',
    label: 'Fanfarra',
    description: 'Acorde triunfante clássico de premiação',
  },
  {
    id: 'applause',
    label: 'Aplausos',
    description: 'Salva de palmas animada de plateia',
  },
  {
    id: 'bell',
    label: 'Campainha',
    description: 'Toque duplo brilhante de sino de vitória',
  },
  {
    id: 'jackpot',
    label: 'Jackpot',
    description: 'Cascata rápida de moedas e vitórias',
  },
  {
    id: 'victory_synth',
    label: 'Vitória Arcade',
    description: 'Melodia ascendente energética de conquista',
  },
];

let audioCtx: AudioContext | null = null;
let soundEnabled = true;
let activeWinnerSound: WinnerSoundEffect = 'fanfare';

const WINNER_SOUND_STORAGE_KEY = 'sorteio_winner_sound';

function isValidWinnerSound(val: unknown): val is WinnerSoundEffect {
  return (
    val === 'fanfare' ||
    val === 'applause' ||
    val === 'bell' ||
    val === 'jackpot' ||
    val === 'victory_synth' ||
    val === 'classic' ||
    val === 'futuristic' ||
    val === 'animated'
  );
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundEnabled(enabled: boolean) {
  soundEnabled = enabled;
  if (!hasOptionalPreferencesConsent()) return;
  try {
    localStorage.setItem('sorteio_sound_enabled', enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  if (!hasOptionalPreferencesConsent()) return soundEnabled;
  const stored = localStorage.getItem('sorteio_sound_enabled');
  if (stored !== null) {
    soundEnabled = stored === 'true';
  }
  return soundEnabled;
}

export function setWinnerSound(effect: WinnerSoundEffect) {
  if (!isValidWinnerSound(effect)) return;
  activeWinnerSound = effect;
  if (!hasOptionalPreferencesConsent()) return;
  try {
    localStorage.setItem(WINNER_SOUND_STORAGE_KEY, effect);
  } catch {
    // Ignore storage errors
  }
}

export function getWinnerSound(): WinnerSoundEffect {
  if (typeof window === 'undefined') return activeWinnerSound;
  if (!hasOptionalPreferencesConsent()) return activeWinnerSound;
  try {
    const stored = localStorage.getItem(WINNER_SOUND_STORAGE_KEY);
    if (isValidWinnerSound(stored)) {
      activeWinnerSound = stored;
    }
  } catch {
    // Ignore storage errors
  }
  return activeWinnerSound;
}

/**
 * Click / tick sound when cycling numbers rapidly during raffle roll
 */
export function playTick(pitchMultiplier = 1) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(450 * pitchMultiplier, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.04);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.04);
  } catch {
    // Ignore audio context glitch
  }
}

/**
 * Wheel needle click when crossing a slice boundary
 */
export function playWheelTick(volume = 0.1) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.025);

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.025);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.025);
  } catch {
    // Ignore
  }
}

/**
 * Dramatic heartbeat / tension thump for Battle Royale elimination rounds
 */
export function playHeartbeat() {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    // Ignore
  }
}

/**
 * Elimination sound when a contestant drops out
 */
export function playEliminationDrop() {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.25);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.25);
  } catch {
    // Ignore
  }
}

/**
 * Pleasant metallic coin chime when adding coins or saving
 */
export function playCoinChime() {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(987.77, now); // B5
    osc1.frequency.setValueAtTime(1318.51, now + 0.08); // E6

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1975.53, now); // B6
    osc2.frequency.setValueAtTime(2637.02, now + 0.08); // E7

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.35);
    osc2.stop(now + 0.35);
  } catch {
    // Ignore
  }
}

function synthFanfare(ctx: AudioContext) {
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.1);

    gain.gain.setValueAtTime(0, now);
    gain.gain.setValueAtTime(0.18, now + idx * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.9);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + idx * 0.1);
    osc.stop(now + idx * 0.1 + 0.9);
  });

  const bass = ctx.createOscillator();
  const bassGain = ctx.createGain();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(261.63, now + 0.3); // C4
  bassGain.gain.setValueAtTime(0.2, now + 0.3);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

  bass.connect(bassGain);
  bassGain.connect(ctx.destination);
  bass.start(now + 0.3);
  bass.stop(now + 1.6);
}

function synthApplause(ctx: AudioContext) {
  const now = ctx.currentTime;
  const totalDuration = 1.9;
  const clapCount = 46;

  // Shared white-noise buffer for organic hand claps
  const bufferLength = Math.floor(ctx.sampleRate * 0.08);
  const noiseBuffer = ctx.createBuffer(1, bufferLength, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferLength; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferLength * 0.35));
  }

  for (let i = 0; i < clapCount; i++) {
    const t = now + (i / clapCount) * (totalDuration - 0.35) + Math.random() * 0.12;
    const progress = (t - now) / totalDuration;
    const envelope = Math.sin(Math.min(1, progress) * Math.PI); // Swell in, fade out

    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1050 + Math.random() * 1450, t);
    filter.Q.setValueAtTime(1.4 + Math.random() * 1.8, t);

    const gain = ctx.createGain();
    const peak = (0.04 + Math.random() * 0.08) * (0.35 + envelope * 0.85);
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    source.start(t);
    source.stop(t + 0.08);
  }
}

function synthBell(ctx: AudioContext) {
  const now = ctx.currentTime;
  const strikes = [0, 0.28];
  const partials = [
    { freq: 1174.66, amp: 0.2, decay: 1.1 },  // D6 fundamental
    { freq: 2349.32, amp: 0.12, decay: 0.9 }, // D7 octave
    { freq: 3520.0, amp: 0.07, decay: 0.65 }, // A7 overtone
    { freq: 4698.64, amp: 0.04, decay: 0.45 }, // D8 shimmer
  ];

  strikes.forEach((offset, sIdx) => {
    const t = now + offset;
    const pitchShift = sIdx === 1 ? 1.12246 : 1; // Second chime slightly higher (E6)

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq * pitchShift, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(p.amp, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, t + p.decay);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + p.decay + 0.02);
    });
  });
}

function synthJackpot(ctx: AudioContext) {
  const now = ctx.currentTime;
  const freqs = [659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98, 1975.53, 2093.0];

  freqs.forEach((freq, idx) => {
    const t = now + idx * 0.075;
    const osc = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(freq * 2, t);

    const isLast = idx === freqs.length - 1;
    const dur = isLast ? 0.85 : 0.24;

    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(gain);
    shimmer.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    shimmer.start(t);
    osc.stop(t + dur + 0.02);
    shimmer.stop(t + dur + 0.02);
  });
}

function synthVictoryArcade(ctx: AudioContext) {
  const now = ctx.currentTime;
  const sequence: { freq: number; start: number; dur: number }[] = [
    { freq: 392.0, start: 0.0, dur: 0.12 },   // G4
    { freq: 523.25, start: 0.12, dur: 0.12 }, // C5
    { freq: 659.25, start: 0.24, dur: 0.12 }, // E5
    { freq: 783.99, start: 0.36, dur: 0.28 }, // G5
    { freq: 659.25, start: 0.64, dur: 0.14 }, // E5
    { freq: 1046.5, start: 0.78, dur: 0.75 }, // C6 finale
  ];

  sequence.forEach((note) => {
    const t = now + note.start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(note.freq, t);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, t);

    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + note.dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + note.dur + 0.02);
  });
}

function synthClassic(ctx: AudioContext) {
  const now = ctx.currentTime;
  const notes = [
    { freq: 261.63, start: 0.0, dur: 0.24 },  // C4
    { freq: 329.63, start: 0.16, dur: 0.24 }, // E4
    { freq: 392.0, start: 0.32, dur: 0.26 },  // G4
    { freq: 523.25, start: 0.48, dur: 0.85 }, // C5
  ];
  notes.forEach((n, idx) => {
    const t = now + n.start;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(n.freq, t);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(n.freq * 2, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(idx === notes.length - 1 ? 2600 : 1800, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

    osc.connect(filter);
    overtone.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    overtone.start(t);
    osc.stop(t + n.dur + 0.03);
    overtone.stop(t + n.dur + 0.03);
  });
}

function synthFuturistic(ctx: AudioContext) {
  const now = ctx.currentTime;
  // Sci-fi crystalline sweep
  const sweep = ctx.createOscillator();
  const sweepGain = ctx.createGain();
  sweep.type = 'sine';
  sweep.frequency.setValueAtTime(220, now);
  sweep.frequency.exponentialRampToValueAtTime(1320, now + 0.35);
  sweep.frequency.exponentialRampToValueAtTime(880, now + 0.72);
  sweepGain.gain.setValueAtTime(0.001, now);
  sweepGain.gain.linearRampToValueAtTime(0.14, now + 0.06);
  sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
  sweep.connect(sweepGain);
  sweepGain.connect(ctx.destination);
  sweep.start(now);
  sweep.stop(now + 0.8);

  // Shimmering digital chord resolve
  [587.33, 880.0, 1174.66].forEach((freq, idx) => {
    const t = now + 0.28 + idx * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.6);
  });
}

function synthAnimated(ctx: AudioContext) {
  const now = ctx.currentTime;
  const sequence = [
    { freq: 523.25, start: 0.0, dur: 0.14 },  // C5
    { freq: 659.25, start: 0.09, dur: 0.14 }, // E5
    { freq: 783.99, start: 0.18, dur: 0.14 }, // G5
    { freq: 659.25, start: 0.27, dur: 0.12 }, // E5
    { freq: 1046.5, start: 0.37, dur: 0.55 }, // C6
    { freq: 1318.5, start: 0.45, dur: 0.55 }, // E6 sparkle
  ];
  sequence.forEach((n) => {
    const t = now + n.start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(n.freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + n.dur + 0.02);
  });
}

/**
 * Plays the selected winner conclusion sound effect.
 * Pass ignoreMute = true when explicitly previewing a sound in Settings.
 */
export function playWinnerSound(effect?: WinnerSoundEffect, ignoreMute = false) {
  if (!soundEnabled && !ignoreMute) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const chosen = effect && isValidWinnerSound(effect) ? effect : getWinnerSound();

  try {
    switch (chosen) {
      case 'classic':
        synthClassic(ctx);
        break;
      case 'futuristic':
        synthFuturistic(ctx);
        break;
      case 'animated':
        synthAnimated(ctx);
        break;
      case 'applause':
        synthApplause(ctx);
        break;
      case 'bell':
        synthBell(ctx);
        break;
      case 'jackpot':
        synthJackpot(ctx);
        break;
      case 'victory_synth':
        synthVictoryArcade(ctx);
        break;
      case 'fanfare':
      default:
        synthFanfare(ctx);
        break;
    }
  } catch {
    // Ignore audio synthesis glitches
  }
}

/**
 * Backward-compatible winner celebration sound entry point used across draw modes
 */
export function playWinnerFanfare(effect?: WinnerSoundEffect) {
  playWinnerSound(effect, false);
}

