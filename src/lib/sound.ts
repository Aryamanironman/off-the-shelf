// Synthesised Web Audio sound kit. No audio files.
// Palette: woodblock shelf tok, paper slide, marimba pluck, two-note chimes.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let comp: DynamicsCompressorNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = false;
let unlocked = false;
let unlockCuePlayed = false;
let lockTimer = 0;
let lastStep = 0;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const AC: typeof AudioContext | undefined =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC({ latencyHint: 'interactive' });
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.003;
      comp.release.value = 0.15;
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    return ctx;
  } catch {
    return null;
  }
}

// Sounds are ignored until a real user gesture has actually started the context.
// This keeps iOS Safari and Chrome from queueing sounds into a suspended context.
function getCtx(): AudioContext | null {
  if (!unlocked) return null;
  return ensureCtx();
}

function discardCtx(c: AudioContext) {
  try {
    if (c.state !== 'closed') void c.close().catch(() => undefined);
  } catch {
    /* already closed */
  }
  if (ctx === c) {
    ctx = null;
    master = null;
    comp = null;
    noiseBuffer = null;
  }
  unlocked = false;
}

function playUnlockCue(c: AudioContext) {
  if (muted || !master) return;
  const t0 = c.currentTime;
  const notes: Array<[number, number, number]> = [
    [660, 0, 0.115],
    [990, 0.055, 0.15],
  ];
  for (const [f, start, dur] of notes) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t0 + start);
    g.gain.setValueAtTime(0.0001, t0 + start);
    g.gain.linearRampToValueAtTime(0.026, t0 + start + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
    osc.connect(g).connect(master);
    osc.start(t0 + start);
    osc.stop(t0 + start + dur + 0.02);
  }
}

/** Try to start audio on load where the browser's autoplay rules allow it. */
export function primeSound() {
  if (ctx || unlocked) return;
  try {
    const c = ensureCtx();
    if (!c) return;
    if (c.state === 'running') {
      unlocked = true;
      return;
    }
    const timer = window.setTimeout(() => {
      if (ctx === c && c.state !== 'running') discardCtx(c);
    }, 450);
    void c.resume()
      .then(() => {
        if (ctx !== c) return;
        if (c.state === 'running') {
          window.clearTimeout(timer);
          unlocked = true;
        }
      })
      .catch(() => {
        window.clearTimeout(timer);
        if (ctx === c && c.state !== 'running') discardCtx(c);
      });
  } catch {
    /* audio unavailable */
  }
}

/** Call from a pointer / touch / key / click gesture so audio starts on first use. */
export function unlockSound() {
  try {
    const c = ensureCtx();
    if (!c) return;
    const markRunning = () => {
      if (ctx !== c || c.state !== 'running') return;
      window.clearTimeout(lockTimer);
      unlocked = true;
      if (!unlockCuePlayed && !muted) {
        unlockCuePlayed = true;
        playUnlockCue(c);
      }
    };
    if (c.state === 'running') {
      markRunning();
      return;
    }
    // Play a one-sample silent buffer inside the gesture (iOS Web Audio unlock).
    try {
      const buf = c.createBuffer(1, 1, c.sampleRate || 44100);
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(c.destination);
      src.start(0);
    } catch {
      /* silent unlock buffer unavailable */
    }
    const activation = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
    if (activation && !activation.isActive) {
      // Wheel/scroll before any activation: try resume, but never let sounds queue in a suspended context.
      window.clearTimeout(lockTimer);
      lockTimer = window.setTimeout(() => {
        if (ctx === c && c.state !== 'running') discardCtx(c);
      }, 320);
      void c.resume().then(markRunning).catch(() => undefined);
      return;
    }
    // Trusted gesture: allow same-gesture sounds, and fall back to a clean context if resume stalls.
    unlocked = true;
    window.clearTimeout(lockTimer);
    lockTimer = window.setTimeout(() => {
      if (ctx === c && c.state !== 'running') discardCtx(c);
    }, 320);
    void c.resume().then(markRunning).catch(() => undefined);
  } catch {
    /* audio unavailable */
  }
}

function getNoise(c: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === c.sampleRate) return noiseBuffer;
  const len = Math.floor(c.sampleRate * 0.6);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buf;
  return buf;
}

export function setMuted(value: boolean) {
  muted = value;
  if (master && ctx) master.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.015);
}

type ToneOpts = {
  freq: number;
  freqEnd?: number;
  type?: OscillatorType;
  start?: number;
  dur: number;
  gain: number;
  attack?: number;
  pan?: number;
};

function tone(c: AudioContext, o: ToneOpts) {
  if (!master) return;
  const t0 = c.currentTime + (o.start ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  const pan = c.createStereoPanner ? c.createStereoPanner() : null;
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, t0);
  if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.freqEnd), t0 + o.dur);
  const attack = o.attack ?? 0.006;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(o.gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  if (pan) pan.pan.setValueAtTime(o.pan ?? 0, t0);
  osc.connect(g);
  if (pan) g.connect(pan).connect(master);
  else g.connect(master);
  osc.start(t0);
  osc.stop(t0 + o.dur + 0.03);
}

function noiseWhoosh(c: AudioContext, opts: { from: number; to: number; dur: number; gain: number; q?: number; start?: number }) {
  if (!master) return;
  const t0 = c.currentTime + (opts.start ?? 0);
  const src = c.createBufferSource();
  src.buffer = getNoise(c);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = opts.q ?? 0.8;
  filter.frequency.setValueAtTime(opts.from, t0);
  filter.frequency.exponentialRampToValueAtTime(opts.to, t0 + opts.dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(opts.gain, t0 + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + opts.dur + 0.04);
}

/** Wooden shelf tok when the shelf lands on a build. pitch alternates slightly. */
export function playStep(pitch = 1) {
  if (muted) return;
  const c = getCtx();
  if (!c || !master) return;
  const now = c.currentTime;
  if (now - lastStep < 0.045) return;
  lastStep = now;

  // Body: short pitched wooden knock (louder, fuller shelf tok).
  tone(c, { freq: 320 * pitch, freqEnd: 140 * pitch, type: 'sine', dur: 0.12, gain: 0.24, attack: 0.002 });
  tone(c, { freq: 680 * pitch, freqEnd: 340 * pitch, type: 'triangle', dur: 0.05, gain: 0.085, attack: 0.0015 });
  tone(c, { freq: 110 * pitch, freqEnd: 70 * pitch, type: 'sine', dur: 0.09, gain: 0.1, attack: 0.003 });

  // Attack: filtered noise click so it reads as cardboard, not beep.
  const src = c.createBufferSource();
  src.buffer = getNoise(c);
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 1500;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.11, now + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
  src.connect(hp).connect(g).connect(master);
  src.start(now);
  src.stop(now + 0.05);
}

/** Opening a dossier: paper slide + soft rising two-note chime. */
export function playOpenSheet() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  noiseWhoosh(c, { from: 480, to: 2300, dur: 0.38, gain: 0.055, q: 0.7 });
  tone(c, { freq: 587.33, type: 'sine', start: 0.05, dur: 0.5, gain: 0.04, pan: -0.2 }); // D5
  tone(c, { freq: 880, type: 'sine', start: 0.16, dur: 0.62, gain: 0.036, pan: 0.2 }); // A5
  tone(c, { freq: 1174.66, type: 'triangle', start: 0.2, dur: 0.4, gain: 0.012, pan: 0.1 }); // D6 sparkle
}

/** Closing a dossier: reverse paper slide + falling chime. */
export function playCloseSheet() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  noiseWhoosh(c, { from: 1900, to: 420, dur: 0.3, gain: 0.042, q: 0.7 });
  tone(c, { freq: 880, type: 'sine', start: 0.02, dur: 0.32, gain: 0.03, pan: 0.15 });
  tone(c, { freq: 587.33, type: 'sine', start: 0.12, dur: 0.42, gain: 0.028, pan: -0.15 });
}

/** Marimba-style UI pluck for tabs and small buttons. */
export function playClick(pitch = 1) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const f = 520 * pitch;
  tone(c, { freq: f, type: 'sine', dur: 0.16, gain: 0.05, attack: 0.004 });
  tone(c, { freq: f * 2.01, type: 'sine', dur: 0.09, gain: 0.016, attack: 0.003 });
  tone(c, { freq: f * 3.99, type: 'sine', dur: 0.045, gain: 0.006, attack: 0.002 });
}

/** Theme toggle: rising pair for dark, falling for light. */
export function playThemeSwitch(toDark: boolean) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const a = toDark ? 440 : 659.25;
  const b = toDark ? 659.25 : 440;
  tone(c, { freq: a, type: 'triangle', dur: 0.18, gain: 0.04, attack: 0.006 });
  tone(c, { freq: b, type: 'triangle', start: 0.085, dur: 0.26, gain: 0.04, attack: 0.006 });
  noiseWhoosh(c, { from: toDark ? 900 : 2200, to: toDark ? 2200 : 900, dur: 0.22, gain: 0.018, q: 1.2 });
}

/** Random / shuffle jump: three quick rising plucks. */
export function playShuffle() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const notes = [392, 523.25, 659.25, 880];
  notes.forEach((f, i) => {
    tone(c, { freq: f, type: 'sine', start: i * 0.045, dur: 0.2, gain: 0.035, attack: 0.004, pan: (i - 1.5) * 0.18 });
  });
}

/** Copy link confirmation: single bright bell. */
export function playCopy() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  tone(c, { freq: 1046.5, type: 'sine', dur: 0.45, gain: 0.035, pan: -0.1 });
  tone(c, { freq: 1568, type: 'sine', start: 0.06, dur: 0.4, gain: 0.022, pan: 0.15 });
}

/** Soft page-turn swish for the scroll-driven book. */
export function playPageTurn(pitch = 1) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  noiseWhoosh(c, { from: 700 * pitch, to: 1900 * pitch, dur: 0.34, gain: 0.075, q: 0.75 });
  noiseWhoosh(c, { from: 1500 * pitch, to: 900 * pitch, dur: 0.22, gain: 0.04, q: 1.1, start: 0.06 });
  tone(c, { freq: 190 * pitch, freqEnd: 120 * pitch, type: 'sine', dur: 0.09, gain: 0.05, attack: 0.004 });
}

/** Quiet paper rustle while scrolling through the book. */
export function playPageRustle(intensity = 0.6) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const g = Math.max(0.2, Math.min(1, intensity));
  noiseWhoosh(c, { from: 1900 + Math.random() * 500, to: 2600 + Math.random() * 600, dur: 0.12, gain: 0.028 * g, q: 1.4 });
}

/** Low thump + warm couplet when the back cover lands facing the reader. */
export function playBookLand() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  tone(c, { freq: 130, freqEnd: 62, type: 'sine', dur: 0.24, gain: 0.16, attack: 0.006 });
  tone(c, { freq: 440, type: 'sine', start: 0.04, dur: 0.55, gain: 0.038, pan: -0.15 });
  tone(c, { freq: 659.25, type: 'sine', start: 0.14, dur: 0.6, gain: 0.032, pan: 0.15 });
}

/** Closing the cover back onto the shelf: reverse swish and a soft knock. */
export function playBookClose() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  noiseWhoosh(c, { from: 1800, to: 520, dur: 0.3, gain: 0.06, q: 0.8 });
  tone(c, { freq: 150, freqEnd: 70, type: 'sine', dur: 0.16, gain: 0.1, attack: 0.005 });
}

/** Big reveal when the shelf rises from behind the book. */
export function playShelfReveal() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  noiseWhoosh(c, { from: 320, to: 2800, dur: 0.55, gain: 0.07, q: 0.65 });
  // A major chord, soft and wide.
  tone(c, { freq: 440, type: 'sine', start: 0.05, dur: 0.7, gain: 0.045, pan: -0.25 });
  tone(c, { freq: 554.37, type: 'sine', start: 0.11, dur: 0.7, gain: 0.04, pan: 0 });
  tone(c, { freq: 659.25, type: 'sine', start: 0.17, dur: 0.8, gain: 0.042, pan: 0.25 });
  tone(c, { freq: 880, type: 'triangle', start: 0.24, dur: 0.55, gain: 0.016, pan: 0.1 });
}

/** Sparkling resolve when the loader finishes. */
export function playLoaderChime() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const notes = [587.33, 739.99, 880, 1174.66];
  notes.forEach((f, i) => {
    tone(c, { freq: f, type: 'sine', start: i * 0.085, dur: 0.55, gain: 0.038, pan: (i - 1.5) * 0.16 });
  });
}

/** Tiny tactile tick for hovering a spine. */
let lastHover = 0;
export function playHover() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;
  if (now - lastHover < 0.06) return;
  lastHover = now;
  tone(c, { freq: 1480, freqEnd: 1100, type: 'sine', dur: 0.045, gain: 0.018, attack: 0.002 });
}
