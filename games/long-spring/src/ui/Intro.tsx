"use client";
/**
 * The opening of the story: seven pictures, each slowly alive (a slow camera; the figures breathing and swaying,
 * the memories floating, the sun turning, eyes glowing), with a line of narration under each, read aloud.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { speak } from "../voice";
import { IntroGL, type Move } from "./introGL";

type Slide = { src: string; text: string; focus: [number, number]; moves: Move[] };

/** each picture: its words, where the camera drifts to, and how its figures move (see introGL) */
const SLIDES: Slide[] = [
  {
    src: "01", focus: [0.5, 0.45],
    text: "Before there were kings, there was the wood. And the wood dreamed.",
    moves: [
      { p: [0.5, 0.55], tx: 3, rot: 0.004, f: 0.13 },
      { p: [0.5, 0.5] },
      { p: [0.5, 0.5], tx: 2, f: 0.16, ph: 0.3 },
      { p: [0.625, 0.6], glow: 0.14, f: 0.2 },
    ],
  },
  {
    src: "02", focus: [0.5, 0.4],
    text: "It took what was left of a queen at the foot of a ravine, and gave her roots, and rain, and a new name. Brigid. The one who carries the spring.",
    moves: [
      { p: [0.45, 0.8], sc: 0.006, ty: -1.5, f: 0.16 },
      { p: [0.68, 0.72], rot: 0.008, ty: 1, f: 0.11, ph: 0.4 },
    ],
  },
  {
    src: "03", focus: [0.5, 0.38],
    text: "But the land could not give back what she had been. Her memories drifted away like seeds on the wind.",
    moves: [
      { p: [0.5, 0.95], sc: 0.004, rot: 0.003, f: 0.12 },
      { p: [0.5, 0.5], ty: 7, tx: 2, f: 0.14 },
      { p: [0.5, 0.5], ty: 7, tx: -2, f: 0.14, ph: 0.5 },
      { p: [0.5, 0.5], glow: 0.16, f: 0.25 },
    ],
  },
  {
    src: "04", focus: [0.5, 0.5],
    text: "The kings dug too deep, and woke what lay below. Now the dark is closing round the world, and everything it touches forgets it was ever alive.",
    moves: [
      { p: [0.4988, 0.2155], rot: 0.45, f: 0.06 },
      { p: [0.497, 0.446], grow: 0.06, f: 0.18 },
      { p: [0.711, 0.655], grow: 0.07, f: 0.15, ph: 0.4 },
      { p: [0.4988, 0.2155], glow: 0.22, f: 0.3 },
    ],
  },
  {
    src: "05", focus: [0.53, 0.52],
    text: "The rot has many mouths. It hunts whatever still remembers.",
    moves: [
      { p: [0.53, 0.53], sy: 0.07, grow: 0.02, f: 0.45 },
      { p: [0.25, 0.6], tx: 5, ty: -3, f: 0.17 },
      { p: [0.75, 0.5], tx: -5, ty: 2, f: 0.15, ph: 0.3 },
      { p: [0.5, 0.5], glow: 0.5, f: 0.6 },
    ],
  },
  {
    src: "06", focus: [0.55, 0.48],
    text: "Yet every memory she wins back is a place the dark must give up. Where she remembers, the land remembers. And the spring returns.",
    moves: [
      { p: [0.13, 0.8], tx: 5, sc: 0.01, f: 0.12 },
      { p: [0.494, 0.455], grow: 0.03, glow: 0.3, f: 0.35 },
      { p: [0.5, 0.85], sc: 0.005, ty: -1, f: 0.15 },
      { p: [0.7, 0.75], rot: 0.007, f: 0.1, ph: 0.2 },
    ],
  },
  {
    src: "07", focus: [0.55, 0.45],
    text: "Somewhere at the end of that road lies the last thing she lost. Ride, Brigid. Win back the world, one memory at a time.",
    moves: [
      { p: [0.38, 0.83], sc: 0.004, ty: -1.5, f: 0.2 },
      { p: [0.35, 0.3], tx: -5, ty: 1.5, rot: 0.01, f: 0.22 },
      { p: [0.72, 0.43], glow: 0.2, f: 0.2 },
    ],
  },
];

export function Intro({ onDone, voice: voiceOn, calm }: { onDone: () => void; voice: boolean; calm: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [i, setI] = useState(0);
  const [voice, setVoice] = useState(voiceOn);
  const [shown, setShown] = useState(0);
  const imgs = useRef<HTMLImageElement[]>([]);
  const start = useRef(performance.now());
  const prev = useRef<{ i: number; t: number; el: number } | null>(null);
  const spoken = useRef(false);
  const timeUp = useRef(false);
  const stopVoice = useRef<() => void>(() => {});
  const iRef = useRef(0);
  const masks = useRef<HTMLImageElement[]>([]);
  const btn = useRef<HTMLButtonElement>(null);
  const reduce = calm || (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  // load the pictures
  useEffect(() => {
    imgs.current = SLIDES.map((s) => {
      const im = new Image();
      im.src = `/long-spring/intro/${s.src}.webp`;
      return im;
    });
    masks.current = SLIDES.map((s) => {
      const im = new Image();
      im.src = `/long-spring/intro/${s.src}-m.png`;
      return im;
    });
    btn.current?.focus({ preventScroll: true });
    return () => stopVoice.current();
  }, []);

  const next = useCallback(() => {
    const n = iRef.current + 1;
    stopVoice.current();
    if (n >= SLIDES.length) return onDone();
    prev.current = { i: iRef.current, t: performance.now(), el: (performance.now() - start.current) / 1000 };
    iRef.current = n;
    setI(n);
  }, [onDone]);

  // each slide: its voice, and its time; it moves on when both are done
  useEffect(() => {
    start.current = performance.now();
    spoken.current = !voice;
    timeUp.current = false;
    setShown(0);
    const s = SLIDES[i];
    const words = s.text.split(/\s+/).length;
    const dur = Math.max(6500, words * 420 + 2500);
    const tm = setTimeout(() => {
      timeUp.current = true;
      if (spoken.current) next();
    }, dur);
    if (voice) {
      // let the picture come in first
      const vt = setTimeout(() => {
        stopVoice.current = speak(s.text, () => {
          spoken.current = true;
          if (timeUp.current) setTimeout(next, 900);
        });
      }, 700);
      return () => {
        clearTimeout(tm);
        clearTimeout(vt);
      };
    }
    return () => clearTimeout(tm);
  }, [i, voice, next]);

  // the words come in a few at a time, as they are read
  useEffect(() => {
    const words = SLIDES[i].text.split(/\s+/).length;
    if (shown >= words) return;
    const t = setTimeout(() => setShown((n) => n + 1), reduce ? 0 : 230);
    return () => clearTimeout(t);
  }, [shown, i, reduce]);

  // drawing: WebGL when there is one (the figures move), else the plain picture with the slow camera
  useEffect(() => {
    let raf = 0;
    const cv = canvas.current;
    if (!cv) return;
    const gl = IntroGL.create(cv);
    const g2 = gl ? null : cv.getContext("2d");
    const rectOf = (k: number, W: number, H: number, t: number) => {
      const s = SLIDES[k];
      const im = imgs.current[k];
      const base = Math.min(W / im.naturalWidth, H / im.naturalHeight);
      const zoom = reduce ? 1 : 1 + Math.min(1, t / 14) * 0.14;
      const dw = im.naturalWidth * base * zoom;
      const dh = im.naturalHeight * base * zoom;
      // drift in towards the focus, which stays where it was on screen
      const x = (W - im.naturalWidth * base) / 2 - s.focus[0] * (dw - im.naturalWidth * base);
      const y = (H - im.naturalHeight * base) / 2 - s.focus[1] * (dh - im.naturalHeight * base);
      return { x, y, w: dw, h: dh };
    };
    const paint = (k: number, t: number, a: number, W: number, H: number) => {
      const im = imgs.current[k];
      if (!im || !im.complete || !im.naturalWidth) return;
      const r = rectOf(k, W, H, t);
      if (gl) gl.draw(k, im, masks.current[k] ?? null, reduce ? [] : SLIDES[k].moves, t, a, r, W, H);
      else if (g2) {
        g2.globalAlpha = a;
        g2.drawImage(im, r.x, r.y, r.w, r.h);
        g2.globalAlpha = 1;
      }
    };
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.round(cv.clientWidth * dpr);
      const H = Math.round(cv.clientHeight * dpr);
      if (cv.width !== W || cv.height !== H) {
        cv.width = W;
        cv.height = H;
      }
      if (gl) gl.clear(W, H);
      else if (g2) {
        g2.fillStyle = "#0a0806";
        g2.fillRect(0, 0, W, H);
      }
      const now = performance.now();
      const p = prev.current;
      const fade = p ? Math.min(1, (now - p.t) / 1200) : 1;
      if (p && fade < 1) paint(p.i, p.el + (now - p.t) / 1000, 1, W, H);
      paint(iRef.current, (now - start.current) / 1000, p ? fade : Math.min(1, (now - start.current) / 900), W, H);
      if (p && fade >= 1) prev.current = null;
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      gl?.dispose();
    };
  }, [reduce]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        stopVoice.current();
        onDone();
      } else if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowRight") {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [next, onDone]);

  const words = SLIDES[i].text.split(/\s+/);
  return (
    <div className="ls-intro" role="dialog" aria-modal="true" aria-label="The beginning of the story">
      <canvas ref={canvas} className="ls-intro-cv" onClick={next} aria-hidden="true" />
      <p className="ls-intro-text" aria-live="polite">
        <span className="sr-only">{SLIDES[i].text}</span>
        <span aria-hidden="true">
          {words.map((w, k) => (
            <span key={`${i}-${k}`} className={k < shown ? "is-in" : ""}>
              {w}{" "}
            </span>
          ))}
        </span>
      </p>
      <div className="ls-intro-bar">
        <span className="ls-intro-dots" aria-hidden="true">
          {SLIDES.map((_, k) => (
            <span key={k} className={k === i ? "is-on" : k < i ? "is-done" : ""} />
          ))}
        </span>
        <button
          type="button"
          className="ls-chipbtn"
          aria-pressed={voice}
          onClick={() => {
            if (voice) stopVoice.current();
            setVoice(!voice);
          }}
        >
          {voice ? "🔊 Voice" : "🔈 Voice off"}
        </button>
        <button type="button" className="ls-chipbtn" onClick={next}>
          Next ▸
        </button>
        <button
          type="button"
          className="ls-chipbtn"
          ref={btn}
          onClick={() => {
            stopVoice.current();
            onDone();
          }}
        >
          Skip ▸▸
        </button>
      </div>
    </div>
  );
}
