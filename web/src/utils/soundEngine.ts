// 100% OFFLINE Procedural Web Audio API Sound & Ambient Focus Engine
// Zero external audio assets or network requests.

export type AmbientMode = 'off' | 'rain' | 'brown' | 'alpha';

interface ActiveAmbient {
  mode: Exclude<AmbientMode, 'off'>;
  masterGain: GainNode;
  sources: Array<AudioScheduledSourceNode>;
  nodes: Array<AudioNode>;
}

let sharedCtx: AudioContext | null = null;
let activeAmbient: ActiveAmbient | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    if (!sharedCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {
        // Autoplay restriction before user gesture — safe to ignore
      });
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  type: OscillatorType,
  peakGain: number,
  endFreq?: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
  }

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.014, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      // Ignore already-disconnected nodes
    }
  };
}

/**
 * Pleasant ascending major chime (C5 -> E5 -> G5)
 */
export function playCorrect(enabled = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    playTone(ctx, 523.25, now, 0.16, 'sine', 0.14); // C5
    playTone(ctx, 659.25, now + 0.07, 0.18, 'sine', 0.14); // E5
    playTone(ctx, 783.99, now + 0.14, 0.28, 'triangle', 0.13); // G5
    playTone(ctx, 1046.5, now + 0.14, 0.24, 'sine', 0.06); // C6 shimmer
  } catch {
    // Safe fallback if audio unavailable
  }
}

/**
 * Soft low double-thud (non-harsh gentle error cue)
 */
export function playWrong(enabled = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    playTone(ctx, 195, now, 0.12, 'triangle', 0.14, 145);
    playTone(ctx, 155, now + 0.12, 0.18, 'sine', 0.15, 112);
  } catch {
    // Safe fallback
  }
}

/**
 * Crisp subtle paper / card flip tick
 */
export function playFlip(enabled = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Short filtered noise burst for soft paper rustle
    const sampleCount = Math.floor(ctx.sampleRate * 0.055);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.055);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + 0.06);
    noise.onended = () => {
      try {
        noise.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // Ignore
      }
    };

    // Tiny subtle tactile tick
    playTone(ctx, 1050, now, 0.032, 'sine', 0.045, 580);
  } catch {
    // Safe fallback
  }
}

/**
 * Joyful 4-note fanfare arpeggio (C5 -> E5 -> G5 -> C6)
 */
export function playLevelUp(enabled = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes: Array<{ freq: number; offset: number; dur: number; gain: number }> = [
      { freq: 523.25, offset: 0.0, dur: 0.16, gain: 0.13 }, // C5
      { freq: 659.25, offset: 0.09, dur: 0.16, gain: 0.13 }, // E5
      { freq: 783.99, offset: 0.18, dur: 0.18, gain: 0.14 }, // G5
      { freq: 1046.5, offset: 0.27, dur: 0.44, gain: 0.16 }, // C6
    ];

    for (const n of notes) {
      playTone(ctx, n.freq, now + n.offset, n.dur, 'triangle', n.gain);
      playTone(ctx, n.freq * 2, now + n.offset, n.dur * 0.85, 'sine', n.gain * 0.32);
    }
    // Warm supporting fifth on final beat
    playTone(ctx, 783.99, now + 0.27, 0.4, 'sine', 0.08);
  } catch {
    // Safe fallback
  }
}

/**
 * Tiny subtle UI click
 */
export function playClick(enabled = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    playTone(ctx, 880, now, 0.024, 'sine', 0.055, 440);
  } catch {
    // Safe fallback
  }
}

function fadeOutAndDispose(ambient: ActiveAmbient, ctx: AudioContext): void {
  try {
    const now = ctx.currentTime;
    const gainParam = ambient.masterGain.gain;
    gainParam.cancelScheduledValues(now);
    gainParam.setValueAtTime(Math.max(0.0001, gainParam.value), now);
    gainParam.linearRampToValueAtTime(0, now + 0.22);
  } catch {
    // Fallback to immediate stop
  }

  window.setTimeout(() => {
    for (const src of ambient.sources) {
      try {
        src.stop();
      } catch {
        // Already stopped
      }
      try {
        src.disconnect();
      } catch {
        // Ignore
      }
    }
    for (const node of ambient.nodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    }
  }, 260);
}

/**
 * Seamless crossfaded stereo noise buffer builder
 */
function createLoopingNoiseBuffer(
  ctx: AudioContext,
  durationSec: number,
  kind: 'pink' | 'brown'
): AudioBuffer {
  const length = Math.max(ctx.sampleRate, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  const fadeSamples = Math.min(2048, Math.floor(length * 0.08));

  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);

    if (kind === 'brown') {
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        out[i] = last * 3.2;
      }
    } else {
      // Paul Kellet pink-noise approximation for natural soft rain texture
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0751;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
        b6 = white * 0.115926;
      }
    }

    // Equal-power crossfade tail into head for click-free looping
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      out[i] = out[i] * t + out[tailIdx] * (1 - t);
    }
  }

  return buffer;
}

function getScaledVolume(mode: Exclude<AmbientMode, 'off'>, volume: number): number {
  const v = clamp(volume, 0, 1);
  if (mode === 'rain') return v * 0.65;
  if (mode === 'brown') return v * 0.55;
  return v * 0.24; // alpha drone stays gentle and non-fatiguing
}

/**
 * Generates continuous smooth offline ambient focus audio:
 * - 'off': cleanly fades out and stops active nodes
 * - 'rain': bandpassed filtered pink noise with subtle natural modulation
 * - 'brown': warm lowpassed Brownian noise
 * - 'alpha': gentle 200Hz / 210Hz (10Hz alpha beat) stereo focus drone
 */
export function setAmbientSound(mode: AmbientMode, volume = 0.25): void {
  try {
    const safeVol = clamp(volume, 0, 1);

    if (mode === 'off' || safeVol <= 0.001) {
      if (activeAmbient && sharedCtx) {
        const prev = activeAmbient;
        activeAmbient = null;
        fadeOutAndDispose(prev, sharedCtx);
      }
      return;
    }

    const ctx = getAudioContext();
    if (!ctx) return;

    // If same mode is already playing, smoothly update volume without restarting
    if (activeAmbient && activeAmbient.mode === mode) {
      const now = ctx.currentTime;
      const target = getScaledVolume(mode, safeVol);
      activeAmbient.masterGain.gain.cancelScheduledValues(now);
      activeAmbient.masterGain.gain.setTargetAtTime(target, now, 0.08);
      return;
    }

    // Fade out any previously active ambient sound cleanly
    if (activeAmbient) {
      const prev = activeAmbient;
      activeAmbient = null;
      fadeOutAndDispose(prev, ctx);
    }

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    const targetGain = getScaledVolume(mode, safeVol);
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.35);
    masterGain.connect(ctx.destination);

    const sources: Array<AudioScheduledSourceNode> = [];
    const nodes: Array<AudioNode> = [masterGain];

    if (mode === 'rain') {
      const buffer = createLoopingNoiseBuffer(ctx, 4, 'pink');
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1150, now);
      bandpass.Q.setValueAtTime(0.55, now);

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(3200, now);

      // Gentle slow LFO for natural rain swell
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const modGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.14, now);
      lfoGain.gain.setValueAtTime(0.09, now);
      modGain.gain.setValueAtTime(0.92, now);

      lfo.connect(lfoGain);
      lfoGain.connect(modGain.gain);

      src.connect(bandpass);
      bandpass.connect(lowpass);
      lowpass.connect(modGain);
      modGain.connect(masterGain);

      src.start(now);
      lfo.start(now);

      sources.push(src, lfo);
      nodes.push(bandpass, lowpass, lfoGain, modGain);
    } else if (mode === 'brown') {
      const buffer = createLoopingNoiseBuffer(ctx, 4, 'brown');
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(360, now);
      lowpass.Q.setValueAtTime(0.7, now);

      src.connect(lowpass);
      lowpass.connect(masterGain);
      src.start(now);

      sources.push(src);
      nodes.push(lowpass);
    } else if (mode === 'alpha') {
      // Gentle 200Hz (L) & 210Hz (R) -> 10Hz alpha focus drone + soft 100Hz warm pad
      const oscLeft = ctx.createOscillator();
      const oscRight = ctx.createOscillator();
      const oscWarm = ctx.createOscillator();

      oscLeft.type = 'sine';
      oscLeft.frequency.setValueAtTime(200, now);

      oscRight.type = 'sine';
      oscRight.frequency.setValueAtTime(210, now);

      oscWarm.type = 'sine';
      oscWarm.frequency.setValueAtTime(100, now);

      const leftGain = ctx.createGain();
      const rightGain = ctx.createGain();
      const warmGain = ctx.createGain();
      leftGain.gain.setValueAtTime(0.45, now);
      rightGain.gain.setValueAtTime(0.45, now);
      warmGain.gain.setValueAtTime(0.22, now);

      const smoothFilter = ctx.createBiquadFilter();
      smoothFilter.type = 'lowpass';
      smoothFilter.frequency.setValueAtTime(520, now);

      if (typeof ctx.createStereoPanner === 'function') {
        const panL = ctx.createStereoPanner();
        const panR = ctx.createStereoPanner();
        panL.pan.setValueAtTime(-0.75, now);
        panR.pan.setValueAtTime(0.75, now);

        oscLeft.connect(leftGain);
        leftGain.connect(panL);
        panL.connect(smoothFilter);

        oscRight.connect(rightGain);
        rightGain.connect(panR);
        panR.connect(smoothFilter);

        nodes.push(panL, panR);
      } else {
        oscLeft.connect(leftGain);
        leftGain.connect(smoothFilter);

        oscRight.connect(rightGain);
        rightGain.connect(smoothFilter);
      }

      oscWarm.connect(warmGain);
      warmGain.connect(smoothFilter);
      smoothFilter.connect(masterGain);

      oscLeft.start(now);
      oscRight.start(now);
      oscWarm.start(now);

      sources.push(oscLeft, oscRight, oscWarm);
      nodes.push(leftGain, rightGain, warmGain, smoothFilter);
    }

    activeAmbient = {
      mode,
      masterGain,
      sources,
      nodes,
    };
  } catch {
    // Safe fallback if Web Audio API is unavailable
  }
}
