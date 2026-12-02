/**
 * The land drawn the Kells way: thick dark outlines, flat colours, spirals and moss.
 * The shapes come from tools/kells-src.svg (see kells-data.ts); here they are baked into sprites,
 * once per land, with their colours turned to that land: grey and bare in the Rot, green and mossy in spring.
 * The bare trees of the dark are grown by code: three thick limbs, two thinner from each, two thinner again,
 * every one curling to a claw.
 */
import type { Biome } from "./config";
import { KELLS, type KAsset } from "./kells-data";
import { bake, mix, type Spr } from "./sprites";

type G = CanvasRenderingContext2D;
export type KellsId = keyof typeof KELLS;

const INK = "#17130e";
const SHADOW = "#b3a684";
/** the small bright things that only grow in a living land: berries, blossom */
const BRIGHT = new Set(["#b8303a", "#c8303a", "#f0ead8", "#e8e0c8", "#d9b33a"]);

function hsl(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}
function fromHsl(h: number, s: number, l: number) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v: number) => Math.round(Math.max(0, Math.min(1, v + m)) * 255);
  return `#${((1 << 24) | (to(r) << 16) | (to(g) << 8) | to(b)).toString(16).slice(1)}`;
}

/** a colour of the drawing, as this land has it */
export function landColour(hex: string, b: Biome): string {
  const c = hex.toLowerCase();
  if (c === SHADOW) return "rgba(0,0,0,0.28)";
  const rot = b.foliage === 0;
  if (BRIGHT.has(c)) return rot ? "#3a3630" : b.foliage === 1 ? mix(c, "#4a4038", 0.35) : c;
  const { h, s, l } = hsl(c);
  if (l < 0.1) return c;
  // greens: moss, grass, leaves
  if (h > 65 && h < 175 && s > 0.12) {
    if (rot) return fromHsl(55, 0.08, l * 0.82);
    if (b.foliage === 1) return fromHsl(h - 6, s * 0.72, l * 0.95);
    if (b.foliage === 3) return fromHsl(h, Math.min(1, s * 1.05), Math.min(0.9, l * 1.06));
    return c;
  }
  // stones (cool greys)
  if (s < 0.16 && l > 0.2) return mix(rot ? mix(c, "#000000", 0.12) : c, b.rock, rot ? 0.4 : 0.22);
  // bark and wood (browns)
  if (h > 10 && h < 50 && s > 0.12 && l < 0.6) return rot ? mix(fromHsl(h, s * 0.35, l * 0.9), b.trunk, 0.35) : mix(c, b.trunk, 0.15);
  return c;
}

function paintShapes(g: G, a: KAsset, b: Biome) {
  g.scale(a.k, a.k);
  g.translate(-a.ax, -a.ay);
  for (const [d, fill, stroke, w] of a.shapes) {
    const p = new Path2D(d);
    if (fill) {
      g.fillStyle = landColour(fill, b);
      g.fill(p);
    }
    if (stroke) {
      g.strokeStyle = landColour(stroke, b);
      g.lineWidth = w;
      g.stroke(p);
    }
  }
}

/** one of the drawn things, baked for a land (flip: drawn the other way round) */
export function kellsSprite(S: number, id: KellsId, b: Biome, flip = false): Spr {
  const a = KELLS[id];
  const W = a.w * a.k;
  const H = a.h * a.k;
  const below = 10 * a.k;
  return bake(S, W, H, W / 2, H - below, (g) => {
    if (flip) g.scale(-1, 1);
    paintShapes(g, a, b);
  });
}

/* ---------------- the bare trees: grown, not drawn ---------------- */

type Pt = { x: number; y: number; a: number; w: number };
function rng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function grow(R: () => number, x: number, y: number, a: number, len: number, w0: number, w1: number, bend: number, steps: number, wob: number) {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    pts.push({ x, y, a, w: w0 + ((w1 - w0) * i) / steps });
    if (i < steps) {
      a += bend / steps + (R() - 0.5) * wob;
      x += (Math.cos(a) * len) / steps;
      y += (Math.sin(a) * len) / steps;
    }
  }
  return pts;
}
function limbPath(pts: Pt[]) {
  const L: [number, number][] = [];
  const Q: [number, number][] = [];
  for (const p of pts) {
    const nx = -Math.sin(p.a);
    const ny = Math.cos(p.a);
    L.push([p.x + (nx * p.w) / 2, p.y + (ny * p.w) / 2]);
    Q.push([p.x - (nx * p.w) / 2, p.y - (ny * p.w) / 2]);
  }
  const e = pts[pts.length - 1];
  const tip: [number, number] = [e.x + Math.cos(e.a) * Math.max(e.w, 1) * 0.9, e.y + Math.sin(e.a) * Math.max(e.w, 1) * 0.9];
  const all = [...L, tip, ...Q.reverse()];
  const p = new Path2D();
  p.moveTo(all[0][0], all[0][1]);
  for (const q of all.slice(1)) p.lineTo(q[0], q[1]);
  p.closePath();
  return p;
}
export type BareKind = "oak" | "yew" | "hawthorn" | "lichen";
type BareCfg = {
  seed: number; lean: number; trunkLen: number; trunkW: number; trunkBend: number; mainLen: number; ratio: number; spread: number;
  curl: [number, number, number]; mains: { t: number; da: number }[]; col: string; dark: string; hollow: number; lichen?: boolean;
};
const BARE: Record<BareKind, BareCfg> = {
  oak: { seed: 7, lean: -0.06, trunkLen: 72, trunkW: 26, trunkBend: 0.18, mainLen: 50, ratio: 0.64, spread: 0.5, curl: [0.22, 0.5, 1.15], mains: [{ t: 0.72, da: -1.05 }, { t: 1, da: -0.12 }, { t: 0.86, da: 1.0 }], col: "#3a2a1e", dark: "#1c130c", hollow: 4 },
  yew: { seed: 41, lean: 0.05, trunkLen: 52, trunkW: 30, trunkBend: -0.1, mainLen: 54, ratio: 0.62, spread: 0.6, curl: [0.3, 0.6, 1.25], mains: [{ t: 0.6, da: -1.25 }, { t: 1, da: -0.05 }, { t: 0.8, da: 1.2 }], col: "#4a2e22", dark: "#24160e", hollow: 5 },
  hawthorn: { seed: 77, lean: -0.18, trunkLen: 60, trunkW: 18, trunkBend: 0.55, mainLen: 46, ratio: 0.66, spread: 0.65, curl: [0.35, 0.7, 1.4], mains: [{ t: 0.55, da: -1.1 }, { t: 1, da: 0.2 }, { t: 0.8, da: 1.1 }], col: "#33261c", dark: "#18100a", hollow: 6 },
  lichen: { seed: 23, lean: 0.22, trunkLen: 80, trunkW: 22, trunkBend: -0.45, mainLen: 54, ratio: 0.64, spread: 0.55, curl: [0.25, 0.55, 1.2], mains: [{ t: 0.68, da: -1.2 }, { t: 1, da: -0.25 }, { t: 0.84, da: 0.85 }], col: "#2e2420", dark: "#14100c", hollow: 3, lichen: true },
};
const BARE_K = 0.52;
/** a bare tree of the dark: drawn in panel units around (0, 0), scaled into the sprite */
export function bareTreeSprite(S: number, kind: BareKind, b: Biome, flip = false, seedPlus = 0): Spr {
  const c = { ...BARE[kind], seed: BARE[kind].seed + seedPlus * 101 };
  const W = 200 * BARE_K;
  const H = 180 * BARE_K;
  return bake(S, W, H, W / 2, H - 8 * BARE_K, (g) => {
    if (flip) g.scale(-1, 1);
    g.scale(BARE_K, BARE_K);
    const R = rng(c.seed);
    type Limb = { pts: Pt[]; lv: number };
    const limbs: Limb[] = [];
    const trunk = grow(R, 0, 3, -Math.PI / 2 + c.lean, c.trunkLen, c.trunkW, c.trunkW * 0.58, c.trunkBend, 12, 0.08);
    for (const s of [-1, 1]) limbs.push({ pts: grow(R, s * c.trunkW * 0.3, -2, s < 0 ? Math.PI - 0.15 : 0.15, c.trunkW * 1.15, c.trunkW * 0.5, 1.6, s < 0 ? -0.35 : 0.35, 8, 0.1), lv: 1 });
    limbs.push({ pts: trunk, lv: 0 });
    const out = (a: number) => (Math.cos(a) >= 0 ? 1 : -1);
    const branch = (lv: number, p: Pt, a: number, len: number, w0: number) => {
      const pts = grow(R, p.x, p.y, a, len, w0, w0 * 0.48, out(a) * c.curl[lv - 1], 10, 0.16);
      limbs.push({ pts, lv });
      if (lv < 3) {
        const e = pts[10];
        const m = pts[6];
        const d = out(a);
        branch(lv + 1, e, e.a + d * c.spread * (0.7 + 0.5 * R()), len * c.ratio, e.w * 1.05);
        branch(lv + 1, m, m.a - d * c.spread * (0.9 + 0.5 * R()), len * c.ratio * 0.9, m.w * 0.8);
      }
    };
    for (const m of c.mains) {
      const i = Math.round(m.t * 12);
      const p = trunk[i];
      branch(1, p, p.a + m.da + (R() - 0.5) * 0.15, c.mainLen * (0.9 + 0.25 * R()), p.w * (m.t >= 1 ? 0.85 : 0.6));
    }
    // the shadow under it
    g.beginPath();
    g.ellipse(0, 0, 58, 6, 0, 0, Math.PI * 2);
    g.fillStyle = "rgba(0,0,0,0.28)";
    g.fill();
    // ink first, all of it, then the wood over it: the joins melt into one silhouette
    limbs.sort((p, q) => q.lv - p.lv);
    const paths = limbs.map((l) => limbPath(l.pts));
    g.fillStyle = INK;
    g.strokeStyle = INK;
    g.lineWidth = 3.6;
    g.lineJoin = "round";
    for (const p of paths) {
      g.fill(p);
      g.stroke(p);
    }
    const wood = b.foliage === 0 ? c.col : mix(c.col, b.trunk, 0.3);
    g.fillStyle = wood;
    for (const p of paths) g.fill(p);
    // the grain of the trunk, and a hollow in it
    g.strokeStyle = c.dark;
    g.lineWidth = 1.3;
    for (const k of [-0.2, 0.15]) {
      g.beginPath();
      for (let i = 1; i <= 10; i++) {
        const p = trunk[i];
        const x = p.x - Math.sin(p.a) * p.w * k;
        const y = p.y + Math.cos(p.a) * p.w * k;
        if (i === 1) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    const h = trunk[c.hollow];
    g.beginPath();
    g.ellipse(h.x + 3, h.y, h.w * 0.2, h.w * 0.32, 0, 0, Math.PI * 2);
    g.fillStyle = "#0c0a08";
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    g.stroke();
    // grey lichen hanging in strands
    if (c.lichen || kind === "oak") {
      g.strokeStyle = b.foliage === 0 ? "#a3b092" : landColour("#8aa070", b);
      g.lineWidth = 1.6;
      for (const l of limbs.filter((q) => q.lv === 2 || q.lv === 3))
        for (const i of [5, 9]) {
          if (R() < (c.lichen ? 0.45 : 0.85)) continue;
          const p = l.pts[i];
          let x = p.x;
          let y = p.y;
          g.beginPath();
          g.moveTo(x, y);
          const n = 3 + Math.floor(R() * 3);
          for (let k = 0; k < n; k++) {
            x += k % 2 ? 2.5 : -2.5;
            y += 6;
            g.lineTo(x, y);
          }
          g.stroke();
        }
    }
  });
}

/* ---------------- dry-stone walls ---------------- */

const WALL_STONES = ["#7a8380", "#6e7774", "#858e8a"];
/** one stretch of a dry-stone wall at screen x, y (its foot), seeded so it is always the same stones */
export function wallChunk(g: G, x: number, y: number, seed: number, b: Biome) {
  const R = rng(seed);
  const col = (k: number) => landColour(WALL_STONES[k % 3], b);
  g.save();
  g.lineJoin = "round";
  g.strokeStyle = INK;
  g.lineWidth = 1.1;
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.beginPath();
  g.ellipse(x + 1, y + 1, 8, 2.4, 0, 0, Math.PI * 2);
  g.fill();
  // two courses of stones, then the coping set on edge
  const course = (y0: number, h: number, n: number) => {
    let cx = x - 6;
    const w = 12 / n;
    for (let i = 0; i < n; i++) {
      const j = () => (R() - 0.5) * 1.4;
      g.beginPath();
      g.moveTo(cx + j() * 0.3, y0);
      g.lineTo(cx + j() * 0.3, y0 - h + j());
      g.lineTo(cx + w * 0.5, y0 - h - 0.8 + j());
      g.lineTo(cx + w + j() * 0.3, y0 - h + j());
      g.lineTo(cx + w, y0);
      g.closePath();
      g.fillStyle = col(Math.floor(R() * 3));
      g.fill();
      g.stroke();
      cx += w;
    }
  };
  course(y, 5, 2);
  course(y - 5, 4.5, R() < 0.5 ? 2 : 3);
  for (let i = 0; i < 3; i++) {
    const sx = x - 5.5 + i * 4;
    g.beginPath();
    g.moveTo(sx, y - 9.5);
    g.lineTo(sx + 0.4, y - 14.5 + R());
    g.lineTo(sx + 3.4, y - 15 + R());
    g.lineTo(sx + 3.6, y - 9.5);
    g.closePath();
    g.fillStyle = landColour(i % 2 ? "#949c98" : "#7a8380", b);
    g.fill();
    g.stroke();
  }
  // moss on the coping now and then
  if (R() < (b.foliage === 0 ? 0.25 : 0.55)) {
    g.beginPath();
    const mx = x - 4 + R() * 6;
    g.ellipse(mx, y - 14.5, 3.4, 1.6, 0, Math.PI, Math.PI * 2);
    g.closePath();
    g.fillStyle = landColour("#4a7a34", b);
    g.fill();
    g.lineWidth = 0.8;
    g.stroke();
  }
  g.restore();
}
