/**
 * The new chapter scenes (v48): drawn live, in the same plain hand as the rest of the land, each in a 720 × 410 frame
 * that is laid over the place where the memory happened and fades out at its edges like the old ones.
 * Chapters 2 and 5–11, and the four ends of chapter 12. The rest (1, 3, 4) are still the baked scenes in scenes.ts.
 *
 * Each scene has a still ground (drawn once into its own canvas) and a live part drawn every frame.
 */
import type { Spr } from "./sprites";
import type { SceneArt } from "./scenes";

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const OL = "#1c1410";
/** the frame of a scene, in its own units */
export const NW = 720;
export const NH = 410;

/* ---------------- small helpers ---------------- */
let sd = 5;
const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
const seed = (n: number) => {
  sd = Math.abs(Math.round(n)) % 233280;
};
function E(g: G, x: number, y: number, rx: number, ry: number, c: string, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
  g.fillStyle = c;
  g.fill();
}
function glow(g: G, x: number, y: number, R: number, rgb: string, a: number) {
  if (a <= 0 || R <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, R);
  gr.addColorStop(0, `rgba(${rgb},${a.toFixed(3)})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - R, y - R, R * 2, R * 2);
}
function lit(g: G, fn: () => void) {
  g.save();
  g.globalCompositeOperation = "lighter";
  fn();
  g.restore();
}
const PATHS = new Map<string, Path2D>();
function P(g: G, d: string, fill: string | null, stroke?: string | null, w = 1) {
  let p = PATHS.get(d);
  if (!p) {
    p = new Path2D(d);
    if (PATHS.size < 4000) PATHS.set(d, p);
  }
  if (fill) {
    g.fillStyle = fill;
    g.fill(p);
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = w;
    g.lineJoin = "round";
    g.lineCap = "round";
    g.stroke(p);
  }
}
function vignette(g: G, rgb: string, a = 0.8) {
  const v = g.createRadialGradient(360, 210, 170, 360, 210, 440);
  v.addColorStop(0, `rgba(${rgb},0)`);
  v.addColorStop(1, `rgba(${rgb},${a})`);
  g.fillStyle = v;
  g.fillRect(0, 0, NW, NH);
}
function tufts(g: G, n: number, s: number, a: string, b: string, y0 = 0) {
  seed(s);
  g.lineWidth = 1.1;
  for (let i = 0; i < n; i++) {
    const x = r() * NW;
    const y = y0 + r() * (NH - y0);
    g.strokeStyle = r() > 0.5 ? a : b;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 2, y - 5);
    g.moveTo(x + 2, y);
    g.lineTo(x + 3, y - 6);
    g.stroke();
  }
}
function dots(g: G, n: number, s: number, cols: string[], y0 = 0, skip?: (x: number, y: number) => boolean) {
  seed(s);
  for (let i = 0; i < n; i++) {
    const x = r() * NW;
    const y = y0 + r() * (NH - y0);
    if (skip?.(x, y)) continue;
    E(g, x, y, 2, 1.6, cols[i % cols.length]);
  }
}
/** a sprite of the game at its foot (x, y), k times its size */
function spr(g: G, s: Spr | undefined, x: number, y: number, k: number, flip = false) {
  if (!s) return;
  if (flip) {
    g.save();
    g.translate(x, y);
    g.scale(-1, 1);
    g.drawImage(s.c, -s.ax * k, -s.ay * k, s.w * k, s.h * k);
    g.restore();
  } else g.drawImage(s.c, x - s.ax * k, y - s.ay * k, s.w * k, s.h * k);
}
type Item = [number, () => void];
const sorted = (it: Item[]) => it.sort((a, b) => a[0] - b[0]).forEach((p) => p[1]());

/* ---------------- people ---------------- */
type WomanOpt = { hair?: string; back?: boolean; kneel?: boolean; fw?: string[]; warm?: boolean; hold?: (g: G) => void; t?: number; k?: number };
/** the women of the story: white dress, a wreath of flowers, long hair, bare feet */
function woman(g: G, x: number, y: number, o: WomanOpt = {}) {
  const { hair = "#6a2a14", back = false, kneel = false, fw = ["#ffffff", "#ffe46a", "#c070e0"], warm = true, hold, t = 0, k = kneel ? 1.6 : 1.4 } = o;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  E(g, 0, 1, kneel ? 12 : 8, kneel ? 3.2 : 2.4, "rgba(0,0,0,0.28)");
  const dc = g.createLinearGradient(-10, -30, 10, 0);
  dc.addColorStop(0, warm ? "#fff6e4" : "#e6ecf8");
  dc.addColorStop(1, warm ? "#f8d8a8" : "#b8c4dc");
  const sw = Math.sin(t * 1.3) * 0.8;
  if (!back) {
    g.save();
    if (kneel) g.translate(0, 8);
    g.fillStyle = hair;
    g.beginPath();
    g.moveTo(-4.4, -39);
    g.quadraticCurveTo(-7 + sw, -28, -5.6 + sw, -19);
    g.quadraticCurveTo(0, -17, 5.6 + sw, -19);
    g.quadraticCurveTo(7 + sw, -28, 4.4, -39);
    g.fill();
    g.strokeStyle = OL;
    g.lineWidth = 0.6;
    g.stroke();
    g.restore();
  }
  if (kneel) {
    g.translate(0, 8);
    E(g, -11, -6, 2.2, 1.2, "#e8c0a0");
    E(g, -12, -3, 2.2, 1.2, "#e8c0a0");
    g.beginPath();
    g.moveTo(-4, -30);
    g.lineTo(4, -30);
    g.quadraticCurveTo(6, -20, 12, -10);
    g.quadraticCurveTo(13, -6, 9, -7);
    g.quadraticCurveTo(0, -5, -10, -8);
    g.quadraticCurveTo(-12, -12, -8, -16);
    g.quadraticCurveTo(-6, -22, -4, -30);
    g.closePath();
  } else {
    E(g, -3, 0, 2.2, 1.2, "#e8c0a0");
    E(g, 3, 0, 2.2, 1.2, "#e8c0a0");
    g.beginPath();
    g.moveTo(-4, -30);
    g.lineTo(4, -30);
    g.quadraticCurveTo(6, -14, 10, -3);
    for (let q = 0; q <= 4; q++) g.quadraticCurveTo(8 - q * 5 - 2.5, -1 + (q % 2 ? 1.5 : -0.5), 8 - q * 5 - 5, -3);
    g.quadraticCurveTo(-6, -14, -4, -30);
    g.closePath();
  }
  g.fillStyle = dc;
  g.fill();
  g.strokeStyle = OL;
  g.lineWidth = 0.8;
  g.stroke();
  g.strokeStyle = "#7ab25a";
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-4.4, -22);
  g.quadraticCurveTo(0, -20.8, 4.4, -22);
  g.stroke();
  if (kneel) {
    P(g, "M-4 -27 L-4 -16 L2 -13 M4 -27 L5 -17 L2 -13", null, OL, 2.6);
    P(g, "M-4 -27 L-4 -16 L2 -13 M4 -27 L5 -17 L2 -13", null, "#ecc8a6", 1.4);
    g.strokeStyle = "#4a8a3a";
    g.lineWidth = 1.8;
    g.beginPath();
    g.ellipse(2, -13, 6, 2.4, 0, 0.4, TAU - 0.9);
    g.stroke();
    for (const [c, a, b] of [["#ffe46a", -3, -13], ["#e8435a", 1, -10.8], ["#ffffff", 6, -12], ["#5a8af0", -1, -15.2]] as [string, number, number][]) E(g, a, b, 1.2, 1.2, c);
  } else if (hold) {
    P(g, "M-4 -28 L-5 -18 L0 -15 M4 -28 L5 -18 L0 -15", null, OL, 2.6);
    P(g, "M-4 -28 L-5 -18 L0 -15 M4 -28 L5 -18 L0 -15", null, "#ecc8a6", 1.4);
    hold(g);
  } else {
    P(g, "M-4 -28 L-6 -17 M4 -28 L6 -17", null, OL, 2.6);
    P(g, "M-4 -28 L-6 -17 M4 -28 L6 -17", null, "#ecc8a6", 1.4);
  }
  if (back) {
    g.fillStyle = hair;
    g.beginPath();
    g.moveTo(-4.4, -40);
    g.quadraticCurveTo(-6, -30, -3.5, -20);
    g.quadraticCurveTo(0, -18, 3.5, -20);
    g.quadraticCurveTo(6, -30, 4.4, -40);
    g.quadraticCurveTo(0, -44, -4.4, -40);
    g.fill();
    g.strokeStyle = OL;
    g.lineWidth = 0.7;
    g.stroke();
  } else {
    g.fillStyle = hair;
    for (const sx of [-1, 1]) {
      g.beginPath();
      g.moveTo(sx * 3.4, -37);
      g.quadraticCurveTo(sx * 5.4, -31, sx * 4.8, -27);
      g.lineTo(sx * 3.4, -29);
      g.closePath();
      g.fill();
    }
    E(g, 0, -37.5, 3.6, 4.2, "#efcfb0");
    g.strokeStyle = OL;
    g.lineWidth = 0.7;
    g.beginPath();
    g.ellipse(0, -37.5, 3.6, 4.2, 0, 0, TAU);
    g.stroke();
    g.fillStyle = hair;
    g.beginPath();
    g.ellipse(0, -40, 4, 2.4, 0, Math.PI, TAU);
    g.fill();
  }
  g.strokeStyle = "#4a8a3a";
  g.lineWidth = 1.6;
  g.beginPath();
  g.ellipse(0, -41.5, 4.6, 1.8, 0, back ? 0 : Math.PI, TAU + 0.01);
  g.stroke();
  for (let q = 0; q < 5; q++) {
    const a = (back ? 0 : Math.PI) + (q / 4) * Math.PI * (back ? 2 : 1) * 0.999;
    E(g, Math.cos(a) * 4.6, -41.5 + Math.sin(a) * 1.8, 1.1, 1.1, fw[q % 3]);
  }
  g.restore();
}
function child(g: G, x: number, y: number, hair: string, back: boolean, dress: string, k = 1.1) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  E(g, 0, 1, 6, 1.8, "rgba(0,0,0,0.3)");
  E(g, -2, 0, 1.6, 1, "#e8c0a0");
  E(g, 2, 0, 1.6, 1, "#e8c0a0");
  P(g, "M-3 -18 L3 -18 C5 -10 6 -4 6 -1 C2 0 -2 0 -6 -1 C-6 -4 -5 -10 -3 -18 Z", dress, OL, 0.8);
  E(g, 0, -22, 3.2, 3.4, back ? hair : "#efcfb0");
  g.strokeStyle = OL;
  g.lineWidth = 0.6;
  g.beginPath();
  g.ellipse(0, -22, 3.2, 3.4, 0, 0, TAU);
  g.stroke();
  if (!back) {
    g.fillStyle = hair;
    g.beginPath();
    g.ellipse(0, -24, 3.4, 1.8, 0, Math.PI, TAU);
    g.fill();
  } else P(g, "M-3 -23 C-3.6 -18 -2 -16 0 -16 C2 -16 3.6 -18 3 -23 Z", hair);
  g.restore();
}
function hands(g: G, x1: number, y1: number, x2: number, y2: number) {
  const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${((x1 + x2) / 2).toFixed(1)} ${((y1 + y2) / 2 + 4).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  g.lineCap = "round";
  g.strokeStyle = OL;
  g.lineWidth = 2.6;
  g.stroke(new Path2D(d));
  g.strokeStyle = "#ecc8a6";
  g.lineWidth = 1.3;
  g.stroke(new Path2D(d));
}
/**
 * Áine: a small girl in white, her mother's copper hair, the green ribbon tied in it (a bow, and a tail that stirs).
 * side: which hand reaches out (to her mother's), -1 left, 1 right, 0 none
 */
function aine(g: G, x: number, y: number, o: { back?: boolean; t?: number; side?: number; k?: number; up?: boolean } = {}) {
  const { back = false, t = 0, side = 0, k = 1.15, up = true } = o;
  const hair = "#b0501e";
  child(g, x, y, hair, back, "#f2ecdc", k);
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  // arms: one reaching for her mother's hand
  for (const s of [-1, 1]) {
    const reach = s === side;
    const d = reach ? `M${s * 2.6} -16 L${s * 6.5} ${up ? -15 : -11} L${s * 8.5} ${up ? -17.5 : -10}` : `M${s * 2.6} -16 L${s * 4.2} -9`;
    P(g, d, null, OL, 2.2);
    P(g, d, null, "#ecc8a6", 1.1);
  }
  // the ribbon: a bow on the crown of her head, the tail out behind her
  const sw = Math.sin(t * 2.4) * 1.5;
  const tail = `M1 -25.5 C4 -24 5 -20 ${(6 + sw).toFixed(1)} -16 L${(7.4 + sw).toFixed(1)} -16.6 C6.5 -20 5.5 -24 2 -26 Z`;
  P(g, tail, "#2bbf6a", OL, 0.5);
  P(g, "M0 -26 c-3 -2.4 -4.4 0.4 -1.2 1.2 Z M0 -26 c3 -2.4 4.4 0.4 1.2 1.2 Z", "#2bbf6a", OL, 0.5);
  E(g, 0, -25.8, 0.9, 0.8, "#1e8a4a");
  g.restore();
}
/** Brigid and Áine hand in hand: her hand at the side of her dress meets the girl's raised one */
function handInHand(g: G, bx: number, by: number, ax: number, ay: number, side: number, bk = 1.4, ak = 1.15) {
  const hx = bx + side * 6 * bk;
  const hy = by - 17 * bk;
  const cx = ax - side * 8.5 * ak;
  const cy = ay - 17.5 * ak;
  hands(g, hx, hy, cx, cy);
  E(g, (hx + cx) / 2, (hy + cy) / 2 + 1, 1.8, 1.6, "#ecc8a6");
}

/** him, as he was: a green cloak, a beard, a thin gold circlet */
function man(g: G, x: number, y: number, back = false) {
  g.save();
  g.translate(x, y);
  g.scale(1.5, 1.5);
  E(g, 0, 1, 9, 2.6, "rgba(0,0,0,0.3)");
  P(g, "M-8 0 C-8 -12 -6 -26 0 -27 C6 -26 8 -12 8 0 C3 1 -3 1 -8 0 Z", "#2a5a3a", OL, 0.9);
  P(g, "M-6 -24 C-2 -26 2 -26 6 -24", null, "#d8a830", 1.2);
  E(g, -3, 0, 2.4, 1.2, "#5a3a22");
  E(g, 3, 0, 2.4, 1.2, "#5a3a22");
  P(g, "M-5 -24 L-8 -12 M5 -24 L8 -12", null, OL, 2.8);
  P(g, "M-5 -24 L-8 -12 M5 -24 L8 -12", null, "#2a5a3a", 1.6);
  if (back) E(g, 0, -31, 4, 4.4, "#5a3418");
  else {
    E(g, 0, -31, 4, 4.6, "#e0c0a0");
    g.strokeStyle = OL;
    g.lineWidth = 0.7;
    g.beginPath();
    g.ellipse(0, -31, 4, 4.6, 0, 0, TAU);
    g.stroke();
    P(g, "M-4 -31 C-4 -26 -2 -24 0 -24 C2 -24 4 -26 4 -31 C2 -29 -2 -29 -4 -31 Z", "#5a3418");
    P(g, "M-4.2 -33 C-3 -37 3 -37 4.2 -33 C2 -35 -2 -35 -4.2 -33 Z", "#5a3418");
    E(g, -1.5, -31.5, 0.6, 0.6, OL);
    E(g, 1.5, -31.5, 0.6, 0.6, OL);
  }
  P(g, "M-4 -35 L-4 -38 L-2 -36.5 L0 -38.5 L2 -36.5 L4 -38 L4 -35 Z", "#e8c040", OL, 0.6);
  g.restore();
}

/* ---------------- beasts ---------------- */
function sheep(g: G, x: number, y: number, f: number, ph: number) {
  g.save();
  g.translate(x, y);
  g.scale(f * 1.5, 1.5);
  E(g, 0, 1, 12, 3.6, "rgba(0,0,0,0.25)");
  P(g, "M-6 -4 L-6 0 M5 -4 L5 0", null, OL, 2.2);
  g.fillStyle = "#e8e2d4";
  g.strokeStyle = OL;
  g.lineWidth = 1.2;
  for (let q = 0; q < 6; q++) {
    g.beginPath();
    g.arc(-7 + q * 2.8, -9 + ((q + ph) % 3) - 1, 4.6, 0, TAU);
    g.fill();
    g.stroke();
  }
  E(g, 0, -9, 9, 4.6, "#e8e2d4");
  E(g, 10, -11, 3.4, 4.2, "#2a2420", 0.4);
  E(g, 11.4, -12, 0.9, 0.9, "#ffffff");
  g.restore();
}
function goat(g: G, x: number, y: number, f: number, c: string) {
  g.save();
  g.translate(x, y);
  g.scale(f * 1.05, 1.05);
  E(g, 0, 1, 15, 3, "rgba(0,0,0,0.25)");
  P(g, "M-7 -9 L-1 0 M7 -9 L9 0", null, OL, 2.6);
  P(g, "M-12 -14 C-12 -20 -4 -21 4 -20 C10 -20 13 -17 13 -13 C13 -9 10 -7 4 -7 C-3 -7 -9 -7 -11 -9 C-12 -10 -12 -12 -12 -14 Z", c, OL, 1.3);
  P(g, "M-9 -9 L-10 -1 M9 -9 L10 -1", null, OL, 3);
  P(g, "M-9 -9 L-10 -2 M9 -9 L10 -2", null, c, 1.5);
  P(g, "M-11.5 -17 C-14 -20 -15 -22 -13 -23 C-12 -21 -11 -19 -10 -18", "#8a7a66", OL, 1);
  P(g, "M8 -18 C10 -23 12 -26 15 -27 L19 -26 C17 -23 15 -19 13 -14 Z", c, OL, 1.2);
  P(g, "M14 -28 C16 -31 21 -31 24 -27 C26 -24 25 -21 23 -21 C20 -21 17 -23 14 -24 Z", c, OL, 1.2);
  P(g, "M21 -21.5 C21 -18 20.5 -16 19.5 -15 C19 -17 19 -19 19.5 -21", "#8a7a66", OL, 0.9);
  P(g, "M16 -29 C14 -33 10 -35 7 -33 M18 -29.5 C17 -34 13 -37 9.5 -36", null, OL, 2.6);
  P(g, "M16 -29 C14 -33 10 -35 7 -33 M18 -29.5 C17 -34 13 -37 9.5 -36", null, "#b8a888", 1.2);
  E(g, 20, -26.5, 1.1, 0.8, OL);
  g.restore();
}
function pig(g: G, x: number, y: number) {
  g.save();
  g.translate(x, y);
  g.scale(1.1, 1.1);
  E(g, 0, 1, 10, 2.6, "rgba(0,0,0,0.25)");
  P(g, "M-5 -3 L-5 1 M-2 -3 L-2 1 M3 -3 L3 1 M6 -3 L6 1", null, OL, 2);
  P(g, "M-9 -7 C-9 -13 -2 -14 3 -13 C8 -13 11 -10 10 -6 C9 -3 4 -2 -1 -2 C-6 -2 -9 -4 -9 -7 Z", "#f0a8a8", OL, 1.2);
  E(g, 11, -7.5, 2.2, 2.6, "#e88a8a");
  P(g, "M5 -12 l1 -4 l3 3 Z", "#f0a8a8", OL, 0.9);
  E(g, 7, -9, 0.8, 0.8, OL);
  g.restore();
}
/** the faithful dog of the memory: black, spirals in its coat, yellow eyes; growling, or at peace */
function dog(g: G, x: number, y: number, t: number, calm: boolean) {
  const sh = calm ? 0 : Math.sin(t * 40) * 0.4;
  g.save();
  g.translate(x + sh, y);
  g.scale(1.6, 1.6);
  E(g, 0, 1, 17, 3.4, "rgba(0,0,0,0.3)");
  const c = "#17151c";
  const d = "#0c0b10";
  P(g, "M-10 -9 L-13 0 M8 -9 L11 0", null, OL, 3);
  P(g, "M-10 -9 L-13 0 M8 -9 L11 0", null, d, 1.6);
  P(g, "M-14 -16 C-20 -20 -22 -26 -18 -28 C-16 -28 -15 -26 -17 -25", null, OL, 3.2);
  P(g, "M-14 -16 C-20 -20 -22 -26 -18 -28 C-16 -28 -15 -26 -17 -25", null, c, 1.8);
  P(g, "M-15 -13 C-16 -19 -8 -21 0 -20 C8 -20 13 -18 13 -14 C13 -9 8 -7 2 -7 C-5 -7 -12 -7 -14 -9 Z", c, OL, 1.3);
  if (!calm)
    for (let i = 0; i < 9; i++) {
      const x0 = -11 + i * 2.6;
      const h = 2.5 + 1.2 * Math.sin(i * 1.7) + 0.8 * Math.sin(t * 30 + i);
      P(g, `M${x0.toFixed(1)} -19.5 L${(x0 + 1).toFixed(1)} ${(-19.5 - h).toFixed(1)} L${(x0 + 2).toFixed(1)} -19.5`, c, OL, 0.8);
    }
  P(g, "M-12 -9 L-14 0 M10 -9 L12 0", null, OL, 3.4);
  P(g, "M-12 -9 L-14 -1 M10 -9 L12 -1", null, c, 1.8);
  P(g, "M-7 -14 a2.6 2.6 0 1 1 2.6 2.6 a1.4 1.4 0 1 1 -1.2 -1.6 M3 -13 a2.4 2.4 0 1 0 -2.4 2.4 a1.2 1.2 0 1 0 1.1 -1.4", null, "#8a9ac8", 0.8);
  P(g, "M10 -16 C14 -19 19 -18 22 -15 L28 -13 C29 -11 28 -9 26 -9 L20 -9 C16 -9 12 -11 10 -13 Z", c, OL, 1.2);
  if (!calm) {
    P(g, "M20 -11 L27 -11", null, "#b0202a", 1.4);
    P(g, "M20.5 -11.6 l0.7 1.4 l0.7 -1.4 l0.7 1.4 l0.7 -1.4 l0.7 1.4 l0.7 -1.4 l0.7 1.4", null, "#ffffff", 0.7);
  }
  P(g, "M13 -17 L11 -23 L15 -19 Z", c, OL, 0.9);
  E(g, 18, -15.5, 1.2, 0.9, "#ffc83a");
  g.restore();
  if (!calm) {
    g.strokeStyle = "rgba(255,250,230,0.6)";
    g.lineWidth = 1;
    for (let q = 0; q < 3; q++) {
      const a = (t * 3 + q / 3) % 1;
      g.globalAlpha = 1 - a;
      g.beginPath();
      g.arc(x + 50, y - 20, 4 + a * 10, -0.6, 0.6);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
}
function doe(g: G, x: number, y: number, f: number) {
  g.save();
  g.translate(x, y);
  g.scale(f * 1.5, 1.5);
  E(g, 0, 1, 13, 3, "rgba(0,0,0,0.25)");
  P(g, "M-8 -10 L-9 0 M-5 -10 L-5 0 M6 -10 L7 0 M9 -10 L10 0", null, OL, 2.4);
  P(g, "M-10 -12 C-10 -18 8 -19 11 -14 C12 -9 6 -9 0 -9 C-6 -9 -10 -9 -10 -12 Z", "#b8885a", OL, 1.2);
  P(g, "M9 -15 C11 -22 13 -26 16 -27 C19 -27 20 -24 18 -22 C16 -20 14 -18 12 -12 Z", "#b8885a", OL, 1.1);
  P(g, "M14 -27 l-2 -5 l3 3 M16 -27 l1 -5 l1 4", null, "#8a6040", 1.2);
  E(g, 16.5, -24.5, 0.9, 0.9, OL);
  for (const px of [-6, -2, 2]) E(g, px, -14 - (px === -2 ? 1 : 0), 1.1, 1.1, "#f4efe2");
  g.restore();
}
function hare(g: G, x: number, y: number, f: number) {
  g.save();
  g.translate(x, y);
  g.scale(f * 1.4, 1.4);
  E(g, 0, 1, 8, 2, "rgba(0,0,0,0.25)");
  P(g, "M-7 -1 C-8 -8 0 -10 4 -7 C7 -5 6 -1 3 0 Z", "#9a7a5a", OL, 1);
  P(g, "M3 -7 C5 -11 9 -10 9 -7 C9 -5 6 -4 4 -5 Z", "#9a7a5a", OL, 0.9);
  P(g, "M5 -10 L3 -18 L6 -11 M7 -10 L7 -17 L8 -10", "#9a7a5a", OL, 0.8);
  E(g, -7, -4, 2, 2, "#f4efe2");
  E(g, 7, -8, 0.7, 0.7, OL);
  g.restore();
}

/* ---------------- things ---------------- */
/** a flat strip of green cloth along the points, frayed at the free end */
function ribbon(g: G, pts: [number, number][], w: number, t: number, fray: boolean) {
  const L: [number, number][] = [];
  const R: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[Math.min(i + 1, pts.length - 1)];
    const o = pts[Math.max(i - 1, 0)];
    const dx = q[0] - o[0];
    const dy = q[1] - o[1];
    const d = Math.hypot(dx, dy) || 1;
    const ww = w * (0.75 + 0.25 * Math.sin(i * 0.9 + t * 2));
    L.push([p[0] - (dy / d) * ww, p[1] + (dx / d) * ww]);
    R.push([p[0] + (dy / d) * ww, p[1] - (dx / d) * ww]);
  }
  g.beginPath();
  L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  if (fray) {
    const l = L[L.length - 1];
    const rr = R[R.length - 1];
    for (let k = 1; k <= 4; k++) {
      const f = k / 5;
      g.lineTo(l[0] + (rr[0] - l[0]) * f + (k % 2 ? 2 : -1), l[1] + (rr[1] - l[1]) * f + (k % 2 ? 4 : 1));
    }
  }
  for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
  g.closePath();
  g.fillStyle = "#2bbf6a";
  g.fill();
  g.strokeStyle = OL;
  g.lineWidth = 1;
  g.stroke();
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.strokeStyle = "rgba(200,255,220,0.45)";
  g.lineWidth = w * 0.5;
  g.stroke();
}
function iris(g: G, x: number, y: number, s: number) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  P(g, "M0 0 C-1 -10 -4 -18 -6 -24 M0 0 C1 -12 3 -18 6 -26 M0 0 L0 -22", null, "#3a7a3a", 1.8);
  P(g, "M0 -24 C-5 -26 -7 -22 -3 -20 C-1 -22 0 -22 0 -24 Z M0 -24 C5 -26 7 -22 3 -20 C1 -22 0 -22 0 -24 Z M0 -24 C-2 -30 2 -30 0 -24 Z", "#ffd640", OL, 0.6);
  g.restore();
}
function bush(g: G, x: number, y: number, R: number) {
  E(g, x + 4, y + R * 0.5, R * 1.1, R * 0.3, "rgba(0,0,0,0.25)");
  const bl: [number, number, number][] = [[-R * 0.5, 0, 0.7], [R * 0.45, -R * 0.1, 0.7], [0, -R * 0.35, 0.8]];
  for (const [dx, dy, k] of bl) E(g, x + dx, y + dy, R * k + 1.2, R * k * 0.8 + 1.2, OL);
  for (const [dx, dy, k] of bl) E(g, x + dx, y + dy, R * k, R * k * 0.8, "#4a8a3a");
  seed(x * 7 + y);
  for (let i = 0; i < R * 1.4; i++) {
    const a = r() * TAU;
    const d = r() * R * 0.8;
    E(g, x + Math.cos(a) * d, y - R * 0.2 + Math.sin(a) * d * 0.6, 1.8, 1.5, "#ffffff");
  }
}
function bareTree(g: G, x: number, y: number) {
  const d = `M${x} ${y} L${x + 1} ${y - 34} M${x + 1} ${y - 22} L${x - 10} ${y - 34} M${x + 1} ${y - 28} L${x + 10} ${y - 42}`;
  P(g, d, null, OL, 4.4);
  P(g, d, null, "#3a3430", 2.2);
}

/* ======================= 2 · The hall: they dance round the fire by moonlight ======================= */
const HALL = (() => {
  const CX = 360;
  const CY = 262;
  const N = 10;
  const hairs = ["#6a2a14", "#1e1410", "#d8b060", "#4a2a18", "#b0501e", "#2a1a12", "#e0c890", "#5a3018", "#8a4a20", "#1a1210"];
  const wf = [["#ffffff", "#ffe46a", "#c070e0"], ["#ff9ac0", "#ffffff", "#5a8af0"], ["#ffe46a", "#e8435a", "#ffffff"], ["#c070e0", "#ffffff", "#ff9a2a"]];
  seed(11);
  const daisies = [...Array(46)].map(() => {
    const a = r() * TAU;
    const d = 0.55 + r() * 0.4;
    return [CX + Math.cos(a) * 250 * d, CY + Math.sin(a) * 130 * d, r()];
  });
  const mush = [...Array(30)].map((_, i) => {
    const a = (i / 30) * TAU + r() * 0.1;
    return [CX + Math.cos(a) * 232, CY + 12 + Math.sin(a) * 112, r()];
  });
  const stones = [-2.6, -2.0, -1.45, -0.95, -0.45, 2.75, 0.25].map((a) => [CX + Math.cos(a) * 300, CY + Math.sin(a) * 148 + 6, r()]);
  const trees: [number, number, number][] = [[40, 70, 58], [110, 30, 52], [600, 28, 56], [680, 80, 62], [24, 210, 46], [700, 230, 50], [60, 400, 56], [660, 410, 58], [200, 8, 44], [520, 10, 46]];
  const birches = [[150, 96], [575, 92], [92, 330]];
  const flies = [...Array(34)].map(() => ({ x: r() * NW, y: 60 + r() * (NH - 80), p: r() * 9, s: 0.5 + r() }));
  const pollen = [...Array(90)].map(() => ({ x: r() * NW, y: r() * NH, p: r() * 9, z: 0.6 + r() * 1.1 }));
  const sparks: { x: number; y: number; vx: number; vy: number; l: number }[] = [];
  let last = 0;
  function stone(g: G, x: number, y: number, k: number) {
    E(g, x + 4, y + 1, 11, 3.5, "rgba(0,0,0,0.35)");
    g.beginPath();
    g.moveTo(x - 8, y);
    g.quadraticCurveTo(x - 10, y - 26, x - 2, y - 34 - k * 8);
    g.quadraticCurveTo(x + 8, y - 30, x + 8, y);
    g.closePath();
    g.fillStyle = "#5e6660";
    g.fill();
    g.strokeStyle = OL;
    g.lineWidth = 1.2;
    g.stroke();
    g.strokeStyle = "rgba(200,220,255,0.45)";
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(x - 7, y - 6);
    g.quadraticCurveTo(x - 8, y - 24, x - 2, y - 32 - k * 8);
    g.stroke();
  }
  function tree(g: G, x: number, y: number, R: number) {
    E(g, x + 6, y + R * 0.5, R * 0.9, R * 0.3, "rgba(0,0,0,0.3)");
    for (const [dx, dy, k] of [[-R * 0.45, 0, 0.7], [R * 0.4, -R * 0.1, 0.75], [0, -R * 0.35, 0.8], [0, R * 0.15, 0.7]]) E(g, x + dx, y + dy, R * k, R * k * 0.85, "#132219");
    g.strokeStyle = "rgba(180,205,255,0.35)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x - R * 0.2, y - R * 0.35, R * 0.75, Math.PI * 1.05, Math.PI * 1.55);
    g.stroke();
  }
  function birch(g: G, x: number, y: number) {
    E(g, x + 5, y + 2, 10, 3, "rgba(0,0,0,0.3)");
    g.fillStyle = "#e8e6dc";
    g.strokeStyle = OL;
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(x - 3, y);
    g.lineTo(x - 2, y - 56);
    g.lineTo(x + 2, y - 56);
    g.lineTo(x + 3, y);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = OL;
    for (let i = 0; i < 5; i++) g.fillRect(x - 2.5 + (i % 2), y - 10 - i * 10, 3, 1.2);
    E(g, x, y - 62, 15, 11, "#1a3020");
    E(g, x - 3, y - 66, 9, 6, "#2a4a30");
  }
  function fire(g: G, fl: number, t: number) {
    g.save();
    g.translate(CX, CY);
    g.scale(1.35, 1.35);
    g.translate(-CX, -CY);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      E(g, CX + Math.cos(a) * 26, CY + Math.sin(a) * 11, 5.5, 3.6, "#4a4640");
    }
    g.lineCap = "round";
    for (const [a, b, c, d] of [[-22, 6, 20, -4], [-20, -5, 22, 5]]) {
      g.strokeStyle = OL;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(CX + a, CY + b);
      g.lineTo(CX + c, CY + d);
      g.stroke();
      g.strokeStyle = "#6a4226";
      g.lineWidth = 4.6;
      g.stroke();
    }
    lit(g, () => glow(g, CX, CY - 14, 70, "255,150,50", 0.5 * fl));
    for (const [col, k] of [["#e84a1a", 1.0], ["#ffa23a", 0.72], ["#fff0b0", 0.42]] as [string, number][]) {
      g.beginPath();
      g.moveTo(CX - 18 * k, CY);
      for (let i = 0; i <= 6; i++) {
        const x = CX - 18 * k + i * 6 * k;
        const h = (28 + 14 * Math.sin(t * 9 + i * 1.7) + 8 * Math.sin(t * 13 + i)) * k * (i % 2 ? 1 : 0.55);
        g.quadraticCurveTo(x - 3 * k, CY - h * 0.5, x, CY - h);
      }
      g.lineTo(CX + 18 * k, CY);
      g.closePath();
      g.fillStyle = col;
      g.fill();
    }
    g.restore();
  }
  type W = { i: number; x: number; y: number; gy: number; face: boolean; warm: boolean; step: number; lift: number };
  function dancer(g: G, w: W) {
    const { x, y, face, warm, step, i } = w;
    const sw = Math.sin(step) * 2.4;
    const hair = hairs[i];
    const fw = wf[i % 4];
    g.save();
    g.translate(x, y);
    g.scale(1.45, 1.45);
    const f1 = Math.max(0, Math.sin(step)) * 2;
    const f2 = Math.max(0, -Math.sin(step)) * 2;
    E(g, -3, -f1, 2.2, 1.2, "#e8c0a0");
    E(g, 3, -f2, 2.2, 1.2, "#e8c0a0");
    const dc = g.createLinearGradient(-10, -30, 10, 0);
    dc.addColorStop(0, warm ? "#fff6e4" : "#e6ecf8");
    dc.addColorStop(1, warm ? "#f8d8a8" : "#b8c4dc");
    g.beginPath();
    g.moveTo(-4, -30);
    g.lineTo(4, -30);
    g.quadraticCurveTo(6, -14, 11 + sw, -3);
    for (let k = 0; k <= 4; k++) g.quadraticCurveTo(9 + sw - k * 5 - 2.5, -1 + (k % 2 ? 1.5 : -0.5), 9 + sw - k * 5 - 5, -3);
    g.quadraticCurveTo(-6, -14, -4, -30);
    g.closePath();
    g.fillStyle = dc;
    g.fill();
    g.strokeStyle = OL;
    g.lineWidth = 0.8;
    g.stroke();
    g.strokeStyle = "#7ab25a";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-4.4, -22);
    g.quadraticCurveTo(0, -20.8, 4.4, -22);
    g.stroke();
    g.fillStyle = hair;
    if (face) {
      g.beginPath();
      g.moveTo(-4.4, -38);
      g.quadraticCurveTo(-6.5 + sw * 0.3, -30, -5 + sw * 0.4, -24);
      g.lineTo(5 + sw * 0.4, -24);
      g.quadraticCurveTo(6.5 + sw * 0.3, -30, 4.4, -38);
      g.fill();
      E(g, 0, -37.5, 3.6, 4.2, "#efcfb0");
      g.strokeStyle = OL;
      g.lineWidth = 0.7;
      g.beginPath();
      g.ellipse(0, -37.5, 3.6, 4.2, 0, 0, TAU);
      g.stroke();
      g.fillStyle = hair;
      g.beginPath();
      g.ellipse(0, -40, 4, 2.4, 0, Math.PI, TAU);
      g.fill();
    } else {
      g.beginPath();
      g.moveTo(-4.4, -40);
      g.quadraticCurveTo(-6 + sw * 0.5, -30, -3.5 + sw, -20);
      g.quadraticCurveTo(0 + sw, -18, 3.5 + sw, -20);
      g.quadraticCurveTo(6 + sw * 0.5, -30, 4.4, -40);
      g.quadraticCurveTo(0, -44, -4.4, -40);
      g.fill();
      g.strokeStyle = OL;
      g.lineWidth = 0.7;
      g.stroke();
    }
    g.strokeStyle = "#4a8a3a";
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(0, -41.5, 4.6, 1.8, 0, face ? Math.PI : 0, TAU + 0.01);
    g.stroke();
    for (let k = 0; k < 5; k++) {
      const a = (face ? Math.PI : 0) + (k / 4) * Math.PI * (face ? 1 : 2) * 0.999;
      E(g, Math.cos(a) * 4.6, -41.5 + Math.sin(a) * 1.8, 1.1, 1.1, fw[k % 3]);
    }
    if (warm) lit(g, () => glow(g, 0, -18, 16, "255,170,80", 0.18));
    g.restore();
  }
  function link(g: G, a: W, b: W) {
    const sa = Math.sign(b.x - a.x) || 1;
    const ax = a.x + sa * 6;
    const ay = a.y - 44;
    const bx = b.x - sa * 6;
    const by = b.y - 44;
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2 + 10 - a.lift * 2.4;
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const [c, w] of [[OL, 3.4], ["#ecc8a6", 1.9]] as [string, number][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(ax, ay);
      g.quadraticCurveTo((ax + mx) / 2, (ay + my) / 2 + 3, mx, my);
      g.quadraticCurveTo((bx + mx) / 2, (by + my) / 2 + 3, bx, by);
      g.stroke();
    }
    E(g, mx, my, 2.2, 1.9, "#ecc8a6");
  }
  return {
    ground(g: G) {
      g.fillStyle = "#1d3529";
      g.fillRect(0, 0, NW, NH);
      g.save();
      g.translate(CX, CY);
      g.scale(1, 0.52);
      glow(g, 0, 0, 330, "60,96,70", 0.55);
      g.restore();
      tufts(g, 170, 11, "#2a4a38", "#24402f");
      lit(g, () => {
        g.beginPath();
        g.moveTo(80, 0);
        g.lineTo(300, 0);
        g.lineTo(560, NH);
        g.lineTo(250, NH);
        g.closePath();
        const sh = g.createLinearGradient(80, 0, 420, NH);
        sh.addColorStop(0, "rgba(150,180,240,0.16)");
        sh.addColorStop(1, "rgba(150,180,240,0.03)");
        g.fillStyle = sh;
        g.fill();
      });
      g.strokeStyle = "rgba(200,170,110,0.22)";
      g.lineWidth = 26;
      g.beginPath();
      g.ellipse(CX, CY + 4, 112, 52, 0, 0, TAU);
      g.stroke();
      for (const [x, y] of daisies) E(g, x, y - 2, 1.8, 1.4, "#f4f2ea");
      for (const [x, y, k] of mush) {
        E(g, x, y + 0.5, 3, 1, "rgba(0,0,0,0.3)");
        g.fillStyle = "#e6e0d0";
        g.fillRect(x - 0.8, y - 2.2, 1.6, 2.4);
        g.beginPath();
        g.ellipse(x, y - 2.2, 3.2 + k, 2.4 + k * 0.6, 0, Math.PI, TAU);
        g.closePath();
        g.fillStyle = "#f2ece0";
        g.fill();
        g.strokeStyle = OL;
        g.lineWidth = 0.5;
        g.stroke();
      }
    },
    live(g: G, t: number) {
      const dt = Math.min(0.05, Math.max(0, t - last));
      last = t;
      const fl = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 7.3);
      lit(g, () => {
        g.save();
        g.translate(CX, CY + 6);
        g.scale(1, 0.5);
        glow(g, 0, 0, 230, "255,140,60", 0.3 * fl);
        g.restore();
        for (const [x, y, k] of daisies) if (k > 0.6) glow(g, x, y - 2, 6, "220,240,255", 0.09 * (1 + Math.sin(t * 1.3 + k * 9)));
        for (const [x, y, k] of mush) glow(g, x, y - 3, 10, "190,255,220", 0.14 + 0.08 * Math.sin(t * 2 + k * 7));
      });
      const beat = t * 1.7;
      const rx = 112 + 10 * Math.sin(t * 1.4);
      const ry = 52 + 4.5 * Math.sin(t * 1.4);
      const lift = Math.max(0, -Math.sin(t * 1.4)) * 9;
      const rot = t * 0.42 + 0.09 * Math.sin(beat * Math.PI);
      const ws: W[] = [...Array(N)].map((_, i) => {
        const a = (i / N) * TAU + rot;
        const y = CY + 4 + Math.sin(a) * ry;
        return { i, x: CX + Math.cos(a) * rx, y: y - Math.abs(Math.sin(beat * Math.PI + i * 0.5)) * 2.5, gy: y, face: Math.sin(a) < 0, warm: Math.sin(a) < 0, step: beat * Math.PI + i, lift };
      });
      for (const w of ws) {
        const dx = w.x - CX;
        const dy = (w.gy - CY) * 2;
        g.save();
        g.translate(w.x, w.gy);
        g.rotate(Math.atan2(dy * 0.5, dx));
        E(g, 26, 0, 26, 4.5, `rgba(6,12,8,${(0.4 * fl).toFixed(2)})`);
        g.restore();
      }
      const it: Item[] = [];
      for (const s of stones) it.push([s[1], () => stone(g, s[0], s[1], s[2])]);
      for (const tr of trees) it.push([tr[1] + tr[2] * 0.4, () => tree(g, ...tr)]);
      for (const b of birches) it.push([b[1], () => birch(g, b[0], b[1])]);
      it.push([CY + 2, () => fire(g, fl, t)]);
      for (const w of ws) it.push([w.gy, () => dancer(g, w)]);
      for (let i = 0; i < N; i++) {
        const a = ws[i];
        const b = ws[(i + 1) % N];
        it.push([Math.max(a.gy, b.gy) + 0.5, () => link(g, a, b)]);
      }
      sorted(it);
      if (Math.random() < dt * 22) sparks.push({ x: CX + (Math.random() - 0.5) * 20, y: CY - 24, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 40, l: 1.4 });
      lit(g, () => {
        for (const s of sparks) {
          s.x += (s.vx + Math.sin(t * 3 + s.y * 0.1) * 10) * dt;
          s.y += s.vy * dt;
          s.l -= dt;
          E(g, s.x, s.y, 1.2, 1.2, `rgba(255,190,90,${Math.max(0, s.l / 1.4).toFixed(2)})`);
        }
        for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].l <= 0) sparks.splice(i, 1);
        for (const f of flies) {
          const x = f.x + Math.sin(t * 0.4 * f.s + f.p) * 36;
          const y = f.y + Math.sin(t * 0.55 * f.s + f.p * 2) * 20;
          const b = Math.pow(Math.max(0, Math.sin(t * 1.6 * f.s + f.p)), 3);
          glow(g, x, y, 11, "200,255,110", 0.55 * b);
          E(g, x, y, 1.3, 1.3, `rgba(240,255,190,${(0.25 + 0.75 * b).toFixed(2)})`);
        }
        for (const p of pollen) {
          const x = (p.x + t * 14 * p.z) % (NW + 10) - 5;
          const y = (p.y + t * 4 * p.z + Math.sin(t * 1.3 + p.p) * 7 + NH) % (NH + 10) - 5;
          const inShaft = x - 80 - y * 0.4 > 0 && x - 300 - y * 0.58 < 0;
          const a = (inShaft ? 0.75 : 0.35) * (0.6 + 0.4 * Math.sin(t * 3 + p.p));
          E(g, x, y, p.z, p.z, `rgba(255,240,180,${a.toFixed(2)})`);
        }
      });
      vignette(g, "6,12,14", 0.85);
    },
  };
})();

/* ======================= 5 · The first blossom: the first petal falls on bare earth ======================= */
const BLOSSOM = (() => {
  const PX = 420;
  const PY = 300;
  const PRX = 74;
  const PRY = 30;
  const inPatch = (x: number, y: number) => ((x - PX) / PRX) ** 2 + ((y - PY) / PRY) ** 2 < 1;
  const crown: [number, number, number][] = [[292, 132, 30], [330, 112, 38], [378, 98, 34], [424, 104, 40], [470, 124, 30], [505, 146, 20], [262, 154, 20], [318, 150, 30], [372, 140, 36], [430, 146, 32], [352, 118, 26], [404, 124, 24], [486, 160, 16], [290, 166, 16]];
  const petals: { x: number; y: number; ty: number; ph: number; done?: boolean }[] = [];
  const grey: [number, number, number][] = [];
  const rings: { r: number }[] = [];
  let firstT = 2.5;
  let first: { t: number } | null = null;
  let last = 0;
  return {
    ground(g: G) {
      g.fillStyle = "#5a8a3e";
      g.fillRect(0, 0, NW, NH);
      lit(g, () => glow(g, 520, 60, 380, "255,230,160", 0.22));
      tufts(g, 190, 5, "#4a7a32", "#6a9a48");
      seed(17);
      for (let i = 0; i < 150; i++) {
        const x = r() * NW;
        const y = r() * NH;
        const c = ["#ffe46a", "#ffffff", "#5a8af0", "#e8435a", "#ffffff", "#c070e0"][Math.floor(r() * 6)];
        if (((x - PX) / (PRX + 14)) ** 2 + ((y - PY) / (PRY + 10)) ** 2 < 1) continue;
        E(g, x, y, 2, 1.6, c);
        E(g, x, y, 0.7, 0.7, "#ffd84a");
      }
      E(g, 385, 205, 150, 46, "rgba(30,50,20,0.28)");
      E(g, PX, PY, PRX + 8, PRY + 5, "rgba(120,90,50,0.35)");
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * TAU;
        const k = 1 + 0.04 * Math.sin(a * 5) + 0.03 * Math.sin(a * 9);
        const x = PX + Math.cos(a) * PRX * k;
        const y = PY + Math.sin(a) * PRY * k;
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.closePath();
      const pg = g.createRadialGradient(PX, PY, 4, PX, PY, PRX);
      pg.addColorStop(0, "#0c0a0a");
      pg.addColorStop(1, "#2a2420");
      g.fillStyle = pg;
      g.fill();
      g.strokeStyle = OL;
      g.lineWidth = 1.2;
      g.stroke();
      g.strokeStyle = "#8a7a4a";
      g.lineWidth = 1.1;
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU;
        const x = PX + Math.cos(a) * (PRX + 4);
        const y = PY + Math.sin(a) * (PRY + 3);
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 2, y - 5, x + 4, y - 4);
        g.stroke();
      }
      // the old hawthorn: a gnarled trunk, a burr, roots, boughs up into a white crown
      E(g, 375, 232, 26, 8, "rgba(0,0,0,0.3)");
      P(g, "M346 234 C352 228 360 226 362 214 C366 198 352 188 360 170 C366 156 358 146 366 134 L392 132 C398 146 388 156 396 170 C404 186 392 200 398 214 C400 226 410 230 418 234 C404 238 392 232 384 236 C376 240 360 232 346 234 Z", "#5a4430", OL, 1.3);
      P(g, "M366 228 C372 206 360 190 370 170 M384 226 C388 206 380 190 388 172 M375 196 C381 188 379 180 383 172", null, "#3a2a1c", 1);
      E(g, 377, 186, 4, 2.6, "#3a2a1c");
      const bo = "M370 146 C350 132 328 140 300 130 M388 142 C410 128 438 136 470 124 M378 138 C374 120 384 108 376 96 M372 152 C356 150 338 160 318 152";
      P(g, bo, null, OL, 6);
      P(g, bo, null, "#5a4430", 3.6);
      for (const [x, y, R] of crown) E(g, x, y, R + 1.6, R * 0.78 + 1.6, OL);
      for (const [x, y, R] of crown) E(g, x, y, R, R * 0.78, "#e8e0d8");
      for (const [x, y, R] of crown) E(g, x - R * 0.18, y - R * 0.2, R * 0.72, R * 0.5, "#fbf8f2");
      seed(77);
      for (let i = 0; i < 260; i++) {
        const [x, y, R] = crown[Math.floor(r() * crown.length)];
        const a = r() * TAU;
        const d = Math.sqrt(r()) * R * 0.9;
        E(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.78, 1.3, 1.1, r() < 0.25 ? "#f4c8d4" : r() < 0.5 ? "#9aba6a" : "#ffffff");
      }
      // her basket of flowers
      g.save();
      g.translate(364, 338);
      P(g, "M-9 0 C-9 -7 9 -7 9 0 Z", "#a87a44", OL, 1);
      for (const [c, a] of [["#ffe46a", -5], ["#e8435a", -1], ["#ffffff", 3], ["#c070e0", 6]] as [string, number][]) E(g, a, -6, 2, 1.6, c);
      P(g, "M-8 -3 C-6 -12 6 -12 8 -3", null, OL, 1.2);
      g.restore();
    },
    live(g: G, t: number) {
      const dt = Math.min(0.05, Math.max(0, t - last));
      last = t;
      for (const p of grey) E(g, p[0], p[1], 2.4, 1.4, "#7a7670", p[2]);
      for (const rg of rings) {
        rg.r += dt * 28;
        const a = Math.max(0, 1 - rg.r / 80);
        g.save();
        g.beginPath();
        g.ellipse(PX, PY, PRX, PRY, 0, 0, TAU);
        g.clip();
        g.strokeStyle = `rgba(0,0,0,${(0.7 * a).toFixed(2)})`;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(PX, PY, rg.r, rg.r * 0.4, 0, 0, TAU);
        g.stroke();
        g.restore();
      }
      for (let i = rings.length - 1; i >= 0; i--) if (rings[i].r >= 80) rings.splice(i, 1);
      aine(g, 300, 326, { t, side: 1 });
      woman(g, 330, 322, { kneel: true, hair: "#6a2a14", t });
      hands(g, 300 + 8.5 * 1.15, 326 - 17.5 * 1.15, 322, 296);
      if (Math.random() < dt * 7) {
        const [x, y, R] = crown[Math.floor(Math.random() * crown.length)];
        petals.push({ x: x + (Math.random() - 0.5) * R, y: y + R * 0.3, ty: y + 120 + Math.random() * 130, ph: Math.random() * 6 });
      }
      for (const p of petals) {
        p.y += dt * (16 + 4 * Math.sin(t * 2 + p.ph));
        p.x += dt * (10 + 12 * Math.sin(t * 1.3 + p.ph));
        if (p.y >= p.ty) {
          p.done = true;
          if (inPatch(p.x, p.y) && grey.length < 120) grey.push([p.x, p.y, p.ph]);
        }
        g.save();
        g.translate(p.x, p.y);
        g.rotate(Math.sin(t * 4 + p.ph));
        E(g, 0, 0, 2.4, 1.4, "#fffaf4");
        g.restore();
      }
      for (let i = petals.length - 1; i >= 0; i--) if (petals[i].done) petals.splice(i, 1);
      // the first petal: slowly, and onto the bare earth; a dark ring goes out from it
      firstT -= dt;
      if (firstT <= 0 && !first) first = { t: 0 };
      if (first) {
        first.t += dt;
        const k = Math.min(1, first.t / 6);
        const x = PX - 60 + 60 * k + Math.sin(first.t * 1.6) * 22 * (1 - k);
        const y = 150 + (PY - 150) * k;
        lit(g, () => glow(g, x, y, 18, "255,240,220", 0.55));
        g.save();
        g.translate(x, y);
        g.rotate(Math.sin(first.t * 2.2) * 0.8);
        E(g, 0, 0, 4.2, 2.4, "#ffffff");
        g.strokeStyle = "#f0b8c8";
        g.lineWidth = 0.8;
        g.stroke();
        g.restore();
        if (k >= 1) {
          rings.push({ r: 4 });
          grey.push([PX, PY, 0]);
          first = null;
          firstT = 7;
        }
      }
      vignette(g, "20,30,14");
    },
  };
})();

/* ======================= 6 · The voice below: the dog growls at the mouth in the ground ======================= */
const VOICE = (() => {
  const CX2 = 452;
  const CY2 = 300;
  const inCrack = (x: number, y: number) => Math.abs(x - CX2) < 150 && Math.abs(y - CY2) < 50;
  const motes = [...Array(26)].map(() => ({ x: CX2 + (Math.random() - 0.5) * 180, p: Math.random() }));
  function lens(g: G, rx: number, up: number, dn: number) {
    g.beginPath();
    g.moveTo(CX2 - rx, CY2);
    g.bezierCurveTo(CX2 - rx * 0.5, CY2 - up, CX2 + rx * 0.5, CY2 - up, CX2 + rx, CY2);
    g.bezierCurveTo(CX2 + rx * 0.5, CY2 + dn, CX2 - rx * 0.5, CY2 + dn, CX2 - rx, CY2);
    g.closePath();
  }
  const roots = `M${CX2 - 118} ${CY2 - 2} c-10 -6 -14 2 -20 -4 M${CX2 - 100} ${CY2 + 16} c-4 10 -12 8 -14 16 M${CX2 + 112} ${CY2 - 4} c10 -8 16 0 22 -6 M${CX2 + 96} ${CY2 + 18} c6 8 14 6 16 14 M${CX2 - 30} ${CY2 - 20} c-2 -8 4 -10 2 -16 M${CX2 + 40} ${CY2 + 28} c4 6 0 10 4 14`;
  function pen(g: G, front: boolean) {
    for (let i = 0; i < 14; i++) {
      const a0 = (i / 14) * TAU;
      const a1 = ((i + 1) / 14) * TAU;
      const m = (a0 + a1) / 2;
      if (Math.sin(m) > 0 !== front) continue;
      for (const h of [-20, -13, -6]) {
        g.beginPath();
        g.moveTo(600 + Math.cos(a0) * 84, 104 + Math.sin(a0) * 30 + h);
        g.lineTo(600 + Math.cos(a1) * 84, 104 + Math.sin(a1) * 30 + h);
        g.strokeStyle = OL;
        g.lineWidth = 4.4;
        g.stroke();
        g.strokeStyle = "#a8844e";
        g.lineWidth = 2.6;
        g.stroke();
      }
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      if (Math.sin(a) > 0 !== front) continue;
      const x = 600 + Math.cos(a) * 84;
      const y = 104 + Math.sin(a) * 30;
      g.fillStyle = "#5a3e26";
      g.fillRect(x - 2, y - 24, 4, 24);
      g.strokeStyle = OL;
      g.lineWidth = 1;
      g.strokeRect(x - 2, y - 24, 4, 24);
    }
  }
  return {
    ground(g: G, a: SceneArt) {
      g.fillStyle = "#5a8a3e";
      g.fillRect(0, 0, NW, NH);
      tufts(g, 150, 6, "#4a7a32", "#6a9a48");
      seed(91);
      for (let c = 0; c < 46; c++) {
        const cx = r() * NW;
        const cy = r() * NH;
        const n = 4 + Math.floor(r() * 9);
        const col = ["#ffffff", "#ffe46a", "#c070e0", "#5a8af0", "#e8435a", "#ff9ac0"][Math.floor(r() * 6)];
        for (let i = 0; i < n; i++) {
          const x = cx + (r() - 0.5) * 30;
          const y = cy + (r() - 0.5) * 14;
          if (!inCrack(x, y)) {
            E(g, x, y, 2, 1.6, col);
            E(g, x, y, 0.7, 0.7, "#ffd84a");
          }
        }
      }
      dots(g, 220, 92, ["#ffffff", "#ffe46a", "#ffffff", "#c070e0"], 0, inCrack);
      // the mouth in the ground: torn earth, roots, and the dark
      E(g, CX2, CY2 + 6, 150, 40, "rgba(40,26,14,0.35)");
      lens(g, 140, 44, 50);
      g.fillStyle = "#6a4a2a";
      g.fill();
      g.strokeStyle = OL;
      g.lineWidth = 1.4;
      g.stroke();
      lens(g, 126, 34, 40);
      g.fillStyle = "#8a6438";
      g.fill();
      lens(g, 110, 26, 32);
      g.fillStyle = "#050806";
      g.fill();
      g.strokeStyle = OL;
      g.lineWidth = 1.6;
      g.stroke();
      P(g, roots, null, OL, 3);
      P(g, roots, null, "#7a5432", 1.6);
      void a;
    },
    live(g: G, t: number, a: SceneArt) {
      const br = 0.5 + 0.5 * Math.sin(t * 1.6);
      g.save();
      lens(g, 110, 26, 32);
      g.clip();
      g.translate(CX2, CY2 + 8);
      g.scale(1, 0.18);
      const gg = g.createRadialGradient(0, 0, 2, 0, 0, 90);
      gg.addColorStop(0, `rgba(170,255,120,${(0.75 + 0.25 * br).toFixed(2)})`);
      gg.addColorStop(0.5, "rgba(50,170,50,0.45)");
      gg.addColorStop(1, "rgba(5,30,10,0)");
      g.fillStyle = gg;
      g.fillRect(-120, -120, 240, 240);
      g.restore();
      lit(g, () => {
        const beam = g.createLinearGradient(0, CY2, 0, CY2 - 150);
        beam.addColorStop(0, `rgba(140,255,110,${(0.12 + 0.06 * br).toFixed(2)})`);
        beam.addColorStop(1, "rgba(140,255,110,0)");
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(CX2 - 70, CY2);
        g.lineTo(CX2 + 70, CY2);
        g.lineTo(CX2 + 100, CY2 - 150);
        g.lineTo(CX2 - 100, CY2 - 150);
        g.closePath();
        g.fill();
        glow(g, CX2, CY2 + 4, 90, "125,255,90", 0.14 + 0.06 * br);
        for (const m of motes) {
          const f = (t * 0.18 + m.p) % 1;
          const x = m.x + Math.sin(t * 1.3 + m.p * 9) * 8;
          const y = CY2 - f * 150;
          E(g, x, y, 1.4, 1.4, `rgba(200,255,170,${(0.85 * (1 - f)).toFixed(2)})`);
          glow(g, x, y, 7, "125,255,90", 0.3 * (1 - f));
        }
        for (let k = 0; k < 3; k++) {
          const f = (t * 0.3 + k / 3) % 1;
          g.strokeStyle = `rgba(190,255,170,${(0.3 * (1 - f)).toFixed(2)})`;
          g.lineWidth = 1.3;
          g.beginPath();
          g.ellipse(CX2, CY2, 120 + f * 110, 30 + f * 44, 0, 0, TAU);
          g.stroke();
        }
      });
      const tr = a.land.tree;
      const it: Item[] = [];
      it.push([190, () => {
        E(g, 176, 190, 104, 16, "rgba(0,0,0,0.3)");
        spr(g, a.cott[0], 170, 190, 1.55);
      }]);
      it.push([214, () => spr(g, tr[0], 42, 214, 1.5)]);
      it.push([176, () => spr(g, tr[2 % tr.length], 338, 176, 1.45)]);
      it.push([392, () => spr(g, tr[1 % tr.length], 664, 392, 1.5)]);
      it.push([396, () => spr(g, tr[2 % tr.length], 70, 396, 1.35)]);
      it.push([196, () => {
        lit(g, () => glow(g, 190, 176, 50, "255,200,120", 0.4));
        woman(g, 180, 196, { hair: "#6a2a14", t });
        aine(g, 204, 200, { t, side: -1 });
        handInHand(g, 180, 196, 204, 200, 1);
      }]);
      it.push([214, () => dog(g, 250, 214, t, false)]);
      it.push([110, () => {
        E(g, 600, 107, 78, 26, "#6a9a4a");
        pen(g, false);
        for (const [x, y, f] of [[566, 90, 1], [630, 92, -1], [612, 110, 1]]) goat(g, x + Math.sin(t * 0.6 + x) * 3, y + 14, f, f > 0 ? "#d8cfc0" : "#e6dfcc");
        pig(g, 580, 122);
        pen(g, true);
      }]);
      sorted(it);
      lit(g, () => {
        const dawn = g.createLinearGradient(NW, 0, 0, NH);
        dawn.addColorStop(0, "rgba(255,190,140,0.2)");
        dawn.addColorStop(1, "rgba(120,120,200,0.04)");
        g.fillStyle = dawn;
        g.fillRect(0, 0, NW, NH);
      });
      vignette(g, "18,16,26");
    },
  };
})();

export { BLOSSOM, E, HALL, OL, P, TAU, VOICE, aine, handInHand, bareTree, bush, child, doe, dog, dots, glow, goat, hands, hare, iris, lit, man, r, ribbon, seed, sheep, sorted, spr, tufts, vignette, woman };
export type { G, Item };
