// @ts-nocheck
/** real plaitwork: strands traced over a lattice, reflected by walls, woven over and under */
export type P = [number, number];
export type Strand = { pts: P[]; len: number; path: Path2D };
export type Knot = { strands: Strand[]; over: { a: P; b: P; s: number }[]; u: number };
export function weave(W, H, wall, u, o = {}): Knot {
  const { wrap = false, map = (x, y) => [x * u, y * u], start = 0 } = o;
  const seen = new Set(), strands = [], over = [];
  const cell = (x, y) => `${wrap ? ((Math.floor(x) % W) + W) % W : Math.floor(x)},${Math.floor(y)}`;
  for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
    let x = cx + .5, y = cy + .5;
    if (seen.has(cell(x, y)) || (o.hole && o.hole(cx, cy))) continue;
    // the one diagonal of this cell that ends in crossings (odd sums)
    let dx = 1, dy = (cx + cy) % 2 ? -1 : 1; if (((cx + 1) + (dy > 0 ? cy + 1 : cy)) % 2 === 0) dy = -dy;
    const pts = []; const si = strands.length;
    for (let n = 0; n < 9000; n++) {
      const k = cell(x, y); if (seen.has(k)) break; seen.add(k);
      const px = x + dx * .5, py = y + dy * .5, ip = Math.round(px), jp = Math.round(py);
      const w = wall(wrap ? ((ip % W) + W) % W : ip, jp);
      const ax = x, ay = y;
      if (w === 'H') dy = -dy; else if (w === 'V') dx = -dx;
      const nx = px + dx * .5, ny = py + dy * .5;
      if (w) for (let i = 0; i < 6; i++) { const t = i / 6; pts.push(map((1 - t) ** 2 * ax + 2 * t * (1 - t) * px + t * t * nx, (1 - t) ** 2 * ay + 2 * t * (1 - t) * py + t * t * ny)); }
      else {
        pts.push(map(ax, ay), map((ax + px) / 2, (ay + py) / 2), map(px, py), map((nx + px) / 2, (ny + py) / 2));
        if ((dx * dy > 0) === (((ip % 2) + 2) % 2 === 0)) over.push({ a: map(px - dx * .46, py - dy * .46), b: map(px + dx * .46, py + dy * .46), s: si });
      }
      x = nx; y = ny;
    }
    if (pts.length < 3) continue;
    pts.push(pts[0]);
    let len = 0; const path = new Path2D(); pts.forEach((p, i) => { if (i) { path.lineTo(p[0], p[1]); len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); } else path.moveTo(p[0], p[1]); });
    strands.push({ pts, len, path });
  }
  return { strands, over, u };
}
/** a frame: a band of `b` cells round a W by H field */
export function frameKnot(W, H, b, u, breaks) {
  const wall = (i, j) => {
    if (i <= 0 || i >= W) return 'V'; if (j <= 0 || j >= H) return 'H';
    if ((i === b || i === W - b) && j >= b && j <= H - b) return 'V';
    if ((j === b || j === H - b) && i >= b && i <= W - b) return 'H';
    return breaks ? breaks(i, j) : null;
  };
  return weave(W, H, wall, u, { hole: (x, y) => x >= b && x < W - b && y >= b && y < H - b });
}
export function drawKnot(g, k: Knot, w, cols, ink = '#14100c', hi = 'rgba(255,255,255,.22)') {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'butt';
  k.strands.forEach((s) => { g.strokeStyle = ink; g.lineWidth = w + 3; g.stroke(s.path); });
  k.strands.forEach((s, i) => { g.strokeStyle = cols[i % cols.length]; g.lineWidth = w; g.stroke(s.path); if (hi) { g.strokeStyle = hi; g.lineWidth = w * .24; g.stroke(s.path); } });
  for (const o of k.over) { const ln = (c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(...o.a); g.lineTo(...o.b); g.stroke(); }; ln(ink, w + 3); ln(cols[o.s % cols.length], w); if (hi) ln(hi, w * .24); }
  g.restore();
}
