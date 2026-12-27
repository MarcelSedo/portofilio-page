// @ts-nocheck
/**
 * The scene behind the menus: the wheel of the night over the standing stones, with a magic lantern in it.
 * Everything is drawn into one canvas that fills the stage; the names on the stones are real buttons laid over it
 * (NightMenu.tsx), and `onLayout` tells where they are. Opening a page rides through the wheel into the lantern's light.
 */
import { weave, drawKnot } from "./knot";
import { sign, carve } from "./emblems";
import { SLIDES, slide } from "./lantern";
import { stone, SW, STH } from "./stones";
import { ch2Land2 } from "../book/art";
import { watchPictures } from "../care";

const TAU = Math.PI * 2, INK = "#14100c";
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export type NightItem = "ride" | "learn" | "creatures" | "forge" | "beasts" | "how" | "settings";
/** the seven stones, as the seven hours; `slide` is the picture in the lantern */
export const ITEMS: { id: NightItem; name: string; slide: number; tint: [string, number] | null }[] = [
  { id: "ride", name: "Ride", slide: 0, tint: null },
  { id: "learn", name: "Tutorial", slide: 1, tint: ["#8aa04a", .4] },
  { id: "creatures", name: "Creatures", slide: 3, tint: ["#3a68c0", .46] },
  { id: "forge", name: "The forge", slide: 5, tint: ["#b8501c", .5] },
  { id: "beasts", name: "Bestiary", slide: 2, tint: ["#a01c28", .56] },
  { id: "how", name: "How to play", slide: 4, tint: ["#8a4ab0", .46] },
  { id: "settings", name: "Settings", slide: 6, tint: ["#3a9a8a", .3] },
];
const N = ITEMS.length, STEP = TAU / (N * 2), WR = 470, D = WR * 2 + 24;

/** where everything stands, in the scene's own units (u = how many CSS pixels one of them is) */
export type NightLayout = { u: number; W: number; H: number; tall: boolean; title: number; hint: number; stones: { x: number; y: number; w: number; h: number }[]; room: number };
export function layoutOf(w: number, h: number): NightLayout & { cy: number; k: number; sk: number } {
  if (w / h > 1.12) {
    const u = Math.min(h / 720, w / 1180), W = w / u, H = h / u, sk = .86, cy = H - 154, x0 = W / 2 - 598;
    return { u, W, H, tall: false, cy, k: 1, sk, title: Math.max(10, cy - 556), hint: H - 36, room: cl(Math.min(w / 1100, h / 700), 1, 1.6), stones: ITEMS.map((_, i) => ({ x: x0 + i * 171.5, y: H - 202, w: 184 * sk, h: 150 * sk })) };
  }
  const rows = 4, pitch = 116, need = 96 + 262 + rows * pitch + 40, u = Math.min(w / 430, h / need), W = w / u, H = h / u, sk = .92, k = Math.min(.5, (W - 24) / (WR * 2)), y0 = H - rows * pitch - 46, cy = y0 + 14, wd = 184 * sk;
  return { u, W, H, tall: true, cy, k, sk, title: Math.max(8, cy - WR * k - 92), hint: H - 42, room: 1, stones: ITEMS.map((_, i) => ({ x: i ? W / 2 + ((i - 1) % 2 ? 10 : -10 - wd) : W / 2 - wd / 2, y: y0 + Math.floor((i + 1) / 2) * pitch, w: wd, h: 150 * sk })) };
}

export function createNight(canvas, opts) {
  let R = 1, W = 1280, H = 720, Q = layoutOf(1280, 720), sel = 0, view = "menu", shut = new Set(), calm = !!opts.calm, zoom = 0, sink = 0, raf = 0, last = 0, T = 0, dead = false, slow = 0;
  const still = () => calm;
  const baked = new Map();
  const bake = (key, w, h, fn, s = R) => { const k = key + "@" + s.toFixed(3); let c = baked.get(k); if (!c) { c = mk(w * s, h * s); const g = c.getContext("2d"); g.scale(s, s); fn(g); baked.set(k, c); } return c; };
  const litK = ITEMS.map((_, i) => (i ? 0 : 1)), tintK = ITEMS.map((_, i) => (i ? 0 : 1));
  const ptr = { x: 0, y: 0 }, sm = { x: 0, y: 0 }, wheelA = { o: 0, m: 0, v: 0 }, dust = [], glowC = mk(1, 1), lightNow = SLIDES[0].light.map(hex);
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
function speckle(g, x0, y0, w, h, n, seed) { const r = rnd(seed); for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h; g.fillStyle = r() < .5 ? 'rgba(20,14,24,.16)' : 'rgba(255,250,235,.10)'; g.beginPath(); g.ellipse(x, y, 1 + r() * 3.4, .7 + r() * 1.6, r() * 3, 0, TAU); g.fill(); } }

const boss = (i, lit) => bake(`boss${i}${lit}`, 96, 96, (g) => { g.beginPath(); g.arc(48, 48, 40, 0, TAU); g.fillStyle = lit ? '#3c2a12' : '#46524c'; g.fill(); speckle(g, 22, 22, 52, 52, 26, i + 2); g.beginPath(); g.arc(48, 48, 40, 0, TAU); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = lit ? '#f3cd6a' : '#c9a24a'; g.lineWidth = 3; g.stroke(); carve(g, sign(ITEMS[i].id), 48, 48, .6, lit, 7); });
const ringPath = (g, c, r0, r1) => { g.beginPath(); g.arc(c, c, r1, 0, TAU); g.arc(c, c, r0, 0, TAU, true); };
const band = (key, n, r0, r1, w, cols, gap, lit) => bake(key + (lit ? 'L' : ''), D, D, (g) => {
  const c = D / 2, k = weave(n, 4, (i, j) => (j <= 0 || j >= 4 ? 'H' : j === 2 && i % gap === 1 ? 'V' : null), 1, { wrap: true, map: (x, y) => { const a = x / n * TAU, r = r0 + 9 + y / 4 * (r1 - r0 - 18); return [c + Math.cos(a) * r, c + Math.sin(a) * r]; } });
  if (lit) { g.lineJoin = 'round'; for (const [lw, a] of [[w * 3.2, .1], [w * 2.3, .16], [w * 1.7, .24]]) { g.strokeStyle = `rgba(255,176,58,${a})`; g.lineWidth = lw; for (const q of k.strands) g.stroke(q.path); } drawKnot(g, k, w, cols, '#3a200c', 'rgba(255,255,240,.95)'); return; }
  const out = key === 'wOut', q = g.createRadialGradient(c, c, r0, c, c, r1); q.addColorStop(0, out ? '#2c3632' : '#222a2a'); q.addColorStop(.5, out ? '#4d5a52' : '#39453f'); q.addColorStop(1, out ? '#2a332f' : '#1e2625'); ringPath(g, c, r0, r1); g.fillStyle = q; g.fill(); g.save(); g.clip(); speckle(g, 0, 0, D, D, 2600, key.length + 4); g.restore();
  drawKnot(g, k, w, cols, '#10140f', 'rgba(255,255,255,.26)');
  g.strokeStyle = '#0b0f0c'; g.lineWidth = 5; for (const r of [r0, r1]) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
  g.strokeStyle = '#c9a24a'; g.lineWidth = 2; for (const r of [r0 + 5.5, r1 - 5.5]) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
  if (out) { // moss that has had a thousand years for it
    const r = rnd(91), G = ['#2f4a22', '#456a2c', '#5f8a38', '#86ad4c']; for (let n2 = 0; n2 < 34; n2++) { const a = r() * TAU, on = r() < .68 ? r1 - 2 : r0 + 3, len = .03 + r() * .09; for (let l = 0; l < 4; l++) for (let m = 0; m < 16; m++) { const b = a + (r() - .5) * len * 2, d = on + (r() - .5) * 13 - l * 1.4, s = (7 - l * 1.5) * (.6 + r() * .6); g.fillStyle = G[l]; g.beginPath(); g.arc(c + Math.cos(b) * d, c + Math.sin(b) * d, s, 0, TAU); g.fill(); } }
  }
});
/** a thin rim cut with ogham, lit in turn as the wheel goes round */
const rim = () => bake('rim', D, D, (g) => { const c = D / 2; ringPath(g, c, 332, 350); g.fillStyle = '#161c1b'; g.fill(); g.strokeStyle = '#d8b45a'; g.lineCap = 'round'; const r = rnd(8); for (let n = 0; n < 150; n++) { const a = n / 150 * TAU; if (n % 25 > 21) continue; const k = Math.floor(r() * 3); g.lineWidth = 2.2; g.beginPath(); const p = k === 0 ? [336, 341] : k === 1 ? [341, 346] : [335, 347]; g.moveTo(c + Math.cos(a) * p[0], c + Math.sin(a) * p[0]); g.lineTo(c + Math.cos(a + (k === 2 ? .008 : 0)) * p[1], c + Math.sin(a + (k === 2 ? .008 : 0)) * p[1]); g.stroke(); } g.lineWidth = 1; g.globalAlpha = .6; g.beginPath(); g.arc(c, c, 341, 0, TAU); g.stroke(); });



  function land(g, t, dt) {
    const ih = Math.max(H, 640) * 1.1, iw = ih * 640 / 364, img = bake("land", 640, 364, (o) => ch2Land2(o, 4, "back"), Math.min(4, R * ih / 364)), x0 = W / 2 - iw * 470 / 640 - sm.x * 10, y0 = H / 2 - ih / 2 - sm.y * 6;
    g.drawImage(img, x0, y0, iw, ih);
    for (const d of [0, 1]) { const at = d ? x0 + iw : x0; if (d ? at > W : at < 0) continue; g.save(); g.translate(at + (d ? -1 : 1), y0); g.scale(-1, 1); g.drawImage(img, d ? -iw : 0, 0, iw, ih); g.restore(); }
    ITEMS.forEach((it, i) => { const to = i === sel ? 1 : 0; tintK[i] += (to - tintK[i]) * Math.min(1, dt * (still() ? 99 : 4)); if (it.tint && tintK[i] > .01) { g.save(); g.globalCompositeOperation = "color"; g.globalAlpha = Math.min(1, tintK[i] * it.tint[1] * 1.6); g.fillStyle = it.tint[0]; g.fillRect(0, 0, W, H); g.restore(); } });
    const v = g.createRadialGradient(W / 2, H * .5, 200, W / 2, H * .5, Math.max(W, H) * .62); v.addColorStop(0, "rgba(8,16,16,.38)"); v.addColorStop(1, "rgba(6,10,12,.9)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const x = (i * 197.3 + Math.sin(t * .25 + i) * 40 + t * (4 + i % 5)) % W, y = H * .28 + (i * 91.7) % (H * .66) + Math.sin(t * .5 + i * 2) * 22, a = .25 + .35 * Math.sin(t * 1.4 + i * 3); if (a <= 0) continue; const q = g.createRadialGradient(x, y, 0, x, y, 9); q.addColorStop(0, `rgba(190,255,200,${a})`); q.addColorStop(1, "rgba(190,255,200,0)"); g.fillStyle = q; g.fillRect(x - 9, y - 9, 18, 18); }
  }

  function wheel(g, t, dt) {
    ITEMS.forEach((_, i) => { litK[i] += ((i === sel ? 1 : 0) - litK[i]) * Math.min(1, dt * (still() ? 99 : 6)); });
    // the wheel is heavy: it is thrown, runs a little too far, and settles in its notch
    const f = -sel * STEP; if (still()) { wheelA.o = f; wheelA.v = 0; } else { wheelA.v += ((f - wheelA.o) * 46 - wheelA.v * 9.2) * dt; wheelA.o += wheelA.v * dt; }
    wheelA.m += (sel * STEP * 1.5 - wheelA.m) * Math.min(1, dt * (still() ? 99 : 3)); const idle = still() ? 0 : t * .02, sp = Math.abs(wheelA.v);
    SLIDES[ITEMS[sel].slide].light.forEach((h, k) => hex(h).forEach((v, j) => (lightNow[k][j] += (v - lightNow[k][j]) * Math.min(1, dt * (still() ? 99 : 5))))); const L = (k, a = 1) => `rgba(${lightNow[k].map(Math.round).join(",")},${a})`;
    // through the wheel: it grows until its glass is as wide as the stage and its rings frame the corners
    const Z = ease(zoom), S = ease(sink), rk = (Q.tall ? Math.max(W * .66, 260) : Math.min(W * .496, 700)) / 334, k0 = Q.k + (rk - Q.k) * Z, y0 = Q.cy + ((Q.tall ? 54 : 58) + 334 * rk - Q.cy) * Z + S * (H * .9);
    const fl = still() ? 1 : .94 + .06 * Math.sin(t * 19) * Math.sin(t * 5.3);
    if (S < .99) {
    g.save(); g.translate(W / 2, y0); g.scale(k0, k0);
    const cx = 0, cy = still() ? 0 : Math.min(2.4, sp * 1.2) * Math.sin(t * 60);
  // the light of the lantern gets out behind the wheel, in slow rays
  const gl = g.createRadialGradient(cx, cy, 380, cx, cy, 800); gl.addColorStop(0, L(1, .42 * fl)); gl.addColorStop(1, L(1, 0)); g.fillStyle = gl; g.fillRect(-1600, -1200, 3200, 2400);
  g.save(); g.globalCompositeOperation = 'screen'; g.translate(cx, cy); for (let i = 0; i < 14; i++) { const a = -Math.PI + (i / 14) * TAU + (still() ? 0 : t * .03), w = .05 + .03 * Math.sin(i * 2.3 + t * .4), q = g.createRadialGradient(0, 0, 430, 0, 0, 860); q.addColorStop(0, L(1, .17)); q.addColorStop(.75, L(1, .03)); q.addColorStop(1, L(1, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(Math.cos(a - w) * 430, Math.sin(a - w) * 430); g.lineTo(Math.cos(a - w * 1.8) * 860, Math.sin(a - w * 1.8) * 860); g.lineTo(Math.cos(a + w * 1.8) * 860, Math.sin(a + w * 1.8) * 860); g.lineTo(Math.cos(a + w) * 430, Math.sin(a + w) * 430); g.fill(); } g.restore();
  // the glass
  g.save(); g.beginPath(); g.arc(cx, cy, 334, 0, TAU); g.clip(); const lg = g.createRadialGradient(cx, cy - 120, 10, cx, cy - 80, 350); lg.addColorStop(0, L(0)); lg.addColorStop(.5, L(1)); lg.addColorStop(1, L(2)); g.globalAlpha = 1; g.fillStyle = lg; g.fillRect(cx - 340, cy - 340, 680, 460); g.fillStyle = `rgba(20,8,10,${(1 - fl) * 1.6})`; g.fillRect(cx - 340, cy - 340, 680, 460);
  g.strokeStyle = L(2, .2); for (let r = 44; r < 340; r += 30) { g.lineWidth = r % 60 === 44 ? 9 : 3; g.beginPath(); g.arc(cx, cy - 150, r, 0, TAU); g.stroke(); } g.save(); g.translate(cx, cy - 150); g.rotate(still() ? 0 : t * .12); g.scale(1.3, 1.3); g.strokeStyle = L(2, .26); g.lineWidth = 3; g.stroke(sign('tri')); g.restore();
  const k = still() ? 2 : Math.floor(t * 10);
  ITEMS.forEach((_, i) => { if (litK[i] < .03) return; g.save(); g.globalAlpha = ease(litK[i]); g.translate(cx + (still() ? 0 : ((k * 37) % 5 - 2) * .5) + (1 - litK[i]) * (i === sel ? 340 : -340), cy - 34 + (still() ? 0 : (k * 53) % 3 * .4)); slide(g, ITEMS[i].slide, k, R, bake, 1 - Math.min(1, zoom * 2.2)); g.restore(); });
  g.fillStyle = SLIDES[ITEMS[sel].slide].ink; g.fillRect(cx - 340, cy - 34, 680, 200);
  // dust in the beam, scratches on the glass, its dark edge
  g.fillStyle = L(0, .7); for (let i = 0; i < 30; i++) { const x = cx - 330 + (i * 83.7 + t * (5 + i % 4 * 3)) % 660, y = cy - 320 + (i * 57.1 + Math.sin(t * .6 + i) * 14) % 300; g.beginPath(); g.arc(x, y, .8 + i % 3 * .5, 0, TAU); g.fill(); }
  if (!still()) { g.strokeStyle = 'rgba(20,8,10,.28)'; g.lineWidth = 1; for (let i = 0; i < 3; i++) if ((k * 7 + i * 5) % 4 < 2) { const x = cx - 300 + ((k * 131 + i * 217) % 600); g.beginPath(); g.moveTo(x, cy - 330); g.lineTo(x + (i - 1) * 5, cy); g.stroke(); } }
  const vg = g.createRadialGradient(cx, cy, 190, cx, cy, 336); vg.addColorStop(0, 'rgba(14,6,10,0)'); vg.addColorStop(1, 'rgba(14,6,10,.72)'); g.fillStyle = vg; g.fillRect(cx - 340, cy - 340, 680, 460); g.restore();
  // the stone rings, and gold running in the plait under the sign that is chosen
  const c = D / 2, put = (o, img, a) => { o.save(); o.translate(cx, cy); o.rotate(a); o.drawImage(img, -c, -c, D, D); o.restore(); }, a1 = wheelA.o + Math.PI / 2, a2 = wheelA.m - idle;
  g.fillStyle = 'rgba(4,8,8,.6)'; g.beginPath(); g.arc(cx, cy + 10, WR + 5, 0, TAU); g.arc(cx, cy, 334, 0, TAU, true); g.fill();
  const O = ['wOut', 108, 382, 470, 11, ['#b98f3c', '#77857c'], 9], IN = ['wIn', 96, 348, 384, 5, ['#3f8a78', '#8e343a'], 8];
  put(g, band(...IN), a2); put(g, rim(), -a2 * 1.4); put(g, band(...O), a1);
  const m = glowC, mw = Math.ceil(760 * R), mh = Math.ceil(300 * R); if (m.width !== mw || m.height !== mh) { m.width = mw; m.height = mh; } const o = m.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, mw, mh); o.setTransform(R, 0, 0, R, -(cx - 380) * R, -(cy - 480) * R);
  put(o, band('wOut', 108, 382, 470, 11, ['#ffd970', '#ffb84a'], 9, 1), a1); put(o, band('wIn', 96, 348, 384, 5, ['#8affd0', '#ff9a7a'], 8, 1), a2); o.globalCompositeOperation = 'destination-in'; const top = Math.max(...litK), rr = 90 + 260 * top * fl, q = o.createRadialGradient(cx, cy - 426, 30, cx, cy - 426, rr); q.addColorStop(0, '#000'); q.addColorStop(.35, 'rgba(0,0,0,.85)'); q.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = q; o.fillRect(cx - 380, cy - 480, 760, 300);
  g.drawImage(m, cx - 380, cy - 480, 760, 300);
  for (let n = 0; n < N * 2; n++) { const i = n % N, a = wheelA.o - Math.PI / 2 + n * STEP, x = cx + Math.cos(a) * 426, y = cy + Math.sin(a) * 426; if (y > (zoom > .02 ? 330 : 110)) continue; const on = n < N ? litK[i] : 0, s = 92 + on * 34; g.save(); g.translate(x, y); if (on > .1) { const h2 = g.createRadialGradient(0, 0, 30, 0, 0, 120); h2.addColorStop(0, `rgba(255,206,110,${.6 * on * fl})`); h2.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = h2; g.fillRect(-120, -120, 240, 240); } g.rotate(a + Math.PI / 2); g.drawImage(boss(i, 0), -s / 2, -s / 2, s, s); if (on > .02) { g.globalAlpha = on; g.drawImage(boss(i, 1), -s / 2, -s / 2, s, s); } g.restore(); }
  // where stone grinds on stone there are sparks
  if (!still() && sp > .25) for (let n = 0; n < Math.min(4, sp * 4); n++) { const s = Math.random() < .5 ? -1 : 1; dust.push({ x: cx + s * (456 + Math.random() * 10), y: -26 + Math.random() * 30, vx: s * (20 + Math.random() * 120), vy: -60 - Math.random() * 190, l: 1, k: Math.random() }); }
  for (let n = dust.length - 1; n >= 0; n--) { const p = dust[n]; p.l -= dt * 1.5; if (p.l <= 0) { dust.splice(n, 1); continue; } p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.fillStyle = p.k < .6 ? `rgba(255,${170 + p.l * 80 | 0},90,${p.l})` : `rgba(150,160,140,${p.l * .7})`; g.beginPath(); g.arc(p.x, p.y, p.k < .6 ? 1.8 : 2.6, 0, TAU); g.fill(); }

    g.restore();
    }
    if (Z > .001) { const ground = y0 - 12 * k0; if (ground < H) { g.globalAlpha = Z; g.fillStyle = SLIDES[ITEMS[sel].slide].ink; g.fillRect(0, ground, W, H); g.globalAlpha = 1; } g.fillStyle = `rgba(8,14,14,${.34 * Z})`; g.fillRect(0, 0, W, H); if (Z > .99) return; }
    const away = Math.max(Z, S); if (away > .99) return;
    g.save(); g.translate(0, away * 300); g.globalAlpha = 1 - away; const top = Q.stones[0].y;
    const b = g.createLinearGradient(0, top - 20, 0, top + 160); b.addColorStop(0, "rgba(7,12,11,0)"); b.addColorStop(1, "rgba(7,12,11,.97)"); g.fillStyle = b; g.fillRect(0, top - 20, W, H);
    stones(g, t, fl, 1 - away); g.restore();
  }
  function stones(g, t, fl, A) {
    const sk = Q.sk; Q.stones.forEach((p, i) => { const x = p.x - 15 * sk, y = p.y - 22 * sk, w = SW * sk, h = STH * sk, on = ease(litK[i]), x2 = shut.has(ITEMS[i].id);
      if (on > .02) { const cx = p.x + p.w / 2, cy = p.y + p.h * .55, q = g.createRadialGradient(cx, cy, 20, cx, cy, 170); q.addColorStop(0, `rgba(255,190,80,${(x2 ? .2 : .5) * on * fl})`); q.addColorStop(1, "rgba(255,170,60,0)"); g.fillStyle = q; g.fillRect(cx - 180, cy - 180, 360, 360); }
      const img = (lit) => bake(`st${i}${lit}${x2}`, SW, STH, (o) => stone(o, i, lit, ITEMS[i].name, R * sk, x2), R * sk); g.drawImage(img(0), x, y, w, h); if (on > .02) { g.save(); g.globalAlpha = A * on * (.86 + .14 * fl) * (x2 ? .6 : 1); g.drawImage(img(1), x, y, w, h); g.restore(); } });
    const b0 = Q.stones[N - 1].y + 120 * sk, eb = g.createLinearGradient(0, b0, 0, b0 + 44); eb.addColorStop(0, "rgba(7,12,11,0)"); eb.addColorStop(.62, "rgba(7,12,11,.82)"); eb.addColorStop(1, "rgba(7,12,11,1)"); g.fillStyle = eb; g.fillRect(0, b0, W, H);
    // mist lies over their feet
    for (let i = 0; i < 11; i++) { const x = ((i * 190 + t * (6 + i % 3 * 4)) % (W + 420)) - 200, y = b0 + 28 + i % 3 * 12, q = g.createRadialGradient(0, 0, 10, 0, 0, 170); q.addColorStop(0, "rgba(170,200,190,.17)"); q.addColorStop(1, "rgba(170,200,190,0)"); g.save(); g.translate(x, y); g.scale(1, .2); g.fillStyle = q; g.fillRect(-170, -170, 340, 340); g.restore(); }
  }
  function frame(dt) {
    T += dt; const t = still() ? 0 : T; if (!still()) { sm.x += (ptr.x - sm.x) * Math.min(1, dt * 3); sm.y += (ptr.y - sm.y) * Math.min(1, dt * 3); }
    const step = (v, to, up, down) => (still() ? to : v < to ? Math.min(to, v + dt / up) : Math.max(to, v - dt / down)); zoom = step(zoom, view === "room" ? 1 : 0, .85, .6); sink = step(sink, view === "cards" ? 1 : 0, .6, .5);
    const g = canvas.getContext("2d"); g.setTransform(R * W / W, 0, 0, R, 0, 0); land(g, t, dt); wheel(g, t, dt);
  }
  /** a calm menu is a still picture: it is drawn again only when something changes */
  function loop(n) { if (dead) return; const dt = Math.min(.05, (n - last) / 1000 || 0), was = last; last = n; if (!document.hidden) { if (!calm || slow > 0) { frame(dt); if (calm) slow--; } if (was && !calm) pace(n - was); } raf = requestAnimationFrame(loop); }
  // on a slow machine the picture is drawn a little coarser, once, rather than jerking all the time
  let long = 0, seen = 0, coarse = 1; const pace = (ms) => { if (++seen < 40) return; long = long * .95 + ms * .05; if (long > 38 && coarse > .62 && seen > 90) { coarse *= .8; seen = 0; long = 0; resize(); } };
  function resize() {
    const w = canvas.clientWidth || 1280, h = canvas.clientHeight || 720; Q = layoutOf(w, h); W = Q.W; H = Q.H; const r = cl(Q.u * Math.min(2, window.devicePixelRatio || 1) * coarse, .4, 2.2); if (Math.abs(r - R) > .001) { R = r; baked.clear(); }
    canvas.width = Math.round(W * R); canvas.height = Math.round(H * R); slow = 3; opts.onLayout?.(Q); frame(0);
  }
  const move = (e) => { const b = canvas.getBoundingClientRect(); ptr.x = (e.clientX - b.left) / b.width * 2 - 1; ptr.y = (e.clientY - b.top) / b.height * 2 - 1; };
  window.addEventListener("pointermove", move, { passive: true });
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  document.fonts?.load?.('30px "LS Uncial"').then(() => { if (!dead) { baked.clear(); slow = 3; } });
  const unwatch = watchPictures(canvas, () => { baked.clear(); slow = 3; });
  raf = requestAnimationFrame(loop);
  return {
    set(o) { if (o.sel !== undefined) sel = Math.max(0, ITEMS.findIndex((x) => x.id === o.sel)); if (o.view) view = o.view; if (o.shut) shut = new Set(o.shut); if (o.calm !== undefined) calm = o.calm; slow = 4; },
    frame, destroy() { dead = true; unwatch(); cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("pointermove", move); baked.clear(); },
  };
}
