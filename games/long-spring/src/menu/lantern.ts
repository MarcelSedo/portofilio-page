// @ts-nocheck
/** the lantern in the wheel: a shadow theatre in three depths, eight pictures a second */
const TAU = Math.PI * 2;
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** a smooth line through points; a point with a third value 1 is a sharp corner */
export function blob(g, P, close = true) {
  const n = P.length; g.beginPath(); g.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < (close ? n : n - 1); i++) { const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n], k = .17;
    const t1 = b[2] ? [0, 0] : [(c[0] - a[0]) * k, (c[1] - a[1]) * k], t2 = c[2] ? [0, 0] : [(d[0] - b[0]) * k, (d[1] - b[1]) * k];
    if (!close && i === 0) t1[0] = t1[1] = 0; if (!close && i === n - 2) t2[0] = t2[1] = 0;
    g.bezierCurveTo(b[0] + t1[0], b[1] + t1[1], c[0] - t2[0], c[1] - t2[1], c[0], c[1]); }
  if (close) g.closePath();
}
const fill = (g, P) => { blob(g, P); g.fill(); };
/** a leg of three bones that tapers: from the hip, angles measured from straight down, forward is + */
function leg(g, x, y, a, b, c, L, w) {
  const p = [[x, y]]; let q = 0; [a, b, c].forEach((v, i) => { q = v; const l = p[p.length - 1]; p.push([l[0] + Math.sin(q) * L[i], l[1] + Math.cos(q) * L[i]]); });
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 3; i++) { const w0 = w * [1, .52, .36][i], w1 = w * [.52, .36, .34][i], [x0, y0] = p[i], [x1, y1] = p[i + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l; g.beginPath(); g.moveTo(x0 + nx * w0, y0 + ny * w0); g.lineTo(x1 + nx * w1, y1 + ny * w1); g.lineTo(x1 - nx * w1, y1 - ny * w1); g.lineTo(x0 - nx * w0, y0 - ny * w0); g.fill(); g.beginPath(); g.arc(x1, y1, w1, 0, TAU); g.fill(); g.beginPath(); g.arc(x0, y0, w0, 0, TAU); g.fill(); }
  return p[3];
}
/** the gallop: where the legs are at phase u (0–1); hind legs push, fore legs reach */
const fore = (u) => { const s = Math.sin(u * TAU), c = Math.cos(u * TAU), fold = Math.max(0, c); return [s * .95 + .1, s * .8 - .25 - fold * 1.15, s * .8 - .1 - fold * 1.5]; };
const hind = (u) => { const s = Math.sin(u * TAU), c = Math.cos(u * TAU), fold = Math.max(0, c); return [s * .8 + .15 + fold * .25, s * .85 - .55 - fold * .55, s * .8 + .12 - fold * .15]; };
const crown = (g, x, y, k, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.beginPath(); g.moveTo(-9, 2); g.lineTo(-12, -13); g.lineTo(-5, -6); g.lineTo(0, -17); g.lineTo(5, -6); g.lineTo(12, -13); g.lineTo(9, 2); g.fill(); g.restore(); };

function wolf(g, k, o) {
  const u = (k % 8) / 8, b = Math.sin(u * TAU) * 5, st = Math.cos(u * TAU) * 5, r = rnd(7 + k % 4);
  g.save(); g.translate(0, -b - 4); g.rotate(-st * .012);
  leg(g, 36, -56, ...fore(u + .08), [27, 24, 9], 11); leg(g, -50, -58, ...hind(u + .56), [28, 25, 12], 14);
  // the brush of the tail, torn by the wind
  const T = [[-54, -76]], tw = (i) => Math.sin(i * .62 + k * .8) * (2 + i * 1.5), wd = [6, 11, 15, 17, 16, 12, 6]; for (let i = 0; i < 7; i++) T.push([-66 - i * 15, -78 + i * 2.5 + tw(i) - wd[i]]); T.push([-182, -58 + tw(8), 1]); for (let i = 6; i >= 0; i--) { const y = -78 + i * 2.5 + tw(i) + wd[i]; T.push([-72 - i * 15 - 12, y + 5, 1], [-64 - i * 15, y - 2]); } T.push([-54, -58]); fill(g, T);
  // body: rump, back, the mane standing up in spikes, ruff
  const B = [[-68, -62], [-60, -80], [-34, -82 - st * .5], [-6, -80 - st * .5]]; for (let i = 0; i < 6; i++) { const x = 2 + i * 11.5, y = -84 - i * 4.4; B.push([x - 13 - r() * 5, y - 15 - r() * 7, 1], [x + 5, y - 2, 1]); }
  B.push([76, -112], [86, -94], [78, -70]); for (let i = 0; i < 5; i++) B.push([64 - i * 9, -50 + i * 4 + r() * 7, 1], [62 - i * 9, -60 + i * 4.6, 1]); B.push([16, -40], [-14, -47], [-38, -55], [-54, -42]); fill(g, B);
  // the head: long, low, the jaws open
  const j = k % 4 < 2 ? 1 : .55; g.save(); g.translate(66, -92); g.rotate(.1 + Math.sin(k * .8) * .04);
  fill(g, [[-20, 12], [-14, -12], [-9, -17, 1], [-15, -40, 1], [0, -22, 1], [2, -20, 1], [8, -42, 1], [15, -18, 1], [24, -15], [36, -13], [54, -13], [64, -10], [68, -3], [63, 3], [58, 4, 1], [54, 17, 1], [49, 5, 1], [44, 6, 1], [41, 13, 1], [37, 7, 1], [32, 8, 1], [29, 15, 1], [25, 9, 1], [18, 12], [2, 26]]);
  g.save(); g.translate(16, 12); g.rotate(j * .42); fill(g, [[-18, -6], [2, 0], [10, 0, 1], [13, -8, 1], [17, 0, 1], [22, 0, 1], [25, -8, 1], [29, 0, 1], [33, 0, 1], [38, -13, 1], [42, 0, 1], [46, 3], [42, 11], [24, 15], [4, 17], [-20, 14]]); g.restore();
  crown(g, 0, -26, 1.15, -.18); g.fillStyle = o.eye; g.shadowColor = o.eye; g.shadowBlur = 14 * o.R; g.beginPath(); g.moveTo(17, -6); g.quadraticCurveTo(24, -11, 31, -5); g.quadraticCurveTo(24, -3, 17, -6); g.fill(); g.restore();
  g.fillStyle = o.ink; g.shadowBlur = 0;
  leg(g, 26, -54, ...fore(u + .24), [28, 25, 9], 12); leg(g, -52, -58, ...hind(u + .72), [29, 26, 12], 16);
  g.restore();
}
const antler = (g, x, y, d, k) => { g.save(); g.translate(x, y); g.scale(d * k, k); g.lineCap = 'round'; const L = (p, w) => { g.lineWidth = w; blob(g, p, false); g.stroke(); }; L([[0, 0], [-7, -14], [-24, -24], [-30, -42], [-24, -56]], 4.4); L([[-12, -18], [-4, -30], [-6, -42]], 3.2); L([[-26, -28], [-40, -32], [-46, -44]], 3); L([[-29, -40], [-42, -48], [-42, -58]], 2.6); L([[-3, -7], [8, -14], [16, -12]], 3); g.restore(); };
function stag(g, k, o, ride = true) {
  const u = (k % 8) / 8, b = Math.sin(u * TAU) * 6, st = Math.cos(u * TAU); g.save(); g.translate(0, -b - 6); g.rotate(-st * .05);
  const Lf = [31, 28, 13], Lh = [30, 32, 16];
  leg(g, 34, -72, ...fore(u + .08), Lf, 9); leg(g, -42, -74, ...hind(u + .56), Lh, 13);
  fill(g, [[-52, -84], [-34, -98], [0, -95], [26, -100], [40, -118], [50, -134], [60, -138], [62, -118], [56, -98], [48, -76], [34, -62], [6, -62], [-22, -68], [-44, -62], [-56, -72]]);
  fill(g, [[-50, -90], [-62, -92], [-66, -80], [-56, -78]]);
  // head and neck
  g.save(); g.translate(56, -134); g.rotate(.16 + st * .06); fill(g, [[-9, 8], [-8, -8], [2, -14], [16, -9], [34, 2], [40, 8], [36, 14], [22, 14], [8, 18]]); fill(g, [[-4, -10], [-20, -16], [-26, -10, 1], [-10, -4]]);
  g.strokeStyle = o.ink; antler(g, 0, -11, 1, .95); antler(g, 5, -11, -.8, .9); g.fillStyle = o.eye; g.beginPath(); g.arc(15, -2, 1.9, 0, TAU); g.fill(); g.fillStyle = o.ink; g.restore();
  leg(g, 26, -70, ...fore(u + .24), Lf, 10); leg(g, -40, -74, ...hind(u + .72), Lh, 15);
  if (ride) { // she leans into it, her hair and her gown behind her
    const w = (i) => Math.sin(k * .9 - i * .9) * (3 + i * 2);
    fill(g, [[4, -96], [16, -104], [20, -122], [16, -136], [6, -138], [-4, -126], [-14, -108], [-34, -96 + w(1)], [-60, -92 + w(2)], [-84, -96 + w(3), 1], [-62, -80 + w(2)], [-38, -76], [-10, -70], [12, -58], [22, -72]]);
    fill(g, [[14, -130], [30, -122], [46, -122], [46, -117], [30, -115], [12, -122]]);
    g.beginPath(); g.ellipse(17, -147, 7.6, 9, .3, 0, TAU); g.fill();
    fill(g, [[18, -157], [6, -160], [-10, -152 + w(.5)], [-34, -152 + w(1)], [-62, -158 + w(2)], [-94, -150 + w(3), 1], [-64, -144 + w(2)], [-78, -134 + w(2.6), 1], [-44, -136 + w(1.4)], [-14, -134 + w(.6)], [6, -138]]);
    // the ribbon, torn along behind her
    const up2 = [], dn = []; for (let i = 0; i < 9; i++) { const x = 6 - i * 18, y = -151 + Math.sin(k * .8 - i * .8) * (1 + i * 2.1) - i * 2, h = 1.2 + 3 * Math.abs(Math.cos(k * .8 - i * .8 + .6)); up2.push([x, y - h]); dn.unshift([x, y + h]); } fill(g, [...up2, [-146, -168 + Math.sin(k * .8 - 7) * 16, 1], ...dn]); g.shadowBlur = 0; g.strokeStyle = o.ink;
  }
  g.restore();
}
export function king(g, k, o) { // the king himself, as he hunts: the crown, the high collar, the torn gown, the long hands
  const w = (i) => Math.sin(k * .7 - i * 1.1) * (2 + i * 2.2), s = Math.sin(k * .5) * 5; g.save(); g.translate(-226 + s, -16 + Math.sin(k * .8) * 3); g.scale(1.12, 1.12);
  const hand = (x, y, a, n) => { g.save(); g.translate(x, y); g.rotate(a); g.lineCap = 'round'; g.strokeStyle = o.ink; g.beginPath(); g.ellipse(3, 0, 7, 6, 0, 0, TAU); g.fill(); for (let i = 0; i < 4; i++) { const q = -.5 + i * .3 + Math.sin(k * .9 + i) * .07; g.lineWidth = 4 - i * .3; blob(g, [[4, -3 + i * 2], [4 + Math.cos(q) * 17, -3 + i * 2 + Math.sin(q) * 17], [6 + Math.cos(q + .5) * 30, i * 2 + Math.sin(q + .32) * 34]], false); g.stroke(); } g.lineWidth = 3.4; blob(g, [[0, 4], [6, 12], [14, 15]], false); g.stroke(); g.restore(); };
  fill(g, [[8, -132], [36, -142 + w(.4)], [60, -146 + w(.5)], [64, -136 + w(.5)], [58, -118 + w(1), 1], [40, -120], [14, -108]]); hand(62, -141 + w(.5), .05, 0);
  fill(g, [[-8, -130], [12, -132], [23, -116], [25, -88], [31, -52], [42, -22], [50, 2 + w(.6), 1], [32, -10], [24, 8, 1], [10, -8], [0, 10, 1], [-14, -8], [-26, 8 + w(1), 1], [-38, -12], [-60, 2 + w(1.6), 1], [-62, -20], [-92, -14 + w(2), 1], [-68, -44 + w(1)], [-104, -48 + w(2.4), 1], [-52, -78 + w(.6)], [-26, -108]]);
  fill(g, [[-12, -118], [-24, -150, 1], [-4, -136], [14, -136], [34, -148, 1], [27, -116]]);
  g.save(); g.translate(13, -150); g.rotate(.16); fill(g, [[-10, -8], [0, -15], [10, -8], [9, 4], [4, 15], [0, 18], [-4, 14], [-9, 4]]); crown(g, 0, -11, 1.05, 0); g.fillStyle = o.eye; for (const x of [-1, 7]) { g.beginPath(); g.ellipse(x, -2, 2.1, 1.3, .2, 0, TAU); g.fill(); } g.restore(); g.fillStyle = o.ink;
  fill(g, [[14, -124], [44, -120 + w(.4)], [70, -114 + w(.6)], [76, -106 + w(.6)], [68, -78 + w(1.4), 1], [56, -92], [34, -92], [18, -98]]); hand(74, -109 + w(.6), .16, 1); g.restore(); }
function archer(g, k, o) {
  const c = k % 24, pull = c < 11 ? c / 11 : c < 14 ? 1 : 0, w = Math.sin(k * .7); g.save(); g.translate(-96, 0);
  fill(g, [[-10, -118], [10, -118], [13, -96], [10, -78], [24, -30], [34, 2], [-36, 2], [-24, -36], [-10, -78], [-14, -98]]); g.beginPath(); g.ellipse(4, -134, 8.6, 10.4, .1, 0, TAU); g.fill();
  fill(g, [[6, -146], [-8, -146], [-14, -128], [-18, -100 + w * 2], [-34, -76 + w * 5], [-46, -70 + w * 8, 1], [-26, -98], [-8, -122]]);
  const hx = 14 - pull * 26; g.strokeStyle = o.ink; g.lineCap = 'round'; g.lineWidth = 8; blob(g, [[8, -112], [34, -116], [60, -119]], false); g.stroke(); blob(g, [[-6, -112], [-20 - pull * 10, -110 + pull * -6], [hx, -119]], false); g.lineWidth = 7.4; g.stroke();
  const bx = 60, t = pull * 7; g.lineWidth = 4.4; blob(g, [[bx - 8 - t, -176 + t], [bx + 8, -152], [bx + 4, -119], [bx + 8, -86], [bx - 8 - t, -62 - t]], false); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx - 8 - t, -176 + t); g.lineTo(pull ? hx : bx - 8, -119); g.lineTo(bx - 8 - t, -62 - t); g.stroke();
  const shaft = (x) => { g.strokeStyle = g.fillStyle = o.ribbon; g.shadowColor = o.ribbon; g.shadowBlur = 12 * o.R; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, -119); g.lineTo(x + 66, -119); g.moveTo(x, -119); g.lineTo(x - 7, -125); g.moveTo(x, -119); g.lineTo(x - 7, -113); g.stroke(); g.beginPath(); g.moveTo(x + 78, -119); g.lineTo(x + 62, -125); g.lineTo(x + 62, -113); g.fill(); g.shadowBlur = 0; g.fillStyle = g.strokeStyle = o.ink; };
  if (c < 14) shaft(hx); else if (c < 20) shaft(20 + (c - 13) * 64); g.restore();
}
function horse(g, k, o) {
  const u = (k % 8) / 8, b = Math.sin(u * TAU) * 6, st = Math.cos(u * TAU), w = (i) => Math.sin(k * .9 - i) * (3 + i * 2); g.save(); g.translate(-26, -b - 4); g.rotate(-st * .05);
  leg(g, 36, -70, ...fore(u + .08), [30, 27, 13], 11); leg(g, -44, -72, ...hind(u + .56), [30, 30, 15], 15);
  fill(g, [[-58, -80], [-44, -98], [-8, -92], [24, -98], [44, -122], [58, -138], [72, -140], [70, -116], [60, -90], [48, -68], [30, -58], [0, -60], [-26, -64], [-50, -58]]);
  fill(g, [[-54, -92], [-74, -98 + w(1)], [-98, -88 + w(2)], [-128, -92 + w(3), 1], [-100, -74 + w(2)], [-112, -62 + w(3), 1], [-78, -74 + w(1)], [-56, -76]]);
  g.save(); g.translate(64, -136); g.rotate(.34 + st * .06); fill(g, [[-10, 8], [-10, -8], [-4, -22, 1], [4, -10], [20, -5], [42, 2], [46, 9], [40, 15], [20, 13], [6, 18]]); g.restore();
  const M = [[66, -150]]; for (let i = 0; i < 6; i++) M.push([50 - i * 9, -142 + i * 7 - 12 + w(i * .5), 1], [48 - i * 8, -130 + i * 6, 1]); M.push([30, -98], [60, -128]); fill(g, M);
  leg(g, 28, -68, ...fore(u + .24), [30, 27, 13], 12); leg(g, -42, -72, ...hind(u + .72), [30, 30, 15], 17); g.restore();
  // a raven over it
  const f = [1, .4, -.5, -.9, -.4, .4][k % 6]; g.save(); g.translate(64, -224 + Math.sin(k * .4) * 6); fill(g, [[-22, 0], [-4, -6], [12, -7], [26, -1, 1], [12, 3], [-8, 5], [-34, 7, 1]]); for (const s of [1, .75]) fill(g, [[-8, -3], [-20, -24 * f * s], [-44, -44 * f * s, 1], [-34, -28 * f * s, 1], [-40, -20 * f * s, 1], [6, -2]]); g.restore();
}
function hearth(g, k, o) { // she tells it by the fire, and it rides in the smoke
  const r = rnd(3 + k % 5), n = Math.sin(k * .45), q = (r() - .5) * 12;
  // what she tells, up in the smoke
  g.save(); g.translate(26 + Math.sin(k * .2) * 5, -142); g.scale(.46, .46); g.fillStyle = g.strokeStyle = o.far; stag(g, k, { ...o, ink: o.far, ribbon: o.far, eye: o.hole }, true); g.restore(); g.strokeStyle = o.far; g.lineCap = 'round'; for (const [d, w] of [[-1, 5], [1, 3.6]]) { g.lineWidth = w; g.beginPath(); for (let i = 0; i < 26; i++) { const y = -66 - i * 3, x = 22 + d * (6 + i * 1.7) + Math.sin(i * .34 + k * .3) * (2 + i * .3); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.fillStyle = g.strokeStyle = o.ink;
  // the fire, its heart cut out of the slide
  g.save(); g.translate(22, 0); fill(g, [[-20, -4], [-19, -26], [-10 + q * .4, -40], [-9 + q, -62 - r() * 12, 1], [4, -42], [13 + q * .5, -54, 1], [19, -22], [18, -4]]); g.fillStyle = o.hole; fill(g, [[-10, -8], [-10, -22], [-3 + q * .3, -40 - r() * 6, 1], [3, -26], [8 + q * .3, -33, 1], [11, -16], [9, -8]]); g.fillStyle = o.ink; for (const s of [-1, 1]) { g.save(); g.rotate(s * .2); g.beginPath(); g.roundRect(-34, -9, 68, 9, 4); g.fill(); g.restore(); } g.restore();
  // the mother on a stone, her arm up in the telling
  g.save(); g.translate(-92, 0); fill(g, [[-46, 4], [-50, -22], [-40, -36], [-12, -38], [0, -20], [2, 4]]); fill(g, [[-34, -34], [-37, -62], [-31, -92], [-20, -101], [-8, -96], [-5, -76], [-4, -56], [22, -55], [40, -42], [45, -20], [52, 2], [6, 4], [-10, -20]]); g.beginPath(); g.ellipse(-13 + n, -115, 9.4, 11.2, .16 + n * .05, 0, TAU); g.fill(); fill(g, [[-4 + n, -116], [1 + n, -113, 1], [-4 + n, -110]]);
  fill(g, [[-8, -127], [-24, -128], [-33, -110], [-38, -84], [-46, -58 + n * 2], [-41, -48, 1], [-31, -62], [-23, -92], [-18, -106]]); g.lineWidth = 8.4; blob(g, [[-12, -90], [10, -90 - n * 3], [30, -112 - n * 5]], false); g.stroke(); g.lineWidth = 3; for (const a of [-1.7, -1.3, -.9, -.45]) { g.beginPath(); g.moveTo(30, -112 - n * 5); g.lineTo(30 + Math.cos(a) * 14, -112 - n * 5 + Math.sin(a) * 14); g.stroke(); } g.lineWidth = 7.6; blob(g, [[-14, -86], [2, -68], [24, -60]], false); g.stroke(); g.restore();
  // the child on the other side, arms round her knees, looking up at it
  g.save(); g.translate(104, 0); fill(g, [[24, 2], [27, -22], [20, -42], [8, -48], [-2, -42], [-6, -32], [-18, -36], [-26, -28], [-28, -10], [-36, 2]]); g.save(); g.translate(4, -58); g.rotate(-.34 + n * .04); g.beginPath(); g.ellipse(0, 0, 9, 10, 0, 0, TAU); g.fill(); fill(g, [[-8, 0], [-12, 3, 1], [-7, 5]]); fill(g, [[-2, -11], [10, -10], [18, 2], [22, 16], [15, 18, 1], [9, 8]]); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-7 + i * 4, -9 - Math.sin(i / 4 * Math.PI) * 3, 2.8, 0, TAU); g.fill(); } g.restore(); g.lineWidth = 6; blob(g, [[8, -40], [-8, -26], [-22, -22]], false); g.stroke(); g.restore();
}
/** the smith at his anvil, for the forge */
export function smith(g, k, o) {
  g.save(); g.translate(-34, 0);
  const c = k % 9, up = [0, .4, .8, 1, 1, .5, 0, 0, 0][c]; g.fillStyle = g.strokeStyle = o.ink; g.lineCap = g.lineJoin = 'round';
  // the anvil on its block of oak, and the blade on it
  fill(g, [[52, 2], [54, -26, 1], [92, -26, 1], [94, 2]]); fill(g, [[58, -24], [66, -36], [64, -46], [44, -50], [32, -60, 1], [62, -61], [104, -61, 1], [104, -50, 1], [86, -46], [82, -36], [90, -24]]);
  // legs apart, boots, the long apron
  fill(g, [[-40, 2, 1], [-39, -8], [-31, -40], [-27, -80], [-8, -78], [-14, -38], [-20, 2, 1]]); fill(g, [[-8, -78], [10, -80], [14, -42], [15, -9], [30, -4], [31, 2, 1], [4, 2, 1], [1, -38]]);
  fill(g, [[-24, -92], [10, -94], [17, -60], [19, -24, 1], [-6, -18], [-25, -22, 1], [-27, -60]]);
  // a straight back, broad shoulders, a narrow waist
  fill(g, [[-23, -84], [-33, -118], [-31, -134], [-16, -143], [2, -144], [17, -136], [21, -122], [14, -102], [10, -84]]);
  // his head up, a short beard, his hair tied behind
  g.save(); g.translate(1 + up * -2, -157); g.rotate(.1 - up * .14); fill(g, [[-6, 4], [7, 4], [9, 18], [-9, 18]]); g.beginPath(); g.ellipse(0, -2, 9.4, 11.4, 0, 0, TAU); g.fill(); fill(g, [[8, -5], [14.5, 1, 1], [8, 3]]); fill(g, [[-3, 4], [10, 3], [12, 11], [7, 19, 1], [-1, 12]]);
  fill(g, [[-2, -14], [-10, -10], [-12, 0], [-20, 6], [-24, 19, 1], [-13, 12], [-6, 2]]); g.beginPath(); g.arc(-11, -8, 4.6, 0, TAU); g.fill(); g.strokeStyle = o.hole || 'rgba(255,214,140,.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-8.6, -6.4); g.lineTo(9, -7.6); g.stroke(); g.restore(); g.strokeStyle = o.ink;
  // the near hand holds the blade with tongs
  g.lineWidth = 10; blob(g, [[13, -127], [24, -102], [42, -84]], false); g.stroke(); g.lineWidth = 3; for (const d of [-2, 2]) { g.beginPath(); g.moveTo(40, -86 + d); g.lineTo(66, -64 + d * .4); g.stroke(); }
  g.save(); g.strokeStyle = '#fff0b8'; g.lineWidth = 4; g.shadowColor = '#ff9a30'; g.shadowBlur = 14; g.beginPath(); g.moveTo(62, -63); g.lineTo(98, -64); g.stroke(); g.restore();
  // the other swings the hammer: down on the anvil, forward, and high over his shoulder
  const P = [[[4, -112], [34, -96], .55], [[2, -152], [30, -158], -.5], [[-30, -154], [-14, -184], -1.05]], q = up * 2, n = Math.min(1, Math.floor(q)), f = q - n, L = (a, b) => a + (b - a) * f, E = [0, 1].map((x) => L(P[n][0][x], P[n + 1][0][x])), H = [0, 1].map((x) => L(P[n][1][x], P[n + 1][1][x])), A = L(P[n][2], P[n + 1][2]);
  g.lineWidth = 12; blob(g, [[-20, -128], E, H], false); g.stroke(); g.save(); g.translate(H[0], H[1]); g.rotate(A); g.lineWidth = 4.6; g.beginPath(); g.moveTo(-9, 0); g.lineTo(38, 0); g.stroke(); fill(g, [[30, -14, 1], [44, -14, 1], [44, 14, 1], [30, 14, 1]]); g.restore();
  if (c > 5) { const r = rnd(k + 2); g.strokeStyle = o.hole ? o.ink : '#ffe9a0'; g.lineWidth = 2; for (let i = 0; i < 15; i++) { const q = -Math.PI * r(), d = (c - 5) * 15 + r() * 16; g.beginPath(); g.moveTo(80 + Math.cos(q) * d, -66 + Math.sin(q) * d * .8); g.lineTo(80 + Math.cos(q) * (d + 8), -66 + Math.sin(q) * (d + 8) * .8); g.stroke(); } }
  g.restore();
}
function harp(g, k, o) {
  const s = Math.sin(k * .5); g.save(); g.translate(-6, 0);
  // the one who plays, on a stone
  fill(g, [[-94, 2], [-88, -34], [-50, -40], [-34, -30], [-28, 2]]); fill(g, [[-80, -36], [-76, -76], [-70, -100], [-56, -106], [-46, -98], [-46, -70], [-44, -48], [-18, -46], [-2, -30], [6, 0], [-14, 2], [-28, -18], [-60, -22]]); g.beginPath(); g.ellipse(-54, -119, 8.6, 10.4, .2 + s * .05, 0, TAU); g.fill(); fill(g, [[-50, -131], [-66, -130], [-72, -110], [-78, -78 + s * 2], [-92, -52 + s * 4, 1], [-72, -66], [-62, -108]]);
  g.strokeStyle = o.ink; g.lineCap = 'round'; g.lineWidth = 7.4; blob(g, [[-52, -96], [-28, -80 + s * 3], [4, -84 + s * 6]], false); g.stroke(); blob(g, [[-52, -92], [-30, -66 - s * 3], [2, -60 - s * 6]], false); g.stroke();
  // the harp, its head a spiral
  g.lineWidth = 9; blob(g, [[-20, -34], [16, -14], [60, -2]], false); g.stroke(); blob(g, [[60, -2], [78, -60], [66, -118], [50, -140]], false); g.stroke(); blob(g, [[-20, -34], [-16, -96], [10, -118], [32, -114], [50, -140]], false); g.lineWidth = 8; g.stroke(); g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 40; i++) { const a = -1.2 + i * .24, q = 14 - i * .34, x = 58 + Math.cos(a) * q, y = -146 + Math.sin(a) * q; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  for (let i = 0; i < 9; i++) { const x0 = -8 + i * 7, y0 = [-108, -112, -115, -114, -112, -116, -120, -126, -132][i], x1 = -8 + i * 8, y1 = -26 + i * 3, hit = (k + i * 5) % 9 < 2; g.lineWidth = hit ? 2.6 : 1.2; g.strokeStyle = hit ? o.ribbon : o.ink; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + (hit ? (k % 2 ? 4 : -4) : 0), (y0 + y1) / 2, x1, y1); g.stroke(); }
  // the tune goes up in spirals
  for (let n = 0; n < 4; n++) { const f = ((k / 26 + n / 4) % 1), x = 92 + n * 16 + Math.sin(f * 6 + n) * 18, y = -70 - f * 140; g.save(); g.globalAlpha *= Math.sin(f * Math.PI) * .9; g.strokeStyle = o.ribbon; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 30; i++) { const a = i * .32 + n, q = 11 - i * .34; i ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); g.restore(); }
  g.restore();
}
export const SLIDES = [
  { on: [stag], back: king, run: 1, s: 1.12, light: ['#fff3cc', '#f2c266', '#6e3f1c'], ink: '#23101a' },
  { on: [archer], run: 0, s: 1.22, light: ['#f6ffd2', '#c9d36a', '#3f5a24'], ink: '#14200f' },
  { on: [wolf], run: 1.35, s: 1.3, light: ['#ffe0b4', '#e8633a', '#5a1016'], ink: '#1c060c' },
  { on: [horse], run: 1.1, s: 1.08, light: ['#f0f8ff', '#86b8dc', '#1c3a66'], ink: '#0a1424' },
  { on: [hearth], run: 0, s: 1.1, light: ['#ffe9c4', '#d99ad0', '#43245e'], ink: '#1a0c24' },
  { on: [smith], run: 0, s: 1.16, light: ['#fff0c8', '#f08a3a', '#54200e'], ink: '#180a08' },
  { on: [harp], run: 0, s: 1.24, light: ['#f2fff4', '#9ed0b4', '#1f4a44'], ink: '#0a1a18' },
];
/** everything between the glass and the figure; drawn round 0,0 = the middle of the wheel, radius RR */
export function slide(g, i, k, R, bake, fig = 1) {
  const S = SLIDES[i], o = { ink: S.ink, eye: S.light[0], ribbon: S.ink, R: 0, hole: S.light[0], far: S.light[2] };
  const run = k * S.run;
  const strip = (key, h, fn, v, y, a) => { const w = 720, c = bake(`ls${key}${i}`, w, h, fn), x = -((run * v) % w); g.globalAlpha = A * a; g.drawImage(c, x - 360, y, w, h); g.drawImage(c, x + 360, y, w, h); g.globalAlpha = A; };
  const A = g.globalAlpha;
  strip('far', 150, (o2) => { o2.fillStyle = S.light[2]; o2.beginPath(); o2.moveTo(0, 150); for (let x = 0; x <= 720; x += 8) o2.lineTo(x, 104 + Math.sin(x / 720 * TAU * 2) * 16 + Math.sin(x / 720 * TAU * 5) * 6); o2.lineTo(720, 150); o2.fill(); for (const [x, h, w] of [[70, 52, 13], [98, 62, 15], [128, 48, 13], [420, 74, 17], [560, 40, 12], [580, 52, 13]]) { o2.beginPath(); o2.moveTo(x - w * .5, 130); o2.lineTo(x - w * .42, 130 - h * .8); o2.lineTo(x - w * .05, 130 - h); o2.lineTo(x + w * .4, 130 - h * .86); o2.lineTo(x + w * .52, 130); o2.fill(); } o2.fillRect(64, 72, 42, 9); }, 2.4, -186, .34);
  strip('mid', 230, (o2) => { const r = rnd(i * 13 + 5); o2.fillStyle = o2.strokeStyle = S.light[2]; o2.lineCap = 'round'; const br = (x, y, a, l, w, d) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; o2.lineWidth = w; o2.beginPath(); o2.moveTo(x, y); o2.quadraticCurveTo((x + X) / 2 + (r() - .5) * l * .3, (y + Y) / 2, X, Y); o2.stroke(); if (d > 0) { br(X, Y, a - .3 - r() * .4, l * .72, w * .62, d - 1); br(X, Y, a + .25 + r() * .4, l * .7, w * .62, d - 1); } }; for (const x of [90, 290, 505, 640]) br(x, 226, -1.57 + (r() - .5) * .2, 46 + r() * 18, 10, 5); o2.beginPath(); o2.moveTo(0, 230); for (let x = 0; x <= 720; x += 10) o2.lineTo(x, 212 + Math.sin(x / 720 * TAU * 3) * 8); o2.lineTo(720, 230); o2.fill(); }, 7, -240, .62);
  if (S.back && fig > .5) { g.fillStyle = o.ink; S.back(g, k, o); }
  g.save(); g.translate(0, -30); g.scale(S.s, S.s);
  g.globalAlpha = A * fig; g.fillStyle = g.strokeStyle = o.ink; if (fig > .01) for (const f of S.on) f(g, k, o); g.restore(); g.globalAlpha = A;
  strip('near', 90, (o2) => { const r = rnd(i + 31); o2.fillStyle = o2.strokeStyle = S.ink; o2.beginPath(); o2.moveTo(0, 90); for (let x = 0; x <= 720; x += 10) o2.lineTo(x, 48 + Math.sin(x / 720 * TAU * 2 + 1) * 5); o2.lineTo(720, 90); o2.fill(); o2.lineCap = 'round'; for (let x = 0; x < 720; x += 3.2) { const h = 8 + r() * 20, l = (r() - .5) * 14; o2.lineWidth = 1.2 + r() * 1.6; o2.beginPath(); o2.moveTo(x, 54); o2.quadraticCurveTo(x + l * .2, 54 - h * .6, x + l, 54 - h); o2.stroke(); } }, 16, -78, 1);
}
