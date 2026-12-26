// @ts-nocheck
/** six standing stones: dark, wet, grown over, the names burning in them */
import { sign } from './emblems';
import { weave, drawKnot } from './knot';
const TAU = Math.PI * 2, INK = '#0b0f0c';
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const SH = [
  [[6, 150], [2, 92], [10, 44], [30, 16], [74, 6], [128, 12], [164, 30], [178, 70], [180, 150]],
  [[4, 150], [10, 78], [6, 40], [40, 22], [96, 26], [140, 8], [170, 22], [176, 86], [179, 150]],
  [[8, 150], [3, 100], [12, 58], [22, 22], [60, 14], [104, 2], [146, 18], [176, 46], [174, 96], [181, 150]],
];
export const SW = 214, STH = 196;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
/** letters cut with a chisel: a dark wall on the upper left, a floor that keeps a little light, a worn bright lip below */
export function carved(g, text, x, y, px, lit, R = 2, font = 'LS Uncial') {
  const w = 48 + text.length * px, h = px * 2, k = R * 1.5, layer = (fn) => { const c = mk(w * k, h * k), o = c.getContext('2d'); o.scale(k, k); o.font = `${px}px "${font}", Georgia, serif`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.lineJoin = 'round'; fn(o); return c; };
  const word = (o, c, dx = 0, dy = 0, fat = 1.1) => { o.fillStyle = o.strokeStyle = c; o.lineWidth = fat; o.fillText(text, w / 2 + dx, h / 2 + dy); o.strokeText(text, w / 2 + dx, h / 2 + dy); };
  const floor = layer((o) => { const q = o.createLinearGradient(0, h * .28, 0, h * .74); (lit ? ['#ffc94a', '#fffbe0'] : ['#9cc47c', '#e9f8d2']).forEach((c, i) => q.addColorStop(i, c)); word(o, q, .8, 1.1, 1.5); const r = rnd(text.length * 77 + 5); o.globalCompositeOperation = 'source-atop'; for (let n = 0; n < text.length * 22; n++) { o.fillStyle = r() < .6 ? 'rgba(20,30,18,.34)' : 'rgba(255,255,240,.3)'; o.beginPath(); o.ellipse(r() * w, r() * h, .5 + r() * 1.3, .4 + r() * .6, r() * 3, 0, TAU); o.fill(); } o.globalCompositeOperation = 'destination-in'; o.drawImage(layer((m) => word(m, '#000', 0, 0, 1.5)), 0, 0, w, h); });
  const put = (c) => g.drawImage(c, x - w / 2, y - h / 2, w, h);
  g.save(); if (lit) { g.shadowColor = '#ff9d20'; g.shadowBlur = 16 * R; put(layer((o) => word(o, '#ffb84a'))); g.shadowBlur = 0; } else { g.shadowColor = 'rgba(150,220,120,.5)'; g.shadowBlur = 7 * R; put(layer((o) => word(o, '#0a0f0b'))); g.shadowBlur = 0; }
  put(layer((o) => word(o, lit ? 'rgba(255,232,170,.8)' : 'rgba(196,216,194,.62)', 1.5, 1.9, 1.5))); put(layer((o) => word(o, lit ? '#4a1e00' : '#060a07', -1.1, -1.4, 1.7))); put(floor); g.restore();
}
/** a slab for reading from: smooth and dark in the middle, worn and mossy at the edge */
export function slab(g, w, h, seed, o = {}) {
  const r = rnd(seed * 31 + 7), P = [], m = 7, j = () => (r() - .5) * 7; for (let x = 26; x < w - 30; x += 46) P.push([x, m + j()]); for (let y = 24; y < h - 26; y += 46) P.push([w - m + j(), y]); for (let x = w - 26; x > 30; x -= 46) P.push([x, h - m + j()]); for (let y = h - 24; y > 26; y -= 46) P.push([m + j(), y]);
  const path = () => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }; g.lineJoin = 'round'; g.save(); g.translate(0, 6); path(); g.fillStyle = 'rgba(4,8,6,.55)'; g.fill(); g.restore();
  path(); const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#4a564e'); q.addColorStop(.5, '#313b36'); q.addColorStop(1, '#1c2422'); g.fillStyle = q; g.fill(); g.save(); g.clip(); for (let n = 0; n < w * h / 420; n++) { g.fillStyle = r() < .55 ? 'rgba(6,10,8,.26)' : 'rgba(190,210,190,.09)'; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 5, .6 + r() * 1.5, r() * .8, 0, TAU); g.fill(); }
  const b = 17; g.fillStyle = 'rgba(12,19,17,.86)'; g.beginPath(); g.roundRect(b, b, w - b * 2, h - b * 2, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 3; g.stroke(); g.strokeStyle = '#b08a3c'; g.lineWidth = 1.3; g.beginPath(); g.roundRect(b + 4.5, b + 4.5, w - b * 2 - 9, h - b * 2 - 9, 5); g.stroke(); g.restore();
  path(); g.strokeStyle = INK; g.lineWidth = 4.4; g.stroke();
  const G = ['#2f4a22', '#456a2c', '#5f8a38', '#86ad4c'], cu = (x, y, s) => { for (let l = 0; l < 4; l++) for (let n = 0; n < 5; n++) { g.fillStyle = G[l]; g.beginPath(); g.arc(x + (r() - .5) * s * 1.7, y + (r() - .5) * s * .8 - l * s * .16, s * (.52 - l * .1), 0, TAU); g.fill(); } };
  if (o.moss !== 0) for (const [cx, cy, n, d] of [[14, 10, 11, 1], [w - 16, h - 9, 9, -1], [w - 60, 9, 5, -1]]) for (let i = 0; i < n; i++) cu(cx + d * i * 8, cy + (r() - .5) * 5 + (i < 3 ? (d > 0 ? i * -1 : 1) : 0), 9 - i * .45);
}
export function stone(g, i, lit, name, R, shut = false) {
  const r = rnd(101 + i * 17), P = SH[i % 3].map(([x, y]) => [i > 3 ? 184 - x : x, y]); g.save(); g.translate(15, 22);
  const path = () => { g.beginPath(); P.forEach(([x, y], k) => { if (!k) return g.moveTo(x, y); const [a, b] = P[k - 1]; g.quadraticCurveTo(a + (x - a) * .5 + (k % 2 ? 2 : -2), b + (y - b) * .5 + (k % 2 ? -2 : 2), x, y); }); g.closePath(); }; g.lineJoin = 'round';
  path(); const q = g.createLinearGradient(0, 0, 184, 150); q.addColorStop(0, '#56625a'); q.addColorStop(.45, '#38423d'); q.addColorStop(1, '#1b2321'); g.fillStyle = q; g.fill(); g.save(); g.clip();
  // the grain, cracks, lichen
  for (let k = 0; k < 150; k++) { g.fillStyle = r() < .55 ? 'rgba(6,10,8,.28)' : 'rgba(190,210,190,.10)'; g.beginPath(); g.ellipse(r() * 184, r() * 150, 1 + r() * 5, .6 + r() * 1.6, r() * .8 - .2, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(6,10,8,.7)'; g.lineWidth = 1.6; for (let k = 0; k < 3; k++) { let x = 20 + r() * 144, y = r() * 40; g.beginPath(); g.moveTo(x, y); for (let n = 0; n < 6; n++) g.lineTo(x += (r() - .5) * 24, y += 10 + r() * 12); g.stroke(); }
  for (let k = 0; k < 9; k++) { const x = r() * 184, y = 30 + r() * 110, s = 3 + r() * 6; g.fillStyle = ['rgba(202,196,132,.38)', 'rgba(170,190,170,.34)', 'rgba(196,150,74,.32)'][k % 3]; for (let n = 0; n < 7; n++) { g.beginPath(); g.arc(x + (r() - .5) * s * 2, y + (r() - .5) * s * 2, s * .4, 0, TAU); g.fill(); } }
  // a triskele worn almost flat over the name, ogham down the edge
  const cut = (d, w) => { g.save(); g.translate(1, 1.2); g.strokeStyle = 'rgba(205,225,205,.16)'; g.lineWidth = w; g.stroke(d); g.restore(); g.strokeStyle = lit ? '#f7d77a' : '#0c120f'; g.lineWidth = w; if (lit) { g.shadowColor = '#ffb53a'; g.shadowBlur = 14; } g.stroke(d); g.shadowBlur = 0; };
  g.lineCap = 'round'; g.save(); g.translate(92, 46); g.scale(.5, .5); cut(sign(shut ? 'lock' : 'tri'), shut ? 7 : 4.2); g.restore();
  const og = new Path2D(), ex = i > 3 ? 172 : 13; for (let n = 0; n < 11; n++) { const y = 56 + n * 8.4 + (n > 4 ? 5 : 0), s = [-1, 1, 0][(n * 7 + i) % 3]; og.moveTo(ex + (s < 0 ? -7 : s ? 0 : -6), y); og.lineTo(ex + (s < 0 ? 0 : s ? 7 : 6), y - (s ? 0 : 3)); } og.moveTo(ex, 48); og.lineTo(ex, 146); cut(og, 2.2);
  if (lit) { const u = g.createRadialGradient(92, 96, 4, 92, 96, 104); u.addColorStop(0, 'rgba(255,190,80,.34)'); u.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = u; g.fillRect(0, 0, 184, 150); }
  g.restore(); path(); g.strokeStyle = INK; g.lineWidth = 4.6; g.stroke();
  g.save(); if (shut) g.globalAlpha = .62;
  carved(g, name, 92, 100, name.length > 10 ? 23.5 : 27, lit, R); g.restore();
  // moss: a thick cap that hangs over the edge, and cushions at the foot
  const G = ['#2f4a22', '#456a2c', '#5f8a38', '#86ad4c']; const cushion = (x, y, s) => { for (let l = 0; l < 4; l++) for (let n = 0; n < 5; n++) { g.fillStyle = G[l]; g.beginPath(); g.arc(x + (r() - .5) * s * 1.7, y + (r() - .5) * s * .8 - l * s * .16, s * (.52 - l * .1), 0, TAU); g.fill(); } };
  const top = P.slice(2, -2), pts = []; for (let k = 0; k < top.length - 1; k++) for (let f = 0; f < 1; f += .16) pts.push([top[k][0] + (top[k + 1][0] - top[k][0]) * f, top[k][1] + (top[k + 1][1] - top[k][1]) * f]);
  g.fillStyle = INK; for (const [x, y] of pts) { g.beginPath(); g.arc(x, y + 1, 9.5, 0, TAU); g.fill(); } pts.forEach(([x, y], k) => { cushion(x, y + 1, 9); if (r() < .42) { const h = 8 + r() * 22; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x, y + h); g.stroke(); g.strokeStyle = G[1]; g.lineWidth = 4.4; g.stroke(); g.strokeStyle = G[2]; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - .8, y + 4); g.lineTo(x - .8, y + h - 3); g.stroke(); } });
  for (let x = -4; x < 192; x += 11) cushion(x, 148 - r() * 5, 10 + r() * 5);
  // grass, a fern, three small bells
  g.lineCap = 'round'; for (let k = 0; k < 74; k++) { const x = -8 + r() * 200, h = 10 + r() * 24, l = (r() - .5) * 18; g.strokeStyle = [INK, '#33521f', '#4f7a2e', '#7aa548'][k % 4]; g.lineWidth = 1.4 + r() * 1.2; g.beginPath(); g.moveTo(x, 158); g.quadraticCurveTo(x + l * .2, 158 - h * .6, x + l, 158 - h); g.stroke(); }
  const fx = i % 2 ? 168 : 14; for (const a of [-2.3, -1.9, -1.5, -1.1, -.8]) { g.save(); g.translate(fx, 156); g.rotate(a); for (let n = 0; n < 9; n++) { const u = 5 + n * 4; g.fillStyle = n % 2 ? '#5d8c34' : '#47702a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(u, s * 3.4, 1.4, 4.8 - n * .36, s * .5, 0, TAU); g.fill(); } } g.restore(); }
  for (let n = 0; n < 3; n++) { const x = (i % 2 ? 30 : 140) + n * 9, y = 134 + (n % 2) * 6; g.strokeStyle = '#5d8c34'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, 158); g.lineTo(x, y); g.stroke(); g.fillStyle = lit ? '#ffe9a0' : '#c9d8f0'; g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill(); }
  g.restore();
}
  /** a small stone to press */
export function pebble(g, w, h, seed, lit) {
    let s = seed * 97 + 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), j = () => (r() - .5) * 5, m = 5, P = [[m + 9, m + j() * .5], [w * .4, m + j() * .6], [w * .75, m + j() * .5], [w - m - 6, m + 5], [w - m + j() * .4, h * .6], [w - m - 4, h - m - 4], [w * .5, h - m + j() * .4], [m + 5, h - m], [m + j() * .4, h * .5]];
    const path = () => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }; g.lineJoin = 'round'; path(); const q = g.createLinearGradient(0, 0, w * .3, h); q.addColorStop(0, lit ? '#6a5a2c' : '#46524b'); q.addColorStop(.55, lit ? '#3a2f16' : '#27312d'); q.addColorStop(1, lit ? '#241c0e' : '#171f1c'); g.fillStyle = q; g.fill(); g.save(); g.clip(); for (let n = 0; n < w * h / 260; n++) { g.fillStyle = r() < .55 ? 'rgba(4,8,6,.3)' : 'rgba(200,215,195,.08)'; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 4, .5 + r() * 1.3, r(), 0, TAU); g.fill(); }
    g.strokeStyle = lit ? 'rgba(255,226,150,.5)' : 'rgba(215,232,210,.22)'; g.lineWidth = 5; g.beginPath(); P.slice(0, 4).forEach(([x, y], i) => (i ? g.lineTo(x, y + 2) : g.moveTo(x, y + 2))); g.stroke(); if (lit) { const u = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * .6); u.addColorStop(0, 'rgba(255,180,70,.3)'); u.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = u; g.fillRect(0, 0, w, h); } g.restore();
    path(); g.strokeStyle = INK; g.lineWidth = 3.6; g.stroke(); if (lit) { g.strokeStyle = '#f3cd6a'; g.lineWidth = 1.4; g.stroke(); }
    const G = ['#33521f', '#4f7a2e', '#7aa548']; if (w > 80) for (let i = 0; i < 9; i++) for (let l = 0; l < 3; l++) { g.fillStyle = G[l]; g.beginPath(); g.arc((seed % 2 ? 7 : w - 7) + (seed % 2 ? 1 : -1) * i * 4 * r(), h - 6 - (i % 3) * 3 + (r() - .5) * 4 - l, 4 - l, 0, TAU); g.fill(); }
  }

/** an open book of vellum, any size; one page when it is narrow */
export function vellum(g, w, h) {
  let sd = 9; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), two = w > 620, m = two ? w * .37 : w;
  g.fillStyle = 'rgba(4,6,6,.5)'; g.fillRect(12, 16, w - 16, h - 18); g.fillStyle = '#3a1c12'; g.beginPath(); g.roundRect(3, 4, w - 6, h - 10, 9); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
  const page = (x0, x1, flip) => { const W2 = x1 - x0, X = (x) => (flip ? x1 - x : x0 + x); for (let i = 3; i >= 0; i--) { g.beginPath(); g.moveTo(X(W2), 16 + i); g.bezierCurveTo(X(W2 * .78), 9 + i * 2, X(W2 * .4), 12 + i * 2, X(8 - i * 2), 15 + i * 2); g.lineTo(X(8 - i * 2), h - 22 + i * 2); g.bezierCurveTo(X(W2 * .4), h - 26 + i * 2, X(W2 * .78), h - 28 + i * 2, X(W2), h - 18 + i); g.closePath(); g.fillStyle = i ? '#cdb585' : '#eddcb2'; g.fill(); g.strokeStyle = 'rgba(70,40,16,.6)'; g.lineWidth = 1; g.stroke(); }
    g.save(); g.clip(); if (two) { const q = g.createLinearGradient(X(W2 - 80), 0, X(W2), 0); q.addColorStop(0, 'rgba(90,50,20,0)'); q.addColorStop(1, 'rgba(70,36,14,.5)'); g.fillStyle = q; g.fillRect(x0, 0, W2, h); } for (let i = 0; i < W2 * h / 700; i++) { g.fillStyle = `rgba(120,76,30,${r() * .1})`; g.beginPath(); g.arc(x0 + r() * W2, r() * h, 1 + r() * 11, 0, TAU); g.fill(); } g.restore();
    const n = Math.max(12, Math.floor((h - 74) / 16) * 2), k = weave(4, n, (x, y) => (x <= 0 || x >= 4 ? 'V' : y <= 0 || y >= n ? 'H' : x === 2 && y % 12 === 5 ? 'V' : null), 1, { map: (x, y) => [X(15 + x * 4), 32 + y * (h - 74) / n] }); drawKnot(g, k, 3.2, ['#1d6a50', '#b0822c', '#8a2430'], '#2a160c', 'rgba(255,255,255,.35)'); };
  if (two) { page(8, m, false); page(m, w - 8, true); } else page(8, w - 8, false);
}
