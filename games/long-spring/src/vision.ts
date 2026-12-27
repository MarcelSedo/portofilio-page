// @ts-nocheck
/**
 * The wheel of the night, standing in the land. Small, by the road: it holds one memory. Great, across the road, three times
 * in the story: the world dims and slows, a shadow play runs in it, one sentence is said, and she rides through.
 */
import { bake, type Spr } from "./bake";
import { keep } from "./care";
import { weave, drawKnot } from "./menu/knot";
import { sign } from "./menu/emblems";
import { drawSlide } from "./night-art";
import { SLIDES, king } from "./menu/lantern";

const TAU = Math.PI * 2;
export const GREAT = 262, SMALL = 76;
export type Vision = { line: string; alt: string; light: [string, string, string]; ink: string; play: (g: CanvasRenderingContext2D, k: number, ink: string) => void };
const at = (g, x, y, s, fn) => { g.save(); g.translate(x, y); g.scale(s, Math.abs(s)); fn(); g.restore(); };
/** the three things the night has to say, by the hour that ends with them */
export const VISIONS: Record<number, Vision> = {
  1: {
    line: "He was a king, and he danced with me.",
    alt: "A great stone wheel stands across the road, full of light. In it a king and a woman dance, and other pairs turn behind them.",
    light: ["#fff6d2", "#f5c465", "#7a431d"], ink: "#23101a",
    play(g, k, ink) { for (const [x, d] of [[-160, 0], [160, 5]]) { g.globalAlpha = .42; at(g, x + Math.sin(k * .16 + d) * 12, -14, k % 16 < 8 ? 1.05 : -1.05, () => drawSlide(g, "dance", k + d, ink)); } g.globalAlpha = 1; at(g, Math.sin(k * .13) * 26, 0, (k % 28 < 14 ? 1 : -1) * 1.72, () => drawSlide(g, "dance", k, ink)); },
  },
  4: {
    line: "He drank, so that no one would ever die again.",
    alt: "The wheel again, and the light in it is green. The king lifts a cup, and as he drinks his shadow grows and grows behind him.",
    light: ["#efffd0", "#a4c864", "#26451f"], ink: "#0c140c",
    play(g, k, ink) { const q = Math.min(1, k / 46); g.globalAlpha = .34 + q * .3; at(g, 40 + q * 14, 0, .8 + q * .95, () => { g.translate(226, 14); king(g, k, { ink, R: 0, eye: "#efffd0" }); }); g.globalAlpha = 1; at(g, -40, 0, 1.9, () => drawSlide(g, "cup", k, ink)); },
  },
  8: {
    line: "So I took my daughter, and we ran.",
    alt: "The wheel is cold and blue. A woman runs through it with her child in her arms, and the king comes after them with long hands.",
    light: ["#f2faff", "#8fbfe4", "#1b3966"], ink: "#081226",
    play(g, k, ink) { const x = Math.sin(k * .06) * 18; at(g, 78 + x, 0, 1.6, () => drawSlide(g, "flight", k, ink)); at(g, -62 + x * 1.5, 0, 1.18, () => { g.translate(150, 14); king(g, k, { ink, R: 0, eye: "#f2faff" }); }); },
  },
};

let store = new Map();
keep(() => { store = new Map(); });
const kept = (key, fn) => { let s = store.get(key); if (!s) store.set(key, (s = fn())); return s; };
/** the ring of stone, half in the ground; 0,0 is the middle of its foot */
export const wheelArt = (S: number, r: number, snow: boolean): Spr => kept(`w${r}${snow}@${S.toFixed(2)}`, () => {
  const b = r * .2, R1 = r + b, up = R1 + 26, big = r > 150;
  return bake(S, R1 * 2 + 40, up + 40, R1 + 20, up, (g) => {
    let sd = 77; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    g.save(); g.beginPath(); g.rect(-R1 - 20, -up, R1 * 2 + 40, up + 8); g.clip();
    const ring = (a, c) => { g.beginPath(); g.arc(0, 0, c, 0, TAU); g.arc(0, 0, a, 0, TAU, true); };
    ring(r, R1); g.fillStyle = "#0b0f0c"; g.lineWidth = big ? 9 : 5; g.strokeStyle = "#0b0f0c"; g.stroke(); const q = g.createRadialGradient(0, 0, r, 0, 0, R1); q.addColorStop(0, "#36423c"); q.addColorStop(.5, "#5d6b62"); q.addColorStop(1, "#303b36"); g.fillStyle = q; g.fill();
    g.save(); g.clip(); for (let i = 0; i < r * 5; i++) { const a = -rnd() * Math.PI, d = r + rnd() * b; g.fillStyle = rnd() < .5 ? "rgba(6,10,8,.26)" : "rgba(210,225,205,.12)"; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 1 + rnd() * (big ? 4 : 2), .8 + rnd(), rnd() * 3, 0, TAU); g.fill(); } g.restore();
    const n = big ? 84 : 48, rows = big ? 4 : 2, k = weave(n, rows, (i, j) => (j <= 0 || j >= rows ? "H" : rows === 4 && j === 2 && i % 7 === 1 ? "V" : null), 1, { wrap: true, map: (x, y) => { const a = x / n * TAU, d = r + b * .16 + y / rows * b * .68; return [Math.cos(a) * d, Math.sin(a) * d]; } });
    drawKnot(g, k, big ? 6.4 : 3, ["#e3b750", big ? "#7fb8a4" : "#e3b750"], "#121710", "rgba(255,255,255,.35)");
    g.strokeStyle = "#d8b45a"; g.lineWidth = big ? 2 : 1.2; for (const d of [r + b * .08, R1 - b * .08]) { g.beginPath(); g.arc(0, 0, d, 0, TAU); g.stroke(); }
    if (big) for (let i = 0; i < 5; i++) { const a = -Math.PI * (.1 + i * .2), x = Math.cos(a) * (r + b / 2), y = Math.sin(a) * (r + b / 2); g.fillStyle = "#1b2420"; g.beginPath(); g.arc(x, y, b * .42, 0, TAU); g.fill(); g.strokeStyle = "#f0cb6a"; g.lineWidth = 2.4; g.stroke(); g.save(); g.translate(x, y); g.scale(.42, .42); g.lineCap = "round"; g.lineWidth = 5; g.stroke(sign("tri")); g.restore(); }
    // moss, or snow, on its shoulders
    const G = snow ? ["#aebccf", "#d3dfec", "#f0f5fa", "#ffffff"] : ["#2f4a22", "#4a702e", "#6a963c", "#92ba54"]; for (let i = 0; i < (big ? 90 : 40); i++) { const a = snow ? -Math.PI / 2 + (rnd() - .5) * 2.1 : -rnd() * Math.PI, d = R1 + (rnd() - .6) * (big ? 9 : 4); if (!snow && Math.sin(a * 5 + 1) < -.1) continue; for (let l = 0; l < 4; l++) { g.fillStyle = G[l]; g.beginPath(); g.arc(Math.cos(a) * d + (rnd() - .5) * 3, Math.sin(a) * d - l * (big ? 1.8 : 1), (big ? 8 : 4) * (1 - l * .2) * (.6 + rnd() * .5), 0, TAU); g.fill(); } }
    g.restore();
    // it stands in the earth: a bank of grass or snow at each foot
    for (const d of [-1, 1]) for (let i = 0; i < (big ? 46 : 22); i++) { const x = d * (r - 6 + rnd() * (b + 12)), h = 4 + rnd() * (big ? 14 : 8), l = (rnd() - .5) * 8; if (snow) { g.fillStyle = G[2]; g.beginPath(); g.ellipse(x, 5, 8, 4, 0, 0, TAU); g.fill(); } else { g.strokeStyle = G[Math.floor(rnd() * 3)]; g.lineWidth = 1.6; g.lineCap = "round"; g.beginPath(); g.moveTo(x, 8); g.quadraticCurveTo(x + l * .2, 8 - h * .6, x + l, 8 - h); g.stroke(); } }
  });
});
/** the lit glass inside a ring of radius r, 0,0 the middle of the foot; `fig` draws the shadows in it */
export function glass(g, r, light, a, t, still, fig) {
  g.save(); g.globalAlpha *= a; g.beginPath(); g.arc(0, 0, r + 1, Math.PI, 0); g.lineTo(r + 1, 6); g.lineTo(-r - 1, 6); g.closePath(); g.clip();
  const fl = still ? 1 : .95 + .05 * Math.sin(t * 19) * Math.sin(t * 5.3), q = g.createRadialGradient(0, -r * .5, r * .04, 0, -r * .42, r * 1.06); light.forEach((c, i) => q.addColorStop([0, .5, 1][i], c)); g.fillStyle = q; g.fillRect(-r - 2, -r - 2, r * 2 + 4, r + 10);
  g.strokeStyle = light[2]; const was = g.globalAlpha; g.globalAlpha = was * .2; for (let d = r * .16; d < r * 1.3; d += r * .13) { g.lineWidth = r * .018; g.beginPath(); g.arc(0, -r * .5, d, 0, TAU); g.stroke(); } g.globalAlpha = was;
  fig(); g.fillStyle = `rgba(20,8,10,${((1 - fl) * 1.4).toFixed(3)})`; g.fillRect(-r - 2, -r - 2, r * 2 + 4, r + 10);
  const vg = g.createRadialGradient(0, 0, r * .62, 0, 0, r); vg.addColorStop(0, "rgba(14,6,10,0)"); vg.addColorStop(1, "rgba(14,6,10,.55)"); g.fillStyle = vg; g.fillRect(-r - 2, -r - 2, r * 2 + 4, r + 10); g.restore();
}
/** the light of each small wheel, by the hour */
export const SMALL_LIGHT: Record<number, [string, string, string]> = { 0: SLIDES[0].light, 1: ["#fff0c8", "#f2a45a", "#6a2c1a"], 3: ["#f4f9ff", "#9fc0e4", "#27406e"], 4: ["#f0ffd8", "#9cc070", "#27401f"], 8: ["#f4faff", "#94b4cc", "#22405a"], 10: ["#fff0f4", "#c0a0cc", "#3a2a58"], 11: ["#fffbe0", "#f6cf7a", "#a8602c"] };
/** a sprite with a thin edge of light round it, so that a dark figure stands out from dark land */
export function rimmed(s: Spr, colour: string, px: number, S: number): Spr {
  const p = Math.ceil(px * S) + 1, w = s.c.width + p * 2, h = s.c.height + p * 2, mk = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, a = mk(), g = a.getContext("2d");
  for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; g.drawImage(s.c, p + Math.cos(q) * px * S, p + Math.sin(q) * px * S); } g.globalCompositeOperation = "source-in"; g.fillStyle = colour; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over"; g.drawImage(s.c, p, p);
  return { c: a, w: s.w + p * 2 / S, h: s.h + p * 2 / S, ax: s.ax + p / S, ay: s.ay + p / S };
}
