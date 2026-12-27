// @ts-nocheck
/** the three painted cards: the story, the Wild Hunt, May Morning. The painting behind the window is alive only while it is looked at */
import { frameKnot, drawKnot } from "./knot";
import { sign } from "./emblems";
import { moon, spirit, moths, thorn } from "./scenes";
import { KC, KE, pro3 } from "../book/art";
import { kingFrames } from "../night-art";
import { heroFrames } from "../sprites";
import { DEFAULT_LOOK } from "../config";
import { keep } from "../care";

const TAU = Math.PI * 2, INK = "#14100c";
export const CARD = { w: 304, h: 464 };
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
let R = 1;
const calm = { matches: false };
const baked = new Map();
keep(() => { baked.clear(); hero.f = wolf.f = shade.f = maw.f = null; painting.big = undefined; });
function bake(key, w, h, fn, s = R) { const k = key + "@" + s.toFixed(3); let c = baked.get(k); if (!c) { c = mk(w * s, h * s); const g = c.getContext("2d"); g.scale(s, s); fn(g); baked.set(k, c); } return c; }
const CW = 304, CH = 464, U = 8, NX = CW / U, NY = CH / U;
const cardKnot = (() => { let k; return () => (k ??= frameKnot(NX, NY, 4, U, (i, j) => {
  if ((j === 2 || j === NY - 2) && i > 5 && i < NX - 5 && Math.abs(i - NX / 2) % 6 === 4) return 'V';
  if ((i === 2 || i === NX - 2) && j > 5 && j < NY - 5 && Math.abs(j - NY / 2) % 6 === 4) return 'H'; return null; })); })();
const CARDS = [
  { id: 'story', cols: ['#4f9a86', '#c9a24a', '#5a7ab8'], bg: '#101a34', glow: ['#5fe0bd', '#ffd970', '#9ac0ff'], lit: '#7dffb4', x: 150 },
  { id: 'hunt', cols: ['#a33a40', '#c9a24a', '#5a5462'], bg: '#260f14', glow: ['#f0504c', '#ffd970', '#a79fb4'], lit: '#ff9a5a', x: 205 },
  { id: 'may', cols: ['#5f9a4a', '#d9b24e', '#d98a9a'], bg: '#17301c', glow: ['#93dc6a', '#ffe07a', '#ffb3c2'], lit: '#ffe07a', x: 205 },
];
const hero = () => (hero.f ??= heroFrames(4, 'dryad', 'elk', DEFAULT_LOOK.dryad));
const wolf = () => (wolf.f ??= kingFrames(3, 'wolf')), shade = () => (shade.f ??= kingFrames(3, 'shadow')), maw = () => (maw.f ??= kingFrames(3, 'maw'));
const spr = (g, s, x, y, k = 1) => g.drawImage(s.c, x - s.ax * k, y - s.ay * k, s.w * k, s.h * k);
const PIC = { x: 32, y: 32, w: 240, h: 400 };
/** the painting behind the window: 240 by 400, alive when `t` runs; h = how awake it is */
function painting(g, n, t, h, px, py) {
  const z = 1.16; // a unit of the book's picture
  const at = (f, x0, y0, s, par) => { g.save(); g.translate(120 + px * par, 0 + py * par); g.scale(s, s); g.translate(-x0, -y0); f(); g.restore(); };
  if (n === 0) {
    const sky = g.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, '#0d1230'); sky.addColorStop(.55, '#2a3a6a'); sky.addColorStop(1, '#4a7a86'); g.fillStyle = sky; g.fillRect(0, 0, 240, 400);
    for (let i = 0; i < 46; i++) { g.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * .9 + i)); g.fillStyle = '#eaf4ff'; g.beginPath(); g.arc((i * 71.3) % 240 + px * 2, (i * 43.7) % 150, .5 + i % 3 * .4, 0, TAU); g.fill(); } g.globalAlpha = 1;
    // the moon is a knot, and it turns
    const mx = 128 + px * 3, my = 112 + py * 3, mg = g.createRadialGradient(mx, my, 70, mx, my, 150); mg.addColorStop(0, `rgba(200,250,226,${.42 + h * .2})`); mg.addColorStop(1, 'rgba(180,240,220,0)'); g.fillStyle = mg; g.fillRect(-20, -40, 290, 330);
    g.save(); g.translate(mx, my); g.rotate(t * .1); g.drawImage(bake('moon', 220, 220, moon), -88, -88, 176, 176); g.restore();
    const wood = (key, y, c1, c2, c3, step, rad, sd) => bake(key, 640, 364, (o) => { const K = KE(o), q = K.R; K.st.s = sd; for (let x = -20; x < 680; x += step) { const u = x + q() * 12, gap = Math.abs(u - 336) < rad.gap ? 1 : 0; if (!gap) K.crown(u, y + q() * 22, rad.r + q() * 8, c1, c2, c3, 312); } });
    at(() => g.drawImage(wood('wA', 176, '#24406a', '#3f6a96', '#182a4c', 40, { r: 27, gap: 44 }, 1211), 0, 0, 640, 364), 330, 74, z, 5);
    // he stands behind the trees; when you look, he grows
    g.save(); g.globalAlpha = .3 + h * .6; spr(g, shade()[calm.matches ? 0 : Math.floor(t * 3) % 4], 16 + px * 7, 300, 1.15 + h * .45); g.restore();
    at(() => g.drawImage(wood('wB', 214, '#16283f', '#2c5068', '#0f1b30', 58, { r: 25, gap: 78 }, 77), 0, 0, 640, 364), 330, 74, z, 8);
    at(() => g.drawImage(bake('gB', 640, 364, (o) => { const K = KE(o); K.st.s = 3; K.P('M0 306 C200 298 440 298 640 306 L640 364 L0 364 Z', K.LG(0, 298, 0, 364, [0, '#2f6a62'], [1, '#0f2430']), K.INK, .9); K.grass(900, 306, 364, 0, 640, ['rgba(150,240,200,0.4)', 'rgba(70,140,130,0.5)']); }), 0, 0, 640, 364), 330, 74, z, 8);
    g.save(); g.translate(166 + px * 11, 281 + py * 4); const sc = .93 + h * .05; g.scale(sc, sc); spirit(g, t, h, R, bake); g.restore();
    const K = KE(g); at(() => { K.st.s = 1211; K.queenBack(276, 332, .86, { t, flow: .12 + h * .22, hand2: [311, 254 - h * 5] }); }, 330, 74, z, 15);
    g.save(); g.translate(98 + px * 13, 205 - h * 6); const gg = g.createRadialGradient(0, 0, 0, 0, 0, 15); gg.addColorStop(0, `rgba(240,255,230,${.35 + h * .6})`); gg.addColorStop(1, 'rgba(160,255,210,0)'); g.fillStyle = gg; g.fillRect(-15, -15, 30, 30); g.restore();
    moths(g, t, 7 + Math.round(h * 13), 240, 292);
  } else if (n === 1) {
    const s = R * 1.25, key = Math.floor(t * 10), big = painting.big ??= mk(8, 8); if (big.k !== key + '@' + s) { big.k = key + '@' + s; big.width = 640 * s; big.height = 364 * s; const o = big.getContext('2d'); o.setTransform(s, 0, 0, s, 0, 0); pro3(o, 14 + t, 'live'); }
    at(() => g.drawImage(big, 0, 0, 640, 364), 320, 0, z + h * .06, 4);
    g.fillStyle = 'rgba(16,6,10,.4)'; g.fillRect(0, 200, 240, 200);
    const f = calm.matches ? 0 : Math.floor(t * 7); spr(g, wolf()[f % 4], 38 + px * 9 - h * 4, 236 + h * 10, .74 + h * .14); spr(g, wolf()[(f + 2) % 4], 204 + px * 9 + h * 4, 230 + h * 10, .74 + h * .14);
    // seven green arrows, in a fan
    for (let k = 0; k < 2; k++) { const u = ((t * .9 + k * .5) % 1); if (h < .1) break; for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * .24, d = 40 + u * 230, x = 120 + px * 14 + Math.cos(a) * d, y = 214 + Math.sin(a) * d; g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = h * (1 - u); g.strokeStyle = '#0c1a10'; g.lineWidth = 5; g.beginPath(); g.moveTo(-14, 0); g.lineTo(8, 0); g.stroke(); g.strokeStyle = '#7dff9a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-14, 0); g.lineTo(8, 0); g.moveTo(2, -5); g.lineTo(9, 0); g.lineTo(2, 5); g.stroke(); g.restore(); } }
    const hf = calm.matches ? 0 : Math.floor(t * 12) % 8; spr(g, hero()[hf], 120 + px * 14, 290, 1.02);
  } else {
    const K0 = bake('p2', 640, 420, (o) => { const K = KC(o); K.st.s = 71; K.day(200); }, R * 1.3);
    at(() => g.drawImage(K0, 0, 0, 640, 420), 320, 24, z, 5);
    const K = KC(g), N = 10, X0 = 120 + px * 9, Y0 = 250 + py * 5, RX = 88, RY = 25;
    const ws = Array.from({ length: N }, (_, i) => { const a = i / N * TAU + t * (.32 + 0), d = (Math.sin(a) + 1) / 2, hop = Math.abs(Math.sin(t * 3.2 + i * Math.PI)) * (1 + h * 3.5); return { i, a, s: .52 + .2 * d, x: X0 + Math.cos(a) * RX, y: Y0 + Math.sin(a) * RY - hop, back: Math.sin(a) > 0 }; });
    // short arms: the hands are held low and close, half way to the next one but never farther than an arm is long
    const hand = (w, o) => { const sx = w.x + Math.sign(o.x - w.x) * 5.6 * w.s, sy = w.y - 73.6 * w.s, ox = o.x + Math.sign(w.x - o.x) * 5.6 * o.s, oy = o.y - 73.6 * o.s, mx = (sx + ox) / 2, my = (sy + oy) / 2 + 13 * (w.s + o.s) / 2, d = Math.hypot(mx - sx, my - sy), m = 31 * w.s, f = d > m ? m / d : 1; return [sx + (mx - sx) * f, sy + (my - sy) * f]; };
    const dance = (front) => { for (const w of ws.filter((q) => q.back === front).sort((a, b) => a.y - b.y)) { const A = hand(w, ws[(w.i + N - 1) % N]), B = hand(w, ws[(w.i + 1) % N]), [l, r2] = A[0] < B[0] ? [A, B] : [B, A]; K.ringDancer(w.x, w.y, w.s, w.i, t, w.back, l, r2, (w.back ? -1 : 1) * .8, true); } };
    dance(false); g.fillStyle = 'rgba(40,70,20,.3)'; g.beginPath(); g.ellipse(X0, Y0 + 2, 60, 9, 0, 0, TAU); g.fill();
    g.save(); g.translate(X0, Y0 + 3); g.transform(1, 0, calm.matches ? 0 : Math.sin(t * 1.1) * .012, 1, 0, 0); g.drawImage(bake('thorn', 220, 210, (o) => { o.translate(110, 202); thorn(o); }, R * 1.25), -110 * 1.16, -202 * 1.16, 220 * 1.16, 210 * 1.16); g.restore();
    dance(true);
    at(() => K.petals(t, 30 + Math.round(h * 40), 8), 320, 0, z, 18);
  }
}
const mask = () => (mask.c ??= mk(1, 1));
export function paintCard(g, n, t, h, px, py, scale, still) {
  if (Math.abs(scale - R) > .001) { R = scale; baked.clear(); }
  calm.matches = still;
  const C = CARDS[n];
  const back = bake('cb' + n, CW, CH, (o) => { o.fillStyle = INK; o.beginPath(); o.roundRect(0, 0, CW, CH, 14); o.fill(); o.fillStyle = C.bg; o.beginPath(); o.roundRect(3, 3, CW - 6, CH - 6, 12); o.fill(); });
  g.drawImage(back, 0, 0, CW, CH);
  g.save(); g.beginPath(); g.rect(PIC.x, PIC.y, PIC.w, PIC.h); g.clip(); g.translate(PIC.x, PIC.y); painting(g, n, t, h, px, py); g.restore();
  // the arch over the picture and the plate for the name
  g.drawImage(bake('cp' + n, CW, CH, (o) => {
    o.save(); o.beginPath(); o.rect(32, 32, 240, 400); o.moveTo(32, 128); o.lineTo(32, 330); o.lineTo(272, 330); o.lineTo(272, 128); o.bezierCurveTo(268, 78, 206, 60, 152, 38); o.bezierCurveTo(98, 60, 36, 78, 32, 128); o.closePath(); o.fillStyle = C.bg; o.fill('evenodd'); o.restore();
    // spirals in the corners of the arch
    o.lineCap = 'round'; for (const s of [-1, 1]) for (const [x, y, k] of [[96, 58, .52], [111, 88, .22]]) { o.save(); o.translate(152 + s * x, y); o.scale(s * k, k); o.strokeStyle = C.cols[1]; o.lineWidth = 2.6 / k * .7; o.stroke(sign('tri')); o.restore(); }
    const arch = new Path2D('M32 128 C36 78 98 60 152 38 C206 60 268 78 272 128'); o.strokeStyle = INK; o.lineWidth = 7; o.stroke(arch); o.strokeStyle = C.cols[1]; o.lineWidth = 3; o.stroke(arch);
    o.strokeStyle = INK; o.lineWidth = 7; o.beginPath(); o.moveTo(32, 330); o.lineTo(272, 330); o.stroke(); o.strokeStyle = C.cols[1]; o.lineWidth = 3; o.beginPath(); o.moveTo(32, 330); o.lineTo(272, 330); o.stroke();
    o.strokeStyle = INK; o.lineWidth = 4; o.strokeRect(32, 32, 240, 400);
    drawKnot(o, cardKnot(), 6.6, C.cols, '#0e0b0c', 'rgba(255,255,255,.26)');
    o.strokeStyle = C.cols[1]; o.lineWidth = 1.4; o.beginPath(); o.roundRect(2.2, 2.2, CW - 4.4, CH - 4.4, 12); o.stroke();
  }), 0, 0, CW, CH);
  // the light runs along the plait, over and under, till the whole frame is gold
  if (h > .004) {
    const full = bake('cl' + n, CW, CH, (o) => drawKnot(o, cardKnot(), 6.6, C.glow, '#2a1a10', 'rgba(255,255,255,.75)'));
    const m = mask(); if (m.width !== full.width || m.height !== full.height) { m.width = full.width; m.height = full.height; }
    const o = m.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, m.width, m.height); o.setTransform(R, 0, 0, R, 0, 0); o.lineWidth = 10; o.lineCap = 'round'; o.strokeStyle = '#fff';
    const heads = [];
    for (const s of cardKnot().strands) { const a = s.len * Math.min(1, h * 1.02); o.setLineDash([a, s.len + 20]); o.stroke(s.path); if (h < .98) heads.push(s.pts[Math.min(s.pts.length - 1, Math.floor(h * s.pts.length))]); }
    o.setLineDash([]); o.globalCompositeOperation = 'source-in'; o.setTransform(1, 0, 0, 1, 0, 0); o.drawImage(full, 0, 0);
    g.save(); g.shadowColor = C.lit; g.shadowBlur = 12 * R; g.drawImage(m, 0, 0, CW, CH); g.restore();
    for (const p of heads) { const q = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 12); q.addColorStop(0, '#fffbe0'); q.addColorStop(.3, C.lit); q.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = q; g.fillRect(p[0] - 12, p[1] - 12, 24, 24); }
  }
  // the four bosses
  for (const [x, y] of [[17, 17], [CW - 17, 17], [17, CH - 17], [CW - 17, CH - 17]]) { g.save(); g.translate(x, y); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill(); g.fillStyle = C.bg; g.beginPath(); g.arc(0, 0, 15.5, 0, TAU); g.fill(); g.strokeStyle = h > .5 ? '#ffd970' : C.cols[1]; g.lineWidth = 2.2; g.stroke(); g.rotate(h * TAU * .66 * (x < 100 ? -1 : 1)); g.scale(.31, .31); g.lineWidth = 5; g.lineCap = 'round'; g.stroke(sign('tri')); g.restore(); }
}

