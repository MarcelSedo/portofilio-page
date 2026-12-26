// @ts-nocheck
/** six signs, cut in stone: every one is only lines, in a box of 100 round 0,0 */
const TAU = Math.PI * 2;
const sp = (cx, cy, r0, r1, turns, rot, dir = 1) => { let d = ''; const n = Math.ceil(turns * 26); for (let i = 0; i <= n; i++) { const t = i / n, a = rot + dir * t * turns * TAU, r = r0 + (r1 - r0) * t; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`; } return d; };
const both = (f) => f(1) + f(-1);
export const TRISKELE = [0, 1, 2].map((k) => { const a = -Math.PI / 2 + k * TAU / 3; return sp(Math.cos(a) * 21, Math.sin(a) * 21, 1.5, 19, 1.9, a + Math.PI * .1); }).join('') ;
const SIGN = {
  // the stag's head, his antlers ending in spirals
  ride: both((s) => `M${s * 9} 2 C${s * 14} -10 ${s * 30} -8 ${s * 30} -24 ${''}` + sp(s * 23, -24, 7, 1, 1.4, s > 0 ? 0 : Math.PI, -s) + `M${s * 17} -7 C${s * 30} -2 ${s * 40} -8 ${s * 42} -16` + `M${s * 8} -4 C${s * 9} -18 ${s * 10} -26 ${s * 6} -38` + `M${s * 12} 6 Q${s * 24} 2 ${s * 28} 10 Q${s * 20} 16 ${s * 12} 11 M${s * 5} 15 l${s * 3} 2`) + 'M-12 4 Q0 -4 12 4 Q13 20 7 32 Q0 42 -7 32 Q-13 20 -12 4Z M-3 32 Q0 35 3 32',
  // the bow and its arrow
  learn: 'M-26 -36 C12 -30 30 -8 30 0 C30 8 12 30 -26 36' + sp(-28, -30, 1, 6.5, 1.3, 0, 1) + sp(-28, 30, 1, 6.5, 1.3, 0, -1) + 'M-22 -34 L-22 34 M-40 0 L42 0 M32 -8 L43 0 L32 8 M-40 0 l-6 -7 M-33 0 l-6 -7 M-40 0 l-6 7 M-33 0 l-6 7',
  // the crown over the mouth
  beasts: 'M-31 -31 L-15 -21 Q0 -27 15 -21 L31 -31 L29 -5 L38 8 L25 14 L14 33 L0 41 L-14 33 L-25 14 L-38 8 L-29 -5Z M-20 -4 L-7 4 M20 -4 L7 4 M-6 20 L6 20 L0 27Z M-8 6 L-11 22 M8 6 L11 22 M0 27 L0 32 M-11 24 L-7 34 L-4 31 M11 24 L7 34 L4 31 M-12 -29 L-15 -45 L-6 -36 L0 -47 L6 -36 L15 -45 L12 -29',
  // a bird made of one line and three spirals
  creatures: 'M-40 -14 L-28 -20 Q-22 -32 -10 -26 C6 -18 8 -2 26 6 C36 10 42 18 44 28 C30 26 24 24 14 26 C-6 30 -24 18 -24 -2 Q-24 -10 -28 -14 Z M-19 -19 a1.6 1.6 0 1 0 .1 0' + sp(-4, 6, 1.5, 11, 1.8, 1, 1) + 'M-6 27 L-10 42 M-16 42 L-4 42 M4 28 L4 42 M-2 42 L10 42',
  // the book, open
  how: 'M0 -20 Q-20 -34 -42 -24 L-42 24 Q-20 14 0 28 Q20 14 42 24 L42 -24 Q20 -34 0 -20Z M0 -20 L0 28' + sp(-22, -2, 1.5, 11, 1.8, 0, 1) + sp(22, -2, 1.5, 11, 1.8, Math.PI, -1),
  // hammer over anvil
  forge: 'M-38 12 Q-28 26 -12 26 L-14 36 L-24 42 L24 42 L14 36 L12 26 L34 26 L34 12Z M-38 12 L34 12 M-16 -38 L18 -38 L18 -18 L-16 -18Z M1 -18 L1 4 M26 -8 L36 -16 M26 2 L38 0 M-24 -6 L-34 -12',
  // a lock: this stone is shut
  lock: 'M-20 -2 L20 -2 L20 30 L-20 30Z M-13 -2 L-13 -16 a13 13 0 0 1 26 0 L13 -2 M0 10 L0 20',
  // the ringed cross
  settings: 'M-26 0 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0Z M-15 0 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0Z M-5 -42 L5 -42 L4 -4 L42 -5 L42 5 L4 4 L5 42 L-5 42 L-4 4 L-42 5 L-42 -5 L-4 -4Z',
};
export type Sign = keyof typeof SIGN;
const cache = {};
export const sign = (k) => (cache[k] ??= new Path2D(SIGN[k] ?? TRISKELE));
/** cut into stone; `lit` pours gold in the cut */
export function carve(g, path, x, y, s, lit, w = 5, gold = '#f3cd6a') {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
  g.translate(1.2, 1.5); g.strokeStyle = 'rgba(255,250,235,.30)'; g.lineWidth = w; g.stroke(path);
  g.translate(-1.2, -1.5); g.strokeStyle = '#211a22'; g.lineWidth = w; g.stroke(path);
  if (lit > 0) { g.globalAlpha = lit; g.shadowColor = '#ffb84a'; g.shadowBlur = 16 * lit; g.strokeStyle = gold; g.lineWidth = w * .62; g.stroke(path); g.shadowBlur = 0; g.strokeStyle = '#fff3c8'; g.lineWidth = w * .2; g.stroke(path); }
  g.restore();
}
