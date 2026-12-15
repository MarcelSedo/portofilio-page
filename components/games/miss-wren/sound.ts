"use client";

// Every sound in the Home is synthesised with the Web Audio API: no audio files to download or license.
// Short effects mark filing, swapping and sealing. (A synthesised rain loop sounded like a hum, so there is none.)

import { useCallback, useEffect, useRef } from "react";
import type { SoundName } from "./core";

type Ctx = AudioContext;

function noiseBuffer(ac: Ctx, seconds: number, brown = false): AudioBuffer {
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else d[i] = w;
  }
  return buf;
}

function envGain(ac: Ctx, out: AudioNode, at: number, peak: number, attack: number, decay: number) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  g.connect(out);
  return g;
}

function burst(ac: Ctx, out: AudioNode, at: number, opts: { type: BiquadFilterType; freq: number; to?: number; q?: number; peak: number; attack: number; decay: number }) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, opts.attack + opts.decay + 0.05);
  const f = ac.createBiquadFilter();
  f.type = opts.type;
  f.frequency.setValueAtTime(opts.freq, at);
  if (opts.to) f.frequency.exponentialRampToValueAtTime(opts.to, at + opts.attack + opts.decay);
  f.Q.value = opts.q ?? 1;
  src.connect(f);
  f.connect(envGain(ac, out, at, opts.peak, opts.attack, opts.decay));
  src.start(at);
  src.stop(at + opts.attack + opts.decay + 0.05);
}

function tone(ac: Ctx, out: AudioNode, at: number, freq: number, opts: { type?: OscillatorType; peak: number; attack: number; decay: number; slide?: number }) {
  const o = ac.createOscillator();
  o.type = opts.type ?? "sine";
  o.frequency.setValueAtTime(freq, at);
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, at + opts.attack + opts.decay);
  o.connect(envGain(ac, out, at, opts.peak, opts.attack, opts.decay));
  o.start(at);
  o.stop(at + opts.attack + opts.decay + 0.05);
}

/** Several inharmonic partials struck together: bells, glass, a spoon on china. */
function strike(ac: Ctx, out: AudioNode, at: number, partials: [number, number, number][]) {
  for (const [f, peak, decay] of partials) tone(ac, out, at, f, { peak, attack: 0.002, decay });
}

/** A noise source shaped by a bandpass whose loudness follows a curve (values 0..1, spread over `dur`). */
function shapedNoise(ac: Ctx, out: AudioNode, at: number, dur: number, f: { type: BiquadFilterType; freq: number; to?: number; q?: number }, curve: number[], peak: number, brown = false) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, dur + 0.1, brown);
  const flt = ac.createBiquadFilter();
  flt.type = f.type;
  flt.frequency.setValueAtTime(f.freq, at);
  if (f.to) flt.frequency.linearRampToValueAtTime(f.to, at + dur);
  flt.Q.value = f.q ?? 1;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.setValueCurveAtTime(Float32Array.from(curve.map((v) => v * peak)), at, dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(out);
  src.start(at);
  src.stop(at + dur + 0.05);
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** A wobbling curve: rises, holds with a flutter, falls. */
function flutter(n: number, rate: number, depth: number, attack = 0.1, release = 0.2) {
  const out: number[] = [];
  const phase = Math.random() * 6;
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    const env = Math.min(1, x / attack, (1 - x) / release);
    const wob = 1 - depth + depth * (0.5 + 0.5 * Math.sin(phase + x * rate * Math.PI * 2)) * (0.7 + 0.3 * Math.random());
    out.push(Math.max(0, env * wob));
  }
  return out;
}

function clap(ac: Ctx, out: AudioNode, at: number, peak: number) {
  burst(ac, out, at, { type: "bandpass", freq: rnd(900, 2400), q: rnd(0.8, 1.6), peak, attack: 0.002, decay: rnd(0.03, 0.07) });
}

function step(ac: Ctx, out: AudioNode, at: number, heel: boolean) {
  burst(ac, out, at, { type: "lowpass", freq: 520, peak: 0.32, attack: 0.004, decay: 0.09 });
  tone(ac, out, at, rnd(95, 120), { peak: 0.18, attack: 0.003, decay: 0.07 });
  if (heel) burst(ac, out, at + 0.012, { type: "bandpass", freq: 3200, q: 3, peak: 0.07, attack: 0.001, decay: 0.03 });
}

const EFFECTS: Record<SoundName, (ac: Ctx, out: AudioNode) => void> = {
  // a card laid on the shelf: a soft paper slap and a pen tick
  place: (ac, out) => {
    const t = ac.currentTime;
    burst(ac, out, t, { type: "bandpass", freq: 1800, q: 0.8, peak: 0.35, attack: 0.004, decay: 0.09 });
    burst(ac, out, t + 0.05, { type: "highpass", freq: 4000, peak: 0.12, attack: 0.002, decay: 0.04 });
  },
  // a page turned or a paper swapped
  page: (ac, out) => {
    const t = ac.currentTime;
    burst(ac, out, t, { type: "bandpass", freq: 900, to: 3500, q: 0.6, peak: 0.22, attack: 0.05, decay: 0.22 });
  },
  // a right answer: two small bell notes
  right: (ac, out) => {
    const t = ac.currentTime;
    tone(ac, out, t, 659.3, { type: "triangle", peak: 0.16, attack: 0.005, decay: 0.35 });
    tone(ac, out, t + 0.09, 987.8, { type: "triangle", peak: 0.13, attack: 0.005, decay: 0.45 });
  },
  // a mistake: a muted wooden knock
  wrong: (ac, out) => {
    const t = ac.currentTime;
    tone(ac, out, t, 150, { peak: 0.35, attack: 0.003, decay: 0.18, slide: 90 });
    burst(ac, out, t, { type: "lowpass", freq: 500, peak: 0.15, attack: 0.002, decay: 0.08 });
  },
  // sealing wax pressed onto the envelope
  seal: (ac, out) => {
    const t = ac.currentTime;
    tone(ac, out, t, 90, { peak: 0.45, attack: 0.004, decay: 0.22, slide: 55 });
    burst(ac, out, t + 0.02, { type: "highpass", freq: 2500, peak: 0.08, attack: 0.01, decay: 0.3 });
  },
  // a success: a little arpeggio on the parlour clock
  chime: (ac, out) => {
    const t = ac.currentTime;
    [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(ac, out, t + i * 0.08, f, { type: "triangle", peak: 0.12, attack: 0.005, decay: 0.9 }));
  },
  // tea poured from a pot: a gurgling stream that rises in pitch as the cup fills
  teaPour: (ac, out) => {
    const t = ac.currentTime;
    shapedNoise(ac, out, t, 3, { type: "bandpass", freq: 650, to: 1500, q: 2.2 }, flutter(120, 11, 0.55, 0.06, 0.15), 0.22);
    shapedNoise(ac, out, t, 3, { type: "highpass", freq: 3500 }, flutter(60, 5, 0.4, 0.08, 0.2), 0.04);
    tone(ac, out, t + 3.05, 2900, { peak: 0.03, attack: 0.002, decay: 0.25 });
  },
  // a teaspoon against china, two or three times
  spoon: (ac, out) => {
    const t = ac.currentTime;
    [0, 0.19, 0.36].forEach((d, i) =>
      strike(ac, out, t + d, [
        [2640 + i * 15, 0.05 / (i + 1), 0.32],
        [5210, 0.025 / (i + 1), 0.22],
        [7480, 0.015 / (i + 1), 0.15],
      ])
    );
  },
  // a sip, and the cup set down on its saucer
  sip: (ac, out) => {
    const t = ac.currentTime;
    shapedNoise(ac, out, t, 0.35, { type: "bandpass", freq: 1800, to: 3200, q: 4 }, flutter(30, 6, 0.6, 0.3, 0.3), 0.08);
    tone(ac, out, t + 0.75, 190, { peak: 0.14, attack: 0.002, decay: 0.06 });
    strike(ac, out, t + 0.75, [[3100, 0.03, 0.18], [4900, 0.015, 0.12]]);
  },
  // books set down and their pages riffled
  books: (ac, out) => {
    const t = ac.currentTime;
    burst(ac, out, t, { type: "lowpass", freq: 320, peak: 0.45, attack: 0.004, decay: 0.14 });
    tone(ac, out, t, 85, { peak: 0.25, attack: 0.003, decay: 0.12 });
    burst(ac, out, t + 0.32, { type: "lowpass", freq: 380, peak: 0.3, attack: 0.004, decay: 0.12 });
    for (let i = 0; i < 9; i++) burst(ac, out, t + 0.6 + i * 0.045 + rnd(0, 0.015), { type: "bandpass", freq: rnd(2500, 4200), q: 1.2, peak: 0.06, attack: 0.002, decay: 0.03 });
  },
  // a carriage passing in the street, muffled by the rain and the window
  carriage: (ac, out) => {
    const t = ac.currentTime;
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1400;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.setValueCurveAtTime(Float32Array.from([0, 0.4, 0.8, 1, 1, 0.8, 0.4, 0]), t, 6);
    lp.connect(g);
    g.connect(out);
    for (let i = 0; i < 20; i++) {
      const at = t + 0.2 + i * 0.27 + (i % 2 ? 0.09 : 0) + rnd(-0.02, 0.02);
      burst(ac, lp, at, { type: "bandpass", freq: rnd(700, 1100), q: 2, peak: 0.16, attack: 0.002, decay: 0.05 });
      tone(ac, lp, at, rnd(260, 320), { peak: 0.08, attack: 0.002, decay: 0.05 });
    }
    shapedNoise(ac, lp, t, 6, { type: "lowpass", freq: 180 }, [0, 0.5, 0.9, 1, 1, 0.9, 0.5, 0], 0.22, true);
  },
  // the shop bell over the Home's front door
  bell: (ac, out) => {
    const t = ac.currentTime;
    const ring = (at: number, k: number) =>
      strike(ac, out, at, [
        [1870, 0.09 * k, 1.4],
        [2475, 0.06 * k, 1.1],
        [3710, 0.04 * k, 0.8],
        [5160, 0.025 * k, 0.5],
      ]);
    ring(t, 1);
    ring(t + 0.14, 0.6);
    ring(t + 0.31, 0.35);
  },
  // a patron's footsteps on the boards
  steps: (ac, out) => {
    const t = ac.currentTime;
    for (let i = 0; i < 5; i++) step(ac, out, t + 0.03 + i * 0.42 + rnd(0, 0.03), true);
  },
  // a grand patron: slower steps and a walking cane
  stepsCane: (ac, out) => {
    const t = ac.currentTime;
    for (let i = 0; i < 4; i++) {
      step(ac, out, t + i * 0.6, false);
      if (i % 2 === 0) strike(ac, out, t + i * 0.6 + 0.28, [[820, 0.1, 0.05], [1650, 0.04, 0.04]]);
    }
  },
  // guests talking quietly in the exhibition room
  murmur: (ac, out) => {
    const t = ac.currentTime;
    for (let i = 0; i < 7; i++) {
      const f = rnd(280, 950);
      shapedNoise(ac, out, t + rnd(0, 0.4), 4.2, { type: "bandpass", freq: f, to: f * rnd(0.85, 1.15), q: rnd(5, 9) }, flutter(160, rnd(2.5, 5), 0.85, 0.15, 0.25), 0.16);
    }
  },
  // the whole room applauds
  applause: (ac, out) => {
    const t = ac.currentTime;
    for (let i = 0; i < 140; i++) {
      const x = Math.random();
      const at = t + x * 3;
      clap(ac, out, at, 0.26 * Math.min(1, x * 5, (1 - x) * 2.5));
    }
  },
  // two or three people clap, politely
  politeClap: (ac, out) => {
    const t = ac.currentTime;
    for (let i = 0; i < 14; i++) clap(ac, out, t + i * 0.13 + rnd(0, 0.06), 0.3 * (1 - i / 16));
  },
  // glasses raised
  clink: (ac, out) => {
    const t = ac.currentTime;
    strike(ac, out, t, [[3820, 0.06, 0.7], [5130, 0.03, 0.5], [6950, 0.02, 0.35]]);
    strike(ac, out, t + 0.025, [[4210, 0.05, 0.6], [5640, 0.025, 0.4]]);
  },
  // a shocked intake of breath
  gasp: (ac, out) => {
    const t = ac.currentTime;
    for (let i = 0; i < 3; i++) {
      const f = rnd(900, 1300);
      shapedNoise(ac, out, t + i * 0.04, 0.5, { type: "bandpass", freq: f, to: f * 1.7, q: 3 }, [0, 0.6, 1, 0.9, 0.5, 0.2, 0], 0.12);
    }
  },
  // a heavy door, closed rather harder than necessary
  slam: (ac, out) => {
    const t = ac.currentTime + 0.5;
    tone(ac, out, t, 68, { peak: 0.6, attack: 0.003, decay: 0.35, slide: 45 });
    burst(ac, out, t, { type: "lowpass", freq: 450, peak: 0.45, attack: 0.002, decay: 0.25 });
    burst(ac, out, t + 0.03, { type: "bandpass", freq: 2200, q: 2, peak: 0.08, attack: 0.002, decay: 0.12 });
  },
  // a treasure arrives: a slower, brighter arpeggio with a shimmer on top
  treasure: (ac, out) => {
    const t = ac.currentTime;
    [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => tone(ac, out, t + i * 0.12, f, { type: "triangle", peak: 0.11, attack: 0.006, decay: 1.4 }));
    for (let i = 0; i < 8; i++) tone(ac, out, t + 0.6 + i * 0.07, rnd(2600, 4200), { peak: 0.02, attack: 0.002, decay: 0.4 });
  },
  // a puzzle piece clicking into place
  piece: (ac, out) => {
    const t = ac.currentTime;
    tone(ac, out, t, 1200, { peak: 0.2, attack: 0.002, decay: 0.05, slide: 700 });
    burst(ac, out, t, { type: "bandpass", freq: 2500, q: 2, peak: 0.15, attack: 0.002, decay: 0.04 });
  },
};

/**
 * Rain at the window: "Light Rain Loop" from Mixkit (Mixkit Sound Effects Free License), converted
 * to a small mono MP3 in public/sounds and looped very quietly. If the file is missing, the Home is simply quiet.
 */
export const RAIN_SRC = "/sounds/light-rain-loop.mp3";
const RAIN_VOLUME = 0.12;

function useRain(enabled: boolean, src: string | null) {
  // Web Audio rather than an <audio> element: it loops without a gap at the join.
  const ctx = useRef<AudioContext | null>(null);
  const buffer = useRef<AudioBuffer | null>(null);
  const playing = useRef<{ node: AudioBufferSourceNode; gain: GainNode } | null>(null);

  useEffect(() => {
    if (!enabled || !src || typeof window === "undefined") return;
    let cancelled = false;
    const start = async () => {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC || playing.current) return;
      try {
        const ac = (ctx.current ??= new AC());
        if (ac.state === "suspended") await ac.resume();
        if (ac.state !== "running") return; // the browser waits for a click; the listeners below try again
        if (!buffer.current) {
          const res = await fetch(src);
          if (!res.ok) return;
          buffer.current = await ac.decodeAudioData(await res.arrayBuffer());
        }
        if (cancelled || playing.current) return;
        const node = ac.createBufferSource();
        node.buffer = buffer.current;
        node.loop = true;
        const gain = ac.createGain();
        // a slow fade in, so the rain arrives rather than starts
        gain.gain.setValueAtTime(0.0001, ac.currentTime);
        gain.gain.exponentialRampToValueAtTime(RAIN_VOLUME, ac.currentTime + 3);
        node.connect(gain);
        gain.connect(ac.destination);
        node.start();
        playing.current = { node, gain };
      } catch {
        /* no rain, then */
      }
    };
    void start();
    window.addEventListener("pointerdown", start);
    window.addEventListener("keydown", start);
    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      const p = playing.current;
      const ac = ctx.current;
      if (p && ac) {
        const now = ac.currentTime;
        p.gain.gain.cancelScheduledValues(now);
        p.gain.gain.setValueAtTime(Math.max(p.gain.gain.value, 0.0001), now);
        p.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
        p.node.stop(now + 0.9);
      }
      playing.current = null;
    };
  }, [enabled, src]);

  useEffect(
    () => () => {
      void ctx.current?.close();
    },
    []
  );
}

/** Returns a function that plays one effect when sound is on. Browsers allow audio only after a click or key press, which every effect follows. */
export function useSound(enabled: boolean, rainSrc: string | null = RAIN_SRC) {
  const ac = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  useRain(enabled, rainSrc);

  const ensure = useCallback(() => {
    if (typeof window === "undefined") return null;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!ac.current) {
      try {
        ac.current = new AC();
        master.current = ac.current.createGain();
        master.current.gain.value = 0.7;
        master.current.connect(ac.current.destination);
      } catch {
        return null;
      }
    }
    if (ac.current.state === "suspended") void ac.current.resume();
    return ac.current;
  }, []);

  useEffect(
    () => () => {
      void ac.current?.close();
    },
    []
  );

  return useCallback(
    (name: SoundName) => {
      if (!enabled) return;
      const a = ensure();
      if (!a || !master.current) return;
      try {
        EFFECTS[name](a, master.current);
      } catch {
        /* audio is a nicety */
      }
    },
    [enabled, ensure]
  );
}

/** for tests: every effect by name */
export const SOUND_EFFECTS = EFFECTS;
