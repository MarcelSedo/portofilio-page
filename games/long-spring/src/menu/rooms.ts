// @ts-nocheck
/** the pictures inside the pages of the menu: the king in his seven shapes, the turning stone, the smith, the pictures of the help */
import { SLIDES, smith } from "./lantern";
import { weave, drawKnot } from "./knot";
import { sign } from "./emblems";
import { kingFrames, KING_BOX } from "../night-art";
import { heroFrames } from "../sprites";
import { keep } from "../care";

const TAU = Math.PI * 2, INK = "#0b0f0c";
/** his seven shapes: how he is drawn, which monster he is, and when he comes */
export const WHEN_FACE = [["shadow", "hollow", "Dusk"], ["king", "collector", "Nightfall"], ["crawl", "hound", "Night"], ["maw", "spitter", "Midnight"], ["wolf", "burrower", "The wolf’s hour"], ["hands", "hands", "Before dawn"], ["colossus", "colossus", "Morning"]] as const;
const big = {}, small = {}, heroes = new Map();
keep(() => { for (const k in big) delete big[k]; for (const k in small) delete small[k]; heroes.clear(); discC = null; });
const large = (f) => (big[f] ??= kingFrames(5, f)), little = (f) => (small[f] ??= kingFrames(3, f));
export function paintBeast(g, w, h, t, still, f, known) {
  const B = KING_BOX[f], k = Math.min((h - 24) / B.h, (w - 16) / B.w), s = large(f)[still ? 0 : Math.floor(t * 4) % 4], r = Math.min(w, h) * .5;
  const q = g.createRadialGradient(w / 2, h * .5, r * .08, w / 2, h * .5, r); q.addColorStop(0, "rgba(255,232,190,.62)"); q.addColorStop(1, "rgba(255,220,170,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(8,4,8,.55)"; g.beginPath(); g.ellipse(w / 2, h - 16, B.w * k * .42, Math.min(15, h * .04), 0, 0, TAU); g.fill(); if (!known) g.filter = "brightness(0)"; g.drawImage(s.c, w / 2 - s.ax * k, h - 12 - s.ay * k, s.w * k, s.h * k); g.filter = "none";
}
export function faceStone(g, w, f, lit, known) {
  const i = WHEN_FACE.findIndex((x) => x[0] === f), z = w / 104; g.scale(z, z); g.translate(52, 52); g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.fillStyle = lit ? "#5a2018" : "#26302c"; g.fill(); const b = g.createRadialGradient(0, -6, 4, 0, 0, 44); b.addColorStop(0, lit ? "rgba(255,190,110,.9)" : "rgba(190,200,170,.36)"); b.addColorStop(1, "rgba(40,20,20,0)"); g.fillStyle = b; g.fill(); g.save(); g.clip();
  const sp = little(f)[0], k = [.72, .74, .98, .62, .98, .8, .5][i], y = [58, 60, 40, 50, 40, 34, 52][i]; if (!known) g.filter = "brightness(0)"; g.drawImage(sp.c, -sp.ax * k, y - sp.ay * k, sp.w * k, sp.h * k); g.restore(); g.filter = "none";
  const n = weave(28, 2, (a, d) => (d <= 0 || d >= 2 ? "H" : null), 1, { wrap: true, map: (x, d) => { const a = x / 28 * TAU, q = 41 + d / 2 * 8; return [Math.cos(a) * q, Math.sin(a) * q]; } }); drawKnot(g, n, 3.6, lit ? ["#ffd970", "#ffb84a"] : ["#a5853e", "#6f8078"], "#10140f", "rgba(255,255,255,.3)");
}
  let discC = null;
const disc = () => { if (discC) return discC; discC = document.createElement('canvas'); discC.width = discC.height = 880; const g = discC.getContext('2d'); g.scale(2, 2); const c = 220; g.beginPath(); g.arc(c, c, 214, 0, TAU); const q = g.createRadialGradient(c, c, 20, c, c, 214); q.addColorStop(0, '#56625a'); q.addColorStop(1, '#2c3632'); g.fillStyle = q; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); const k = weave(72, 4, (i, j) => (j <= 0 || j >= 4 ? 'H' : j === 2 && i % 9 === 1 ? 'V' : null), 1, { wrap: true, map: (x, y) => { const a = x / 72 * TAU, r = 164 + y / 4 * 42; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; } }); drawKnot(g, k, 7, ['#c9a24a', '#4f9a86'], '#10140f', 'rgba(255,255,255,.3)'); g.translate(c, c); g.scale(2.9, 2.9); g.strokeStyle = '#141b18'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke(sign('tri'));  return discC; };
export function paintTurn(g, w, h, t, still, rider, mount, look, locked) {
  const k = Math.min(w / 452, h / 452), x = w / 2, y = h - 92 * k, s = .32;
  g.fillStyle = "rgba(6,8,10,.45)"; g.beginPath(); g.ellipse(x, y + 26 * k, 222 * k, 66 * k, 0, 0, TAU); g.fill(); for (let d = 18; d > 0; d -= 1) { g.fillStyle = d > 16 ? INK : "#1e2624"; g.beginPath(); g.ellipse(x, y + d * k, 216 * k, 216 * s * k, 0, 0, TAU); g.fill(); }
  g.save(); g.translate(x, y); g.scale(k, s * k); g.rotate(still ? 0 : t * .3); g.drawImage(disc(), -220, -220, 440, 440); g.restore();
  const id = rider + mount + JSON.stringify(look); if (!heroes.has(id)) { if (heroes.size > 6) heroes.clear(); heroes.set(id, heroFrames(4, rider, mount, look)); } const f = heroes.get(id)[still ? 0 : Math.floor(t * 9) % 8], z = 2.7 * k;
  if (locked) g.filter = "brightness(.1)"; g.fillStyle = "rgba(6,8,10,.4)"; g.beginPath(); g.ellipse(x, y + 2, 60 * k, 16 * k, 0, 0, TAU); g.fill(); g.drawImage(f.c, x - f.ax * z, y + 12 * k - f.ay * z, f.w * z, f.h * z); g.filter = "none";
}
export function paintSmith(g, w, h, t, still) {
  const k = Math.min(w / 330, h / 225); g.translate(w / 2 - 150 * k, h); g.scale(k, k); const q = g.createRadialGradient(236, -74, 6, 236, -74, 170); q.addColorStop(0, "rgba(255,216,140,.95)"); q.addColorStop(.4, "rgba(255,140,60,.5)"); q.addColorStop(1, "rgba(255,110,40,0)"); g.fillStyle = q; g.fillRect(-400, -400, 1200, 400);
  g.translate(150, 0); g.scale(1.2, 1.2); smith(g, still ? 2 : Math.floor(t * 10), { ink: "#180a08" });
}
export function helpPicture(g, w, h, t, still, n) {
  const S = SLIDES[n], k = Math.min(w / 300, h / 340), arch = () => { g.beginPath(); g.moveTo(-138, 160); g.lineTo(-138, -40); g.bezierCurveTo(-132, -108, -62, -124, 0, -158); g.bezierCurveTo(62, -124, 132, -108, 138, -40); g.lineTo(138, 160); g.closePath(); }; g.translate(w / 2, h / 2); g.scale(k, k);
  arch(); g.save(); g.clip(); const q = g.createRadialGradient(0, 10, 10, 0, 20, 220); S.light.forEach((c, i) => q.addColorStop(i / 2, c)); g.fillStyle = q; g.fillRect(-150, -170, 300, 340); g.translate(0, 134); g.scale(.6, .6); g.fillStyle = g.strokeStyle = S.ink; const o = { ink: S.ink, eye: S.light[0], ribbon: S.ink, hole: S.light[0], far: S.light[2], R: 0 }; for (const f of S.on) f(g, still ? 2 : Math.floor(t * 10), o); g.fillStyle = S.ink; g.fillRect(-260, -4, 520, 60); g.restore();
  arch(); g.lineJoin = "round"; g.strokeStyle = "#2a160c"; g.lineWidth = 8; g.stroke(); g.strokeStyle = "#b0822c"; g.lineWidth = 3.6; g.stroke();
}
