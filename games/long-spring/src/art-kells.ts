/**
 * The ruined round tower, drawn the Kells way: thick outlines, flat colours, moss.
 * Its shapes come from tools/kells-src.svg (see kells-data.ts); here they are baked into a sprite,
 * once per land, with the colours turned to that land: grey and bare in the Rot, green and mossy in spring.
 */
import type { Biome } from "./config";
import { KELLS, type KAsset } from "./kells-data";
import { bake, mix, type Spr } from "./sprites";

export type KellsId = keyof typeof KELLS;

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

function paintShapes(g: CanvasRenderingContext2D, a: KAsset, b: Biome) {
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
