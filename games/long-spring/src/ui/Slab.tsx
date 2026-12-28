"use client";
import { useLayoutEffect, useRef } from "react";
import { pebble, slab, vellum } from "../menu/stones";
import { sign } from "../menu/emblems";

type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const PAINT: Record<"slab" | "vellum", (seed: number) => Paint> = {
  slab: (seed) => (g, w, h) => slab(g, w, h, seed),
  vellum: () => (g, w, h) => vellum(g, w, h),
};

/** the slabs already painted, by kind and size */
const painted = new Map<string, string>();

/**
 * Put first inside a panel: it paints the panel itself as a slab of mossy stone (or an open book of vellum), at the panel's
 * own size. The picture is the panel's background, so it stays put while what is written on it scrolls. Decoration only.
 */
export function Slab({ kind = "slab", seed = 5 }: { kind?: "slab" | "vellum"; seed?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  // after every render: when the panel changes its own class name, React writes it anew
  useLayoutEffect(() => {
    ref.current?.parentElement?.classList.add(`ls-is-${kind}`);
  });
  useLayoutEffect(() => {
    const el = ref.current?.parentElement;
    if (!el) return;
    el.classList.add(`ls-is-${kind}`);
    let key = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const draw = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!w || !h) return;
      const id = `${kind}${seed}/${w}x${h}`;
      if (key === id) return;
      key = id;
      let url = painted.get(id);
      if (!url) {
        const s = Math.min(2, (window.devicePixelRatio || 1) * 1.15);
        const c = document.createElement("canvas");
        c.width = Math.ceil(w * s);
        c.height = Math.ceil(h * s);
        const g = c.getContext("2d")!;
        g.scale(s, s);
        PAINT[kind](seed)(g, w, h);
        url = c.toDataURL();
        if (painted.size > 14) painted.delete(painted.keys().next().value!);
        painted.set(id, url);
      }
      el.style.backgroundImage = `url(${url})`;
      el.style.backgroundColor = "transparent";
    };
    // the first time at once, so the page never shows without its stone; later sizes when the resizing rests
    draw();
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(draw, 90);
    });
    ro.observe(el);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
    };
  }, [kind, seed]);
  return <span ref={ref} hidden />;
}

let skins: Record<string, string> | null = null;
/** the small stones every button is cut from, the switches and the knob of a slider: drawn once, used by the style sheet */
export function stoneSkins(): Record<string, string> {
  if (skins) return skins;
  const pic = (w: number, h: number, fn: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w * 2;
    c.height = h * 2;
    const g = c.getContext("2d")!;
    g.scale(2, 2);
    fn(g);
    return `url(${c.toDataURL()})`;
  };
  const knob = (on: boolean, mark: Path2D, w: number) =>
    pic(58, 58, (g) => {
      g.translate(29, 29);
      g.beginPath();
      g.arc(0, 0, 25, 0, Math.PI * 2);
      const q = g.createRadialGradient(-8, -10, 2, 0, 0, 28);
      q.addColorStop(0, on ? "#7a5a20" : "#5a665e");
      q.addColorStop(1, on ? "#2a1a08" : "#222b28");
      g.fillStyle = q;
      g.fill();
      g.strokeStyle = "#0b0f0c";
      g.lineWidth = 4;
      g.stroke();
      g.strokeStyle = on ? "#ffd970" : "#8f9c94";
      g.lineWidth = 1.8;
      g.stroke();
      g.scale(0.46, 0.46);
      g.lineCap = "round";
      if (on) {
        g.shadowColor = "#ffae3a";
        g.shadowBlur = 16;
      }
      g.strokeStyle = on ? "#ffe7a2" : "#c4cec6";
      g.lineWidth = w;
      g.stroke(mark);
    });
  skins = {
    "--stone": pic(240, 72, (g) => pebble(g, 240, 72, 41, false)),
    "--stone-lit": pic(240, 72, (g) => pebble(g, 240, 72, 41, true)),
    "--round": knob(false, new Path2D(), 0),
    "--round-lit": knob(true, new Path2D(), 0),
    "--switch-on": knob(true, sign("tri"), 5.4),
    "--switch-off": knob(false, new Path2D("M-22 0 L22 0"), 6),
  };
  return skins;
}
