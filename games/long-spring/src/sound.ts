import { CUES } from "./sound-cues";

/**
 * The sounds of the ride. What is wood, hoof, ice, water, string or throat is a recording (all CC0, cut together into one
 * file by tools/sounds/build.py; see CREDITS.txt beside it); the harp, the whistle and the birds are made on the spot.
 * Until the file is here, or if it never comes, every one of them is made on the spot, so the ride is never silent.
 * Wood, gut string, breath and iron rather than beeps: the hooves under everything, a harp for what goes well
 * (in D, the key the music plays in), the bow's string, roots that creak, a heart given like a held breath. What hunts her has no
 * growl but a rattle in the throat, click on click, from the side it is on and louder as it nears; before it leaps
 * it chokes off into a breath in. Off until the player turns sound on.
 */
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let on = false;
let svol = 0.8;
let noiseBuf: AudioBuffer | null = null;
let waiting = false;

export function setSoundVolume(v: number) {
  svol = Math.max(0, Math.min(1, v));
  if (out) out.gain.value = svol * 1.25;
}

export function setSound(v: boolean) {
  on = v;
  if (v && !ctx && typeof AudioContext !== "undefined") {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = svol * 1.25;
    out.connect(ctx.destination);
    const n = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  if (v) void fetchTakes();
  if (v && !waiting && typeof window !== "undefined") {
    // a browser keeps every page silent until it is touched: the first key or click opens the sound
    waiting = true;
    const wake = () => {
      if (on && ctx?.state === "suspended") void ctx.resume();
    };
    for (const e of ["pointerdown", "keydown", "touchend"]) window.addEventListener(e, wake, { passive: true });
  }
  if (v) ctx?.resume();
  if (!v) still();
}

const D4 = 293.66;
const hz = (n: number) => D4 * Math.pow(2, n / 12);
/** D major pentatonic, two octaves */
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

const ready = () => on && !!ctx && !!out && ctx.state !== "closed";
const now = () => ctx!.currentTime + 0.005;
function pan(p: number) {
  const s = ctx!.createStereoPanner();
  s.pan.value = Math.max(-1, Math.min(1, p));
  s.connect(out!);
  return s;
}
function env(g: GainNode, t: number, a: number, peak: number, d: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function noise(t: number, dur: number, f: number, q: number, peak: number, dest: AudioNode, f2 = 0) {
  const s = ctx!.createBufferSource();
  s.buffer = noiseBuf;
  const bp = ctx!.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(f, t);
  if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
  bp.Q.value = q;
  const g = ctx!.createGain();
  env(g, t, Math.min(0.01, dur / 4), peak, dur);
  s.connect(bp).connect(g).connect(dest);
  s.start(t, Math.random());
  s.stop(t + dur + 0.05);
}
function osc(t: number, type: OscillatorType, f: number, dur: number, peak: number, dest: AudioNode, f2 = 0, a = 0.005) {
  const o = ctx!.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx!.createGain();
  env(g, t, a, peak, dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + a + dur + 0.05);
  return o;
}
/** a plucked gut string: a few partials, the high ones dying first */
function pluck(t: number, f: number, v = 0.1, p = 0) {
  const d = pan(p);
  for (const [m, a, dur] of [[1, 1, 1.4], [2, 0.45, 0.7], [3, 0.22, 0.4], [4, 0.12, 0.22]]) osc(t, "sine", f * m, dur, v * a, d);
  osc(t, "triangle", f, 0.05, v * 0.4, d);
}
function chord(t: number, degs: number[], gap: number, v: number) {
  degs.forEach((k, i) => pluck(t + i * gap, hz(PENTA[k]), v, -0.3 + (i / Math.max(1, degs.length - 1)) * 0.6));
}
function birds(t: number, n: number) {
  for (let k = 0; k < n; k++) {
    const tt = t + k * 0.11 + Math.random() * 0.05;
    const f = 3000 + Math.random() * 1500;
    osc(tt, "sine", f, 0.07, 0.022, pan(0.5 - Math.random()), f * 1.3);
  }
}
/** the horse cries out */
function whinny(t: number, d: AudioNode) {
  const w = ctx!.createOscillator();
  w.type = "sawtooth";
  w.frequency.setValueAtTime(700, t);
  w.frequency.linearRampToValueAtTime(1150, t + 0.17);
  w.frequency.linearRampToValueAtTime(560, t + 0.62);
  const vib = ctx!.createOscillator();
  vib.frequency.value = 11;
  const vg = ctx!.createGain();
  vg.gain.value = 40;
  vib.connect(vg).connect(w.frequency);
  const bp = ctx!.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1400;
  bp.Q.value = 1.4;
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.045, t + 0.1);
  g.gain.linearRampToValueAtTime(0.0001, t + 0.67);
  w.connect(bp).connect(g).connect(d);
  vib.start(t);
  vib.stop(t + 0.72);
  w.start(t);
  w.stop(t + 0.72);
}

/* ---------------- the recordings ---------------- */
type Take = keyof typeof CUES;
const FILE = "/long-spring/sounds/ride.mp3";
let rec: AudioBuffer | null = null;
/** where the opening click lies: every browser puts its own little silence before an mp3 */
let zero = 0;
let asked = false;
let voices: AudioBuffer[] | null = null;
async function fetchTakes() {
  if (asked || !ctx) return;
  asked = true;
  try {
    const r = await fetch(FILE);
    if (!r.ok) return;
    const b = await ctx.decodeAudioData(await r.arrayBuffer());
    const d = b.getChannelData(0);
    let i = 0;
    const end = Math.min(d.length, b.sampleRate / 2);
    while (i < end && Math.abs(d[i]) < 0.3) i++;
    if (i >= end) return;
    zero = i / b.sampleRate;
    // his voice loops, so each of its three ways gets a buffer of its own
    const cuts = CUES.voice.map(([a, l]) => {
      const n = Math.floor(l * b.sampleRate);
      const c = ctx!.createBuffer(1, n, b.sampleRate);
      const from = Math.floor((a + zero) * b.sampleRate);
      c.copyToChannel(d.slice(from, from + n), 0);
      return c;
    });
    voices = cuts;
    rec = b;
    // a voice made on the spot gives way to the recorded one
    if (voice) {
      voice.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      const old = voice;
      voice = null;
      setTimeout(() => old.src.forEach((s) => s.stop()), 400);
    }
  } catch {
    // no file, no matter
  }
}
const last: Partial<Record<Take, number>> = {};
/** plays one take of a sound, never the same twice running. False when there are no recordings */
function take(name: Take, t: number, vol: number, dest: AudioNode, o: { rate?: number; vary?: number; n?: number; max?: number } = {}) {
  if (!rec || !ctx) return false;
  const all: readonly (readonly [number, number])[] = CUES[name];
  let n = o.n ?? Math.floor(Math.random() * all.length);
  if (o.n === undefined && all.length > 1 && n === last[name]) n = (n + 1) % all.length;
  last[name] = n;
  const [a, l] = all[n];
  const s = ctx.createBufferSource();
  s.buffer = rec;
  s.playbackRate.value = (o.rate ?? 1) * (1 + (Math.random() - 0.5) * (o.vary ?? 0.08));
  const g = ctx.createGain();
  g.gain.value = vol;
  const len = Math.min(l, o.max ?? l);
  if (o.max && o.max < l) {
    g.gain.setValueAtTime(vol, t + o.max * 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + o.max);
  }
  s.connect(g).connect(dest);
  s.start(t, a + zero, len);
  return s;
}
/** how loud each ground is under a hoof, and what else is heard on it */
const HOOF: Record<Ground, { take: Take; vol: number; low: number }> = {
  turf: { take: "turf", vol: 0.5, low: 0.1 },
  soft: { take: "rot", vol: 0.42, low: 0.08 },
  rot: { take: "rot", vol: 0.55, low: 0.08 },
  snow: { take: "snow", vol: 0.36, low: 0.1 },
  ice: { take: "ice", vol: 0.42, low: 0.04 },
  wood: { take: "wood", vol: 0.62, low: 0.06 },
  water: { take: "water", vol: 0.42, low: 0.1 },
};

/* ---------------- the gallop: always under the ride ---------------- */
let strideT = 0;
let strideN = 0;
/** one stride: three hooves, the last the heaviest */
function stride(t: number, gap: number, ground: Ground) {
  const d = pan(0);
  if (rec) {
    const H = HOOF[ground];
    [0, gap * 0.28, gap * 0.5].forEach((o, k) => {
      const w = (k === 2 ? 1 : 0.68) * (0.9 + Math.random() * 0.2);
      // the weight of the elk under every ground
      osc(t + o, "sine", 88, 0.09, H.low * w, d, 46);
      take(H.take, t + o, H.vol * w, d, { vary: 0.14 });
    });
    if (ground === "ice" && strideN % 2 === 0) take("scrape", t + gap * 0.5, 0.3, pan(Math.random() - 0.5), { vary: 0.2 });
    if (ground === "turf" && strideN % 3 === 1) take("grass", t + gap * 0.4, 0.28, pan(0.1), { vary: 0.2 });
    strideN++;
    return;
  }
  [0, gap * 0.28, gap * 0.5].forEach((o, k) => {
    const w = (k === 2 ? 1 : 0.7) * 0.75;
    osc(t + o, "sine", 95, 0.09, 0.2 * w, d, 48);
    if (ground === "water") {
      noise(t + o, 0.16, 1800, 0.8, 0.09 * w, d, 900);
      noise(t + o + 0.02, 0.2, 4000, 1.2, 0.035 * w, d);
    } else if (ground === "snow") {
      // it packs under the hoof, and squeaks a little
      noise(t + o, 0.11, 1500, 0.9, 0.075 * w, d, 700);
      noise(t + o + 0.03, 0.07, 3400, 2.4, 0.028 * w, d);
    } else if (ground === "ice") {
      osc(t + o, "sine", 1250 + k * 190, 0.05, 0.05 * w, d, 900);
      noise(t + o, 0.05, 4200, 1.6, 0.06 * w, d);
      if (k === 2) noise(t + o, 0.3, 2600, 3, 0.03, d, 3600);
    } else if (ground === "wood") {
      osc(t + o, "triangle", 235 + k * 32, 0.1, 0.17 * w, d, 170);
      noise(t + o, 0.04, 1500, 2, 0.08 * w, d);
    } else if (ground === "rot") {
      noise(t + o, 0.13, 320, 2.4, 0.13 * w, d, 170);
      noise(t + o + 0.02, 0.05, 2100, 5, 0.035 * w, d);
    } else if (ground === "soft") noise(t + o, 0.07, 260, 1.4, 0.07 * w, d);
    else noise(t + o, 0.06, 520, 1.1, 0.09 * w, d);
  });
  if (strideN++ % 3 === 1) noise(t + gap * 0.55, 0.26, 900, 1.5, 0.035, pan(0.1), 500);
}
export type Ground = "turf" | "water" | "soft" | "snow" | "ice" | "wood" | "rot";

/* ---------------- what hunts her: the rattle in its throat ---------------- */
/** three loops of the rattle, made once: far (slow, sparse), middle, near (fast, ragged) */
let rattles: AudioBuffer[] | null = null;
function makeRattle(near: number) {
  const sr = ctx!.sampleRate;
  const N = Math.floor(sr * 4);
  const buf = ctx!.createBuffer(1, N, sr);
  const d = buf.getChannelData(0);
  let i = 0;
  let phrase = true;
  let until = Math.floor(sr * (0.5 + Math.random() * 0.8));
  while (i < N) {
    if (i >= until) {
      phrase = !phrase;
      until = i + Math.floor(sr * (phrase ? 0.5 + Math.random() * (0.6 + near) : 0.12 + Math.random() * 0.35 * (1 - near)));
    }
    const rate = 22 + near * 30 + Math.sin((i / sr) * 3.1) * 6;
    const step = Math.floor(sr / (rate * (0.8 + Math.random() * 0.4)));
    if (phrase) {
      const amp = 0.6 + Math.random() * 0.4;
      const len = Math.floor(sr * (0.004 + Math.random() * 0.004));
      for (let k = 0; k < len && i + k < N; k++) d[i + k] += amp * (Math.random() * 2 - 1) * Math.exp(-k / (len * 0.35)) + (k < 3 ? amp * 0.8 : 0);
    }
    i += step;
  }
  // fade the ends so the loop does not click
  const f = Math.floor(sr * 0.02);
  for (let k = 0; k < f; k++) {
    d[k] *= k / f;
    d[N - 1 - k] *= k / f;
  }
  return buf;
}
type Voice = { pan: StereoPannerNode; gain: GainNode; mix: GainNode[]; src: AudioBufferSourceNode[]; /** made of the recordings */ real: boolean };
let voice: Voice | null = null;
function makeVoice(): Voice {
  if (voices) return realVoice(voices);
  rattles ??= [0, 0.5, 1].map(makeRattle);
  const sp = ctx!.createStereoPanner();
  sp.connect(out!);
  const gain = ctx!.createGain();
  gain.gain.value = 0;
  gain.connect(sp);
  // the throat: three resonances, and a little of the dry click on top
  const throat = ctx!.createGain();
  for (const [f, q, a] of [[480, 6, 1.0], [1150, 7, 0.7], [2600, 8, 0.35]]) {
    const bp = ctx!.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = f;
    bp.Q.value = q;
    const ag = ctx!.createGain();
    ag.gain.value = a;
    throat.connect(bp).connect(ag).connect(gain);
  }
  const hp = ctx!.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 1800;
  const hg = ctx!.createGain();
  hg.gain.value = 0.12;
  throat.connect(hp).connect(hg).connect(gain);
  const src: AudioBufferSourceNode[] = [];
  const mix = rattles.map((b) => {
    const s = ctx!.createBufferSource();
    src.push(s);
    s.buffer = b;
    s.loop = true;
    const g = ctx!.createGain();
    g.gain.value = 0;
    s.connect(g).connect(throat);
    s.start(ctx!.currentTime, Math.random() * 3);
    return g;
  });
  return { pan: sp, gain, mix, src, real: false };
}
/** the same out of the recordings: a slow breath far off, a rattle, and at her neck a wet gurgle */
function realVoice(bufs: AudioBuffer[]): Voice {
  const sp = ctx!.createStereoPanner();
  sp.connect(out!);
  const gain = ctx!.createGain();
  gain.gain.value = 0;
  gain.connect(sp);
  const src: AudioBufferSourceNode[] = [];
  const mix = bufs.map((b) => {
    const s = ctx!.createBufferSource();
    src.push(s);
    s.buffer = b;
    s.loop = true;
    // a little lower than any man
    s.playbackRate.value = 0.88;
    const g = ctx!.createGain();
    g.gain.value = 0;
    s.connect(g).connect(gain);
    s.start(ctx!.currentTime, Math.random() * b.duration);
    return g;
  });
  return { pan: sp, gain, mix, src, real: true };
}

/** every frame of the ride: the hooves at this speed on this ground, and the nearest hunter (or none) */
export function soundFrame(dt: number, kmh: number, ground: Ground, hunter: { pan: number; near: number } | null) {
  if (!ready()) return;
  // the gallop: faster strides the faster she rides; none when she stands
  if (kmh > 3) {
    const gap = Math.max(0.32, Math.min(0.7, 0.78 - kmh * 0.008));
    strideT -= dt;
    if (strideT <= 0) {
      stride(now(), gap, ground);
      strideT += gap;
      if (strideT < 0) strideT = gap;
    }
  } else strideT = 0;
  // the hunter's voice
  if (hunter && hunter.near > 0.02) {
    voice ??= makeVoice();
    const t = ctx!.currentTime;
    const n = Math.max(0, Math.min(1, hunter.near));
    voice.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, hunter.pan)), t, 0.08);
    voice.gain.gain.setTargetAtTime(voice.real ? 0.05 + n * n * 0.55 : 0.03 + n * 0.45, t, 0.12);
    const w = [Math.max(0, 1 - n * 2), 1 - Math.abs(n - 0.5) * 2, Math.max(0, n * 2 - 1)];
    voice.mix.forEach((g, k) => g.gain.setTargetAtTime(w[k], t, 0.15));
  } else if (voice) voice.gain.gain.setTargetAtTime(0, ctx!.currentTime, 0.2);
}
/** everything that loops falls silent (pause, death, the end) */
export function still() {
  if (!ctx) return;
  strideT = 0;
  if (voice) voice.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
}

/** one breathy note on the tin whistle, with a little vibrato (n: steps above D4, an octave up) */
function whistle(tt: number, n: number, dur: number, d: AudioNode, v = 0.06) {
  const f = hz(n + 12);
  const w = ctx!.createOscillator();
  w.type = "sine";
  w.frequency.setValueAtTime(f * 0.985, tt);
  w.frequency.exponentialRampToValueAtTime(f, tt + 0.04);
  const vib = ctx!.createOscillator();
  vib.frequency.value = 5.5;
  const vg = ctx!.createGain();
  vg.gain.setValueAtTime(0, tt);
  vg.gain.linearRampToValueAtTime(f * 0.008, tt + dur);
  vib.connect(vg).connect(w.frequency);
  vib.start(tt);
  vib.stop(tt + dur + 0.1);
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, tt);
  g.gain.linearRampToValueAtTime(v, tt + 0.03);
  g.gain.setValueAtTime(v * 0.85, tt + dur - 0.03);
  g.gain.linearRampToValueAtTime(0.0001, tt + dur + 0.06);
  w.connect(g).connect(d);
  w.start(tt);
  w.stop(tt + dur + 0.1);
  osc(tt, "sine", f * 2, dur, v * 0.12, d);
  noise(tt, Math.min(0.08, dur), f * 2, 2, v * 0.4, d);
}

/** the bow as it is being drawn: let go, it stops */
let drawn: AudioBufferSourceNode | null = null;

export const sfx = {
  /** off a trunk: the knock of it, and what falls out of the crown (1: snow) */
  kick: (snow = 0) => {
    if (!ready()) return;
    const t = now();
    if (take("knock", t, 0.75, pan(0))) {
      if (snow) take("snow", t + 0.07, 0.5, pan(0), { rate: 0.7 });
      else take("grass", t + 0.05, 0.7, pan(0), { rate: 1.2 });
      return;
    }
    const d = pan(0);
    osc(t, "triangle", 170, 0.13, 0.26, d, 92);
    noise(t, 0.05, 1300, 1.6, 0.14, d);
    noise(t + 0.06, snow ? 0.5 : 0.36, snow ? 900 : 3200, snow ? 0.8 : 1.2, snow ? 0.09 : 0.06, d, snow ? 420 : 2000);
  },
  /** something goes by, very near (p: which side) */
  swish: (p = 0) => {
    if (!ready()) return;
    const t = now();
    noise(t, 0.16, 1200, 1.8, 0.07, pan(p), 3000);
  },
  /** a dead tree gives way: it creaks, cracks, comes down */
  timber: () => {
    if (!ready()) return;
    const t = now();
    if (take("creak", t, 0.55, pan(-0.1), { n: 2, rate: 0.8 })) {
      take("crack", t + 0.22, 0.75, pan(0), { rate: 0.85 });
      take("grass", t + 0.42, 0.9, pan(0.1), { rate: 0.8 });
      return;
    }
    const d = pan(0);
    for (let k = 0; k < 6; k++) noise(t + k * 0.045 + Math.random() * 0.02, 0.03, 1800 - k * 160, 3, 0.12, d);
    osc(t, "sawtooth", 130, 0.4, 0.04, d, 62);
    noise(t + 0.3, 0.3, 2400, 0.8, 0.07, d, 900);
  },
  /** ice: the crack runs away under it */
  crack: () => {
    if (!ready()) return;
    const t = now();
    if (take("icebreak", t, 0.6, pan(0))) return;
    const d = pan(0);
    noise(t, 0.05, 3800, 2, 0.16, d);
    noise(t + 0.05, 0.04, 2700, 3, 0.1, d);
    noise(t + 0.13, 0.03, 4600, 3, 0.07, d);
    osc(t, "sine", 1700, 0.35, 0.05, d, 260);
  },
  splash: () => {
    if (!ready()) return;
    const t = now();
    if (take("splash", t, 0.75, pan(0), { rate: 0.85 })) {
      osc(t, "sine", 120, 0.25, 0.16, pan(0), 45);
      return;
    }
    const d = pan(0);
    osc(t, "sine", 120, 0.25, 0.22, d, 45);
    noise(t, 0.5, 1500, 0.7, 0.16, d, 600);
    noise(t + 0.12, 0.5, 3600, 1, 0.06, d, 1800);
  },
  /** down into a gate, and out of the other one */
  gateIn: (wrong = false) => {
    if (!ready()) return;
    const t = now();
    if (take("drag", t, 0.5, pan(0), { rate: wrong ? 0.7 : 0.9 })) {
      noise(t, 0.42, 2600, 2.2, 0.05, pan(0), 260);
      // both harps are tuned to the key the music plays in
      if (wrong) take("harpdown", t + 0.06, 0.6, pan(0), { rate: 2 ** (1 / 12), vary: 0 });
      else take("harpup", t + 0.02, 0.6, pan(0), { rate: 2 ** (3 / 12), vary: 0 });
      return;
    }
    const d = pan(0);
    noise(t, 0.42, 2600, 2.2, 0.1, d, 260);
    osc(t, "sine", 620, 0.42, 0.1, d, 90);
    [6, 5, 4, 2].forEach((k, i) => pluck(t + i * 0.07, hz(PENTA[k]), 0.05));
  },
  gateOut: () => {
    if (!ready()) return;
    const t = now();
    if (take("stone", t, 0.5, pan(0), { rate: 0.75 })) return void noise(t, 0.34, 300, 1.8, 0.07, pan(0), 2800);
    const d = pan(0);
    noise(t, 0.34, 300, 1.8, 0.11, d, 2800);
    osc(t, "sine", 95, 0.3, 0.16, d, 380);
    [2, 4, 5, 7].forEach((k, i) => pluck(t + 0.05 + i * 0.06, hz(PENTA[k]), 0.06));
  },
  /** one leaf more in the flow: each a string higher */
  flow: (n: number) => ready() && pluck(now(), hz(PENTA[Math.min(PENTA.length - 1, n + 2)]), 0.06, 0.1),
  /** a small thing gathered */
  seed: () => ready() && pluck(now(), hz(PENTA[7]), 0.05, 0.2),
  /** a heartbeat: two low soft thumps */
  beat: () => {
    if (!ready()) return;
    const t = now();
    const d = pan(0);
    osc(t, "sine", 58, 0.12, 0.16, d, 46);
    osc(t + 0.17, "sine", 52, 0.14, 0.12, d, 42);
  },
  /** picking something up: two strings of the chord */
  pick: () => {
    if (!ready()) return;
    const t = now();
    const k = Math.floor(Math.random() * 3) + 2;
    pluck(t, hz(PENTA[k]), 0.09, 0.15);
    pluck(t + 0.08, hz(PENTA[k + 2]), 0.09, 0.15);
  },
  /** the horse gathers and leaps */
  jump: () => {
    if (!ready()) return;
    const t = now();
    noise(t, 0.3, 700, 1.2, 0.06, pan(0), 1300);
    osc(t, "sine", 110, 0.1, 0.18, pan(0), 60);
  },
  /** a soft drum: ducking, and the hall's beat */
  duck: () => {
    if (!ready()) return;
    const t = now();
    osc(t, "sine", 120, 0.18, 0.2, pan(0), 62);
    noise(t, 0.08, 700, 1, 0.05, pan(0));
  },
  /** a blow that glances off, or lands on something */
  hit: () => {
    if (!ready()) return;
    const t = now();
    osc(t, "sine", 70, 0.28, 0.26, pan(0), 40);
    noise(t, 0.18, 300, 0.8, 0.12, pan(0));
  },
  /** she is struck: the blow, and the horse cries out */
  hurt: () => {
    if (!ready()) return;
    const t = now();
    const d = pan(0);
    osc(t, "sine", 70, 0.3, 0.3, d, 40);
    noise(t, 0.2, 300, 0.8, 0.14, d);
    whinny(t + 0.08, d);
  },
  /** into wood or stone */
  crash: () => {
    if (!ready()) return;
    const t = now();
    if (take("crack", t, 0.42, pan(0), { rate: 0.95, vary: 0.24 })) return void osc(t, "sine", 130, 0.12, 0.14, pan(0), 60);
    noise(t, 0.3, 380, 0.7, 0.14, pan(0), 180);
    osc(t, "sine", 210, 0.08, 0.12, pan(0), 120);
    osc(t + 0.03, "sine", 520, 0.05, 0.06, pan(0));
  },
  /** before it leaps: the rattle chokes off into a hissing breath in, then the scream (p: the side it is on) */
  roar: (p = 0) => {
    if (!ready()) return;
    const t = now();
    if (take("roar", t, 0.7, pan(p), { rate: 0.85, vary: 0.16 })) return;
    const d = pan(p);
    noise(t, 0.34, 900, 2.5, 0.12, d, 2600);
    noise(t + 0.34, 0.5, 1600, 1.2, 0.15, d, 700);
    osc(t + 0.34, "sawtooth", 420, 0.45, 0.045, d, 180);
  },
  /** it falls: the rattle chokes, a thud */
  kill: () => {
    if (!ready()) return;
    const t = now();
    if (take("choke", t, 0.55, pan(0), { rate: 0.85, vary: 0.2 })) return void osc(t + 0.1, "sine", 80, 0.25, 0.2, pan(0), 40);
    noise(t, 0.25, 1100, 3, 0.1, pan(0), 300);
    osc(t + 0.1, "sine", 80, 0.25, 0.2, pan(0), 40);
  },
  /** the bow: the string's thrum and the arrow hissing away */
  arrow: () => {
    if (!ready()) return;
    const t = now();
    drawn?.stop(t);
    drawn = null;
    if (take("shot", t, 0.5, pan(0.1), { vary: 0.14 })) return void take("fly", t + 0.03, 0.3, pan(-0.3));
    osc(t, "triangle", 110, 0.12, 0.12, pan(0.1), 90);
    noise(t + 0.01, 0.28, 2600, 2, 0.07, pan(-0.3), 700);
  },
  /** the bow is drawn and held: the wood takes the strain */
  draw: () => {
    if (!ready()) return;
    const s = take("draw", now(), 0.5, pan(0.1));
    if (s) drawn = s;
  },
  /** an arrow goes home */
  thud: (p = 0) => {
    if (ready()) take("thud", now(), 0.5, pan(p));
  },
  /** a rune is loosed: stone struck, and what flies off it */
  rune: () => {
    if (!ready()) return;
    const t = now();
    if (take("stone", t, 0.6, pan(0))) take("glitter", t + 0.05, 0.6, pan(0), { n: 1, max: 1.4 });
  },
  /** the people of the hill, the elk of light */
  glitter: () => {
    if (ready()) take("glitter", now(), 0.7, pan(0), { n: 0, vary: 0 });
  },
  /** a heart given: a heartbeat, then a warm chord that rises, and the rattle stops */
  give: () => {
    if (!ready()) return;
    const t = now();
    const d = pan(0);
    osc(t, "sine", 58, 0.12, 0.16, d, 46);
    osc(t + 0.17, "sine", 52, 0.14, 0.12, d, 42);
    chord(t + 0.3, [2, 4, 7, 9], 0.06, 0.08);
  },
  /** a stone of her name: one note of Áine's whistle (n: which note of the motif) */
  whistle: (n: number) => {
    if (!ready()) return;
    const MOTIF = [12, 16, 19, 21, 19, 16, 19];
    whistle(now(), MOTIF[Math.max(0, Math.min(MOTIF.length - 1, n))], 0.42, pan(-0.1));
  },
  /** a stone that only looks like her name: a false, sour note, bent out of tune */
  sour: () => {
    if (!ready()) return;
    const t = now();
    const d = pan(0.1);
    osc(t, "sawtooth", hz(13) * 1.03, 0.4, 0.035, d, hz(12) * 0.94);
    osc(t, "sawtooth", hz(18), 0.4, 0.03, d, hz(17) * 0.96);
    noise(t, 0.2, 400, 1, 0.06, d);
  },
  /** a root trap: roots creak and close with a knock */
  trap: () => {
    if (!ready()) return;
    const t = now();
    if (take("groan", t, 0.6, pan(-0.1), { rate: 1.15 })) {
      take("creak", t + 0.1, 0.4, pan(-0.1), { rate: 0.75 });
      take("knock", t + 0.55, 0.6, pan(-0.1));
      return;
    }
    const d = pan(-0.1);
    const o = osc(t, "sawtooth", 70, 0.45, 0.045, d, 55, 0.05);
    const f = ctx!.createOscillator();
    f.frequency.value = 23;
    const fg = ctx!.createGain();
    fg.gain.value = 18;
    f.connect(fg).connect(o.frequency);
    f.start(t);
    f.stop(t + 0.6);
    noise(t, 0.4, 350, 3, 0.05, d);
    osc(t + 0.42, "sine", 420, 0.06, 0.14, d);
    osc(t + 0.42, "sine", 930, 0.04, 0.07, d);
  },
  /** something went well: a run on the harp */
  chime: () => ready() && chord(now(), [2, 4, 5, 7], 0.07, 0.07),
  /** she falls */
  death: () => {
    if (!ready()) return;
    const t = now();
    still();
    osc(t, "sine", 70, 0.6, 0.3, pan(0), 35);
    noise(t, 0.5, 300, 0.7, 0.14, pan(0), 120);
    whinny(t + 0.15, pan(0));
  },
  /** all of it: the land answers, the harp runs up the chord, and birds */
  fanfare: () => {
    if (!ready()) return;
    const t = now();
    chord(t, [0, 2, 3, 4, 5, 6, 7], 0.055, 0.07);
    birds(t + 0.4, 5);
  },
  /** a little of it: flowers, a few strings and a bird */
  bloom: () => {
    if (!ready()) return;
    const t = now();
    chord(t, [3, 4, 6], 0.06, 0.06);
    birds(t + 0.25, 2);
  },
  /** a monster eats */
  eat: () => {
    if (!ready()) return;
    const t = now();
    if (take("eat", t, 0.5, pan(0))) return;
    noise(t, 0.3, 500, 2, 0.12, pan(0), 200);
    noise(t + 0.12, 0.2, 1400, 4, 0.08, pan(0), 600);
  },
  note: (f: number) => ready() && pluck(now(), f, 0.08, 0),
  chirp: () => ready() && birds(now(), 4),
  mission: () => ready() && chord(now(), [5, 7, 9], 0.08, 0.06),
  /** her motif on the tin whistle: breathy, with a turn in it (short: only its first notes) */
  aine: (short = false) => {
    if (!ready()) return;
    const t0 = now();
    const all: [number, number, number][] = [[0.0, 12, 0.22], [0.24, 16, 0.22], [0.48, 19, 0.36], [0.86, 21, 0.14], [1.0, 19, 0.14], [1.16, 16, 0.5], [1.7, 19, 0.7]];
    const notes = short ? all.slice(0, 3) : all;
    const d = pan(-0.15);
    const v = 0.06;
    for (const [o, n, dur0] of notes) whistle(t0 + o, n, short && n === 19 ? 0.5 : dur0, d, v);
  },
};
