// @ts-nocheck
/** what is new on the cards: the elk of light, the moon that is a knot, the thorn in full flower */
import { weave, drawKnot } from './knot';
import { sign } from './emblems';
import { blob } from './lantern';
const TAU = Math.PI * 2, INK = '#14100c';
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** the moon: a disc with a ring of plaitwork, 220 across */
export function moon(g) {
  g.translate(110, 110); for (let i = 0; i < 4; i++) { g.fillStyle = ['#cfe6dc', '#e4f0dc', '#f4f4dc', '#fffbe8'][i]; g.beginPath(); g.arc(0, 0, [104, 74, 50, 28][i], 0, TAU); g.fill(); }
  const k = weave(48, 4, (i, j) => (j <= 0 || j >= 4 ? 'H' : j === 2 && i % 8 === 3 ? 'V' : null), 1, { wrap: true, map: (x, y) => { const a = x / 48 * TAU, r = 79 + y / 4 * 20; return [Math.cos(a) * r, Math.sin(a) * r]; } });
  drawKnot(g, k, 3.6, ['#7fb8a4', '#a99ac8'], '#4c6a78', 'rgba(255,255,255,.5)'); g.strokeStyle = '#4c6a78'; g.lineWidth = 1.6; for (const r of [104, 74]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.strokeStyle = 'rgba(90,130,130,.5)'; g.lineWidth = 2.6; g.lineCap = 'round'; g.save(); g.scale(1.25, 1.25); g.stroke(sign('tri')); g.restore();
}
/** the elk, made of nothing but light; faces left; feet at 0,0; grow = how far the antlers have grown (0–1) */
export function spirit(g, t, h, R, bake) {
  const breathe = Math.sin(t * 1.5) * .8;
  const body = [[-63, -111], [-57, -119], [-46, -127], [-37, -127], [-26, -112], [-14, -98], [-4, -91 - breathe], [18, -86], [42, -89], [55, -80], [58, -64], [50, -46], [46, -36], [49, -25], [46, -14], [47, 0, 1], [40, 0, 1], [40, -13], [40, -24], [34, -36], [27, -48], [4, -50], [-14, -46], [-19, -36], [-20, -24], [-19, -12], [-18, 0, 1], [-25, 0, 1], [-25, -12], [-27, -24], [-30, -40], [-37, -56], [-44, -64, 1], [-41, -72], [-47, -80, 1], [-43, -88], [-47, -97], [-55, -101], [-61, -104]];
  const far = [[-20, -48], [-9, -48], [-10, -34], [-12, -24], [-9, -12], [-7, 0, 1], [-13, 0, 1], [-15, -12], [-18, -24]], far2 = [[24, -52], [42, -48], [35, -36], [36, -24], [32, -12], [33, 0, 1], [27, 0, 1], [27, -12], [30, -25], [24, -36]];
  g.save(); g.lineJoin = 'round';
  const aura = g.createRadialGradient(-6, -86, 4, -6, -86, 130); aura.addColorStop(0, `rgba(170,255,214,${.42 + h * .25})`); aura.addColorStop(1, 'rgba(120,255,200,0)'); g.fillStyle = aura; g.fillRect(-150, -220, 300, 300);
  g.shadowColor = '#8affd0'; g.shadowBlur = 14 * R;
  for (const [p, a] of [[far, .4], [far2, .4], [body, 1]]) { const q = g.createLinearGradient(0, -128, 0, 0); q.addColorStop(0, `rgba(240,255,244,${.95 * a})`); q.addColorStop(.55, `rgba(150,240,204,${.66 * a})`); q.addColorStop(1, `rgba(110,220,190,${.12 * a})`); blob(g, p); g.fillStyle = q; g.fill(); const e = g.createLinearGradient(0, -60, 0, -2); e.addColorStop(0, `rgba(236,255,244,${.9 * a})`); e.addColorStop(1, 'rgba(236,255,244,.05)'); g.strokeStyle = e; g.lineWidth = 1.5; g.stroke(); }
  // spirals inside it, at the shoulder and the haunch
  g.strokeStyle = 'rgba(30,110,96,.55)'; g.lineWidth = 1.7; g.lineCap = 'round'; for (const [x, y, s, d] of [[-24, -68, 14, 1], [38, -68, 14, -1], [8, -69, 9, 1]]) { g.beginPath(); for (let i = 0; i <= 60; i++) { const f = i / 60, a = d * (f * 13 + t * .7), r = s * f; i ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x, y); } g.stroke(); }
  blob(g, [[-38, -122], [-26, -132], [-18, -129], [-28, -120]]); g.fillStyle = '#eafff2'; g.fill(); g.fillStyle = '#1d5a50'; g.beginPath(); g.arc(-47, -116, 1.7, 0, TAU); g.fill();
  // the antlers are boughs, and stars hang in them
  const r = rnd(12), tips = []; const bough = (x, y, a, l, w, d) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l, b = (r() - .5) * l * .4; g.strokeStyle = '#f4fff4'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + X) / 2 + b, (y + Y) / 2, X, Y); g.stroke(); if (d > 0) { bough(X, Y, a - .34 - r() * .22, l * .74, w * .7, d - 1); bough(X, Y, a + .3 + r() * .26, l * .72, w * .7, d - 1); } else tips.push([X, Y]); };
  g.shadowBlur = 8 * R; const sway = Math.sin(t * .8) * .03; bough(-42, -126, -2.05 + sway, 21, 3.2, 3); bough(-36, -127, -1.0 + sway, 21, 3.2, 3);
  tips.forEach(([x, y], i) => { const a = .55 + .45 * Math.sin(t * 2.2 + i * 1.7), s = 2.2 + h * 1.6; g.globalAlpha = a; g.fillStyle = i % 3 ? '#fff6c8' : '#c8fff0'; g.beginPath(); for (let k = 0; k < 8; k++) { const q = k / 8 * TAU, d = k % 2 ? s * .4 : s * 1.7; g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.fill(); }); g.restore();
}
/** threads of light that rise out of the grass and turn into butterflies */
export function moths(g, t, n, w, h0) { for (let i = 0; i < n; i++) { const f = (t * (.05 + i % 3 * .014) + i * .173) % 1, x = (i * 67.3) % w + Math.sin(t * .8 + i * 2) * 16, y = h0 - f * h0 * .92, s = 2.6 + i % 3, k = Math.abs(Math.sin(t * 9 + i)); g.save(); g.translate(x, y); g.rotate(Math.sin(t + i) * .5); g.globalAlpha = Math.sin(f * Math.PI) * .95; g.fillStyle = ['#c8fff0', '#fff2b8', '#e2ccff'][i % 3]; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * s * .7 * k, -s * .3, s * .8 * k + .3, s, d * .4, 0, TAU); g.ellipse(d * s * .5 * k, s * .7, s * .5 * k + .2, s * .6, 0, 0, TAU); g.fill(); } g.restore(); } }
/** the May thorn: no leaf on it, nothing but flower. Foot at 0,0; about 190 high */
export function thorn(g) {
  const r = rnd(29), W = '#7a4a34'; g.lineCap = 'round'; g.lineJoin = 'round';
  const limbs = []; const br = (x, y, a, l, w, d) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l, b = (r() - .5) * l * .45; limbs.push([x, y, (x + X) / 2 + b, (y + Y) / 2, X, Y, w]); if (d > 0) { br(X, Y, a - .38 - r() * .25, l * .76, w * .66, d - 1); br(X, Y, a + .34 + r() * .25, l * .76, w * .66, d - 1); } };
  for (const [a, l] of [[-2.3, 34], [-1.75, 38], [-1.3, 38], [-.82, 34]]) br(0, -66, a, l, 9, 2);
  const trunk = [[-19, 3, 1], [-9, -6], [-7, -30], [-10, -54], [-8, -72], [9, -72], [7, -50], [11, -28], [9, -6], [21, 3, 1], [6, 0], [-4, 0]];
  const cloud = []; for (let i = 0; i < 17; i++) { const a = i / 17 * TAU, q = .9 + r() * .2; cloud.push([Math.cos(a) * 68 * q, -122 + Math.sin(a) * 46 * q, 21 + r() * 7]); } for (let i = 0; i < 12; i++) cloud.push([(r() - .5) * 92, -122 + (r() - .5) * 60, 24]);
  // the back of the crown, the wood, and then the front, so that the boughs are seen in between
  const puff = (dy, k, c) => { g.fillStyle = c; for (const [x, y, s] of cloud) { g.beginPath(); g.arc(x, y + dy, Math.max(1, s * k), 0, TAU); g.fill(); } };
  g.fillStyle = INK; for (const [x, y, s] of cloud) { g.beginPath(); g.arc(x, y, s + 1.6, 0, TAU); g.fill(); } puff(0, 1, '#c9648c'); puff(-3, .9, '#e58fae');
  for (const c of [INK, W]) for (const [x, y, mx, my, X, Y, w] of limbs) { g.strokeStyle = c; g.lineWidth = w * .62 + (c === INK ? 2.4 : 0); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, X, Y); g.stroke(); }
  blob(g, trunk); g.fillStyle = W; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); g.strokeStyle = '#4f2c20'; g.lineWidth = 1.1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-6 + k * 4, -4); g.bezierCurveTo(-3 + k * 3, -26, -8 + k * 5, -46, -5 + k * 3.6, -68); g.stroke(); }
  const flower = (x, y, s, c, m) => { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + x; g.beginPath(); g.arc(x + Math.cos(a) * s * .62, y + Math.sin(a) * s * .62, s * .52, 0, TAU); g.fillStyle = c; g.fill(); } g.fillStyle = m; g.beginPath(); g.arc(x, y, s * .3, 0, TAU); g.fill(); };
  for (let n = 0; n < 760; n++) { const [cx, cy, s] = cloud[Math.floor(r() * cloud.length)], a = r() * TAU, d = Math.sqrt(r()) * s, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, up = (y + 122) / 60, k = r(); if (Math.abs(x) < 26 && y > -92 && k < .7) continue; flower(x, y, 3 + r() * 2.6, up > .35 ? (k < .5 ? '#e88fb0' : '#f3b4c8') : up > -.3 ? (k < .45 ? '#f6bfd0' : k < .8 ? '#fff0f4' : '#ee9dba') : (k < .7 ? '#ffffff' : '#fbd3df'), k < .5 ? '#d8a030' : '#a83e66'); }
}
