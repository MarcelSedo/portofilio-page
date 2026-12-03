/**
 * Behind the menu, when the stage is wide: two roundels drawn in thin white lines, like chalk on a slate.
 * On the left a tree of life whose boughs and roots curl into spirals; on the right a triskele in a ring of
 * small knots; a plaited band runs down beside each. The lines near the pointer light up green and fade slowly.
 * Purely decorative (hidden from screen readers).
 */
import { useEffect, useRef } from "react";
import { sfx } from "../sound";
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


/** a boar after the Pictish stones: a ridge of bristles, a tusk, spirals at the hip and the shoulder */
function BoarRoundel() {
  const knots = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2);
  return (
    <g>
      <circle cx={150} cy={300} r={140} />
      <circle cx={150} cy={300} r={122} />
      {knots.map((a, i) => {
        const x = 150 + Math.cos(a) * 131;
        const y = 300 + Math.sin(a) * 131;
        return <path key={i} d={`M${(x - 5).toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${(y - 5).toFixed(1)} L${(x + 5).toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${(y + 5).toFixed(1)} Z`} />;
      })}
      <path d="M66 300 C62 276 82 256 112 250 C140 244 160 238 188 242 C206 244 218 252 228 262 L250 274 C256 278 254 286 248 288 L232 290 C230 298 226 304 218 306 L214 346 L204 346 L200 314 C186 318 168 320 150 318 L144 348 L134 348 L130 318 C114 316 100 314 92 310 L86 346 L76 346 L76 306 C70 304 67 302 66 300 Z" />
      <path d="M96 306 C130 312 170 314 204 308" />
      <path d="M108 250 L104 234 M120 247 L118 230 M132 245 L132 228 M144 243 L146 226 M156 241 L160 225 M168 240 L174 225 M180 241 L188 228" />
      <path d="M196 244 L192 226 L208 240" />
      <path d="M240 286 Q250 276 243 266" />
      <circle cx={214} cy={262} r={3} />
      <path d={d(spiral(102, 288, Math.PI, 17, 1.7, true))} />
      <path d={d(spiral(198, 282, 0, 15, 1.6, false))} />
      <path d={`M66 296 C54 292 48 280 56 272 ` + d(spiral(60, 274, Math.PI, 6, 1.3, true)).replace(/^M/, "L")} />
    </g>
  );
}

/** a wolf, head low and forward, a great curled tail, spirals at the shoulder and the hip */
function WolfRoundel() {
  const knots = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);
  return (
    <g>
      <circle cx={150} cy={300} r={140} />
      <circle cx={150} cy={300} r={120} />
      {knots.map((a, i) => (
        <circle key={i} cx={150 + Math.cos(a) * 130} cy={300 + Math.sin(a) * 130} r={3.5} />
      ))}
      <path d="M236 298 C240 274 224 258 200 254 C176 250 150 252 128 252 C120 242 110 234 98 232 L94 216 L86 230 L80 216 L76 232 C66 238 56 246 50 254 C46 260 50 266 58 266 L74 268 C78 276 84 284 90 294 L86 348 L96 348 L102 308 C130 316 170 318 196 310 L200 348 L210 348 L214 306 C220 306 224 304 226 302 L232 346 L242 346 Z" />
      <path d="M52 258 L70 260" />
      <circle cx={84} cy={244} r={2.6} />
      <path d="M112 252 C118 264 120 276 116 290" />
      <path d={`M236 292 C258 286 272 266 266 246 ` + d(spiral(258, 248, 0, 11, 1.6, false)).replace(/^M/, "L")} />
      <path d={d(spiral(110, 284, Math.PI, 14, 1.6, true))} />
      <path d={d(spiral(208, 280, 0, 15, 1.6, false))} />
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

/** light up the lines near the pointer; when every bough of the tree has been lit, the whole tree glows once */
function useGlow(kind: string) {
  const ref = useRef<SVGSVGElement | null>(null);
  const parts = useRef<{ el: SVGGeometryElement; pts: DOMPoint[]; off?: number }[]>([]);
  const lit = useRef(new Set<number>());
  const whole = useRef(false);
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    parts.current = [...svg.querySelectorAll<SVGGeometryElement>("path, line, circle")].map((el) => {
      const len = el.getTotalLength();
      const pts: DOMPoint[] = [];
      for (let l = 0; l <= len; l += 5) pts.push(el.getPointAtLength(l));
      return { el, pts };
    });
    // the title and the story menu share this backdrop: when the pictures change (tree to boar), read the new lines
    lit.current.clear();
    whole.current = false;
    return () => parts.current.forEach((p) => p.off && window.clearTimeout(p.off));
  }, [kind]);
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = ref.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    parts.current.forEach((pt, i) => {
      if (!pt.pts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 14)) return;
      pt.el.classList.add("is-on");
      if (pt.off) window.clearTimeout(pt.off);
      pt.off = window.setTimeout(() => pt.el.classList.remove("is-on"), 260);
      if (pt.el.tagName === "path") lit.current.add(i);
    });
    const paths = parts.current.filter((q) => q.el.tagName === "path").length;
    if (!whole.current && svg.classList.contains("is-left") && lit.current.size >= paths) {
      whole.current = true;
      svg.classList.add("is-whole");
      sfx.chime();
      window.setTimeout(() => svg.classList.remove("is-whole"), 2600);
    }
  };
  return { ref, onPointerMove: onMove };
}

export function CelticBackdrop({ kind = "title" }: { kind?: "title" | "story" }) {
  const left = useGlow(kind);
  const right = useGlow(kind);
  return (
    <div className="ls-backdrop" aria-hidden="true">
      <svg className="ls-backdrop-side is-left" viewBox="0 150 360 300" ref={left.ref} onPointerMove={left.onPointerMove}>
        {kind === "story" ? <BoarRoundel /> : <TreeRoundel />}
        <Plait x={330} />
      </svg>
      <svg className="ls-backdrop-side is-right" viewBox="0 150 360 300" ref={right.ref} onPointerMove={right.onPointerMove}>
        <g transform="translate(60 0)">
          {kind === "story" ? <WolfRoundel /> : <TriskeleRoundel />}
        </g>
        <Plait x={30} />
      </svg>
    </div>
  );
}
