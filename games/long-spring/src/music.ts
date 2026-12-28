/**
 * The music of The Long Spring, made on the spot with Web Audio. No recordings.
 *
 * Ethereal and Celtic rather than tribal: a slow wash of chords, a harp picking out each chord, a high, airy woman's
 * voice without words floating over it (long vowels, lots of room and an echo), and a tin whistle that plays the
 * old airs. A light bodhrán comes in only when the hunt is close, and then the harp runs like a reel.
 *
 * The land sets the colour: low and dark in The Rot, lighter land by land, the whistle leading in Bloom,
 * and at the golden gate only harp, whistle and a bird. When Brigid falls, a slow lament.
 * Browsers let sound start only after the player has done something, so `unlockMusic` runs on the first key or click.
 */
let ctx: BaseAudioContext | null = null;
/** when rendering ahead of time (a preview), how far to schedule */
let horizon: number | null = null;
let master: GainNode | null = null;
let voiceBus: GainNode | null = null;
let pipeBus: GainNode | null = null;
let harpBus: GainNode | null = null;
let padBus: GainNode | null = null;
let drumBus: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let on = true;
let vol = 0.6;
type Mood = "menu" | "ride" | "death" | "finale" | "book";
let mood: Mood = "menu";
let land = 0;
let danger = 0;
let step = 0;
let nextT = 0;
let noteAt = 0;
let tune: Note[] = [];
let noteIdx = 0;
let phrase = 0;
let nextBird = 0;

type Note = [number | null, string, number];
const VOWELS: Record<string, [number, number][]> = {
  a: [[800, 1], [1150, 0.5], [2900, 0.2]],
  o: [[450, 1], [800, 0.45], [2830, 0.15]],
  u: [[325, 1], [700, 0.3], [2700, 0.1]],
  e: [[400, 1], [2100, 0.4], [2800, 0.2]],
  i: [[310, 1], [2500, 0.35], [3200, 0.2]],
};
// airs in eighths of 6/8, semitones above D: [note or null for a breath, vowel, length]
const AIR: Note[] = [
  [7, "a", 3], [9, "a", 1], [10, "o", 2], [9, "o", 2], [7, "a", 2], [5, "u", 2],
  [7, "a", 4], [null, "", 2], [12, "e", 2], [10, "o", 2], [9, "a", 2], [7, "a", 3], [5, "u", 1],
  [3, "o", 2], [5, "u", 2], [7, "a", 4], [null, "", 2], [14, "i", 2], [12, "e", 1], [10, "o", 1], [9, "a", 2],
  [7, "a", 2], [5, "u", 2], [2, "o", 2], [0, "u", 6], [null, "", 6],
];
const DEEP: Note[] = [
  [0, "o", 3], [3, "o", 3], [2, "u", 2], [0, "o", 4], [null, "", 2],
  [-2, "u", 3], [0, "o", 3], [3, "a", 2], [5, "a", 4], [3, "o", 2], [2, "u", 2], [0, "o", 6], [null, "", 4],
  [7, "a", 3], [5, "o", 1], [3, "o", 2], [2, "u", 2], [0, "u", 2], [-2, "u", 2], [0, "o", 6], [null, "", 6],
];
const BRIGHT: Note[] = [
  [12, "i", 1], [14, "i", 1], [16, "e", 2], [14, "i", 1], [12, "e", 1], [11, "i", 2], [9, "e", 2], [7, "a", 2],
  [9, "e", 1], [11, "i", 1], [12, "i", 4], [null, "", 2], [16, "i", 2], [19, "i", 2], [17, "e", 1], [16, "i", 1],
  [14, "e", 2], [12, "i", 4], [null, "", 2], [11, "i", 1], [12, "i", 1], [14, "e", 2], [12, "i", 2], [9, "a", 2], [7, "a", 6], [null, "", 4],
];
/**
 * The menu's air: a tin whistle alone over a soft harp, a lilting slow air in D major (an original tune in the old
 * style, 6/8). In eighths: [semitones above D, -, length]
 */
const WHISTLE_AIR: Note[] = [
  [7, "", 2], [9, "", 1], [11, "", 3], [9, "", 2], [7, "", 1], [4, "", 3], [2, "", 2], [4, "", 1], [7, "", 2], [9, "", 1], [7, "", 6],
  [7, "", 2], [9, "", 1], [11, "", 3], [14, "", 2], [12, "", 1], [11, "", 3], [9, "", 2], [7, "", 1], [4, "", 2], [2, "", 1], [0, "", 5], [null, "", 1],
  [12, "", 3], [14, "", 3], [16, "", 2], [14, "", 1], [12, "", 3], [11, "", 2], [12, "", 1], [14, "", 2], [11, "", 1], [9, "", 6],
  [12, "", 3], [14, "", 3], [16, "", 2], [19, "", 1], [16, "", 3], [14, "", 2], [12, "", 1], [11, "", 2], [9, "", 1],
  [7, "", 2], [4, "", 1], [2, "", 3], [0, "", 6], [null, "", 6],
];
// chords, as semitones above D; each lasts two bars
const Dm = [0, 3, 7];
const D = [0, 4, 7];
const Bb = [-4, 0, 3];
const C = [-2, 2, 5];
const F = [3, 7, 10];
const G = [-7, -3, 0];
const Gm = [-7, -4, 0];
const A = [-5, -1, 2];
const D4 = 293.66;
const hz = (n: number) => D4 * Math.pow(2, n / 12);

/** what each land sounds like */
const LANDS = [
  { tunes: [DEEP, AIR], chords: [Dm, Bb, C, Dm], shift: -5, voice: 0.9, pipe: 0, harp: 0.6, pad: 1, bright: 0 },
  { tunes: [AIR, DEEP], chords: [Dm, C, F, C], shift: 0, voice: 0.9, pipe: 0.35, harp: 0.8, pad: 0.9, bright: 0.3 },
  { tunes: [AIR, BRIGHT], chords: [Dm, C, G, Dm], shift: 0, voice: 0.75, pipe: 0.6, harp: 0.9, pad: 0.8, bright: 0.6 },
  { tunes: [BRIGHT, AIR], chords: [D, G, C, D], shift: 0, voice: 0.5, pipe: 1, harp: 1, pad: 0.7, bright: 1 },
];
const FINALE = { chords: [G, D, C, D] };
/** the menu: the whistle alone, a little harp, hardly any wash */
const MENU = { tunes: [WHISTLE_AIR], chords: [D, G, D, A], shift: 0, voice: 0, pipe: 1, harp: 0.45, pad: 0.35, bright: 0.4 };
const LAMENT = { chords: [Dm, Bb, Gm, A] };

function noiseBuf(c: BaseAudioContext, sec: number) {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * sec), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function build(offline?: OfflineAudioContext) {
  if (ctx || (!offline && typeof AudioContext === "undefined")) return;
  ctx = offline ?? new AudioContext();
  const c = ctx;
  master = c.createGain();
  master.gain.value = 0;
  master.connect(c.destination);
  // a long cathedral of a room
  const len = c.sampleRate * 4.5;
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
  }
  const rev = c.createConvolver();
  rev.buffer = buf;
  const wet = c.createGain();
  wet.gain.value = 0.7;
  rev.connect(wet).connect(master);
  // an echo that answers a dotted beat later
  const delay = c.createDelay(2);
  delay.delayTime.value = 0.42;
  const fb = c.createGain();
  fb.gain.value = 0.38;
  const dl = c.createBiquadFilter();
  dl.type = "lowpass";
  dl.frequency.value = 2600;
  delay.connect(dl).connect(fb).connect(delay);
  const dwet = c.createGain();
  dwet.gain.value = 0.35;
  dl.connect(dwet);
  dwet.connect(master);
  dwet.connect(rev);
  const bus = (dry: number, send: number, echo: number) => {
    const b = c.createGain();
    b.gain.value = dry;
    b.connect(master!);
    const s = c.createGain();
    s.gain.value = send;
    b.connect(s).connect(rev);
    if (echo) {
      const e = c.createGain();
      e.gain.value = echo;
      b.connect(e).connect(delay);
    }
    return b;
  };
  voiceBus = bus(0.55, 1.2, 0.6);
  pipeBus = bus(0.6, 0.8, 0.35);
  harpBus = bus(0.7, 0.7, 0.25);
  padBus = bus(0.5, 0.9, 0);
  drumBus = bus(0.7, 0.2, 0);
}

/** a high, airy voice: soft attack, long vowels, a slow vibrato */
function sing(t: number, freq: number, vowel: string, dur: number, next: string, level: number) {
  if (!ctx || !voiceBus || level <= 0) return;
  const c = ctx;
  const src = c.createOscillator();
  src.type = "sawtooth";
  const src2 = c.createOscillator();
  src2.type = "sine";
  for (const o of [src, src2]) {
    o.frequency.setValueAtTime(freq * 0.985, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.14);
  }
  const vib = c.createOscillator();
  const vibG = c.createGain();
  vib.frequency.value = 4.6 + Math.random() * 0.5;
  vibG.gain.setValueAtTime(0, t);
  vibG.gain.linearRampToValueAtTime(freq * 0.009, t + Math.min(0.8, dur * 0.7));
  vib.connect(vibG);
  vibG.connect(src.frequency);
  vibG.connect(src2.frequency);
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.4 * level, t + 0.25);
  env.gain.setValueAtTime(0.38 * level, t + dur * 0.8);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.5);
  const mix = c.createGain();
  mix.gain.value = 0.22;
  src.connect(mix);
  const s2 = c.createGain();
  s2.gain.value = 1.4;
  src2.connect(s2).connect(mix);
  const breath = c.createBufferSource();
  breath.buffer = noiseBuf(c, dur + 0.6);
  const bh = c.createBiquadFilter();
  bh.type = "highpass";
  bh.frequency.value = 3000;
  const ng = c.createGain();
  ng.gain.value = 0.08;
  breath.connect(bh).connect(ng).connect(mix);
  const out = c.createGain();
  VOWELS[vowel].forEach(([f, gain], i) => {
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 6 + i * 2;
    bp.frequency.setValueAtTime(f, t);
    if (VOWELS[next]) bp.frequency.linearRampToValueAtTime(VOWELS[next][i][0], t + dur);
    const gg = c.createGain();
    gg.gain.value = gain * 2;
    mix.connect(bp).connect(gg).connect(out);
  });
  // a little of the pure tone straight through: the "ooh" of a choir
  const pure = c.createGain();
  pure.gain.value = 0.25;
  src2.connect(pure).connect(out);
  out.connect(env).connect(voiceBus);
  for (const n of [src, src2, vib, breath]) {
    n.start(t);
    n.stop(t + dur + 0.6);
  }
}

/**
 * A tin whistle: almost a pure tone, a soft chiff of breath at the start of each note, a cut (a grace note from
 * above) into the longer ones, and a slow vibrato that only comes in once a note is held.
 */
function pipe(t: number, freq: number, dur: number, level: number) {
  if (!ctx || !pipeBus || level <= 0) return;
  const c = ctx;
  const f = freq * 2;
  const o = c.createOscillator();
  o.type = "sine";
  if (dur > 0.32) {
    o.frequency.setValueAtTime(f * 1.122, t);
    o.frequency.setValueAtTime(f, t + 0.05);
  } else o.frequency.setValueAtTime(f, t);
  // a touch of the octave and the twelfth: the whistle's bright edge
  const o2 = c.createOscillator();
  o2.type = "sine";
  o2.frequency.value = f * 2;
  const o3 = c.createOscillator();
  o3.type = "sine";
  o3.frequency.value = f * 3;
  const vib = c.createOscillator();
  const vg = c.createGain();
  vib.frequency.value = 5.2;
  vg.gain.setValueAtTime(0, t);
  vg.gain.setValueAtTime(0, t + Math.min(0.3, dur * 0.5));
  vg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.9, dur));
  vib.connect(vg);
  vg.connect(o.frequency);
  vg.connect(o2.frequency);
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.2 * level, t + 0.025);
  env.gain.exponentialRampToValueAtTime(0.16 * level, t + 0.12);
  env.gain.setValueAtTime(0.16 * level, t + dur * 0.85);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
  const g2 = c.createGain();
  g2.gain.value = 0.1;
  const g3 = c.createGain();
  g3.gain.value = 0.035;
  o.connect(env);
  o2.connect(g2).connect(env);
  o3.connect(g3).connect(env);
  // the breath: a chiff at the start, and a thread of air under the note
  const air = c.createBufferSource();
  air.buffer = noiseBuf(c, dur + 0.15);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = f * 1.6;
  bp.Q.value = 2.2;
  const ag = c.createGain();
  ag.gain.setValueAtTime(0.09 * level, t);
  ag.gain.exponentialRampToValueAtTime(0.012 * level, t + 0.06);
  air.connect(bp).connect(ag).connect(pipeBus);
  env.connect(pipeBus);
  for (const n of [o, o2, o3, vib, air]) {
    n.start(t);
    n.stop(t + dur + 0.16);
  }
}

/** a harp string, plucked */
function harp(t: number, freq: number, level: number) {
  if (!ctx || !harpBus || level <= 0) return;
  const c = ctx;
  const o = c.createOscillator();
  o.type = "triangle";
  o.frequency.value = freq;
  const o2 = c.createOscillator();
  o2.type = "sine";
  o2.frequency.value = freq * 2;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.16 * level, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  const g2 = c.createGain();
  g2.gain.setValueAtTime(0.06 * level, t);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  o.connect(g).connect(harpBus);
  o2.connect(g2).connect(harpBus);
  o.start(t);
  o2.start(t);
  o.stop(t + 1.9);
  o2.stop(t + 0.6);
}

/** a wash of a chord: detuned voices through a soft, slowly opening filter */
function pad(t: number, chord: number[], dur: number, level: number, low: number) {
  if (!ctx || !padBus || level <= 0) return;
  const c = ctx;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(500, t);
  f.frequency.linearRampToValueAtTime(1400, t + dur * 0.6);
  f.frequency.linearRampToValueAtTime(700, t + dur);
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.06 * level, t + 1.2);
  env.gain.setValueAtTime(0.06 * level, t + dur - 0.2);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.6);
  f.connect(env).connect(padBus);
  for (const n of chord)
    for (const det of [-7, 7]) {
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = hz(n - 12 + low);
      o.detune.value = det;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 1.7);
    }
  // the root, deep and round
  const sub = c.createOscillator();
  sub.type = "sine";
  sub.frequency.value = hz(chord[0] - 24 + low);
  const sg = c.createGain();
  sg.gain.value = 0.5;
  sub.connect(sg).connect(f);
  sub.start(t);
  sub.stop(t + dur + 1.7);
}

function bird(t: number) {
  if (!ctx || !pipeBus) return;
  const c = ctx;
  const n = 2 + Math.floor(Math.random() * 5);
  const base = 2600 + Math.random() * 1600;
  for (let k = 0; k < n; k++) {
    const s = t + k * (0.07 + Math.random() * 0.05);
    const o = c.createOscillator();
    o.type = "sine";
    const up = Math.random() < 0.6;
    o.frequency.setValueAtTime(base * (up ? 0.8 : 1.25), s);
    o.frequency.exponentialRampToValueAtTime(base * (up ? 1.3 : 0.85), s + 0.06);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.06, s + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.07);
    o.connect(g).connect(pipeBus);
    o.start(s);
    o.stop(s + 0.09);
  }
}

/** a bodhrán, light: only when the hunt is close */
function drum(t: number, strong: boolean, amp: number) {
  if (!ctx || !drumBus || amp <= 0) return;
  const c = ctx;
  if (strong) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(60, t + 0.2);
    g.gain.setValueAtTime(0.6 * amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    o.connect(g).connect(drumBus);
    o.start(t);
    o.stop(t + 0.3);
  }
  const n = c.createBufferSource();
  n.buffer = noiseBuf(c, 0.08);
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = strong ? 1200 : 2600;
  f.Q.value = 1.1;
  const g = c.createGain();
  g.gain.setValueAtTime((strong ? 0.22 : 0.12) * amp, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  n.connect(f).connect(g).connect(drumBus);
  n.start(t);
}


/* ---------------- the painted books: an air that keeps changing ----------------
 * Every book has its own colour (mode, tempo, which instruments lead), and its music is made as it plays:
 * phrases of our own airs, recoloured into the book's mode and varied (a passing note here, a phrase lifted a third
 * there), between new phrases that walk the same scale and come home to D. Now and then everything rests and only
 * the harp breathes. Nothing is played the same way twice. */
type Lead = "pipe" | "voice" | "harp";
type BookProfile = { scale: number[]; prog: number[][][]; bpm: number; leads: Lead[]; pad: number; harp: number; low: number; motifs: Note[][]; bird?: boolean };
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const MIXO = [0, 2, 4, 5, 7, 9, 10];
const Em = [-10, -7, -3];
const Am = [-5, -2, 2];
const Bm = [-3, 0, 4];
const PHRASES = (tune: Note[]) => {
  // cut an air into phrases at its breaths
  const out: Note[][] = [];
  let cur: Note[] = [];
  for (const n of tune) {
    if (n[0] === null) {
      if (cur.length) out.push(cur);
      cur = [];
    } else cur.push(n);
  }
  if (cur.length) out.push(cur);
  return out;
};
const WH = PHRASES(WHISTLE_AIR);
const AI = PHRASES(AIR);
const DE = PHRASES(DEEP);
const BR = PHRASES(BRIGHT);
const BOOK: Record<number, BookProfile> = {
  [-1]: { scale: DORIAN, prog: [[Dm, C, Dm, Am], [Dm, F, C, Dm]], bpm: 56, leads: ["voice", "pipe"], pad: 0.9, harp: 0.6, low: -5, motifs: [...DE, ...AI] },
  0: { scale: MAJOR, prog: [[D, G, D, A], [D, Bm, G, A]], bpm: 64, leads: ["pipe", "harp", "pipe"], pad: 0.4, harp: 0.7, low: 0, motifs: [...WH, ...BR], bird: true },
  1: { scale: MIXO, prog: [[D, C, G, D], [D, G, C, D]], bpm: 72, leads: ["pipe", "voice", "harp"], pad: 0.45, harp: 0.9, low: 0, motifs: [...BR, ...WH] },
  2: { scale: MAJOR, prog: [[D, G, A, D], [G, D, Em, A]], bpm: 68, leads: ["pipe", "harp"], pad: 0.45, harp: 0.9, low: 0, motifs: [...BR, ...WH], bird: true },
  3: { scale: MINOR, prog: [[Dm, Bb, Gm, A], [Dm, Gm, Dm, A]], bpm: 52, leads: ["voice", "pipe"], pad: 0.85, harp: 0.5, low: -5, motifs: [...AI, ...WH] },
  4: { scale: MINOR, prog: [[Dm, Bb, C, Dm], [Dm, Gm, Bb, A]], bpm: 50, leads: ["voice", "harp"], pad: 1, harp: 0.45, low: -5, motifs: [...DE] },
  5: { scale: DORIAN, prog: [[Dm, C, F, C], [Dm, G, Dm, C]], bpm: 58, leads: ["pipe", "voice"], pad: 0.7, harp: 0.6, low: 0, motifs: [...AI, ...WH] },
  6: { scale: MINOR, prog: [[Dm, Bb, Gm, A], [Dm, C, Bb, A]], bpm: 50, leads: ["voice"], pad: 1, harp: 0.35, low: -5, motifs: [...DE, ...AI] },
  7: { scale: MINOR, prog: [[Dm, Bb, C, A], [Dm, Gm, A, Dm]], bpm: 62, leads: ["harp", "voice"], pad: 0.9, harp: 0.8, low: -5, motifs: [...DE] },
  8: { scale: DORIAN, prog: [[Dm, C, Dm, Am], [Dm, G, C, Dm]], bpm: 56, leads: ["pipe", "voice"], pad: 0.8, harp: 0.5, low: 0, motifs: [...AI, ...DE] },
  9: { scale: DORIAN, prog: [[Dm, C, F, Am], [Dm, F, G, Dm]], bpm: 60, leads: ["voice", "pipe", "harp"], pad: 0.7, harp: 0.85, low: 0, motifs: [...AI, ...WH] },
  10: { scale: MIXO, prog: [[D, C, G, D], [D, A, G, D]], bpm: 54, leads: ["pipe", "harp"], pad: 0.5, harp: 0.6, low: 0, motifs: [...WH] },
  11: { scale: MAJOR, prog: [[D, G, D, A], [G, D, A, D]], bpm: 60, leads: ["pipe", "harp"], pad: 0.5, harp: 0.7, low: 0, motifs: [...WH, ...BR], bird: true },
  12: { scale: MAJOR, prog: [[G, D, C, D], [D, G, A, D]], bpm: 66, leads: ["pipe", "voice", "harp"], pad: 0.5, harp: 1, low: 0, motifs: [...BR, ...WH], bird: true },
};
let book: BookProfile = BOOK[0];
let bookPhrase = 0;
let bookLead: Lead = "pipe";
let bookProg: number[][] = book.prog[0];
let bookDrift = 0;
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const VOW = ["a", "o", "e", "i", "u"];
/** a semitone (above D) as a step of the book's scale, and back */
function toDeg(n: number, sc: number[]) {
  const o = Math.floor(n / 12);
  const r = n - o * 12;
  let best = 0;
  for (let i = 0; i < sc.length; i++) if (Math.abs(sc[i] - r) < Math.abs(sc[best] - r)) best = i;
  return o * sc.length + best;
}
function fromDeg(d: number, sc: number[]) {
  const o = Math.floor(d / sc.length);
  return o * 12 + sc[d - o * sc.length];
}
/** one of our phrases, in the book's mode, played a little differently */
function varyPhrase(src: Note[], sc: number[]): Note[] {
  const lift = Math.random() < 0.3 ? pick([2, -2, 4]) : 0;
  const degs = src.map((n) => toDeg(n[0] as number, sc) + lift);
  const out: Note[] = [];
  degs.forEach((d, i) => {
    const len = src[i][2];
    const v = src[i][1] || pick(VOW);
    const next = degs[i + 1];
    if (len === 3 && next !== undefined && next !== d && Math.random() < 0.3) {
      // a passing note on the way to the next
      out.push([fromDeg(d, sc), v, 2], [fromDeg(d + Math.sign(next - d), sc), v, 1]);
    } else if (len === 2 && Math.random() < 0.2) {
      // a turn round the note
      out.push([fromDeg(d, sc), v, 1], [fromDeg(d + 1, sc), v, 1]);
    } else out.push([fromDeg(d, sc), v, len]);
  });
  return out;
}
const CELLS = [[3, 3], [2, 1, 3], [3, 2, 1], [2, 1, 2, 1], [6], [1, 1, 1, 3], [4, 2]];
/** a new phrase: four bars walking the scale, home to D at the end */
function newPhrase(sc: number[]): Note[] {
  const n = sc.length;
  let d = pick([n, n + 2, n + 4, 4]);
  const out: Note[] = [];
  for (let bar = 0; bar < 4; bar++) {
    const cell = bar === 3 ? pick([[3, 3], [2, 1, 3], [6]]) : pick(CELLS);
    cell.forEach((len, k) => {
      const last = bar === 3 && k === cell.length - 1;
      if (last) d = pick([n, n, 0, 4]);
      else {
        const r = Math.random();
        d += r < 0.35 ? 1 : r < 0.7 ? -1 : r < 0.82 ? 2 : r < 0.94 ? -2 : 0;
        d = Math.max(-1, Math.min(n * 2 - 1, d));
      }
      out.push([fromDeg(d, sc), pick(VOW), len]);
    });
  }
  return out;
}
function bookTune(): Note[] {
  const k = bookPhrase++;
  // a new turn of the chords every four phrases, and the tempo breathes a little
  if (k % 4 === 0) bookProg = pick(book.prog);
  bookDrift = (Math.random() - 0.5) * 6;
  // every so often everyone rests but the harp
  if (k % 5 === 4) return [[null, "", 12]];
  // the lead passes from one to another, never the same three times
  const others = book.leads.filter((l) => l !== bookLead);
  bookLead = others.length && Math.random() < 0.6 ? pick(others) : bookLead;
  return Math.random() < 0.55 ? varyPhrase(pick(book.motifs), book.scale) : newPhrase(book.scale);
}
/** which book is open: -1 the prologue, 0–11 the memories, 12 the ending where they come back together */
export function setMusicBook(i: number) {
  const b = BOOK[i] ?? BOOK[0];
  if (b === book && mood === "book") return;
  book = b;
  bookPhrase = 0;
  bookProg = b.prog[0];
  bookLead = b.leads[0];
  if (mood === "book") restartTune();
}

function nextTune() {
  if (mood === "book") return bookTune();
  if (mood === "death") return DEEP;
  if (mood === "finale") return BRIGHT;
  const L = mood === "menu" ? MENU : LANDS[land];
  return L.tunes[phrase++ % L.tunes.length];
}

function schedule() {
  if (!ctx) return;
  const isBook = mood === "book";
  const L = isBook ? { ...MENU, chords: bookProg, shift: book.low, pad: book.pad, harp: book.harp, bright: 0.3 } : mood === "menu" ? MENU : LANDS[land];
  const d = mood === "ride" ? danger : 0;
  const bpm = isBook ? book.bpm + bookDrift : mood === "death" ? 50 : mood === "menu" ? 66 : mood === "finale" ? 72 : 78 + d * 40;
  const eighth = 60 / bpm / 2;
  const chords = mood === "death" ? LAMENT.chords : mood === "finale" ? FINALE.chords : L.chords;
  const low = mood === "death" ? -5 : L.shift;
  while (nextT < (horizon ?? ctx.currentTime + 0.2)) {
    const pos = step % 6;
    const bar = Math.floor(step / 6);
    const chord = chords[Math.floor(bar / 2) % chords.length];
    // the wash of the chord, every two bars
    if (pos === 0 && bar % 2 === 0) pad(nextT, chord, eighth * 12, mood === "finale" ? 0.5 : L.pad, low);
    // the harp: a gentle broken chord, a running reel when the hunt is close
    const harpLvl = mood === "death" ? 0.5 : mood === "finale" ? 1 : L.harp;
    const pattern = [0, 1, 2, 3, 2, 1];
    const notes = [...chord, chord[0] + 12];
    if (mood !== "death" || pos % 3 === 0) {
      harp(nextT, hz(notes[pattern[pos]] + low + (L.bright > 0.5 ? 12 : 0)), harpLvl * (0.55 + (pos === 0 ? 0.3 : 0)));
      const fl = mood === "ride" ? flow : 0;
      if (fl > 0.35 && pos % 2 === 0) harp(nextT + eighth / 2, hz(notes[pattern[(pos + 2) % 6]] + low + 24), harpLvl * 0.42 * fl);
      if (fl > 0.75 && d <= 0.25) drum(nextT, pos === 0 || pos === 3, 0.45);
      if (d > 0.4) harp(nextT + eighth / 2, hz(notes[pattern[(pos + 3) % 6]] + low + 12), harpLvl * 0.4);
    }
    // the bodhrán only for the chase
    if (d > 0.25) {
      const amp = Math.min(1, (d - 0.25) * 1.6);
      drum(nextT, pos === 0 || pos === 3, amp);
      if (d > 0.6) drum(nextT + eighth / 2, false, amp * 0.8);
    }
    if ((mood === "finale" || (isBook && book.bird)) && nextT >= nextBird) {
      bird(nextT);
      nextBird = nextT + 0.6 + Math.random() * 1.8;
    }
    if (step >= noteAt) {
      if (noteIdx >= tune.length) {
        tune = nextTune();
        noteIdx = 0;
      }
      const [n, v, len] = tune[noteIdx];
      const nextV = tune[(noteIdx + 1) % tune.length][1];
      if (n !== null) {
        const f = hz(n + (mood === "death" ? -5 : mood === "finale" ? 0 : L.shift));
        const dur = len * eighth * 0.98;
        // the voice floats an octave above the air; the whistle plays it as it is
        if (isBook) {
          // in the books one voice leads each phrase: the whistle, the voice without words, or the harp alone
          if (bookLead === "pipe") pipe(nextT, f, dur, 0.9);
          else if (bookLead === "voice") sing(nextT, f * 2, v || "a", dur, nextV || "a", 0.85);
          else harp(nextT, f * 2, 0.9);
        } else {
          const voice = mood === "finale" ? 0.3 : mood === "death" ? 0.8 : mood === "menu" ? 0 : L.voice * (1 - d * 0.4);
          const whistle = mood === "finale" ? 0.9 : mood === "death" ? 0 : mood === "menu" ? 1 : L.pipe;
          if (voice > 0) sing(nextT, f * 2, v, dur, nextV, voice);
          pipe(nextT, f, dur, whistle);
        }
      }
      noteAt = step + len;
      noteIdx++;
    }
    step++;
    nextT += eighth;
  }
}

function level() {
  if (!ctx || !master) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(on ? vol : 0, ctx.currentTime, 0.6);
}

function restartTune() {
  tune = nextTune();
  noteIdx = 0;
  noteAt = step;
}

/** the music holds its breath for a moment (she is struck), then comes back */
export function duckMusic(sec = 1.2) {
  if (!ctx || !master || !on || ctx instanceof OfflineAudioContext) return;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(vol * 0.18, t, 0.04);
  master.gain.setTargetAtTime(vol, t + sec, 0.5);
}

/** call on the first key or click: from then on the music can play */
export function unlockMusic() {
  if (!on) return;
  build();
  if (!ctx) return;
  if (ctx instanceof AudioContext) void ctx.resume();
  if (!timer) {
    step = noteAt = noteIdx = 0;
    tune = nextTune();
    nextT = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 50);
  }
  level();
}
/** the page is out of sight: the music waits, and goes on where it stopped */
export function holdMusic(hidden: boolean) {
  if (!(ctx instanceof AudioContext)) return;
  if (hidden) void ctx.suspend();
  else if (on) void ctx.resume();
}
export function setMusic(v: boolean) {
  on = v;
  if (v) unlockMusic();
  else level();
}
export function setMusicVolume(v: number) {
  vol = Math.max(0, Math.min(1, v));
  level();
}
export function setMusicMood(m: Mood) {
  if (m === mood) return;
  mood = m;
  restartTune();
}
/** 0 The Rot … 3 Bloom */
export function setMusicLand(n: number) {
  const k = Math.max(0, Math.min(LANDS.length - 1, n));
  if (k === land) return;
  land = k;
  if (mood === "ride") restartTune();
}
/** 0 … 1: how well she runs; the harp answers an octave up, then the drum comes in under it */
let flow = 0;
export function setMusicFlow(f: number) {
  flow = f;
}
/** 0 calm … 1 a monster at your neck */
export function setMusicDanger(d: number) {
  danger = Math.max(0, Math.min(1, d));
}

/** render a stretch of the music to a buffer, for listening outside the game (the game itself never calls this) */
export async function renderMusic(seconds: number, m: Mood, landIndex: number, dangerLevel: number, bookId = 0): Promise<AudioBuffer> {
  const off = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
  const keep = { ctx, master, voiceBus, pipeBus, harpBus, padBus, drumBus };
  ctx = null;
  build(off);
  master!.gain.value = 0.9;
  mood = m;
  land = landIndex;
  danger = dangerLevel;
  book = BOOK[bookId] ?? BOOK[0];
  bookPhrase = 0;
  bookProg = book.prog[0];
  bookLead = book.leads[0];
  step = noteAt = noteIdx = phrase = 0;
  tune = nextTune();
  nextT = 0.05;
  nextBird = 0;
  horizon = seconds - 0.5;
  schedule();
  horizon = null;
  const buf = await off.startRendering();
  ({ ctx, master, voiceBus, pipeBus, harpBus, padBus, drumBus } = keep);
  return buf;
}
