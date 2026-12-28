/**
 * What the land gives her to run with: the fallen trunk she can run along, the dead tree she can kick down behind her,
 * the crack she leaves in the ice, and the gates of the night: rings of stone in the ground, each with a letter over it.
 */
import { bake, type Spr } from "./bake";
import { rng } from "./rand";

const TAU = Math.PI * 2;
const INK = "#1f1626";
type G = CanvasRenderingContext2D;

/** a fallen trunk, lying the way she rides: the roots first, then the smooth back of it, then where it broke */
export type Trunk = { id: number; x: number; y0: number; y1: number; used?: boolean; hit?: boolean };
/** a dead tree, half cut through, leaning over the road */
export type Lean = { id: number; x: number; y: number; /** the side it will come down on */ side: number; state: "stand" | "fall" | "down"; t: number; hit?: boolean };
/** where she came down on the ice; whoever comes after her goes through it */
export type Crack = { x: number; y: number; t: number; seed: number; broken?: number };
/** leaves or snow shaken out of a tree she kicked off from */
export type Shed = { x: number; y: number; t: number; hit?: boolean };

export const MOVES = {
  /** how far a trunk goes, and how much faster she is on it */
  trunk: 330, trunkK: 1.32,
  /** metres between one help of the land and the next */
  every: [92, 150] as [number, number],
  /** she can kick off this many trees before her hooves must touch the ground */
  kicks: 3,
  /** each step of the flow (there are five) makes her this much faster; how long it holds, how fast it goes */
  flowK: 0.03, hold: 4.5, fade: 0.4,
};

/**
 * How hard the king hunts, hour by hour (the numbers of HOURS). pace: how fast he is against the plain hunter; eyes: how
 * many of the trees before him he sees and goes round; up: how long he lies after he has run into one (seconds).
 * To make the story harder or easier, this is the only place to change.
 */
export const HUNTER: Record<number, { pace: number; eyes: number; up: number }> = {
  0: { pace: 1, eyes: 0.6, up: 1 },
  1: { pace: 0.95, eyes: 0.8, up: 0.9 },
  3: { pace: 0.96, eyes: 1, up: 0.85 },
  4: { pace: 0.94, eyes: 1, up: 0.85 },
  8: { pace: 1.02, eyes: 1.6, up: 0.55 },
  10: { pace: 1.04, eyes: 1.6, up: 0.5 },
};
/** each time the same trick stops him in one hour he gets over it sooner: down to this much of the first time */
export const LEARNS = { by: 0.82, least: 0.45 };

export function trunkArt(S: number, snow: boolean): Spr {
  const L = MOVES.trunk;
  return bake(S, 120, L + 70, 60, 34, (g) => {
    const r = rng(41);
    // its shadow
    g.fillStyle = "rgba(24,14,36,0.3)";
    g.beginPath();
    g.moveTo(-6, 4);
    g.lineTo(27, 10);
    g.lineTo(24, L + 6);
    g.lineTo(-8, L + 4);
    g.fill();
    // the roots, torn out of the ground
    const roots: [number, number, number][] = [[-38, -4, 7], [-30, -22, 8], [-9, -30, 7], [13, -28, 8], [33, -18, 8], [40, 0, 6]];
    for (const [w, c] of [[4, INK], [0, "#5a4238"]] as [number, string][]) {
      g.strokeStyle = c;
      for (const [x, y, k] of roots) {
        g.lineWidth = k + w;
        g.beginPath();
        g.moveTo(x * 0.2, 6);
        g.quadraticCurveTo(x * 0.55, y * 0.2 + 2, x, y);
        g.stroke();
      }
    }
    const body = () => {
      g.beginPath();
      g.moveTo(-19, 0);
      g.quadraticCurveTo(-15, 26, -14.5, 60);
      g.lineTo(-12.5, L - 6);
      g.quadraticCurveTo(0, L + 4, 12.5, L - 6);
      g.lineTo(14.5, 60);
      g.quadraticCurveTo(15, 26, 19, 0);
      g.quadraticCurveTo(0, -12, -19, 0);
      g.closePath();
    };
    body();
    g.fillStyle = "#6d5040";
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = "#523a34";
    g.fillRect(6, -14, 20, L + 30);
    g.fillStyle = snow ? "#e4ecf6" : "#8a6a50";
    g.beginPath();
    g.moveTo(-10, 6);
    for (let y = 6; y < L; y += 14) g.lineTo(-10 + (r() - 0.5) * 3, y);
    for (let y = L; y > 6; y -= 14) g.lineTo((snow ? 4 : 0) + (r() - 0.5) * 4, y);
    g.fill();
    g.strokeStyle = "rgba(48,32,40,0.55)";
    g.lineWidth = 1.2;
    for (let k = 0; k < 26; k++) {
      const x = -12 + r() * 24, y = 10 + r() * (L - 50), l = 12 + r() * 26;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + (r() - 0.5) * 5, y + l / 2, x, y + l);
      g.stroke();
    }
    if (!snow)
      for (let k = 0; k < 5; k++) {
        g.fillStyle = "#74844a";
        g.beginPath();
        g.ellipse(-12 + r() * 6, 40 + k * 58 + r() * 20, 6 + r() * 3, 12 + r() * 8, 0.1, 0, TAU);
        g.fill();
      }
    g.restore();
    body();
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.stroke();
    // stubs of its boughs
    for (const [s, y] of [[-1, 118], [1, 196], [-1, 262]]) {
      for (const [w, c] of [[9, INK], [5.6, "#5f4538"]] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(s * 11, y);
        g.lineTo(s * 25, y + 9);
        g.stroke();
      }
    }
    // the broken end, pale
    g.beginPath();
    g.ellipse(0, L - 2, 12.6, 7.4, 0, 0, TAU);
    g.fillStyle = "#c9a578";
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.9;
    g.stroke();
    g.strokeStyle = "#8a6648";
    g.lineWidth = 1;
    for (const k of [0.62, 0.28]) {
      g.beginPath();
      g.ellipse(0, L - 2, 12.6 * k, 7.4 * k, 0, 0, TAU);
      g.stroke();
    }
  });
}

/** the dead tree by itself, standing straight up from (0, 0): the game leans it */
export function leanArt(S: number, snow: boolean): Spr {
  return bake(S, 100, 150, 50, 140, (g) => {
    const bough = (x: number, y: number, a: number, l: number, w: number, d: number, c: string, o: number) => {
      const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l;
      g.strokeStyle = c;
      g.lineWidth = w + o;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo((x + X) / 2 + 2, (y + Y) / 2 + 3, X, Y);
      g.stroke();
      if (d > 0) for (const s of [-0.55, 0.42]) bough(X, Y, a + s, l * 0.66, w * 0.62, d - 1, c, o);
    };
    for (const [c, o] of [[INK, 3], ["#6b5650", 0]] as [string, number][]) {
      for (const [y, a, l, w] of [[-62, -2.5, 24, 4.6], [-76, -0.6, 25, 4.6], [-94, -1.75, 24, 4.4]]) bough(0, y, a, l, w, 2, c, o);
      g.fillStyle = g.strokeStyle = c;
      g.lineWidth = o || 0.1;
      g.beginPath();
      g.moveTo(-13, 3);
      g.quadraticCurveTo(-8, -8, -7, -30);
      g.lineTo(-4, -98);
      g.lineTo(4, -98);
      g.lineTo(7, -30);
      g.quadraticCurveTo(8, -8, 13, 3);
      g.quadraticCurveTo(0, 7, -13, 3);
      g.fill();
      g.stroke();
    }
    // half cut through: the pale wedge that says it will come down
    g.beginPath();
    g.moveTo(9, -33);
    g.lineTo(-3.5, -23);
    g.lineTo(9, -14);
    g.closePath();
    g.fillStyle = "#f0d3a0";
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.stroke();
    g.beginPath();
    g.moveTo(-3.5, -23);
    g.lineTo(-7, -25);
    g.moveTo(-3.5, -23);
    g.lineTo(-7.5, -19);
    g.stroke();
    if (snow) {
      g.strokeStyle = "#eaf0f8";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-4, -99);
      g.lineTo(3, -100);
      g.moveTo(-11, -72);
      g.lineTo(-19, -78);
      g.moveTo(10, -86);
      g.lineTo(19, -91);
      g.stroke();
    }
  });
}

/** a crack in the ice, and the hole it becomes */
export function drawCrack(g: G, c: Crack, x: number, y: number, now: number) {
  const r = rng(Math.floor(c.seed * 1e6));
  const k = Math.min(1, (now - c.t) / 0.5);
  g.save();
  g.translate(x, y);
  g.lineCap = g.lineJoin = "round";
  if (c.broken !== undefined) {
    const w = Math.min(1, (now - c.broken) / 0.16);
    const rim = (z: number) => {
      const q = rng(Math.floor(c.seed * 1e6));
      g.beginPath();
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * TAU, d = (36 + q() * 14) * z * w;
        g[i ? "lineTo" : "moveTo"](Math.cos(a) * d, Math.sin(a) * d * 0.56);
      }
      g.closePath();
    };
    rim(1.12);
    g.fillStyle = "#eef5fc";
    g.fill();
    g.strokeStyle = "#5a6f92";
    g.lineWidth = 1.6;
    g.stroke();
    rim(0.94);
    g.fillStyle = "#1c2c4c";
    g.fill();
    // what is left of it, floating
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + c.seed * 6, d = 13 + (i % 2) * 11;
      g.save();
      g.translate(Math.cos(a) * d * w, Math.sin(a) * d * 0.5 * w + Math.sin(now * 2 + i) * 0.8);
      g.rotate(a);
      g.fillStyle = "#cfe0f2";
      g.fillRect(-6, -3, 12, 6);
      g.restore();
    }
  }
  const lines: [number, number][][] = [];
  for (let i = 0; i < 8; i++) {
    let a = (i / 8) * TAU + r() * 0.5, X = 0, Y = 0;
    const p: [number, number][] = [[0, 0]];
    for (let q = 0; q < 4; q++) {
      const l = (8 + r() * 9) * k;
      a += (r() - 0.5) * 0.9;
      X += Math.cos(a) * l;
      Y += Math.sin(a) * l * 0.6;
      p.push([X, Y]);
    }
    lines.push(p);
  }
  if (c.broken === undefined)
    for (const [w, s] of [[3.4, "rgba(255,255,255,0.95)"], [1.3, "#40587e"]] as [number, string][]) {
      g.lineWidth = w;
      g.strokeStyle = s;
      for (const p of lines) {
        g.beginPath();
        p.forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](a, b));
        g.stroke();
      }
    }
  g.restore();
}

/* ---------------- the gates of the night ---------------- */

export const RING = { rx: 35, ry: 16 };
/** the kerb of a gate: old stones set in a ring, open to the dark under the land */
export function ringArt(S: number, snow: boolean): Spr {
  return bake(S, 110, 66, 55, 32, (g) => {
    const { rx, ry } = RING;
    g.fillStyle = "rgba(20,12,34,0.3)";
    g.beginPath();
    g.ellipse(4, 5, rx + 14, ry + 10, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#120c26";
    g.beginPath();
    g.ellipse(0, 0, rx + 2, ry + 2, 0, 0, TAU);
    g.fill();
    const r = rng(9);
    const N = 13;
    const at = Array.from({ length: N }, (_, i) => (i / N) * TAU + 0.12).sort((a, b) => Math.sin(a) - Math.sin(b));
    for (const a of at) {
      const x = Math.cos(a) * (rx + 6), y = Math.sin(a) * (ry + 5);
      const w = 8.6 + r() * 2.4, h = 7.5 + r() * 2.6;
      g.beginPath();
      g.roundRect(x - w, y - h, w * 1.9, h * 1.7, 4.4);
      g.fillStyle = ["#8f8892", "#7f7884", "#99918f"][Math.floor(r() * 3)];
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 1.8;
      g.stroke();
      g.fillStyle = snow ? "#e9f0f9" : "rgba(255,240,214,0.32)";
      g.beginPath();
      g.roundRect(x - w + 2, y - h + 1.6, w * 1.9 - 4, snow ? 4.6 : 2.6, 2);
      g.fill();
    }
  });
}
/** the light that turns in it (k: how far it is open; spin: which way), and what rises out of it */
export function drawWell(g: G, x: number, y: number, k: number, t: number, spin: number, rgb: string) {
  const { rx, ry } = RING;
  g.save();
  g.translate(x, y);
  g.scale(1, ry / rx);
  g.lineCap = "round";
  for (let q = 0; q < 3; q++) {
    g.strokeStyle = `rgba(${rgb},${(0.95 - q * 0.22).toFixed(2)})`;
    g.lineWidth = 3.4 - q * 0.8;
    g.beginPath();
    for (let i = 0; i <= 26; i++) {
      const p = i / 26, a = spin * (t * 2.2 - p * 4.4) + (q * TAU) / 3, d = p * rx * 0.96 * k;
      g[i ? "lineTo" : "moveTo"](Math.cos(a) * d, Math.sin(a) * d);
    }
    g.stroke();
  }
  g.beginPath();
  g.arc(0, 0, rx * k, 0, TAU);
  g.strokeStyle = `rgba(${rgb},0.9)`;
  g.lineWidth = 2.4;
  g.stroke();
  g.restore();
}
/** the stone that hangs over it, for the letter to be drawn on */
export function plateArt(S: number): Spr {
  return bake(S, 72, 58, 36, 29, (g) => {
    const p = () => {
      g.beginPath();
      g.moveTo(-27, -17);
      g.quadraticCurveTo(0, -24, 27, -18);
      g.quadraticCurveTo(31, 0, 26, 17);
      g.quadraticCurveTo(0, 23, -27, 18);
      g.quadraticCurveTo(-31, 0, -27, -17);
      g.closePath();
    };
    p();
    g.fillStyle = "#2c2440";
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 4.6;
    g.stroke();
    g.strokeStyle = "#d8c38a";
    g.lineWidth = 1.8;
    g.stroke();
  });
}
/** five small leaves under her: how many are green is how well she runs */
export function drawFlow(g: G, x: number, y: number, flow: number, a: number) {
  g.save();
  g.globalAlpha *= a;
  for (let i = 0; i < 5; i++) {
    const on = flow >= i + 0.95;
    const part = Math.max(0, Math.min(1, flow - i));
    g.save();
    g.translate(x + (i - 2) * 12, y + Math.abs(i - 2) * -1.8);
    g.rotate((i - 2) * -0.2);
    g.beginPath();
    g.moveTo(0, 6);
    g.quadraticCurveTo(-5.4, 0, 0, -7);
    g.quadraticCurveTo(5.4, 0, 0, 6);
    g.fillStyle = "rgba(22,14,32,0.8)";
    g.fill();
    if (part > 0.05) {
      g.save();
      g.clip();
      g.fillStyle = on ? "#b8f078" : "#7da552";
      g.fillRect(-6, 6 - 13 * part, 12, 13);
      g.restore();
    }
    g.strokeStyle = on ? "#f6ffd8" : "rgba(240,236,214,0.75)";
    g.lineWidth = 1.2;
    g.stroke();
    g.restore();
  }
  g.restore();
}
