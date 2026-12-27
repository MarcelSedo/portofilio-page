/**
 * The woods. Great ones, some wider than the screen, close set, with a ragged edge. Most have a trodden way or two winding
 * through them; some have none and must be ridden round. A wood is decided by its own number, so every cell it reaches
 * into, the trodden way on the ground and whatever looks for open land all see the same one.
 */
import { hash2, rng } from "./rand";

export type Way = { x: number; bend: number; long: number; at: number; half: number };
export type Wood = { x: number; y: number; rx: number; ry: number; wave: [number, number, number]; ways: Way[]; seed: number };
/** how far apart the trees stand, and the field each wood is laid in (on a narrow screen everything is smaller) */
const STEP: [number, number] = [52, 40];
const FIELD: [number, number] = [1060, 930];

export class Woods {
  private kept = new Map<string, Wood | null>();
  constructor(private seed: number, private k: number) {}
  private at(gx: number, gy: number): Wood | null {
    const key = `${gx},${gy}`;
    let w = this.kept.get(key);
    if (w !== undefined) return w;
    const r = rng(hash2(gx * 7411 + this.seed, gy * 3389 + 191));
    const kx = this.k, ky = 0.55 + this.k * 0.45;
    if (r() < 0.12) w = null;
    else {
      // three sizes: a grove, a wood, and now and then a forest that spreads out for good
      const roll = r();
      const size = roll < 0.3 ? 0.62 : roll < 0.78 ? 1 : 1.34;
      const rx = (262 + r() * 120) * size * kx;
      const ry = (215 + r() * 105) * size * ky;
      const x = (gx + 0.5 + (gy % 2 ? 0.5 : 0)) * FIELD[0] * kx + (r() - 0.5) * 220 * kx;
      const y = (gy + 0.5) * FIELD[1] * ky + (r() - 0.5) * 190 * ky;
      const ways: Way[] = [];
      const n = size > 1.2 ? 2 : rx > 175 * kx + 40 ? (r() < 0.74 ? 1 : 0) : r() < 0.4 ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const side = n === 2 ? (i ? 1 : -1) * (0.3 + r() * 0.14) : (r() - 0.5) * 0.62;
        ways.push({ x: x + side * rx, bend: (26 + r() * 26) * (0.6 + 0.4 * kx), long: 85 + r() * 45, at: r() * 6.3, half: 45 + r() * 9 });
      }
      w = { x, y, rx, ry, wave: [r() * 6.3, r() * 6.3, r() * 6.3], ways, seed: hash2(gx * 97 + 3, gy * 53 + this.seed) };
      // the ride begins on open land
      if (y - ry * 1.25 < 640) w = null;
    }
    if (this.kept.size > 240) this.kept.clear();
    this.kept.set(key, w);
    return w;
  }
  /** the woods that touch a box */
  near(x0: number, x1: number, y0: number, y1: number): Wood[] {
    const fx = FIELD[0] * this.k, fy = FIELD[1] * (0.55 + this.k * 0.45);
    const out: Wood[] = [];
    for (let gy = Math.floor((y0 - 640) / fy); gy <= Math.floor((y1 + 640) / fy); gy++)
      for (let gx = Math.floor((x0 - 860) / fx) - 1; gx <= Math.floor((x1 + 860) / fx); gx++) {
        const w = this.at(gx, gy);
        if (w && w.x + w.rx * 1.3 > x0 && w.x - w.rx * 1.3 < x1 && w.y + w.ry * 1.3 > y0 && w.y - w.ry * 1.3 < y1) out.push(w);
      }
    return out;
  }
  /** 1 in the heart of the wood, 0 at its edge, less than 0 outside */
  static depth(w: Wood, x: number, y: number) {
    const dx = (x - w.x) / w.rx, dy = (y - w.y) / w.ry;
    const a = Math.atan2(dy, dx);
    return 1 - Math.hypot(dx, dy) / (1 + 0.13 * Math.sin(a * 2 + w.wave[0]) + 0.1 * Math.sin(a * 3 + w.wave[1]) + 0.06 * Math.sin(a * 7 + w.wave[2]));
  }
  static wayX(p: Way, y: number) {
    return p.x + Math.sin(y / p.long + p.at) * p.bend;
  }
  /** how far from the middle of a trodden way, in half widths; it opens like a mouth where it comes out of the trees */
  static onWay(w: Wood, x: number, y: number, depth: number) {
    let best = 9;
    for (const p of w.ways) best = Math.min(best, Math.abs(x - Woods.wayX(p, y)) / (p.half + Math.max(0, 0.34 - depth) * 95));
    return best;
  }
  /** is there wood at this place (`more`: with so much of its edge as well) */
  shut(x: number, y: number, more = 0) {
    for (const w of this.near(x - 1, x + 1, y - 1, y + 1)) {
      const d = Woods.depth(w, x, y);
      if (d > -more && Woods.onWay(w, x, y, d) > 0.75) return true;
    }
    return false;
  }
  /** the trees of one box of the land */
  trees(x0: number, x1: number, y0: number, y1: number): { x: number; y: number; big: boolean; v: number }[] {
    const out: { x: number; y: number; big: boolean; v: number }[] = [];
    const [sx, sy] = STEP;
    for (const w of this.near(x0, x1, y0, y1))
      for (let j = Math.floor((y0 - 30) / sy); j <= Math.ceil((y1 + 30) / sy); j++)
        for (let i = Math.floor((x0 - 40) / sx); i <= Math.ceil((x1 + 40) / sx); i++) {
          const r = rng(hash2(i * 811 + w.seed, j * 1409 + 7));
          const x = (i + (j % 2 ? 0.5 : 0)) * sx + (r() - 0.5) * 15;
          const y = j * sy + (r() - 0.5) * 13;
          if (x < x0 || x >= x1 || y < y0 || y >= y1) continue;
          const d = Woods.depth(w, x, y);
          if (d < 0 || Woods.onWay(w, x, y, d) < 1) continue;
          // thin at the edge, close within
          if (d < 0.13 && r() < 0.5) continue;
          out.push({ x, y, big: d > 0.24 && r() < 0.2, v: Math.floor(r() * 3) });
        }
    return out;
  }
}
