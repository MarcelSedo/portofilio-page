"use client";

// Every sound in the Home is synthesised with the Web Audio API: no audio files to download or license.
// Rain at the window plays softly while sound is on; short effects mark filing, swapping and sealing.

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

/** Starts rain when enabled; returns a function that plays one effect. Nothing plays before the first user gesture. */
export function useSound(enabled: boolean) {
  const ac = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const rain = useRef<{ stop: () => void } | null>(null);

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

  const startRain = useCallback(() => {
    const a = ensure();
    if (!a || !master.current || rain.current) return;
    const src = a.createBufferSource();
    src.buffer = noiseBuffer(a, 4, true);
    src.loop = true;
    const lp = a.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1400;
    const hp = a.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 180;
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.09, a.currentTime + 2);
    src.connect(lp);
    lp.connect(hp);
    hp.connect(g);
    g.connect(master.current);
    src.start();
    // drops on the window pane
    const drops = window.setInterval(() => {
      if (!ac.current || !master.current) return;
      if (Math.random() < 0.6) burst(ac.current, master.current, ac.current.currentTime, { type: "bandpass", freq: 2500 + Math.random() * 3000, q: 4, peak: 0.02 + Math.random() * 0.03, attack: 0.002, decay: 0.03 });
    }, 140);
    rain.current = {
      stop: () => {
        window.clearInterval(drops);
        const now = a.currentTime;
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(g.gain.value, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
        src.stop(now + 0.7);
      },
    };
  }, [ensure]);

  useEffect(() => {
    if (!enabled) {
      rain.current?.stop();
      rain.current = null;
      return;
    }
    // Browsers only allow audio after a click or key press, so start the rain on the next one.
    const go = () => startRain();
    go();
    window.addEventListener("pointerdown", go, { once: true });
    window.addEventListener("keydown", go, { once: true });
    return () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
    };
  }, [enabled, startRain]);

  useEffect(
    () => () => {
      rain.current?.stop();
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
