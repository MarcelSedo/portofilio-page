// @ts-nocheck
/**
 * The wild things: deer, hares, foxes, squirrels, hedgehogs and partridges that lift their heads, look, and are gone;
 * and the elk of light. Everything is painted once, a few pictures of each, and kept.
 */
import { bake, type Spr } from "./bake";
import { keep } from "./care";
import { spirit } from "./menu/scenes";

const TAU = Math.PI * 2, OL = "#1d1620";
export type WildId = "deer" | "fawn" | "hare" | "fox" | "squirrel" | "hedgehog" | "partridge";
export const WILD: Record<WildId, { v: number; sees: number; /** how it runs: bounds and turns */ bound: number; zig: number; n: [number, number]; say: string }> = {
  deer: { v: 235, sees: 215, bound: 17, zig: 0, n: [1, 3], say: "" },
  fawn: { v: 222, sees: 215, bound: 13, zig: 0, n: [1, 1], say: "" },
  hare: { v: 240, sees: 150, bound: 9, zig: 1, n: [1, 2], say: "" },
  fox: { v: 205, sees: 175, bound: 4, zig: 0.3, n: [1, 1], say: "" },
  squirrel: { v: 170, sees: 120, bound: 6, zig: 0.6, n: [1, 1], say: "" },
  hedgehog: { v: 0, sees: 90, bound: 0, zig: 0, n: [1, 1], say: "" },
  partridge: { v: 210, sees: 125, bound: 0, zig: 0.2, n: [3, 6], say: "" },
};
/** a smooth closed shape; a third value 1 makes a sharp corner */
function sh(g, P, fill, lw = 1.3, ol = OL) {
  const n = P.length; g.beginPath(); g.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < n; i++) { const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n], k = .17, t1 = b[2] ? [0, 0] : [(c[0] - a[0]) * k, (c[1] - a[1]) * k], t2 = c[2] ? [0, 0] : [(d[0] - b[0]) * k, (d[1] - b[1]) * k]; g.bezierCurveTo(b[0] + t1[0], b[1] + t1[1], c[0] - t2[0], c[1] - t2[1], c[0], c[1]); }
  g.closePath(); if (lw) { g.strokeStyle = ol; g.lineWidth = lw * 2; g.lineJoin = "round"; g.stroke(); } g.fillStyle = fill; g.fill();
}
const limb = (g, x, y, a, b, L, w, c) => { const kx = x + Math.sin(a) * L, ky = y + Math.cos(a) * L, fx = kx + Math.sin(b) * L, fy = ky + Math.cos(b) * L; g.lineCap = g.lineJoin = "round"; for (const [cc, ww] of [[OL, w + 2], [c, w]]) { g.strokeStyle = cc; g.lineWidth = ww; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke(); } };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
/** f: 0 feeding, 1 head up and looking, 2–5 running. All face right */
const legsOf = (g, f, P, L, w, c, c2) => { const run = f > 1, u = (f - 2) / 4 * TAU; const A = run ? [[Math.sin(u) * .95 + .1, Math.sin(u) * .7 - .5], [Math.sin(u + .7) * .95 + .1, Math.sin(u + .7) * .7 - .5], [-Math.sin(u) * .85 - .1, -Math.sin(u) * .8 - .3], [-Math.sin(u + .6) * .85 - .1, -Math.sin(u + .6) * .8 - .3]] : [[.04, -.04], [-.06, .02], [.12, -.16], [.02, -.12]]; [1, 3].forEach((i) => limb(g, P[i][0], P[i][1], A[i][0], A[i][1], L, w, c2)); return () => [0, 2].forEach((i) => limb(g, P[i][0], P[i][1], A[i][0], A[i][1], L, w, c)); };
const ART = {
  deer(g, f, s, k = 1) {
    const c = s ? "#8a7a72" : "#a8683a", c2 = s ? "#6c5f5b" : "#7c4a2c", w = "#f2e8d8"; g.scale(k, k); const front = legsOf(g, f, [[13, -21], [16, -21], [-13, -22], [-10, -22]], 10.5, 2.5, c, c2), lift = f > 1 ? -2 : 0; g.translate(0, lift);
    sh(g, [[-20, -30], [-12, -34], [4, -33], [16, -34], [20, -28], [16, -19], [2, -18], [-12, -19], [-20, -22]], c); sh(g, [[-21, -31], [-25, -27], [-22, -22], [-17, -24]], w, .8);
    const up = f !== 0, hx = up ? 25 : 28, hy = up ? -49 : -13; sh(g, up ? [[12, -33], [18, -46], [24, -50], [27, -44], [21, -27]] : [[13, -32], [24, -28], [30, -14], [24, -12], [15, -21]], c);
    g.save(); g.translate(hx, hy); g.rotate(up ? .12 : .9); sh(g, [[-5, -3], [2, -4.6], [10, -1], [12, 1.6], [9, 3.4], [0, 3.6], [-5, 2]], c, 1.1); for (const [a, z] of [[-1.05, c2], [-.55, c]]) { g.save(); g.translate(-3, -3); g.rotate(a); sh(g, [[0, -1.4], [-7, -3.4], [-10, 0, 1], [-6, 2]], z, .9); g.restore(); }
    if (k > .9) { g.strokeStyle = OL; g.lineCap = "round"; for (const [cc, ww] of [[OL, 2.6], ["#d8c8a8", 1.3]]) { g.strokeStyle = cc; g.lineWidth = ww; g.beginPath(); g.moveTo(-1, -4); g.quadraticCurveTo(-4, -11, 0, -17); g.moveTo(-2.6, -10); g.lineTo(3, -14); g.moveTo(1, -4); g.quadraticCurveTo(1, -10, 6, -14); g.stroke(); } }
    dot(g, 3.4, -1.2, 1, "#120c0a"); dot(g, 11.4, 1.2, 1.2, "#1a1210"); g.restore(); if (k < .9) for (const [x, y] of [[-12, -29], [-6, -31], [0, -29], [6, -30], [-8, -26], [3, -25]]) dot(g, x, y, .9, w); g.translate(0, -lift); front();
  },
  hare(g, f, s) {
    const c = s ? "#eef0f4" : "#a88660", c2 = s ? "#c8ced8" : "#80633f"; const run = f > 1, st = run ? Math.cos((f - 2) / 4 * TAU) : 0;
    if (run) { g.translate(0, -3); limb(g, -8, -7, -.9 - st * .5, -1.3 + st * .8, 6, 2.6, c2); limb(g, 9, -6, .9 + st * .5, .4 - st * .7, 5, 1.9, c2); sh(g, [[-13, -9], [-6, -14 - st], [6, -13 + st], [13, -10], [11, -5], [-2, -4], [-12, -5]], c); sh(g, [[-13, -11], [-18, -12], [-16, -7], [-12, -8]], "#fff", .9); }
    else { sh(g, [[-9, 0], [-12, -8], [-6, -15], [4, -14 - f * 5], [9, -9], [8, 0]], c); sh(g, [[-10, -3], [-14, -4], [-12, 0]], "#fff", .8); limb(g, 6, -5, .05, .1, 2.8, 1.8, c); }
    g.save(); g.translate(run ? 15 : 9, run ? -13 : -13 - f * 7); g.rotate(run ? .1 : f ? -.1 : .5); for (const a of run ? [-.42, -.2] : [-.12, .14]) { g.save(); g.translate(-1.5, -3); g.rotate((run ? -1.05 : 0) + a); sh(g, [[-1.7, 0], [-2.2, -8], [0, -13, 1], [2, -7], [1.4, 0]], c, .9); if (s) dot(g, 0, -11, 1.1, "#3a3038"); g.restore(); } sh(g, [[-4, -3], [1, -4.4], [6, -1], [6, 1.6], [1, 3.4], [-4, 2]], c, 1); dot(g, 2, -1, 1, "#120c0a"); g.restore();
  },
  fox(g, f, s) {
    const c = s ? "#c05a2c" : "#c8602a", c2 = "#7a3518", w = "#f6ead8"; const front = legsOf(g, f, [[10, -11], [12.5, -11], [-10, -11], [-8, -11]], 5.6, 2.2, "#3a2420", "#2a1a18"); const st = f > 1 ? Math.sin((f - 2) / 4 * TAU) * 2 : 0;
    sh(g, [[-13, -16], [-22, -18 + st], [-33, -15 + st * 1.6], [-40, -11 + st * 2, 1], [-31, -9 + st], [-21, -10], [-12, -11]], c); sh(g, [[-33, -14.4 + st * 1.6], [-40, -11 + st * 2, 1], [-32, -9.6 + st]], w, 0);
    sh(g, [[-14, -15], [-4, -18], [8, -18], [15, -15], [13, -9], [0, -8], [-12, -9]], c); sh(g, [[8, -10], [15, -14], [14, -8]], w, 0);
    g.save(); const lo = f === 0; g.translate(lo ? 18 : 18, lo ? -9 : f === 1 ? -23 : -18); g.rotate(lo ? .5 : 0); sh(g, [[-5, -3], [-5, -11, 1], [0, -5]], c2, .9); sh(g, [[0, -4], [2, -12, 1], [5, -4]], c, .9); sh(g, [[-6, -2], [0, -6], [6, -2], [13, 2], [6, 4], [-4, 4]], c, 1.1); sh(g, [[2, 1.4], [13, 2], [6, 4], [-2, 4.2]], w, 0); dot(g, 13, 2, 1.3, "#120c0a"); dot(g, 4, -1, .95, "#120c0a"); g.restore(); front();
  },
  squirrel(g, f, s) {
    const c = s ? "#8a7478" : "#a84a24", run = f > 1, st = run ? Math.sin((f - 2) / 4 * TAU) * 2 : 0;
    if (run) { g.translate(0, -2); sh(g, [[-6, -6], [-14, -13 + st], [-24, -12 + st], [-27, -6 + st, 1], [-17, -5], [-7, -3]], c); limb(g, -4, -3, -.8 - st * .2, -.2, 3, 1.6, c); limb(g, 6, -3, .8 + st * .2, .4, 2.8, 1.4, c); sh(g, [[-7, -6], [0, -9], [8, -7], [7, -3], [-6, -2]], c); }
    else { sh(g, [[-5, -1], [-13, -6], [-14, -17], [-7, -23], [-3, -18], [-7, -13], [-3, -5]], c); sh(g, [[-5, 0], [-6, -8], [0, -13], [5, -8], [5, 0]], c); sh(g, [[1, -1], [1, -9], [5, -7], [5, -1]], "#f2e2cc", 0); }
    g.save(); g.translate(run ? 10 : 4, run ? -8 : -14); sh(g, [[-2, -3], [-2, -8, 1], [1, -4]], c, .8); sh(g, [[-4, -2], [0, -4.4], [5, 0], [1, 2.6], [-4, 2]], c, 1); dot(g, 1.4, -1, .9, "#120c0a"); g.restore();
  },
  hedgehog(g, f, s) {
    const c = "#5a4636"; if (f === 1) { dot(g, 0, -6, 9.4, OL); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.strokeStyle = i % 2 ? "#c8b494" : "#8a7458"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Math.cos(a) * 4, -6 + Math.sin(a) * 4); g.lineTo(Math.cos(a) * 10.6, -6 + Math.sin(a) * 9.4); g.stroke(); } dot(g, 0, -6, 5, c); for (let i = 0; i < 12; i++) { const a = i * 2.4; g.strokeStyle = "#c8b494"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -6); g.lineTo(Math.cos(a) * 5.6, -6 + Math.sin(a) * 5.6); g.stroke(); } return; }
    sh(g, [[6, -7], [13, -3], [14, -1.4], [6, 0]], "#c8a888", 1); dot(g, 14, -2, 1.2, "#120c0a"); dot(g, 9, -4, .9, "#120c0a"); sh(g, [[-9, 0], [-11, -7], [-3, -12.6], [6, -10], [8, -2], [6, 0]], c); g.lineCap = "round"; for (let i = 0; i < 34; i++) { const u = i % 9 / 9, v = Math.floor(i / 9) / 4, x = -8 + u * 14, y = -2.4 - v * 7.4 * Math.sin((u * .8 + .16) * Math.PI); g.strokeStyle = i % 2 ? "#c8b494" : "#8a7458"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2.6, y - 3); g.stroke(); }
  },
  partridge(g, f, s) {
    const c = s ? "#f0f0f2" : "#9a7a5a", c2 = s ? "#c4c8d2" : "#6a5038";
    if (f > 1) { const w = [-1, -.2, .8, .1][f - 2]; g.translate(0, -8); sh(g, [[-2, -3], [-7, -3 - 13 * w], [-14, -2 - 15 * w, 1], [-9, 2 - 4 * w]], c2, 1); sh(g, [[-9, -1], [-1, -5], [8, -3], [6, 2], [-3, 3]], c, 1.1); sh(g, [[-1, -4], [1, -4 - 14 * w], [-6, -3 - 17 * w, 1], [6, -1 - 6 * w]], c, 1); dot(g, 9, -4, 2.8, OL); dot(g, 9, -4, 2.1, s ? "#fff" : "#c86a3a"); g.fillStyle = "#c8502a"; g.fillRect(11, -4.4, 3, 1.4); return; }
    sh(g, [[-9, -4], [-4, -10], [5, -10], [8, -4], [3, 0], [-5, 0]], c); g.strokeStyle = c2; g.lineWidth = 1.1; for (const x of [-4, -1, 2]) { g.beginPath(); g.moveTo(x, -9); g.quadraticCurveTo(x + 2, -5, x, -1.4); g.stroke(); } const hy = f ? -15 : -4, hx = f ? 7 : 11; sh(g, [[3, -9], [hx - 2, hy - 1], [hx + 2, hy + 2], [8, -5]], c, 1); dot(g, hx, hy, 3.4, OL); dot(g, hx, hy, 2.5, s ? "#fff" : "#c86a3a"); dot(g, hx + .8, hy - .6, .7, "#120c0a"); g.fillStyle = "#c8502a"; g.fillRect(hx + 2.4, hy - .6, 3, 1.5);
  },
};
let store = new Map();
keep(() => { store = new Map(); });
export function wildFrame(S: number, id: WildId, f: number, snow: boolean): Spr {
  const key = `${id}${f}${snow ? 1 : 0}@${S.toFixed(2)}`; let s = store.get(key);
  if (!s) { if (store.size > 90) store.clear(); store.set(key, (s = bake(S, 96, 86, 48, 76, (g) => { if (id === "fawn") ART.deer(g, f, snow, .66); else ART[id](g, f, snow); }))); } return s;
}

/* ---------------- the elk of light ---------------- */
export const ELK = { w: 300, h: 280 };
export const elkFrame = (S: number, f: number): Spr => { const key = `elk${f}@${S.toFixed(2)}`; let s = store.get(key); if (!s) store.set(key, (s = bake(S, ELK.w, ELK.h, 150, 250, (g) => { g.scale(1.12, 1.12); spirit(g, f * .42, .8, S * .8); }))); return s; };
/** what it becomes when she rides inside it: a mantle of light, and great antlers that are boughs, seen from the front. Rider at 0,0 */
export const mantleFrame = (S: number, f: number): Spr => {
  const key = `mantle${f}@${S.toFixed(2)}`; let s = store.get(key); if (s) return s;
  s = bake(S, 280, 260, 140, 205, (g) => {
    const au = g.createRadialGradient(0, -52, 10, 0, -52, 104); au.addColorStop(0, "rgba(190,255,224,.5)"); au.addColorStop(.55, "rgba(120,255,200,.2)"); au.addColorStop(1, "rgba(120,255,200,0)"); g.fillStyle = au; g.fillRect(-140, -200, 280, 260);
    g.shadowColor = "#8affd0"; g.shadowBlur = 11 * S; g.lineCap = g.lineJoin = "round"; const w = Math.sin(f / 6 * TAU);
    // the great body round them: shoulders, chest, two forelegs of breath
    g.beginPath(); g.moveTo(-15, -88); g.bezierCurveTo(-46 - w * 2, -76, -48, -30, -34, 4); g.moveTo(15, -88); g.bezierCurveTo(46 + w * 2, -76, 48, -30, 34, 4); g.strokeStyle = "rgba(226,255,240,.9)"; g.lineWidth = 2.6; g.stroke(); g.lineWidth = 1.2; for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(d * (28 - i * 5), -58 + i * 18); g.bezierCurveTo(d * (44 + w * 4), -48 + i * 18, d * (40 - w * 5), -26 + i * 16, d * (52 + w * 6 + i * 3), -14 + i * 12); g.strokeStyle = "rgba(170,255,214,.55)"; g.stroke(); }
    for (const d of [-1, 1]) { g.beginPath(); for (let i = 0; i <= 44; i++) { const q = i / 44, a = d * (q * 11 + f * .5), r = 11 * q; const x = d * 30 + Math.cos(a) * r, y = -40 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = "rgba(200,255,228,.75)"; g.lineWidth = 1.6; g.stroke(); }
    // antlers: the same tree on either side
    let sd = 31; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), tips = []; const bough = (x, y, a, l, wd, dep) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l, b = (r() - .5) * l * .4, a1 = .32 + r() * .22, a2 = .32 + r() * .26, L1 = .76; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * x, y); g.quadraticCurveTo(d * ((x + X) / 2 + b), (y + Y) / 2, d * X, Y); g.strokeStyle = "#f6fff4"; g.lineWidth = wd; g.stroke(); } if (dep) { bough(X, Y, a - a1, l * L1, wd * .7, dep - 1); bough(X, Y, a + a2, l * .72, wd * .7, dep - 1); } else tips.push([X, Y]); };
    bough(8, -92, -.72, 30, 4.4, 3); bough(12, -90, -.1, 24, 3.2, 2);
    tips.forEach(([x, y], i) => { for (const d of [-1, 1]) { const z = 1.6 + 1.5 * Math.abs(Math.sin(f * 1.05 + i * 1.7 + d)); g.fillStyle = i % 3 ? "#fff6c8" : "#c8fff0"; g.beginPath(); for (let k = 0; k < 8; k++) { const q = k / 8 * TAU, m = k % 2 ? z * .45 : z * 1.8; g.lineTo(d * x + Math.cos(q) * m, y + Math.sin(q) * m); } g.fill(); } });
  }); store.set(key, s); return s;
};

/* ---------------- the people of the hill: slight, tall for their size, made of light and leaf, with the wings of a moon moth ---------------- */
const SIDHE = [["#e9fff2", "#8fd8ae", "#fff2b0"], ["#fff4fb", "#e6a6cc", "#ffe0f0"], ["#f0f8ff", "#92bfe8", "#d8f0ff"]];
export const sidheFrame = (S: number, i: number, f: number): Spr => {
  const key = `sidhe${i}${f}@${S.toFixed(2)}`; let s = store.get(key); if (s) return s;
  s = bake(S, 64, 66, 32, 58, (g) => {
    const [lt, col, wing] = SIDHE[i], u = f / 4 * TAU, w = Math.sin(u), D = "#28423c";
    const au = g.createRadialGradient(0, -24, 2, 0, -24, 31); au.addColorStop(0, "rgba(255,255,236,.75)"); au.addColorStop(1, "rgba(220,255,236,0)"); g.fillStyle = au; g.fillRect(-32, -58, 64, 66);
    // four wings, the lower ones with long tails
    for (const d of [-1, 1]) { g.save(); g.scale(d * (.78 + .22 * w), 1); g.globalAlpha = .9; sh(g, [[1, -31], [6, -42], [15, -45], [16, -37], [10, -30]], wing, .8, D); sh(g, [[1, -29], [9, -28], [11, -20], [8, -12], [10, -3, 1], [5, -10], [3, -20]], wing, .8, D); g.globalAlpha = 1; dot(g, 11.4, -38.6, 1.7, col); g.restore(); }
    // a gown of petals that swings with the step
    sh(g, [[-2.6, -31], [-4, -22], [-8 + w * 2, -4], [-4 + w * 2, -6], [-1 + w * 2.4, 0, 1], [3 + w * 2, -6], [8 + w * 2, -4], [4, -22], [2.6, -31]], col, 1, D); sh(g, [[-1.8, -30], [-2.4, -20], [-3 + w * 2, -8], [1 + w * 2, -9], [2, -20], [1.8, -30]], lt, 0);
    // arms held out to the next
    g.lineCap = "round"; for (const [c, l] of [[D, 3.2], [lt, 1.8]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(-14, -28 - w * 2); g.quadraticCurveTo(-7, -27, 0, -30); g.quadraticCurveTo(7, -27, 14, -28 + w * 2); g.stroke(); }
    // the hair goes before the head is seen
    sh(g, [[-1, -43], [-7, -40], [-9 - w * 2, -30], [-13 - w * 3, -22, 1], [-4, -30], [0, -36]], col, .9, D); dot(g, .4, -37, 4.7, D); dot(g, .4, -37, 3.7, "#fff8ea"); sh(g, [[-4, -37], [-3, -42], [2, -42.6], [5, -39], [1, -39.6]], col, 0); dot(g, 2.6, -36.6, .7, D); dot(g, -.4, -36.6, .7, D);
    dot(g, -3, -42, 1.2, "#fff"); dot(g, 1, -43.6, 1.3, "#ffe07a"); dot(g, 4.4, -41, 1.1, "#fff");
  }); store.set(key, s); return s;
};
