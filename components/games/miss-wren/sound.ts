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
