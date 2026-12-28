// @ts-nocheck
/**
 * The rot: the king's own land, eating hers. It starts from a heart of thorns and spreads plate by plate; the ground, the
 * trees and the stones are its. What hunts her runs faster on it. Broken at the heart, it gives everything back, in flower.
 */
import { rng } from "./rand";
import { keep } from "./care";
import type { Spr } from "./bake";
const TAU = Math.PI * 2, SQ = 0.8, INK = "#150d1c";
export type Blight = { x: number; y: number; R: number; /** how far it will spread */ max: number; seed: number; /** how far spring has come back from the broken heart */ heal: number; broken?: boolean };
const wave = (b, a) => { const p = b.seed; return 1 + .15 * Math.sin(2 * a + p) + .11 * Math.sin(3 * a + p * 2.3) + .075 * Math.sin(7 * a + p * 1.7) + .05 * Math.sin(12 * a + p * 3.1) + .03 * Math.sin(23 * a + p); };
/** how sick a place is: below 0 not yet, 1 at the heart. Where spring has come back it is far below 0 */
export function sick(b: Blight, x: number, y: number) { if (b.R < 5) return -1; const dx = x - b.x, dy = (y - b.y) / SQ, d = Math.hypot(dx, dy), w = wave(b, Math.atan2(dy, dx)); const k = 1 - d / (b.R * w); return b.heal > 0 ? Math.min(k, (d / (b.heal * w) - 1) * 4) : k; }
const pal = (snow) => snow ? { dry: ["#9d9cb4", "#8b88a4"], dead: ["#5d5470", "#544a67", "#665c79"], deep: ["#42384f", "#3a3147", "#4a3f58"], crack: "#3d334b", tuft: "#1d1626" } : { dry: ["#a39156", "#8f7f54"], dead: ["#5c4d58", "#524550", "#675762"], deep: ["#41343f", "#392d3a", "#4b3d48"], crack: "#3e3240", tuft: "#1f161f" };
function paint(g, b: Blight, snow, veins) {
  const P = pal(snow), r = rng(Math.floor(b.seed * 1000)); g.save(); g.lineCap = g.lineJoin = "round";
  // the ground turns plate by plate: the nearer the heart, the sooner. So it has no outline, it frays
  const sx = 30, sy = 21, W = Math.min(900, b.R * 1.75), H = W * SQ, cells = [];
  for (let j = Math.floor(-H / sy); j <= H / sy; j++) for (let i = Math.floor(-W / sx); i <= W / sx; i++) { const q = rng((i * 7331 + j * 91757 + 9e7) >>> 0), x = (i + (j & 1 ? .5 : 0)) * sx + (q() - .5) * 13, y = j * sy + (q() - .5) * 10; const k = sick(b, b.x + x, b.y + y); if (k < -.3) continue; cells.push({ x, y, k, h: q(), c: Math.floor(q() * 3), o: q() * 6, n: 6 + Math.floor(q() * 3), z: q() }); }
  const plate = (c, w) => { const q = rng((c.o * 1e6) >>> 0); for (let m = 0; m <= c.n; m++) { const a = c.o + m / c.n * TAU, z = m === c.n ? c.f : .84 + q() * .34; if (!m) c.f = z; g[m ? "lineTo" : "moveTo"](c.x + Math.cos(a) * w * z, c.y + Math.sin(a) * w * z * .72); } g.closePath(); };
  const lay = (test, w, col) => { g.fillStyle = col; g.beginPath(); for (const c of cells) if (test(c)) plate(c, w(c)); g.fill("nonzero"); };
  g.globalAlpha = .55; lay((c) => c.k + .3 > c.h * .32, () => 24, P.dry[0]); lay((c) => c.k + .17 > c.h * .26, () => 21, P.dry[1]); g.globalAlpha = 1;
  const dead = (c) => c.k > (c.h - .5) * .26 - .02, deep = (c) => c.k > .4 + (c.h - .5) * .3; lay(dead, () => 25.5, P.tuft); lay(dead, () => 23.6, P.crack); for (let q = 0; q < 3; q++) lay((c) => dead(c) && c.c === q, () => 21.6, P.dead[q]); lay(deep, () => 23, "#2a2030"); for (let q = 0; q < 3; q++) lay((c) => deep(c) && c.c === q, () => 20.6, P.deep[q]);
  // from the heart run veins, with the king's fire in them; some go out past the edge and end in a curl
  const V = 8; if (b.heal <= 0) for (let i = 0; i < V; i++) { let d = i / V * TAU + r() * .5, x = 0, y = 0; const Q = [[0, 0]], out = .85 + r() * .4, a0 = d; for (let q = 0; q < 60; q++) { d += (r() - .5) * .8 + (a0 - d) * .2; x += Math.cos(d) * 11; y += Math.sin(d) * 11 * SQ; Q.push([x, y]); if (sick(b, b.x + x, b.y + y) < 1 - out - .06) break; } const c = r() < .5 ? 1 : -1; for (let q = 0; q < 19; q++) { d += c * (.18 + q * .016); const s = 5.6 - q * .23; x += Math.cos(d) * s; y += Math.sin(d) * s * SQ; Q.push([x, y]); }
    veins.push(Q); const n = Q.length; for (const [w, k, al] of [[12, "#150d1c", 1], [7.4, "#3d2f4a", 1], [2.2, "#80698f", .8]]) { g.strokeStyle = k; g.globalAlpha = al; for (let q = 1; q < n; q++) { g.lineWidth = Math.max(.9, w * (1 - q / n * .78)); g.beginPath(); g.moveTo(...Q[q - 1]); g.lineTo(...Q[q]); g.stroke(); } } g.globalAlpha = 1; }
  // dead grass; thorns further in
  for (const c of cells) if (c.k > .02 && c.z > .72) { const h = 7 + c.h * 9; g.strokeStyle = P.tuft; g.lineWidth = 1.7; for (const l of [-5, 0, 5]) { g.beginPath(); g.moveTo(c.x, c.y); g.quadraticCurveTo(c.x + l * .3, c.y - h * .7, c.x + l * 1.5, c.y - h * (l ? .7 : 1)); g.stroke(); } } else if (c.k > .3 && c.z < .05) { g.fillStyle = "#150d1c"; g.beginPath(); g.moveTo(c.x - 6, c.y + 2); g.quadraticCurveTo(c.x - 2, c.y - 12, c.x + 9 * (c.h > .5 ? 1 : -1), c.y - 24); g.quadraticCurveTo(c.x + 4, c.y - 8, c.x + 7, c.y + 2); g.fill(); }
  // where spring came back: thick grass and flowers, most of them at the edge that is still moving
  if (b.heal > 0) for (let j = Math.floor(-b.heal * 1.2 * SQ / 13); j < b.heal * 1.2 * SQ / 13; j++) for (let i = Math.floor(-b.heal * 1.3 / 17); i < b.heal * 1.3 / 17; i++) { const q = rng((i * 4447 + j * 7919 + 4e6) >>> 0), x = i * 17 + (q() - .5) * 15, y = j * 13 + (q() - .5) * 11, d = Math.hypot(x, y / SQ) / (b.heal * wave(b, Math.atan2(y / SQ, x))); if (d > 1.02) continue; const f = q() < .1 + d * d * .5; g.strokeStyle = snow ? "#6f9a5a" : q() < .5 ? "#7da544" : "#94b850"; g.lineWidth = 1.8; for (const l of [-3, 0, 3]) { g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x + l * 1.4, y - 4 - q() * 4); g.stroke(); } if (!f) continue; g.fillStyle = ["#ffffff", "#ffd34a", "#ff9ec0", "#c8a8ff"][Math.floor(q() * 4)]; for (let m = 0; m < 5; m++) { const a = m / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 3, y - 5 + Math.sin(a) * 2.5, 2.2, 0, TAU); g.fill(); } g.fillStyle = "#c8781e"; g.beginPath(); g.arc(x, y - 5, 1.6, 0, TAU); g.fill(); }
  g.restore();
}
/** one picture of each patch, made again only when it has grown or shrunk by a step */
let pics = new Map();
export function drawBlight(g, S: number, b: Blight, x: number, y: number, snow: boolean, t: number, hot: boolean) {
  if (b.R < 5) return; const q = Math.min(S, 1.3), step = `${Math.round(b.R / 9)}/${Math.round(b.heal / 15)}/${snow}`; let p = pics.get(b.seed);
  if (!p || p.step !== step) {
    const w = Math.ceil(b.R * 1.72 + 56), h = Math.ceil(w * SQ + 10), c = p?.c ?? document.createElement("canvas"), W = Math.ceil(w * 2 * q), H = Math.ceil(h * 2 * q); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } else c.getContext("2d").clearRect(0, 0, W, H);
    const k = c.getContext("2d"); k.setTransform(q, 0, 0, q, w * q, h * q); p = { step, c, w, h, veins: [] }; paint(k, b, snow, p.veins); pics.set(b.seed, p); if (pics.size > 5) pics.delete(pics.keys().next().value);
  }
  g.drawImage(p.c, x - p.w, y - p.h, p.w * 2, p.h * 2); if (b.heal > 0) return;
  // the king's fire in the veins; when something of his runs on them it blazes
  g.save(); g.translate(x, y); g.lineCap = g.lineJoin = "round"; p.veins.forEach((Q, i) => { const u = hot ? 1 : .5 + .5 * Math.sin(t * 2 + i), n = Math.floor(Q.length * (hot ? .8 : .5)); for (const [w, c, a] of [[hot ? 5 : 3, "#c2323f", .5 + .5 * u], [hot ? 2.2 : 1.2, "#ffab66", u]]) { g.strokeStyle = c; g.globalAlpha = a; g.lineWidth = w; g.beginPath(); for (let q = 0; q < n; q++) g[q ? "lineTo" : "moveTo"](...Q[q]); g.stroke(); } }); g.restore();
}
/** the heart: a crown of thorns that has pushed up out of the ground, with an ember in it */
export function drawHeart(g, x, y, k, t) {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = g.lineJoin = "round"; const B = [[-20, 4, -44, -30, -14, -62, 6, -84], [18, 4, 46, -26, 20, -58, 26, -92], [-8, 6, -22, -24, 12, -44, -20, -96], [8, 6, 24, -20, -14, -40, -34, -66], [0, 6, 6, -30, 36, -40, 44, -62]];
  g.fillStyle = `rgba(255,96,60,${.4 + .2 * Math.sin(t * 2)})`; g.beginPath(); g.ellipse(0, -30, 17, 21, 0, 0, TAU); g.fill(); g.fillStyle = "#ffc27a"; g.beginPath(); g.ellipse(0, -28, 7, 10, 0, 0, TAU); g.fill();
  for (const [w, c, o] of [[13, INK, 0], [8.6, "#3d2d4c", 0], [2.4, "#8d76a4", -2]]) for (const q of B) { let px = q[0], py = q[1]; for (let i = 1; i <= 14; i++) { const u = i / 14, v = 1 - u, X = v * v * v * q[0] + 3 * v * v * u * q[2] + 3 * v * u * u * q[4] + u * u * u * q[6], Y = v * v * v * q[1] + 3 * v * v * u * q[3] + 3 * v * u * u * q[5] + u * u * u * q[7]; g.strokeStyle = c; g.lineWidth = w * (1 - u * .8); g.beginPath(); g.moveTo(px + o, py); g.lineTo(X + o, Y); g.stroke(); if (w === 13 && i % 3 === 0) { const s = i % 2 ? 1 : -1; g.fillStyle = INK; g.beginPath(); g.moveTo(X - 3, Y + 4); g.lineTo(X + s * 14, Y - 6); g.lineTo(X + 3, Y - 4); g.fill(); } px = X; py = Y; } }
  g.restore();
}
let store = new WeakMap();
keep(() => { pics = new Map(); store = new WeakMap(); });
/** the same picture, gone the colour of the rot */
export function rotted(s: Spr): Spr { let q = store.get(s); if (!q) { const c = document.createElement("canvas"); c.width = s.c.width; c.height = s.c.height; const g = c.getContext("2d"); g.drawImage(s.c, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(52,36,64,.6)"; g.fillRect(0, 0, c.width, c.height); store.set(s, (q = { ...s, c })); } return q; }
