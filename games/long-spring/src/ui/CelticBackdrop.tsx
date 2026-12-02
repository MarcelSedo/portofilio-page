/**
 * Behind the menu, when the stage is wide: two roundels drawn in thin white lines, like chalk on a slate.
 * On the left a tree of life whose boughs and roots curl into spirals; on the right a triskele in a ring of
 * small knots; a plaited band runs down beside each. Purely decorative (hidden from screen readers).
 */
type P = [number, number];

/** a spiral curling in at (x, y), starting at angle a0, r0 wide, turning `turns` times, clockwise or not */
function spiral(x: number, y: number, a0: number, r0: number, turns: number, cw: boolean) {
  const pts: P[] = [];
  const n = Math.round(turns * 24);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = a0 + (cw ? 1 : -1) * t * turns * Math.PI * 2;
    const r = r0 * (1 - t * 0.92);
    pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  return pts;
}
const d = (pts: P[]) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");

/** a bough: a curve from the trunk out to near the ring, ending in a spiral */
function bough(cx: number, cy: number, fromY: number, ang: number, R: number, cw: boolean) {
  const ex = cx + Math.cos(ang) * R;
  const ey = cy + Math.sin(ang) * R;
  const mx = cx + Math.cos(ang) * R * 0.45;
  const my = fromY + (ey - fromY) * 0.2;
  const curl = spiral(ex, ey, ang + Math.PI, 13, 1.6, cw);
  return `M${cx} ${fromY} Q${mx.toFixed(1)} ${my.toFixed(1)} ${curl[0][0].toFixed(1)} ${curl[0][1].toFixed(1)} ` + d(curl).replace(/^M/, "L");
}

function TreeRoundel() {
  const cx = 150;
  const cy = 300;
  const up = [-160, -128, -104, -76, -52, -20].map((a) => (a * Math.PI) / 180);
  const down = [158, 128, 52, 22].map((a) => (a * Math.PI) / 180);
  return (
    <g>
      <circle cx={cx} cy={cy} r={140} />
      <circle cx={cx} cy={cy} r={131} />
      {/* the trunk, two lines, a little twisted */}
      <path d={`M${cx - 7} ${cy + 60} C${cx - 12} ${cy + 30} ${cx - 2} ${cy + 10} ${cx - 8} ${cy - 30}`} />
      <path d={`M${cx + 7} ${cy + 60} C${cx + 12} ${cy + 30} ${cx + 2} ${cy + 10} ${cx + 8} ${cy - 30}`} />
      {up.map((a, i) => (
        <path key={`u${i}`} d={bough(cx, cy, cy - 30 + i * 4, a, 112, Math.cos(a) > 0)} />
      ))}
      {down.map((a, i) => (
        <path key={`d${i}`} d={bough(cx, cy, cy + 58, a, 112, Math.cos(a) < 0)} />
      ))}
      {/* small leaves along the boughs */}
      {up.map((a, i) => {
        const x = cx + Math.cos(a) * 70;
        const y = cy - 30 + Math.sin(a) * 60;
        return <path key={`l${i}`} d={`M${x} ${y} q6 -10 12 0 q-6 10 -12 0 Z`} />;
      })}
    </g>
  );
}

function TriskeleRoundel() {
  const cx = 150;
  const cy = 300;
  const arms = [0, 120, 240].map((deg) => {
    const a = (deg * Math.PI) / 180;
    // each arm leaves the middle and winds into its own spiral further out
    const sx = cx + Math.cos(a) * 58;
    const sy = cy + Math.sin(a) * 58;
    const curl = spiral(sx, sy, a + Math.PI * 0.9, 42, 2.1, true);
    return `M${(cx + Math.cos(a + 2.1) * 8).toFixed(1)} ${(cy + Math.sin(a + 2.1) * 8).toFixed(1)} Q${(cx + Math.cos(a - 0.4) * 26).toFixed(1)} ${(cy + Math.sin(a - 0.4) * 26).toFixed(1)} ${curl[0][0].toFixed(1)} ${curl[0][1].toFixed(1)} ` + d(curl).replace(/^M/, "L");
  });
  const knots = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);
  return (
    <g>
      <circle cx={cx} cy={cy} r={140} />
      <circle cx={cx} cy={cy} r={120} />
      {knots.map((a, i) => {
        const x = cx + Math.cos(a) * 130;
        const y = cy + Math.sin(a) * 130;
        return <circle key={i} cx={x} cy={y} r={4.5} />;
      })}
      {arms.map((p, i) => (
        <path key={i} d={p} />
      ))}
      <circle cx={cx} cy={cy} r={6} />
    </g>
  );
}

/** a plait running down: two waves crossing over and under */
function Plait({ x }: { x: number }) {
  const w = 14;
  const step = 30;
  const a: P[] = [];
  const b: P[] = [];
  for (let y = 156; y <= 444; y += 4) {
    const s = Math.sin(((y - 156) / step) * Math.PI);
    a.push([x + s * w, y]);
    b.push([x - s * w, y]);
  }
  return (
    <g>
      <path d={d(a)} />
      <path d={d(b)} />
      <line x1={x - w - 8} y1={156} x2={x - w - 8} y2={444} />
      <line x1={x + w + 8} y1={156} x2={x + w + 8} y2={444} />
    </g>
  );
}

export function CelticBackdrop() {
  return (
    <div className="ls-backdrop" aria-hidden="true">
      <svg className="ls-backdrop-side is-left" viewBox="0 150 360 300">
        <TreeRoundel />
        <Plait x={330} />
      </svg>
      <svg className="ls-backdrop-side is-right" viewBox="0 150 360 300">
        <g transform="translate(60 0)">
          <TriskeleRoundel />
        </g>
        <Plait x={30} />
      </svg>
    </div>
  );
}
