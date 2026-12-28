/**
 * Drawn live on the canvas, not baked: the beasts of the pen (goat, cow, piglet, side-on, as approved),
 * the wattle pen itself, the rune that lies on the grass, and the bog's soft pools.
 * The shapes are kept as SVG path strings and turned into Path2D once.
 */
type G = CanvasRenderingContext2D;
const OL = "#1c1410";
const P = new Map<string, Path2D>();
const path = (d: string) => {
  let p = P.get(d);
  if (!p) P.set(d, (p = new Path2D(d)));
  return p;
};
/** one stroke of a shape: fill and/or an outline */
type Part = [d: string, fill: string | null, stroke: string | null, w: number];
function parts(g: G, list: Part[]) {
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const [d, fill, stroke, w] of list) {
    const p = path(d);
    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = w;
      g.stroke(p);
    }
  }
}
function legs(g: G, list: [number, number, number, number][], dark: string, w: number, inner: number, run: number) {
  // a leg from the body (a, top) to the hoof (b, 0): when running they swing
  g.lineCap = "round";
  list.forEach(([a, top, b, end], i) => {
    const sw = run ? Math.sin(run + (i % 2) * Math.PI) * 2.2 : 0;
    g.strokeStyle = OL;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(a, top);
    g.lineTo(b + sw, 0);
    g.stroke();
    g.strokeStyle = dark;
    g.lineWidth = inner;
    g.beginPath();
    g.moveTo(a, top);
    g.lineTo(b + sw, end);
    g.stroke();
  });
}

export type Beast = "goat" | "cow" | "pig";

/** a goat: lean, long legs, upright tail, a long face with a beard, horns swept back */
function goat(g: G, run: number, body: string) {
  const dark = "#8a7a66";
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.beginPath();
  g.ellipse(0, 1, 15, 3, 0, 0, Math.PI * 2);
  g.fill();
  legs(g, [[-7, -9, -1, -0.01], [7, -9, 9, -0.01]], dark, 2.6, 1.2, run ? run + 1 : 0);
  parts(g, [["M-12 -14 C-12 -20 -4 -21 4 -20 C10 -20 13 -17 13 -13 C13 -9 10 -7 4 -7 C-3 -7 -9 -7 -11 -9 C-12 -10 -12 -12 -12 -14 Z", body, OL, 1.3]]);
  legs(g, [[-9, -9, -10, -1.5], [9, -9, 10, -1.5]], body, 3, 1.5, run);
  parts(g, [
    ["M-11.5 -17 C-14 -20 -15 -22 -13 -23 C-12 -21 -11 -19 -10 -18", dark, OL, 1],
    ["M8 -18 C10 -23 12 -26 15 -27 L19 -26 C17 -23 15 -19 13 -14 Z", body, OL, 1.2],
    ["M14 -28 C16 -31 21 -31 24 -27 C26 -24 25 -21 23 -21 C20 -21 17 -23 14 -24 Z", body, OL, 1.2],
    ["M21 -21.5 C21 -18 20.5 -16 19.5 -15 C19 -17 19 -19 19.5 -21", dark, OL, 0.9],
    ["M16 -29 C14 -33 10 -35 7 -33 M18 -29.5 C17 -34 13 -37 9.5 -36", null, OL, 2.6],
    ["M16 -29 C14 -33 10 -35 7 -33 M18 -29.5 C17 -34 13 -37 9.5 -36", null, "#b8a888", 1.2],
    ["M15 -27 C12 -27 10 -26 9 -24 C11 -24 13 -25 15 -25.5 Z", dark, OL, 0.9],
    ["M18.9 -26.5 a1.1 0.8 0 1 0 2.2 0 a1.1 0.8 0 1 0 -2.2 0", OL, null, 0],
    ["M24 -25 l1 0.5", null, OL, 0.9],
    ["M-8 -19.5 C-2 -20.5 4 -20.5 9 -19", null, dark, 1.6],
    ["M-6 -17 C-1 -18 4 -18 8 -17", null, "rgba(242,236,224,0.9)", 1.4],
  ]);
}
/** a cow: deep body, broad pale muzzle, short horns, a pink udder, a tufted tail, white patches */
function cow(g: G, run: number) {
  const hide = "#a8643a";
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.beginPath();
  g.ellipse(1, 1, 20, 3.6, 0, 0, Math.PI * 2);
  g.fill();
  legs(g, [[-11, -8, -11, -1], [9, -8, 10, -1]], "#6a3a1e", 3.4, 1.8, run ? run + 1 : 0);
  parts(g, [
    ["M-17 -19 C-20 -16 -20 -10 -19 -6", null, OL, 1.4],
    ["M-19 -7 C-21 -5 -20 -2 -18.5 -3 C-18 -4 -18 -6 -19 -7 Z", "#3a2414", OL, 0.8],
    ["M-17 -17 C-18 -25 -8 -27 2 -26 C11 -26 16 -23 16 -16 C16 -10 12 -8 4 -8 C-4 -8 -12 -8 -15 -10 C-17 -12 -17 -14 -17 -17 Z", hide, OL, 1.3],
    ["M-10 -24 C-5 -25 -2 -21 -5 -17 C-9 -15 -13 -19 -10 -24 Z M3 -13 C7 -14 10 -11 8 -9 C5 -8 1 -10 3 -13 Z M8 -24 C11 -25 13 -22 11 -20 C9 -19 7 -21 8 -24 Z", "#f4efe2", null, 0],
    ["M-4 -8.5 C-4 -5 2 -5 2 -8.5 Z", "#f0b0b0", OL, 1],
    ["M-2.6 -6 v1.6 M-0.8 -5.6 v1.6 M0.8 -6 v1.6", null, OL, 1],
  ]);
  legs(g, [[-13, -9, -14, -1.6], [11, -9, 12, -1.6]], hide, 3.6, 2, run);
  parts(g, [
    ["M12 -24 C16 -26 20 -24 22 -20 C24 -16 24 -12 22 -10 C20 -9 18 -11 17 -13 C15 -16 13 -19 12 -24 Z", hide, OL, 1.2],
    ["M19.5 -14 C21 -16 24.5 -15.5 25 -12.5 C25.4 -10 23 -8.6 21 -9.4 C19.4 -10 18.8 -12.4 19.5 -14 Z", "#e8c0a8", OL, 1],
    ["M22.7 -11.6 a0.7 0.7 0 1 0 1.4 0 a0.7 0.7 0 1 0 -1.4 0", OL, null, 0],
    ["M17 -24 C17.5 -27 19 -28.5 20.5 -28 M15 -24 C14.5 -27 13.4 -28.5 12 -28.2", null, OL, 2.2],
    ["M17 -24 C17.5 -27 19 -28.5 20.5 -28 M15 -24 C14.5 -27 13.4 -28.5 12 -28.2", null, "#efe6cc", 1],
    ["M13 -22 C10 -23 8 -22 7.5 -20 C10 -20 12 -20.5 13.5 -21 Z", hide, OL, 0.9],
    ["M18.3 -19.6 a1.1 0.9 0 1 0 2.2 0 a1.1 0.9 0 1 0 -2.2 0", OL, null, 0],
    ["M-10 -25 C-3 -26.5 5 -26.5 11 -24.5", null, "rgba(208,144,94,0.9)", 1.6],
  ]);
}
function pig(g: G, run: number) {
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.beginPath();
  g.ellipse(0, 1, 10, 2.6, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = OL;
  g.lineWidth = 2;
  g.lineCap = "round";
  [-5, -2, 3, 6].forEach((lx, i) => {
    const sw = run ? Math.sin(run * 1.3 + i * 1.6) * 1.6 : 0;
    g.beginPath();
    g.moveTo(lx, -3);
    g.lineTo(lx + sw, 1);
    g.stroke();
  });
  parts(g, [
    ["M-9 -7 C-9 -13 -2 -14 3 -13 C8 -13 11 -10 10 -6 C9 -3 4 -2 -1 -2 C-6 -2 -9 -4 -9 -7 Z", "#f0a8a8", OL, 1.2],
    ["M8.8 -7.5 a2.2 2.6 0 1 0 4.4 0 a2.2 2.6 0 1 0 -4.4 0", "#e88a8a", OL, 0.9],
    ["M5 -12 l1 -4 l3 3 Z", "#f0a8a8", OL, 0.9],
    ["M6.2 -9 a0.8 0.8 0 1 0 1.6 0 a0.8 0.8 0 1 0 -1.6 0", OL, null, 0],
    ["M-9 -8 c-3 -1 -4 2 -2 3 c2 1 1 -3 -1 -2", null, OL, 1],
    ["M-4 -12 C-1 -13 3 -13 6 -12", null, "#ffd8d8", 1.4],
  ]);
}
/** a beast at its feet (x, y), facing right unless flipped; run is a phase (0 = standing) */
export function drawBeast(g: G, kind: Beast, x: number, y: number, s: number, flip: boolean, run = 0, tint = 0) {
  g.save();
  g.translate(x, y + (run ? -Math.abs(Math.sin(run * 0.5)) * 2 : 0));
  g.scale(flip ? -s : s, s);
  if (kind === "goat") goat(g, run, tint ? "#e6dfcc" : "#d8cfc0");
  else if (kind === "cow") cow(g, run);
  else pig(g, run);
  g.restore();
}

/* ---------------- the pen: an oval of posts and woven hazel hurdles, the gate toward the road ---------------- */
/** hurdles between the posts from angle a0 to a1, at the centre (cx, cy), half-axes rx, ry */
function hurdle(g: G, cx: number, cy: number, rx: number, ry: number, a0: number, a1: number) {
  const n = 8;
  for (const [h, w] of [[-26, 0.6], [-17, -0.6], [-8, 0.6]] as const) {
    g.beginPath();
    for (let k = 0; k <= n; k++) {
      const a = a0 + ((a1 - a0) * k) / n;
      const x = cx + Math.cos(a) * rx;
      const y = cy + Math.sin(a) * ry + h * 0.8 + Math.sin((k / n) * Math.PI) * w;
      if (k) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.strokeStyle = OL;
    g.lineWidth = 5;
    g.stroke();
    g.strokeStyle = "#a8844e";
    g.lineWidth = 3;
    g.stroke();
    g.strokeStyle = "#7a5a32";
    g.lineWidth = 1;
    g.setLineDash([6, 5]);
    g.stroke();
    g.setLineDash([]);
  }
}
function post(g: G, x: number, y: number) {
  g.fillStyle = "#5a3e26";
  g.strokeStyle = OL;
  g.lineWidth = 1.1;
  g.beginPath();
  g.roundRect(x - 2.5, y - 26, 5, 26, 1.5);
  g.fill();
  g.stroke();
}
const POSTS = 14;
/** which side of the pen: "back" (far half, before the beasts) or "front"; the gate gap is at angle gateA */
export function drawPenHalf(g: G, cx: number, cy: number, rx: number, ry: number, gateA: number, half: "back" | "front", open: number) {
  g.lineCap = "round";
  g.lineJoin = "round";
  if (half === "back") {
    g.fillStyle = "#5a8a3e";
    g.beginPath();
    g.ellipse(cx, cy + 3, rx - 5, ry - 4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(60,40,20,0.18)";
    g.beginPath();
    g.ellipse(cx, cy + 5, rx * 0.6, ry * 0.5, 0, 0, Math.PI * 2);
    g.fill();
  }
  const posts: number[] = [];
  for (let i = 0; i < POSTS; i++) posts.push(gateA + ((i + 0.5) / POSTS) * Math.PI * 2);
  for (let i = 0; i < POSTS; i++) {
    const a0 = posts[i];
    const a1 = posts[(i + 1) % POSTS] + (i === POSTS - 1 ? Math.PI * 2 : 0);
    // the gap between the last post and the first is the gate
    if (i === POSTS - 1) continue;
    const mid = (a0 + a1) / 2;
    if ((Math.sin(mid) < 0) !== (half === "back")) continue;
    hurdle(g, cx, cy, rx, ry, a0, a1);
  }
  for (const a of posts) if ((Math.sin(a) < 0) === (half === "back")) post(g, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  // the gate: a hurdle on the gap, swung out once the rope is cut
  if (half === "front") {
    const ga = posts[POSTS - 1];
    const gb = posts[0] + Math.PI * 2;
    const x0 = cx + Math.cos(ga) * rx;
    const y0 = cy + Math.sin(ga) * ry;
    const x1 = cx + Math.cos(gb) * rx;
    const y1 = cy + Math.sin(gb) * ry;
    const sw = open * 1.3;
    const ex = x0 + (x1 - x0) * Math.cos(sw) + Math.cos(gateA) * Math.sin(sw) * Math.hypot(x1 - x0, y1 - y0);
    const ey = y0 + (y1 - y0) * Math.cos(sw) + Math.sin(sw) * 6;
    for (const h of [-22, -14, -6]) {
      g.beginPath();
      g.moveTo(x0, y0 + h);
      g.lineTo(ex, ey + h);
      g.strokeStyle = OL;
      g.lineWidth = 5;
      g.stroke();
      g.strokeStyle = "#a8844e";
      g.lineWidth = 3;
      g.stroke();
    }
  }
}
/** where the rope knot sits on the gate (for the game's timing ring) */
export function penKnot(cx: number, cy: number, rx: number, ry: number, gateA: number, k: number): [number, number] {
  const gb = gateA + (0.5 / POSTS) * Math.PI * 2;
  return [cx + Math.cos(gb) * rx, cy + Math.sin(gb) * ry - 18 + k * 9];
}
/** the rope knot, glowing, and the ring closing on it: r from 1 (wide) to 0 (on the knot) */
export function drawKnot(g: G, x: number, y: number, r: number, live: boolean, cut: boolean, t: number) {
  if (cut) {
    // two frayed ends hanging
    g.strokeStyle = "#e8d8a0";
    g.lineWidth = 2;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x - 3, y - 2);
    g.lineTo(x - 5, y + 5);
    g.moveTo(x + 3, y - 2);
    g.lineTo(x + 4, y + 6);
    g.stroke();
    return;
  }
  const glow = live ? 1 : 0.45 + 0.15 * Math.sin(t * 3);
  const gr = g.createRadialGradient(x, y, 0, x, y, 26);
  gr.addColorStop(0, `rgba(255,244,160,${(0.85 * glow).toFixed(2)})`);
  gr.addColorStop(1, "rgba(255,244,160,0)");
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, 26, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = OL;
  g.lineWidth = 4;
  g.lineCap = "round";
  const knot = path("M-6 -4 C-2 -8 4 -6 3 0 C2 5 -5 5 -5 1 C-5 -2 0 -3 2 0 M3 1 l4 6 M-5 2 l-3 6");
  g.save();
  g.translate(x, y);
  g.stroke(knot);
  g.strokeStyle = "#e8d8a0";
  g.lineWidth = 2.2;
  g.stroke(knot);
  g.restore();
  if (!live) return;
  // the ring: it closes on the knot; the moment to cut is when it lies on the dashed inner ring
  const R = 8 + r * 30;
  const near = Math.abs(R - 12) < 4;
  g.strokeStyle = near ? "#ffffff" : "#fff4a0";
  g.lineWidth = near ? 3.4 : 2.4;
  g.beginPath();
  g.arc(x, y, R, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.85)";
  g.lineWidth = 1.4;
  g.setLineDash([3, 3]);
  g.beginPath();
  g.arc(x, y, 12, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
}

/* ---------------- the rune on the ground: a triskele in a ring, lying flat ---------------- */
const TRIS = "M0 0 Q-30 -40 0 -66 A34 34 0 1 1 30 -30 A20 20 0 1 0 6 -46";
/** the figure at (x, y), radius R across; col and width; alpha a */
export function drawTriskele(g: G, x: number, y: number, R: number, col: string, w: number, a: number) {
  if (a <= 0.01) return;
  const k = R / 120;
  g.save();
  g.translate(x, y);
  g.scale(k, k * 0.5);
  g.globalAlpha *= a;
  g.strokeStyle = col;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.lineWidth = w / k;
  g.beginPath();
  g.arc(0, 0, 120, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = (w * 0.6) / k;
  g.beginPath();
  g.arc(0, 0, 106, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = w / k;
  const p = path(TRIS);
  for (const r of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
    g.save();
    g.rotate(r);
    g.stroke(p);
    g.restore();
  }
  g.restore();
}

/* ---------------- the bog: pools that run into one another ---------------- */
export type Pool = { cx: number; cy: number; rx: number; ry: number; pts: [number, number][] };
function chaikin(pts: [number, number][], n: number) {
  for (let k = 0; k < n; k++) {
    const o: [number, number][] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    pts = o;
  }
  return pts;
}
/** a soft, uneven pool round (cx, cy), turned by rot */
export function makePool(cx: number, cy: number, rx: number, ry: number, rot: number, seed: number): Pool {
  const o: [number, number][] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const k = 1 + 0.14 * Math.sin(a * 2 + seed) + 0.08 * Math.sin(a * 3 + seed * 2);
    const x = Math.cos(a) * rx * k;
    const y = Math.sin(a) * ry * k;
    o.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return { cx, cy, rx, ry, pts: chaikin(o, 3) };
}
function poolPath(g: G, p: Pool, dx: number, dy: number) {
  p.pts.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy)));
  g.closePath();
}
/** still water, or ice: the shore, one firm line, flat water with a paler shallow, a few strokes of light. dx, dy: world to screen */
export function drawPools(g: G, pools: Pool[], dx: number, dy: number, ice: boolean, t: number) {
  g.lineJoin = g.lineCap = "round";
  const all = () => {
    g.beginPath();
    for (const p of pools) poolPath(g, p, dx, dy);
  };
  for (const [col, w] of ice ? ([["#e8f0f8", 20], ["#27304f", 5]] as const) : ([["#4f6a38", 22], ["#2a3426", 5]] as const)) {
    g.strokeStyle = col;
    g.lineWidth = w;
    all();
    g.stroke();
  }
  g.fillStyle = ice ? "#b9d3e8" : "#5f93a6";
  all();
  g.fill();
  g.save();
  all();
  g.clip();
  // deep water inside a paler shallow
  g.fillStyle = ice ? "#9dbdd9" : "#3f7288";
  g.beginPath();
  for (const p of pools) g.ellipse(p.cx + dx, p.cy + dy + 3, p.rx * 0.8, p.ry * 0.76, 0, 0, Math.PI * 2);
  g.fill();
  for (const p of pools) {
    const x = p.cx + dx, y = p.cy + dy;
    if (ice) {
      g.strokeStyle = "rgba(255,255,255,0.85)";
      g.lineWidth = 1.6;
      for (let k = 0; k < 3; k++) {
        const a = p.cx * 0.7 + k * 2.1;
        let cx = x + Math.cos(a) * 12, cy = y + Math.sin(a) * 6;
        g.beginPath();
        g.moveTo(cx, cy);
        for (let q = 1; q < 5; q++) {
          cx += Math.cos(a + Math.sin(q * 5 + a) * 0.7) * p.rx * 0.19;
          cy += Math.sin(a + Math.sin(q * 5 + a) * 0.7) * p.ry * 0.2;
          g.lineTo(cx, cy);
        }
        g.stroke();
      }
      g.fillStyle = "rgba(255,255,255,0.4)";
      g.beginPath();
      g.moveTo(x - p.rx * 0.5, y - p.ry * 0.1);
      g.lineTo(x - p.rx * 0.2, y - p.ry * 0.55);
      g.lineTo(x - p.rx * 0.08, y - p.ry * 0.55);
      g.lineTo(x - p.rx * 0.38, y - p.ry * 0.1);
      g.fill();
    } else {
      g.strokeStyle = "rgba(226,244,240,0.75)";
      g.lineWidth = 2;
      for (const [u, v, w] of [[-0.35, -0.42, 34], [0.2, -0.2, 22], [-0.1, 0.34, 28]]) {
        const sx = x + u * p.rx + Math.sin(t * 0.6 + p.cx + v * 9) * 3, sy = y + v * p.ry;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + w, sy);
        g.stroke();
      }
    }
  }
  g.restore();
}
/** clumps of reeds on the shore, and lilies on the water (on ice there are only the dry reeds) */
export function drawBogPlants(g: G, reeds: [number, number][], lilies: [number, number][], dx: number, dy: number, ice: boolean, t: number) {
  g.lineCap = "round";
  if (!ice)
    lilies.forEach(([x0, y0], i) => {
      const x = x0 + dx, y = y0 + dy + Math.sin(t * 0.9 + x0) * 0.8;
      g.fillStyle = i % 2 ? "#7fae58" : "#6a9a4c";
      g.strokeStyle = OL;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x, y);
      g.ellipse(x, y, 10, 5.4, 0, 0.35 + i, i + 6.2);
      g.closePath();
      g.fill();
      g.stroke();
      if (i % 3) return;
      for (const [r, c] of [[5, "#ffc9dc"], [3.2, "#fff4f8"]] as [number, string][]) {
        g.fillStyle = c;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          g.beginPath();
          g.ellipse(x + 2 + Math.cos(a) * r * 0.7, y - 3 + Math.sin(a) * r * 0.42, r * 0.62, r * 0.4, a, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.fillStyle = "#ffd34a";
      g.beginPath();
      g.arc(x + 2, y - 3.4, 1.4, 0, Math.PI * 2);
      g.fill();
    });
  for (const [x0, y0] of reeds) {
    const x = x0 + dx, y = y0 + dy, sw = Math.sin(t * 1.4 + x0) * 1.6;
    for (const [w, c] of [[4, OL], [2.2, ice ? "#a89a80" : "#6f8f3c"]] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      for (const [d, h, l] of [[-5, 20, -5], [0, 30, 1], [5, 23, 6]]) {
        g.beginPath();
        g.moveTo(x + d * 0.5, y);
        g.quadraticCurveTo(x + d * 0.6, y - h * 0.6, x + l + sw, y - h);
        g.stroke();
      }
    }
    g.fillStyle = "#6a4426";
    g.strokeStyle = OL;
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(x + 1 + sw, y - 32, 2.8, 6.4, 0.08, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
}
/** rings spreading where something wades */
export function drawRipples(g: G, x: number, y: number, t: number) {
  for (let k = 0; k < 3; k++) {
    const f = (t * 1.4 + k / 3) % 1;
    const r = 8 + f * 26;
    g.strokeStyle = `rgba(238,246,251,${(0.9 * (1 - f)).toFixed(2)})`;
    g.lineWidth = 1.3;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI * 2);
    g.stroke();
  }
}

/** a Celtic high cross, foot at (x, y), h tall: a ring round the crossing, a boss with a spiral, a plinth */
export function celticCross(g: G, x: number, y: number, h: number, stone = "#9a968a") {
  const k = h / 40;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineJoin = "round";
  g.strokeStyle = OL;
  g.lineWidth = 1.2 / k;
  // the plinth
  g.fillStyle = shade(stone, -0.12);
  g.beginPath();
  g.moveTo(-8, 0);
  g.lineTo(-6.5, -5);
  g.lineTo(6.5, -5);
  g.lineTo(8, 0);
  g.closePath();
  g.fill();
  g.stroke();
  // the ring, behind the arms
  g.beginPath();
  g.arc(0, -28, 8.2, 0, Math.PI * 2);
  g.arc(0, -28, 5.4, 0, Math.PI * 2, true);
  g.fillStyle = shade(stone, -0.06);
  g.fill("evenodd");
  g.stroke();
  // shaft and arms, the ends a little flared
  g.fillStyle = stone;
  g.beginPath();
  g.moveTo(-3, -5);
  g.lineTo(-2.6, -24.5);
  g.lineTo(-11, -25.5);
  g.lineTo(-12.5, -27);
  g.lineTo(-12.5, -29);
  g.lineTo(-11, -30.5);
  g.lineTo(-2.6, -31.5);
  g.lineTo(-3.2, -39);
  g.lineTo(-1.6, -40.5);
  g.lineTo(1.6, -40.5);
  g.lineTo(3.2, -39);
  g.lineTo(2.6, -31.5);
  g.lineTo(11, -30.5);
  g.lineTo(12.5, -29);
  g.lineTo(12.5, -27);
  g.lineTo(11, -25.5);
  g.lineTo(2.6, -24.5);
  g.lineTo(3, -5);
  g.closePath();
  g.fill();
  g.stroke();
  // a light on the left, a knot band down the shaft, the boss with its spiral
  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.lineWidth = 0.8 / k;
  g.beginPath();
  g.moveTo(-2, -7);
  g.lineTo(-1.8, -23);
  g.stroke();
  g.strokeStyle = shade(stone, -0.35);
  g.lineWidth = 0.7 / k;
  g.beginPath();
  for (let i = 0; i < 4; i++) {
    const yy = -8 - i * 4;
    g.moveTo(-1.6, yy);
    g.quadraticCurveTo(0, yy - 2, 1.6, yy);
    g.moveTo(-1.6, yy - 2);
    g.quadraticCurveTo(0, yy, 1.6, yy - 2);
  }
  g.stroke();
  g.fillStyle = shade(stone, 0.08);
  g.beginPath();
  g.arc(0, -28, 2.6, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = OL;
  g.lineWidth = 0.8 / k;
  g.stroke();
  g.strokeStyle = shade(stone, -0.4);
  g.lineWidth = 0.5 / k;
  g.beginPath();
  for (let q = 0; q < 2.2 * Math.PI * 2; q += 0.3) g.lineTo(Math.cos(q) * q * 0.16, -28 + Math.sin(q) * q * 0.16);
  g.stroke();
  g.restore();
}
/** a colour a little lighter (amt > 0) or darker */
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
