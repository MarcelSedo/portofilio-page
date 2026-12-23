"use client";

// Every sound in the Home is synthesised with the Web Audio API: no audio files to download or license.
// Short, quiet effects mark filing, swapping and sealing; the rain is a recording (see RAIN_SRC).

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

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** A small brass bell on the desk, struck once: a few inharmonic partials that ring and fade. */
function deskBell(ac: Ctx, out: AudioNode, at: number, base: number, k: number) {
  strike(ac, out, at, [
    [base, 0.06 * k, 1.6],
    [base * 2.32, 0.03 * k, 1.1],
    [base * 4.25, 0.014 * k, 0.6],
  ]);
}

/** Paper: a handful of tiny crackles rather than one swoosh, which is what makes it sound like paper. */
function paper(ac: Ctx, out: AudioNode, at: number, n: number, spread: number, peak: number) {
  for (let i = 0; i < n; i++) {
    burst(ac, out, at + (i / n) * spread + rnd(0, spread / n), { type: "bandpass", freq: rnd(1800, 5200), q: rnd(0.7, 1.4), peak: peak * rnd(0.5, 1), attack: 0.002, decay: rnd(0.012, 0.035) });
  }
}

// The Home is quiet: rain, a teaspoon, paper. Nothing cheers, nothing fanfares; success is a little bell.
const EFFECTS: Record<SoundName, (ac: Ctx, out: AudioNode) => void> = {
  // a card laid on the shelf: paper touching wood
  place: (ac, out) => {
    const t = ac.currentTime;
    burst(ac, out, t, { type: "lowpass", freq: 700, peak: 0.22, attack: 0.003, decay: 0.05 });
    paper(ac, out, t, 4, 0.05, 0.12);
  },
  // a page turned or a paper swapped
  page: (ac, out) => {
    paper(ac, out, ac.currentTime, 14, 0.28, 0.12);
  },
  // a right answer: one soft ting, like the teaspoon on the cup
  right: (ac, out) => {
    const t = ac.currentTime;
    burst(ac, out, t, { type: "lowpass", freq: 700, peak: 0.1, attack: 0.003, decay: 0.05 });
    strike(ac, out, t + 0.04, [
      [2350, 0.045, 0.5],
      [4650, 0.018, 0.3],
    ]);
  },
  // a mistake: a quiet knock of the knuckle on the desk
  wrong: (ac, out) => {
    const t = ac.currentTime;
    tone(ac, out, t, 130, { peak: 0.16, attack: 0.003, decay: 0.12 });
    burst(ac, out, t, { type: "lowpass", freq: 420, peak: 0.12, attack: 0.002, decay: 0.06 });
  },
  // sealing wax pressed onto the envelope
  seal: (ac, out) => {
    const t = ac.currentTime;
    tone(ac, out, t, 85, { peak: 0.22, attack: 0.004, decay: 0.16 });
    paper(ac, out, t + 0.03, 5, 0.12, 0.035);
  },
  // a success: the desk bell, once, and its echo
  chime: (ac, out) => {
    const t = ac.currentTime;
    deskBell(ac, out, t, 1320, 1);
    deskBell(ac, out, t + 0.55, 1760, 0.45);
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
  // the cup set down on its saucer
  sip: (ac, out) => {
    const t = ac.currentTime;
    tone(ac, out, t, 190, { peak: 0.1, attack: 0.002, decay: 0.05 });
    strike(ac, out, t, [[3100, 0.03, 0.2], [4900, 0.014, 0.12]]);
    strike(ac, out, t + 0.09, [[3080, 0.012, 0.12]]);
  },
  // a book closed and its pages settling
  books: (ac, out) => {
    const t = ac.currentTime;
    burst(ac, out, t, { type: "lowpass", freq: 300, peak: 0.22, attack: 0.004, decay: 0.1 });
    paper(ac, out, t + 0.05, 8, 0.25, 0.08);
  },
  // the bell over the Home's front door: a patron comes in
  bell: (ac, out) => {
    const t = ac.currentTime;
    const ring = (at: number, k: number) =>
      strike(ac, out, at, [
        [1870, 0.05 * k, 1.4],
        [2475, 0.03 * k, 1.1],
        [3710, 0.02 * k, 0.8],
      ]);
    ring(t, 1);
    ring(t + 0.16, 0.5);
  },
  // two glasses touch
  clink: (ac, out) => {
    const t = ac.currentTime;
    strike(ac, out, t, [[3820, 0.04, 0.7], [5130, 0.02, 0.5], [6950, 0.012, 0.35]]);
    strike(ac, out, t + 0.025, [[4210, 0.035, 0.6], [5640, 0.016, 0.4]]);
  },
  // a treasure arrives: the desk bell, three slow notes going up
  treasure: (ac, out) => {
    const t = ac.currentTime;
    deskBell(ac, out, t, 1046.5, 0.9);
    deskBell(ac, out, t + 0.45, 1318.5, 0.8);
    deskBell(ac, out, t + 0.9, 1568, 1);
  },
  // a puzzle piece pressed into place: a small wooden click
  piece: (ac, out) => {
    const t = ac.currentTime;
    burst(ac, out, t, { type: "bandpass", freq: 1900, q: 3, peak: 0.12, attack: 0.001, decay: 0.025 });
    tone(ac, out, t, 520, { peak: 0.06, attack: 0.001, decay: 0.04 });
  },
};

/**
 * Rain at the window: "Light Rain Loop" from Mixkit (Mixkit Sound Effects Free License), converted
 * to a small mono MP3 in public/sounds and looped very quietly. If the file is missing, the Home is simply quiet.
 */
// Standalone (itch) builds are served from a folder, so the path must stay relative to the page.
export const RAIN_SRC = process.env.NEXT_PUBLIC_STANDALONE ? "sounds/light-rain-loop.mp3" : "/sounds/light-rain-loop.mp3";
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
