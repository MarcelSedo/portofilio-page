"use client";

// Every sound in the Home is a recording of a real thing: paper, wood, a bell, a teacup, rain.
// Nothing is synthesised or generated. The files are listed in recordings.json (all CC0, from Freesound)
// and brought into public/sounds/wren by `node tools/sounds/fetch.mjs`. Where a file is missing, the Home is quiet.

import { useCallback, useEffect, useRef } from "react";
import type { SoundName } from "./core";

const SOUND_DIR = process.env.NEXT_PUBLIC_STANDALONE ? "sounds/wren/" : "/sounds/wren/";

interface Take {
  file: string;
  /** loudness, 0 to 1; every recording is levelled to the same peak first */
  gain: number;
  /** seconds to play, from the first sound in the file */
  length: number;
  /** 1 as recorded; higher is brighter and shorter */
  rate?: number;
  /** seconds after the effect begins */
  at?: number;
}

// The Home is quiet: nothing cheers, nothing fanfares; success is a little bell.
const EFFECTS: Record<SoundName, Take[]> = {
  // a card laid on the shelf
  place: [{ file: "card.mp3", gain: 0.3, length: 0.6 }],
  // a page turned or a paper swapped
  page: [{ file: "page.mp3", gain: 0.26, length: 0.6 }],
  // a right answer: the desk bell, small and brief
  right: [{ file: "ding.mp3", gain: 0.12, length: 0.8, rate: 1.3 }],
  // a mistake: a knuckle on wood
  wrong: [{ file: "knock.mp3", gain: 0.3, length: 0.22, rate: 0.9 }],
  // sealing wax pressed onto the envelope
  seal: [{ file: "press.mp3", gain: 0.36, length: 0.5, rate: 0.85 }],
  // a success: the desk bell, once, and once more, softer
  chime: [
    { file: "ding.mp3", gain: 0.24, length: 2.4 },
    { file: "ding.mp3", gain: 0.1, length: 2, rate: 1.335, at: 0.55 },
  ],
  // a teaspoon going round a cup
  spoon: [{ file: "teaspoon.mp3", gain: 0.12, length: 2.2 }],
  // the cup set down
  sip: [{ file: "teacup.mp3", gain: 0.12, length: 0.9 }],
  // a book closed
  books: [{ file: "book.mp3", gain: 0.34, length: 1.2 }],
  // the bell over the Home's front door
  bell: [{ file: "door-bell.mp3", gain: 0.26, length: 3 }],
  // a knife against a wine glass, for attention
  clink: [{ file: "glass.mp3", gain: 0.2, length: 1.1 }],
  // a new painting: the desk bell, three slow notes going up
  treasure: [
    { file: "ding.mp3", gain: 0.2, length: 2, rate: 0.8 },
    { file: "ding.mp3", gain: 0.18, length: 2, at: 0.45 },
    { file: "ding.mp3", gain: 0.22, length: 2.4, rate: 1.2, at: 0.9 },
  ],
  // a puzzle piece pressed into place
  piece: [{ file: "piece.mp3", gain: 0.3, length: 0.2 }],
};

interface Clip {
  buffer: AudioBuffer;
  /** where the first sound begins, so that silence at the head is skipped */
  start: number;
}

async function loadClip(ac: AudioContext, file: string): Promise<Clip | null> {
  try {
    const res = await fetch(SOUND_DIR + file);
    if (!res.ok) return null;
    const buffer = await ac.decodeAudioData(await res.arrayBuffer());
    let peak = 0;
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
    for (const d of channels) for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    if (peak < 0.001) return null;
    let first = buffer.length;
    for (const d of channels) {
      let i = 0;
      while (i < first && Math.abs(d[i]) < peak * 0.08) i++;
      first = Math.min(first, i);
    }
    return { buffer, start: Math.max(0, first / buffer.sampleRate - 0.012) };
  } catch {
    return null;
  }
}

function playTake(ac: AudioContext, out: AudioNode, clip: Clip, take: Take) {
  const at = ac.currentTime + (take.at ?? 0);
  const rate = take.rate ?? 1;
  const length = Math.min(take.length, (clip.buffer.duration - clip.start) / rate);
  // level the part that is heard, not the loudest moment of a long recording
  const from = Math.floor(clip.start * clip.buffer.sampleRate);
  const to = Math.min(clip.buffer.length, from + Math.ceil(length * rate * clip.buffer.sampleRate));
  let peak = 0.001;
  for (let c = 0; c < clip.buffer.numberOfChannels; c++) {
    const d = clip.buffer.getChannelData(c);
    for (let i = from; i < to; i++) peak = Math.max(peak, Math.abs(d[i]));
  }
  const level = take.gain / peak;
  const fade = Math.min(0.4, length * 0.35);
  const node = ac.createBufferSource();
  node.buffer = clip.buffer;
  node.playbackRate.value = rate;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(level, at);
  gain.gain.setValueAtTime(level, at + length - fade);
  gain.gain.linearRampToValueAtTime(0, at + length);
  node.connect(gain);
  gain.connect(out);
  node.start(at, clip.start);
  node.stop(at + length + 0.02);
}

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
  const clips = useRef(new Map<string, Promise<Clip | null>>());
  useRain(enabled, rainSrc);

  const ensure = useCallback(() => {
    if (typeof window === "undefined") return null;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!ac.current) {
      try {
        ac.current = new AC();
        master.current = ac.current.createGain();
        master.current.gain.value = 1;
        master.current.connect(ac.current.destination);
        // fetch them all at once, so that only the very first sound can be late
        for (const takes of Object.values(EFFECTS)) {
          for (const { file } of takes) if (!clips.current.has(file)) clips.current.set(file, loadClip(ac.current, file));
        }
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
      const out = master.current;
      const asked = performance.now();
      for (const take of EFFECTS[name]) {
        void clips.current.get(take.file)?.then((clip) => {
          // a sound that arrives long after its moment is worse than none
          if (!clip || a.state === "closed" || performance.now() - asked > 1500) return;
          playTake(a, out, clip, take);
        });
      }
    },
    [enabled, ensure]
  );
}
