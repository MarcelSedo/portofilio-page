// Jigsaw geometry. Every painting gets its own fixed tab pattern (seeded by its id),
// so a piece earned today has the same shape tomorrow.

export interface PuzzleGeom {
  cols: number;
  rows: number;
  /** +1 / -1 for each horizontal edge (rows+1 x cols); outer edges are ignored */
  h: number[][];
  /** +1 / -1 for each vertical edge (rows x cols+1) */
  v: number[][];
}

function seeded(seedText: string) {
  let s = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    s ^= seedText.charCodeAt(i);
    s = Math.imul(s, 16777619);
  }
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
}

export function makeGeom(id: string, cols: number, rows: number): PuzzleGeom {
  const r = seeded(id);
  const h = Array.from({ length: rows + 1 }, () => Array.from({ length: cols }, () => (r() > 0.5 ? 1 : -1)));
  const v = Array.from({ length: rows }, () => Array.from({ length: cols + 1 }, () => (r() > 0.5 ? 1 : -1)));
  return { cols, rows, h, v };
}

function edge(x0: number, y0: number, x1: number, y1: number, dir: number, horiz: boolean, size: number): string {
  if (dir === 0) return `L${x1.toFixed(1)} ${y1.toFixed(1)}`;
  const pt = (t: number, o: number) => {
    let x = x0 + (x1 - x0) * t;
    let y = y0 + (y1 - y0) * t;
    if (horiz) y += o;
    else x += o;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  const o = dir * size;
  return (
    `L${pt(0.36, 0)} C${pt(0.28, o * 0.9)} ${pt(0.4, o * 1.25)} ${pt(0.5, o * 1.2)} ` +
    `C${pt(0.6, o * 1.25)} ${pt(0.72, o * 0.9)} ${pt(0.64, 0)} L${pt(1, 0)}`
  );
}

/** SVG path of piece `index` (row-major) inside a W x H picture, shifted by (ox, oy). */
export function piecePath(g: PuzzleGeom, index: number, W: number, H: number, ox = 0, oy = 0): string {
  const c = index % g.cols;
  const r = Math.floor(index / g.cols);
  const cw = W / g.cols;
  const ch = H / g.rows;
  const x0 = c * cw + ox;
  const y0 = r * ch + oy;
  const x1 = x0 + cw;
  const y1 = y0 + ch;
  const top = r === 0 ? 0 : g.h[r][c];
  const bot = r === g.rows - 1 ? 0 : g.h[r + 1][c];
  const lef = c === 0 ? 0 : g.v[r][c];
  const rig = c === g.cols - 1 ? 0 : g.v[r][c + 1];
  const s = ch * 0.22;
  const t = cw * 0.22;
  return (
    `M${x0.toFixed(1)} ${y0.toFixed(1)} ` +
    edge(x0, y0, x1, y0, top, true, s) +
    " " +
    edge(x1, y0, x1, y1, rig, false, t) +
    " " +
    edge(x1, y1, x0, y1, bot, true, s) +
    " " +
    edge(x0, y1, x0, y0, lef, false, t) +
    " Z"
  );
}

/** Centre of piece `index` in picture coordinates. */
export function pieceCentre(g: PuzzleGeom, index: number, W: number, H: number) {
  const c = index % g.cols;
  const r = Math.floor(index / g.cols);
  return { x: (c + 0.5) * (W / g.cols), y: (r + 0.5) * (H / g.rows) };
}
