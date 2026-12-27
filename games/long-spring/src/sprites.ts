/**
 * All the art, drawn by code with canvas paths (no image files). Every picture is drawn once,
 * at the screen's real resolution, onto its own small canvas, so it stays sharp on any screen.
 * The rider and her mount are redrawn whenever you change colours.
 *
 * Coordinates: each sprite has an anchor (ax, ay) = the point that stands on the ground.
 * y grows downwards; a rider is about 100 units tall.
 */
import { BIOMES, type Biome, type Look, type MonsterId, type MountId, type RiderId } from "./config";

type G = CanvasRenderingContext2D;
import { FORM_OF } from "./night";
import { KING_BOX, kingFrames } from "./night-art";
import { bake, type Spr } from "./bake";
export { bake, type Spr } from "./bake";

export const OL = "#1c1410";
export const TAU = Math.PI * 2;


/** lighten (k > 0) or darken (k < 0) a #rrggbb colour */
export function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `#${((1 << 24) | (f((n >> 16) & 255) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`;
}
/** mix two #rrggbb colours, t = 0 → a, 1 → b */
export function mix(a: string, b: string, t: number) {
  const x = parseInt(a.slice(1, 7), 16);
  const y = parseInt(b.slice(1, 7), 16);
  const ch = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}
export const alpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export function ell(g: G, x: number, y: number, rx: number, ry: number, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
}
export function paint(g: G, fill: string, lw = 1.1, stroke = OL) {
  g.fillStyle = fill;
  g.fill();
  if (lw > 0) {
    g.lineWidth = lw;
    g.strokeStyle = stroke;
    g.stroke();
  }
}
export function line(g: G, pts: [number, number][], w: number, c: string, outline = true) {
  const path = () => {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  };
  if (outline) {
    path();
    g.lineWidth = w + 2;
    g.strokeStyle = OL;
    g.stroke();
  }
  path();
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}
/** a small seeded random generator, so every tree is the same tree each time */
export function rnd(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/* ======================================================================
 * The rider on her mount, coming towards you
 * ==================================================================== */

export const HERO = { w: 108, h: 138, ax: 54, ay: 130 };
/** 8 running frames, then jump, then duck */
export const HERO_FRAMES = 10;

type Mode = "run" | "jump" | "duck" | "dead";

/** long hair streaming back in the wind: a full shape that bends with the gallop and ends in three locks */
function hairMass(g: G, c: string, cx: number, cy: number, len: number, width: number, ph: number) {
  const sway = Math.sin(ph * TAU) * 5;
  const bend = Math.sin(ph * TAU + 1.2) * 3;
  const L = (k: number) => cy - len * k;
  g.beginPath();
  g.moveTo(cx - 5.5, cy + 4);
  g.bezierCurveTo(cx - width - 3, cy - 2, cx - width + bend, L(0.35), cx - width * 0.75 + bend + sway * 0.5, L(0.68));
  g.quadraticCurveTo(cx - width * 0.7 + sway * 0.8, L(0.86), cx - width * 0.45 + sway, L(0.92));
  g.quadraticCurveTo(cx - width * 0.3 + sway, L(0.8), cx - width * 0.12 + sway, L(0.76));
  g.quadraticCurveTo(cx - width * 0.1 + sway * 1.2, L(0.95), cx + sway * 1.35, L(1.04));
  g.quadraticCurveTo(cx + width * 0.12 + sway, L(0.86), cx + width * 0.2 + sway, L(0.76));
  g.quadraticCurveTo(cx + width * 0.35 + sway, L(0.82), cx + width * 0.52 + sway, L(0.9));
  g.quadraticCurveTo(cx + width * 0.75 + sway * 0.7, L(0.8), cx + width * 0.78 + bend + sway * 0.4, L(0.62));
  g.bezierCurveTo(cx + width + bend, L(0.32), cx + width + 3, cy - 2, cx + 5.5, cy + 4);
  g.closePath();
  paint(g, c, 1.2);
  g.lineWidth = 0.75;
  const strands: [number, number, string][] = [[-0.55, 0.85, shade(c, 0.25)], [-0.2, 0.95, shade(c, -0.3)], [0.15, 0.98, shade(c, 0.25)], [0.45, 0.84, shade(c, -0.3)]];
  for (const [x, k, col] of strands) {
    g.strokeStyle = col;
    g.beginPath();
    g.moveTo(cx + x * width * 0.4, cy - 3);
    g.bezierCurveTo(cx + x * width * 1.1 + bend, L(0.3), cx + x * width * 0.9 + sway * 0.6, L(0.6), cx + x * width * 0.6 + sway, L(k * 0.9));
    g.stroke();
  }
}

function hair(g: G, look: Look, rider: RiderId, hx: number, hy: number, ph: number, mode: Mode) {
  const c = look.hair;
  const lift = mode === "jump" ? 5 : mode === "duck" ? -7 : 0;
  if (rider === "dryad") {
    hairMass(g, c, hx, hy - 1, 40 + lift, 13, ph);
    // leaves caught in her hair
    const r = rnd(5);
    for (let i = 0; i < 6; i++) {
      const a = Math.PI + 0.6 + r() * 1.9;
      const d = 10 + r() * 14;
      ell(g, hx + Math.cos(a) * d * 0.8, hy + Math.sin(a) * d, 1, 2, a);
      paint(g, i % 2 ? "#6ac04a" : look.accent, 0.4);
    }
  } else if (rider === "amazon") {
    hairMass(g, c, hx, hy - 1, 30 + lift, 10, ph + 0.3);
    // a long braid flying out behind
    const sway = Math.sin(ph * TAU + 1) * 3;
    for (let k = 4; k >= 0; k--) {
      const t = k / 4;
      const x = hx + 6 + Math.sin(t * 3 + ph * TAU) * 2.2 + sway * t + t * 6;
      const y = hy - 6 - t * (22 + lift);
      ell(g, x, y, 2.2 - t * 0.6, 2.6);
      paint(g, k % 2 ? c : shade(c, 0.18), 0.9);
    }
    ell(g, hx + 12 + sway, hy - 30 - lift, 1.5, 1.1);
    paint(g, look.accent, 0.6);
  } else {
    // the knight: a high ponytail streaming back
    const sway = Math.sin(ph * TAU) * 4;
    g.beginPath();
    g.moveTo(hx - 2.6, hy - 5);
    g.bezierCurveTo(hx - 5 + sway, hy - 16, hx - 4 - sway, hy - 26, hx + sway * 1.4, hy - 36 - lift);
    g.bezierCurveTo(hx + 5 - sway, hy - 26, hx + 6 + sway, hy - 16, hx + 2.6, hy - 5);
    g.closePath();
    paint(g, c, 1.2);
    g.strokeStyle = shade(c, 0.25);
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(hx, hy - 7);
    g.bezierCurveTo(hx - 1 + sway, hy - 16, hx - sway, hy - 26, hx + sway * 1.3, hy - 33 - lift);
    g.stroke();
    ell(g, hx, hy - 6, 2.2, 1.4);
    paint(g, look.accent, 0.7);
  }
}

function face(g: G, look: Look, rider: RiderId, hx: number, hy: number, mode: Mode) {
  g.save();
  g.translate(hx, hy);
  g.scale(1.22, 1.22);
  g.translate(-hx, -hy);
  faceInner(g, look, rider, hx, hy, mode);
  g.restore();
}

function faceInner(g: G, look: Look, rider: RiderId, hx: number, hy: number, mode: Mode) {
  const skin = look.skin;
  // head
  g.beginPath();
  g.moveTo(hx - 4.6, hy - 1);
  g.bezierCurveTo(hx - 4.8, hy - 7, hx + 4.8, hy - 7, hx + 4.6, hy - 1);
  g.bezierCurveTo(hx + 4.4, hy + 4, hx + 1.6, hy + 6.4, hx, hy + 6.6);
  g.bezierCurveTo(hx - 1.6, hy + 6.4, hx - 4.4, hy + 4, hx - 4.6, hy - 1);
  paint(g, skin, 1);
  // eyes (looking down a little when ducking)
  const ey = hy + (mode === "duck" ? 1.2 : 0.4);
  for (const s of [-1, 1]) {
    if (mode === "dead") {
      // closed eyes
      g.beginPath();
      g.moveTo(hx + s * 1, ey - 0.2);
      g.quadraticCurveTo(hx + s * 1.9, ey + 0.8, hx + s * 2.8, ey - 0.2);
      g.lineWidth = 0.6;
      g.strokeStyle = "#1e1612";
      g.stroke();
    } else {
      ell(g, hx + s * 1.9, ey, 0.95, 1.25);
      paint(g, "#1e1612", 0);
      g.fillStyle = "#ffffff";
      g.fillRect(hx + s * 1.9 - 0.2, ey - 0.8, 0.5, 0.5);
    }
    g.beginPath();
    g.moveTo(hx + s * 1.1, ey - 2);
    g.lineTo(hx + s * 2.9, ey - 2.3 + (rider === "amazon" ? 0.3 : 0));
    g.lineWidth = 0.6;
    g.strokeStyle = shade(look.hair, -0.3);
    g.stroke();
  }
  // blush and lips
  g.fillStyle = "rgba(220,90,100,0.25)";
  ell(g, hx - 2.8, hy + 2.4, 1.1, 0.6);
  g.fill();
  ell(g, hx + 2.8, hy + 2.4, 1.1, 0.6);
  g.fill();
  ell(g, hx, hy + 4.1, 1, 0.45);
  paint(g, "#b8424e", 0);
  if (rider === "amazon") {
    // war paint
    g.strokeStyle = look.accent;
    g.lineWidth = 0.7;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(hx + s * 1.5, hy + 1.8);
      g.lineTo(hx + s * 3.6, hy + 1.4);
      g.stroke();
    }
  }
  // fringe and side locks
  const c = look.hair;
  g.beginPath();
  g.moveTo(hx - 5, hy + 1);
  g.bezierCurveTo(hx - 5.8, hy - 8, hx + 5.8, hy - 8, hx + 5, hy + 1);
  g.bezierCurveTo(hx + 3.5, hy - 3.5, hx + 1, hy - 2.5, hx, hy - 4);
  g.bezierCurveTo(hx - 1, hy - 2.4, hx - 3.4, hy - 3.6, hx - 5, hy + 1);
  paint(g, c, 1);
  if (rider !== "knight")
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(hx + s * 4.6, hy - 2);
      g.bezierCurveTo(hx + s * 6.4, hy + 4, hx + s * 6, hy + 9, hx + s * 7.5, hy + 14);
      g.lineWidth = 3.8;
      g.strokeStyle = OL;
      g.stroke();
      g.lineWidth = 2.6;
      g.strokeStyle = c;
      g.stroke();
    }
  // crowns and bands
  if (rider === "dryad") {
    const leaves: [number, number, number][] = [[-5, -3, -0.9], [-3.4, -5.6, -0.4], [0, -6.6, 0], [3.4, -5.6, 0.4], [5, -3, 0.9]];
    for (const [x, y, r] of leaves) {
      ell(g, hx + x, hy + y, 1.3, 2.6, r);
      paint(g, "#5aa040", 0.6);
    }
    for (const [x, y] of [[-4.2, -4.6], [0, -7.4], [4.2, -4.6]]) {
      ell(g, hx + x, hy + y, 1.2, 1.2);
      paint(g, look.accent, 0.5);
    }
  } else if (rider === "knight") {
    g.beginPath();
    g.moveTo(hx - 4.8, hy - 3.6);
    g.quadraticCurveTo(hx, hy - 5.6, hx + 4.8, hy - 3.6);
    g.lineWidth = 1.2;
    g.strokeStyle = "#f0c85a";
    g.stroke();
    ell(g, hx, hy - 4.9, 0.9, 0.9);
    paint(g, look.accent, 0.4);
  } else {
    g.beginPath();
    g.moveTo(hx - 4.9, hy - 3);
    g.quadraticCurveTo(hx, hy - 5, hx + 4.9, hy - 3);
    g.lineWidth = 1.4;
    g.strokeStyle = look.accent;
    g.stroke();
  }
}

/** the slim torso with its clothes and shoulders, hips at sy, shoulders at sh */
function torso(g: G, rider: RiderId, look: Look, sy: number, sh: number) {
  const { skin, garment, accent } = look;
  // torso: slim, a narrow waist
  g.beginPath();
  g.moveTo(-3.4, sy + 1);
  g.bezierCurveTo(-3.6, sy - 4, -3, sh + 8, -4.4, sh + 3);
  g.bezierCurveTo(-5.4, sh + 1, -6.2, sh, -6, sh - 0.5);
  g.lineTo(6, sh - 0.5);
  g.bezierCurveTo(6.2, sh, 5.4, sh + 1, 4.4, sh + 3);
  g.bezierCurveTo(3, sh + 8, 3.6, sy - 4, 3.4, sy + 1);
  g.closePath();
  const top = rider === "knight" ? garment : rider === "dryad" ? garment : garment;
  paint(g, skin, 1);
  // clothes over it
  g.save();
  g.clip();
  if (rider === "knight") {
    g.fillStyle = garment;
    g.fillRect(-8, sh - 2, 16, sy - sh + 4);
    g.fillStyle = shade(garment, 0.35);
    g.fillRect(-3.5, sh + 1, 2, sy - sh - 4);
    g.strokeStyle = shade(garment, -0.35);
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(-5, sh + 9);
    g.quadraticCurveTo(0, sh + 11, 5, sh + 9);
    g.stroke();
  } else if (rider === "dryad") {
    // a bodice of leaves
    g.fillStyle = top;
    g.fillRect(-8, sh + 1, 16, 9);
    for (let i = -3; i <= 3; i++) {
      ell(g, i * 1.7, sh + 9.6, 1.1, 2.2, i * 0.15);
      paint(g, i % 2 ? "#4f8a3a" : "#5aa040", 0.4);
    }
    g.fillStyle = shade(top, -0.2);
    g.fillRect(-8, sy - 3, 16, 5);
  } else {
    g.fillStyle = top;
    g.fillRect(-8, sh + 1, 16, 8);
    g.fillRect(-8, sy - 4, 16, 6);
    g.strokeStyle = accent;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-6, sh);
    g.lineTo(5, sh + 9);
    g.stroke();
  }
  g.restore();
  g.lineWidth = 1;
  g.strokeStyle = OL;
  g.stroke();
  // shoulders
  if (rider === "knight")
    for (const s of [-1, 1]) {
      ell(g, s * 6, sh + 1, 3, 2.4);
      paint(g, shade(garment, 0.15), 0.9);
    }
}

function riderBody(g: G, rider: RiderId, look: Look, sy: number, ph: number, mode: Mode) {
  const { skin, garment, accent } = look;
  const duck = mode === "duck";
  const sh = duck ? sy - 13 : sy - 20; // shoulders
  const hx = 0;
  const hy = duck ? sy - 20 : sy - 29;
  // cape (knight) and bow (amazon) go behind
  if (rider === "knight") {
    // a long scarf streaming out behind her, in two tails
    const w = Math.sin(ph * TAU) * 3;
    for (const [dx, dy, len] of [[0, 0, 1], [3, 5, 0.8]] as [number, number, number][]) {
      g.beginPath();
      g.moveTo(-3, sh - 1);
      g.bezierCurveTo(8 + dx, sh - 4 + w, 12 + dx, sh - 12 * len - w + dy, 22 * len + dx + w, sh - 20 * len + dy);
      g.lineTo(20 * len + dx + w, sh - 13 * len + dy);
      g.bezierCurveTo(12 + dx, sh - 6 + w + dy, 8, sh + 1, 3, sh + 1);
      g.closePath();
      paint(g, dx ? shade(accent, -0.15) : accent, 1);
    }
  }
  if (rider === "amazon") {
    g.beginPath();
    g.moveTo(-9, sh - 6);
    g.quadraticCurveTo(-1, sh - 18, 9, sh - 4);
    g.lineWidth = 2.6;
    g.strokeStyle = OL;
    g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = "#8a5a2a";
    g.stroke();
  }
  hair(g, look, rider, hx, hy, ph, mode);
  // legs over the mount's back
  const legC = rider === "knight" ? garment : rider === "dryad" ? skin : skin;
  for (const s of [-1, 1]) {
    line(g, [[s * 3.4, sy - 1], [s * 10.5, sy + 4], [s * 11, sy + 12]], 3.4, legC);
    ell(g, s * 11.2, sy + 12.6, 2.1, 1.8);
    paint(g, rider === "dryad" ? "#5a3a22" : "#3a2418", 0.9);
    if (rider === "dryad") {
      g.beginPath();
      g.moveTo(s * 8, sy + 2);
      g.quadraticCurveTo(s * 11.5, sy + 5, s * 10, sy + 8);
      g.lineWidth = 0.7;
      g.strokeStyle = "#3f7a3a";
      g.stroke();
    }
  }
  torso(g, rider, look, sy, sh);
  // arms reaching for the reins
  const armC = rider === "knight" ? shade(garment, -0.05) : skin;
  for (const s of [-1, 1]) {
    line(g, [[s * 5.8, sh + 1], [s * 9, sh + 8], [s * 5, sy - 3]], 2.4, armC);
    ell(g, s * 4.8, sy - 2.6, 1.5, 1.4);
    paint(g, skin, 0.8);
  }
  if (rider === "dryad") {
    g.strokeStyle = "#3f7a3a";
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(-8.6, sh + 5);
    g.lineTo(-7.2, sh + 7);
    g.stroke();
  }
  // neck and face
  g.fillStyle = skin;
  g.fillRect(-1.4, hy + 5, 2.8, sh - hy - 4);
  g.strokeStyle = OL;
  g.lineWidth = 0.8;
  g.beginPath();
  g.moveTo(-1.4, hy + 5);
  g.lineTo(-1.4, sh);
  g.moveTo(1.4, hy + 5);
  g.lineTo(1.4, sh);
  g.stroke();
  face(g, look, rider, hx, hy, mode);
}

function legsFront(g: G, coat: string, ph: number, mode: Mode, w: number, top: number, spread: number, len: number) {
  const dark = shade(coat, -0.3);
  for (const s of [-1, 1]) {
    const a = mode === "jump" ? -0.8 : Math.sin(ph * TAU + (s > 0 ? Math.PI : 0));
    const lift = Math.max(0, -a);
    const kneeY = top + len * 0.5 - lift * 3;
    const footY = -lift * len * 0.55;
    line(g, [[s * spread, top], [s * (spread + 1 + a), kneeY], [s * spread, footY - 1.5]], w, coat);
    ell(g, s * spread, footY - 0.5, w * 0.6, 1.4);
    paint(g, dark === coat ? "#2a1c14" : shade(coat, -0.6), 0.8);
  }
}

/** the boar is older than any rider: whatever colour is asked for, most of it has gone grey */
const coatOf = (id: MountId, look: Look) => (id === "boar" ? mix(look.coat, "#7f828c", 0.78) : look.coat);
/** the upper antlers of the elk: a second pair, tall and branched like a bough, behind and above the broad ones */
function boughAntlers(g: G, x0: number, y0: number, h: string, k = 1) {
  for (const s of [-1, 1]) {
    const B: [number, number][][] = [
      [[3, 0], [8, -10], [18, -17], [27, -28], [30, -42], [26, -55]],
      [[13, -13], [16, -24], [14, -34]],
      [[22, -21], [22, -34], [18, -45]],
      [[28, -31], [36, -38], [38, -48]],
      [[30, -43], [35, -52], [33, -61]],
      [[8, -9], [14, -8], [19, -10]],
    ];
    for (const [lw, c] of [[5.4, OL], [3.4, h], [1.1, shade(h, 0.25)]] as [number, string][])
      B.forEach((P, i) => {
        g.beginPath();
        g.moveTo(x0 + s * P[0][0] * k, y0 + P[0][1] * k);
        for (let q = 1; q < P.length - 1; q++) {
          const a = P[q], b = P[q + 1];
          const e = q === P.length - 2 ? b : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          g.quadraticCurveTo(x0 + s * a[0] * k, y0 + a[1] * k, x0 + s * e[0] * k, y0 + e[1] * k);
        }
        g.strokeStyle = c;
        g.lineWidth = Math.max(0.6, (lw - (lw > 5 ? 0 : 0)) * (i ? 0.72 : 1) * k + (lw > 5 && i ? 0.7 : 0));
        g.lineCap = "round";
        g.lineJoin = "round";
        g.stroke();
      });
    // moss and a leaf or two hang from the oldest tines
    g.fillStyle = "#6f8f4a";
    for (const [x, y, q] of [[18, -17, 2.4], [27, -28, 2], [22, -30, 1.6]]) {
      ell(g, x0 + s * x * k, y0 + (y + 2) * k, q * k * 1.5, q * k * 0.8, s * -0.7);
      g.fill();
    }
  }
}

function mountFront(g: G, id: MountId, look: Look, ph: number, mode: Mode, part: "back" | "front") {
  const c = coatOf(id, look);
  const dark = shade(c, -0.3);
  const light = shade(c, 0.22);
  const bob = mode === "run" ? -Math.abs(Math.sin(ph * TAU)) * 1.6 : 0;
  if (id === "elk") {
    if (part === "back") {
      // hind legs, further away
      legsFront(g, dark, ph + 0.5, mode, 3, -30 + bob, 6, 22);
      ell(g, 0, -40 + bob, 13.5, 17);
      paint(g, c, 1.2);
      ell(g, -3.5, -45 + bob, 6.5, 8);
      g.fillStyle = alpha(light, 0.6);
      g.fill();
      return;
    }
    ell(g, 0, -25 + bob, 11.5, 10);
    paint(g, shade(c, -0.1), 1.1);
    legsFront(g, c, ph, mode, 4, -20 + bob, 6.5, 20);
    // a shaggy ruff of the old forest
    g.beginPath();
    g.moveTo(-13, -31 + bob);
    for (let i = 0; i <= 8; i++) g.lineTo(-12 + i * 3, (i % 2 ? -11 : -17) + bob + Math.abs(i - 4) * -1.2);
    g.lineTo(13, -31 + bob);
    g.closePath();
    paint(g, shade(c, 0.3), 1);
    // the long moose head, coming at you
    const t = -37 + bob;
    boughAntlers(g, 0, t + 2, mix(look.horn, "#fff6dc", 0.3));
    g.beginPath();
    g.moveTo(-5, t);
    g.bezierCurveTo(-7.5, t + 6, -7, t + 16, -6, t + 21);
    g.bezierCurveTo(-5, t + 25, 5, t + 25, 6, t + 21);
    g.bezierCurveTo(7, t + 16, 7.5, t + 6, 5, t);
    g.closePath();
    paint(g, c, 1.1);
    ell(g, 0, t + 20, 5.5, 3.6);
    paint(g, shade(c, -0.25), 0.8);
    for (const s of [-1, 1]) {
      ell(g, s * 2, t + 20.5, 0.9, 1.1);
      paint(g, "#1a1410", 0);
      ell(g, s * 4.3, t + 8, 1.2, 1.4);
      paint(g, "#1a1410", 0);
      g.fillStyle = "#fff";
      g.fillRect(s * 4.3 - 0.3, t + 7.2, 0.5, 0.5);
      ell(g, s * 8.5, t + 3, 2, 4.2, s * 1.1);
      paint(g, c, 0.9);
    }
    // palmate antlers
    const h = look.horn;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 3, t + 1);
      g.quadraticCurveTo(s * 7, t - 4, s * 11, t - 6);
      g.lineTo(s * 11, t - 13);
      const tips = [[13, -19], [16, -16], [19, -21], [22, -17], [25, -21], [28, -15], [30, -10]];
      for (const [x, y] of tips) g.lineTo(s * x, t + y);
      g.quadraticCurveTo(s * 26, t - 4, s * 18, t - 4);
      g.quadraticCurveTo(s * 10, t - 2, s * 5, t + 3);
      g.closePath();
      paint(g, h, 1.1);
      g.beginPath();
      g.moveTo(s * 13, t - 9);
      g.quadraticCurveTo(s * 20, t - 12, s * 26, t - 10);
      g.lineWidth = 0.7;
      g.strokeStyle = shade(h, -0.25);
      g.stroke();
    }
  } else if (id === "wolf") {
    if (part === "back") {
      legsFront(g, dark, ph + 0.5, mode, 2.6, -28 + bob, 5.5, 20);
      ell(g, 0, -37 + bob, 12, 15.5);
      paint(g, c, 1.2);
      ell(g, -3, -42 + bob, 6, 7.5);
      g.fillStyle = alpha(light, 0.55);
      g.fill();
      return;
    }
    // fluffy ruff
    g.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI + (i / 12) * Math.PI;
      const r = i % 2 ? 11.5 : 13;
      g.lineTo(Math.cos(a) * r * 0.95, -24 + bob - Math.sin(a) * r * 0.75);
    }
    g.closePath();
    paint(g, light, 1.1);
    legsFront(g, c, ph, mode, 3.2, -18 + bob, 5.5, 18);
    const t = -36 + bob;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 3.5, t + 2);
      g.lineTo(s * 9.5, t - 9);
      g.lineTo(s * 9.5, t + 5);
      g.closePath();
      paint(g, c, 1);
      g.beginPath();
      g.moveTo(s * 5.5, t + 2);
      g.lineTo(s * 8.6, t - 5);
      g.lineTo(s * 8.6, t + 3);
      g.closePath();
      paint(g, "#e8b8a8", 0);
    }
    g.beginPath();
    g.moveTo(-8.5, t + 3);
    g.bezierCurveTo(-9, t + 12, -4, t + 18, -3, t + 23);
    g.lineTo(3, t + 23);
    g.bezierCurveTo(4, t + 18, 9, t + 12, 8.5, t + 3);
    g.bezierCurveTo(5, t - 1, -5, t - 1, -8.5, t + 3);
    paint(g, c, 1.1);
    g.beginPath();
    g.moveTo(-4.5, t + 12);
    g.quadraticCurveTo(0, t + 10, 4.5, t + 12);
    g.lineTo(3, t + 23);
    g.lineTo(-3, t + 23);
    g.closePath();
    paint(g, light, 0);
    ell(g, 0, t + 22, 2.3, 1.6);
    paint(g, "#141010", 0.6);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 1.8, t + 7.5);
      g.lineTo(s * 5.6, t + 6.4);
      g.lineTo(s * 4.6, t + 8.8);
      g.closePath();
      paint(g, "#f0d040", 0.6);
    }
  } else {
    const pale = mix(c, "#d8d8d4", 0.55);
    // a ragged edge of bristles along a curve
    const bristles = (P: [number, number, number, number][], lw: number, col: string) => {
      for (const [w, cc] of [[lw + 1.8, OL], [lw, col]] as [number, string][]) {
        g.strokeStyle = cc;
        g.lineWidth = w;
        g.lineCap = "round";
        for (const [x, y, dx, dy] of P) {
          g.beginPath();
          g.moveTo(x, y + bob);
          g.quadraticCurveTo(x + dx * 0.2, y + dy * 0.6 + bob, x + dx, y + dy + bob);
          g.stroke();
        }
      }
    };
    if (part === "back") {
      legsFront(g, dark, ph + 0.5, mode, 5, -32 + bob, 10, 23);
      // a hill of a back, humped at the shoulders
      const mane: [number, number, number, number][] = [];
      for (let i = 0; i < 15; i++) {
        const a = Math.PI * (1.04 + (i / 14) * 0.92);
        mane.push([Math.cos(a) * 18, -46 + Math.sin(a) * 20, Math.cos(a) * (9 + (i % 3) * 3), Math.sin(a) * (9 + (i % 2) * 4) - 1]);
      }
      bristles(mane, 2.6, shade(c, -0.42));
      ell(g, 0, -45 + bob, 20, 21);
      paint(g, c, 1.3);
      ell(g, -5, -53 + bob, 9, 9);
      g.fillStyle = alpha(pale, 0.4);
      g.fill();
      // moss has grown on him, and an old scar has not closed over
      for (const [x, y, rx, ry] of [[12, -58, 7, 4], [16, -51, 4.6, 5], [-15, -56, 5, 3.4]]) {
        ell(g, x, y + bob, rx, ry, x > 0 ? 0.6 : -0.6);
        g.fillStyle = "#66803f";
        g.fill();
        ell(g, x - 1, y - 1.4 + bob, rx * 0.6, ry * 0.5, x > 0 ? 0.6 : -0.6);
        g.fillStyle = "#8ba454";
        g.fill();
      }
      return;
    }
    ell(g, 0, -29 + bob, 17, 12);
    paint(g, dark, 1.2);
    legsFront(g, c, ph, mode, 6.4, -21 + bob, 11, 20);
    // the beard and the mane that hang before him
    const hang: [number, number, number, number][] = [];
    for (let i = 0; i < 11; i++) hang.push([-16 + i * 3.2, -30 + Math.abs(i - 5) * 0.4, (i - 5) * 0.7, 13 - Math.abs(i - 5) * 0.9 + (i % 2) * 3]);
    bristles(hang, 2.6, shade(c, -0.24));
    const t = -46 + bob;
    for (const s of [-1, 1]) {
      // torn ears
      g.beginPath();
      g.moveTo(s * 8, t + 3);
      g.lineTo(s * 13, t - 8);
      g.lineTo(s * 15.5, t - 4);
      g.lineTo(s * 17.5, t - 7);
      g.lineTo(s * 14, t + 7);
      g.closePath();
      paint(g, dark, 1);
    }
    // the tuft between the ears
    bristles([[-6, -44, -4, -11], [-3, -45, -2, -14], [0, -45, 0, -16], [3, -45, 2, -14], [6, -44, 4, -11]], 2.4, shade(c, -0.42));
    // a long, heavy wedge of a head
    g.beginPath();
    g.moveTo(-12, t + 2);
    g.bezierCurveTo(-14.5, t + 13, -9.5, t + 22, -8, t + 28);
    g.lineTo(8, t + 28);
    g.bezierCurveTo(9.5, t + 22, 14.5, t + 13, 12, t + 2);
    g.bezierCurveTo(7, t - 3, -7, t - 3, -12, t + 2);
    paint(g, c, 1.3);
    // the pale brow and the long blaze of an old animal
    g.beginPath();
    g.moveTo(-8, t + 4);
    g.quadraticCurveTo(0, t - 1, 8, t + 4);
    g.quadraticCurveTo(3.4, t + 12, 4, t + 25);
    g.lineTo(-4, t + 25);
    g.quadraticCurveTo(-3.4, t + 12, -8, t + 4);
    g.fillStyle = alpha(pale, 0.75);
    g.fill();
    g.strokeStyle = alpha(shade(c, -0.5), 0.7);
    g.lineWidth = 0.8;
    for (const y of [15, 18, 21]) {
      g.beginPath();
      g.moveTo(-4, t + y);
      g.quadraticCurveTo(0, t + y - 1.6, 4, t + y);
      g.stroke();
    }
    for (const s of [-1, 1]) {
      // small deep eyes with a light in them, under heavy brows
      ell(g, s * 7.4, t + 10.4, 2.5, 1.8, s * 0.3);
      paint(g, "#1a1012", 0);
      ell(g, s * 7.2, t + 10.6, 1.1, 1);
      paint(g, "#ffcf6a", 0);
      line(g, [[s * 4, t + 9.4], [s * 7.6, t + 6.6], [s * 11.4, t + 7.6]], 1.8, shade(c, -0.4));
    }
    ell(g, 0, t + 28, 8, 5);
    paint(g, "#8c7478", 1.1);
    for (const s of [-1, 1]) {
      ell(g, s * 2.8, t + 28, 1.3, 1.9);
      paint(g, "#2a1418", 0);
      // two pairs of tusks: the great ones curl up past his eyes
      for (const [P, w] of [[[[7, 26], [18, 26], [19, 14], [15, 6]], 4], [[[6, 29], [13, 32], [16, 26], [15, 21]], 2.6]] as [number[][], number][])
        for (const [lw, cc] of [[w + 1.8, OL], [w, mix(look.horn, "#f4ecd8", 0.55)]] as [number, string][]) {
          g.beginPath();
          g.moveTo(s * P[0][0], t + P[0][1]);
          g.bezierCurveTo(s * P[1][0], t + P[1][1], s * P[2][0], t + P[2][1], s * P[3][0], t + P[3][1]);
          g.lineWidth = lw;
          g.strokeStyle = cc;
          g.lineCap = "round";
          g.stroke();
        }
    }
  }
}

const SEAT: Record<MountId, number> = { elk: -47, wolf: -43, boar: -57 };

export function heroFrame(S: number, rider: RiderId, mount: MountId, look: Look, f: number): Spr {
  const mode: Mode = f === 8 ? "jump" : f === 9 ? "duck" : "run";
  const ph = f < 8 ? f / 8 : 0.25;
  return bake(S, HERO.w, HERO.h, HERO.ax, HERO.ay, (g) => {
    const bob = mode === "run" ? -Math.abs(Math.sin(ph * TAU)) * 1.6 : 0;
    mountFront(g, mount, look, ph, mode, "back");
    riderBody(g, rider, look, SEAT[mount] + bob, ph, mode);
    mountFront(g, mount, look, ph, mode, "front");
  });
}

export function heroFrames(S: number, rider: RiderId, mount: MountId, look: Look): Spr[] {
  return Array.from({ length: HERO_FRAMES }, (_, f) => heroFrame(S, rider, mount, look, f));
}

/* ---------------- fallen: the rider and her mount on the ground ---------------- */

/** the picture's box; its anchor is where the rider was */
export const FALLEN = { w: 196, h: 116, ax: 98, ay: 66 };

/** many soft shapes drawn as one: outline pass first, then the fill, so only the outer edge shows */
export function blobs(g: G, shapes: [number, number, number, number, number][], fill: string, lw = 1.2) {
  g.lineWidth = lw * 2;
  g.strokeStyle = OL;
  for (const [x, y, rx, ry, r] of shapes) {
    ell(g, x, y, rx, ry, r);
    g.stroke();
  }
  g.fillStyle = fill;
  for (const [x, y, rx, ry, r] of shapes) {
    ell(g, x, y, rx, ry, r);
    g.fill();
  }
}

/** hair spread out on the ground around the head, in locks pointing away from the face */
function hairFan(g: G, c: string, hx: number, hy: number, len: number, spread: number, n: number, seed: number) {
  const r = rnd(seed);
  const shapes: [number, number, number, number, number][] = [[hx, hy - 1, 7, 7.5, 0]];
  const ends: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 1.5 - spread + (2 * spread * i) / (n - 1) + (r() - 0.5) * 0.12;
    const L = len * (0.78 + r() * 0.3);
    shapes.push([hx + Math.cos(a) * L * 0.5, hy + Math.sin(a) * L * 0.5, L * 0.55, 3.6 + r() * 1.4, a]);
    ends.push([a, L, 0]);
  }
  blobs(g, shapes, c);
  g.lineWidth = 0.7;
  for (const [a, L] of ends) {
    for (const [off, col] of [[-0.12, shade(c, 0.25)], [0.1, shade(c, -0.3)]] as [number, string][]) {
      g.strokeStyle = col;
      g.beginPath();
      g.moveTo(hx + Math.cos(a + off) * 6, hy + Math.sin(a + off) * 6);
      g.quadraticCurveTo(hx + Math.cos(a + off * 2) * L * 0.6, hy + Math.sin(a + off * 2) * L * 0.6, hx + Math.cos(a) * L * 0.92, hy + Math.sin(a) * L * 0.92);
      g.stroke();
    }
  }
}

/** a splash of blood on cloth or skin */
export function splat(g: G, x: number, y: number, rr: number, seed: number) {
  const r = rnd(seed);
  g.fillStyle = "#8a0d18";
  ell(g, x, y, rr, rr * 0.75, r() * 3);
  g.fill();
  for (let i = 0; i < 4; i++) {
    const a = r() * TAU;
    ell(g, x + Math.cos(a) * rr * 1.5, y + Math.sin(a) * rr * 1.2, rr * 0.25, rr * 0.2);
    g.fill();
  }
  g.fillStyle = "rgba(255,180,180,0.35)";
  ell(g, x - rr * 0.3, y - rr * 0.3, rr * 0.3, rr * 0.18, -0.5);
  g.fill();
}

/** the rider on her back, drawn upright (head up, hips at 0,0) and turned by the caller */
function lyingRider(g: G, rider: RiderId, look: Look, blood: boolean) {
  const { skin, garment, accent } = look;
  const sh = -20;
  const hy = -29;
  // what lies under her: hair, the knight's scarf, the amazon's spear
  if (rider === "knight") {
    for (const [dx, len] of [[0, 1], [4, 0.8]] as [number, number][]) {
      g.beginPath();
      g.moveTo(-2, sh);
      g.bezierCurveTo(-12, sh + 2 + dx, -20, sh + 10 + dx, -30 * len, sh + 6 + dx * 2);
      g.lineTo(-29 * len, sh + 12 + dx * 2);
      g.bezierCurveTo(-18, sh + 15 + dx, -10, sh + 8, 2, sh + 3);
      g.closePath();
      paint(g, dx ? shade(accent, -0.15) : accent, 1);
    }
    hairFan(g, look.hair, 0, hy, 13, 0.7, 4, 3);
    // the ponytail, fallen to one side
    blobs(g, [[9, hy - 9, 10, 3.6, -0.7], [15, hy - 16, 6, 2.8, -1]], look.hair);
    ell(g, 4.5, hy - 4.6, 2.2, 1.4, -0.7);
    paint(g, accent, 0.7);
  } else if (rider === "amazon") {
    line(g, [[-22, sh - 20], [20, sh + 10]], 1.8, "#8a5a2a");
    g.beginPath();
    g.moveTo(20, sh + 10);
    g.lineTo(28, sh + 14);
    g.lineTo(22, sh + 6.5);
    g.closePath();
    paint(g, "#d8dce4", 0.8);
    hairFan(g, look.hair, 0, hy, 20, 1.0, 6, 11);
    // the braid, lying in a curve
    for (let k = 0; k < 6; k++) {
      const t = k / 5;
      ell(g, -8 - t * 14, hy - 10 - Math.sin(t * 2.6) * 7, 2.4 - t * 0.6, 2.8, 0.9);
      paint(g, k % 2 ? look.hair : shade(look.hair, 0.18), 0.9);
    }
    ell(g, -23, hy - 13, 1.5, 1.1);
    paint(g, accent, 0.6);
  } else {
    hairFan(g, look.hair, 0, hy, 30, 1.35, 8, 5);
    const r = rnd(9);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 1.5 + (r() - 0.5) * 2.6;
      const d = 10 + r() * 20;
      ell(g, Math.cos(a) * d, hy + Math.sin(a) * d, 1.1, 2.2, a);
      paint(g, i % 2 ? "#6ac04a" : accent, 0.4);
    }
  }
  // arms flung out: one above her head, one to the side
  const armC = rider === "knight" ? shade(garment, -0.05) : skin;
  line(g, [[-5.8, sh + 1], [-12, sh - 6], [-14, sh - 17]], 2.4, armC);
  ell(g, -14.2, sh - 18, 1.6, 1.5);
  paint(g, skin, 0.8);
  line(g, [[5.8, sh + 1], [12.5, sh + 5], [19, sh + 4]], 2.4, armC);
  ell(g, 19.8, sh + 4, 1.6, 1.5);
  paint(g, skin, 0.8);
  // legs, one bent
  const legC = rider === "knight" ? garment : skin;
  const boot = rider === "dryad" ? "#5a3a22" : "#3a2418";
  line(g, [[-3, -1], [-5, 10], [-7.5, 21]], 3.4, legC);
  line(g, [[3, -1], [9, 8], [6.5, 19]], 3.4, legC);
  for (const [x, y] of [[-7.8, 22], [6.4, 20]]) {
    ell(g, x, y, 2.2, 1.9);
    paint(g, boot, 0.9);
  }
  if (rider === "dryad") {
    g.strokeStyle = "#3f7a3a";
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(-4, 4);
    g.quadraticCurveTo(-7, 9, -5, 14);
    g.moveTo(5, 3);
    g.quadraticCurveTo(10, 7, 8, 12);
    g.stroke();
  }
  // a short skirt or tunic over the hips
  g.beginPath();
  g.moveTo(-4.6, -3);
  g.lineTo(4.6, -3);
  g.lineTo(6.4, 3.5);
  g.quadraticCurveTo(0, 5.5, -6.4, 3.5);
  g.closePath();
  paint(g, rider === "dryad" ? "#4f8a3a" : shade(garment, -0.15), 1);
  torso(g, rider, look, 0, sh);
  g.fillStyle = skin;
  g.fillRect(-1.4, hy + 5, 2.8, sh - hy - 4);
  g.strokeStyle = OL;
  g.lineWidth = 0.8;
  g.beginPath();
  g.moveTo(-1.4, hy + 5);
  g.lineTo(-1.4, sh);
  g.moveTo(1.4, hy + 5);
  g.lineTo(1.4, sh);
  g.stroke();
  face(g, look, rider, 0, hy, "dead");
  if (blood) {
    splat(g, 2.5, sh + 9, 2.6, 21);
    splat(g, -2, hy + 5.5, 1.3, 22);
  }
}

/** the mount on its side, legs stretched towards you, head on the ground to the left */
function lyingMount(g: G, id: MountId, look: Look, blood: boolean) {
  const c = coatOf(id, look);
  const dark = shade(c, -0.3);
  const light = shade(c, 0.22);
  const hoof = shade(c, -0.6);
  const legs = (xs: number[], w: number, len: number, col: string, kick: number) => {
    for (const [i, x] of xs.entries()) {
      const k = kick * (i % 2 ? 1 : -0.6);
      line(g, [[x, -6], [x + 4 + k, -6 + len * 0.5], [x + 2 + k * 2, -6 + len]], w, col);
      ell(g, x + 2 + k * 2, -5 + len, w * 0.65, w * 0.45);
      paint(g, hoof, 0.8);
    }
  };
  if (id === "elk") {
    legs([-14, 22], 3.2, 22, dark, 3);
    // the body: shoulder hump on the left, rump on the right
    g.beginPath();
    g.moveTo(-26, -10);
    g.bezierCurveTo(-28, -26, -12, -32, -2, -27);
    g.bezierCurveTo(10, -26, 30, -28, 33, -14);
    g.bezierCurveTo(35, -2, 20, 2, 4, 1);
    g.bezierCurveTo(-12, 2, -25, 2, -26, -10);
    paint(g, c, 1.2);
    ell(g, 4, -5, 22, 4.6);
    g.fillStyle = alpha(light, 0.55);
    g.fill();
    g.strokeStyle = shade(c, -0.2);
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-16, -22);
    g.quadraticCurveTo(-8, -26, 2, -24);
    g.stroke();
    legs([-19, 16], 4, 24, c, 4);
    // the long head on the ground
    g.beginPath();
    g.moveTo(-22, -20);
    g.bezierCurveTo(-30, -22, -38, -16, -50, -10);
    g.bezierCurveTo(-58, -7, -64, -4, -64, 1);
    g.bezierCurveTo(-63, 5, -56, 6, -50, 4);
    g.bezierCurveTo(-42, 2, -32, 0, -24, -4);
    g.closePath();
    paint(g, c, 1.1);
    ell(g, -60, 1.5, 5, 4, 0.2);
    paint(g, shade(c, -0.25), 0.9);
    ell(g, -63, 1, 0.9, 1.1);
    paint(g, "#1a1410", 0);
    ell(g, -58, 6, 2.4, 1.2, 0.3);
    paint(g, "#c86a74", 0.6);
    // closed eye and the ear
    g.beginPath();
    g.moveTo(-49, -8);
    g.quadraticCurveTo(-47, -6.6, -45, -8);
    g.lineWidth = 0.8;
    g.strokeStyle = OL;
    g.stroke();
    ell(g, -38, -17, 2.2, 5, -0.9);
    paint(g, c, 0.9);
    // the antlers lie behind the head: a bough, and one broad blade
    const h = look.horn;
    g.save();
    g.translate(-40, -14);
    g.rotate(-0.2);
    g.beginPath();
    g.rect(-60, -70, 60, 74);
    g.clip();
    boughAntlers(g, 0, 0, mix(h, "#fff6dc", 0.3), 0.8);
    g.restore();
    g.save();
    g.translate(-42, -15);
    g.rotate(-0.5);
    g.beginPath();
    g.moveTo(2, 2);
    g.quadraticCurveTo(-2, -4, -4, -10);
    const tips = [[-10, -14], [-8, -19], [-13, -22], [-11, -27], [-16, -29], [-17, -35], [-22, -33], [-24, -26]];
    for (const [x, y] of tips) g.lineTo(x, y);
    g.quadraticCurveTo(-20, -16, -12, -8);
    g.quadraticCurveTo(-6, -2, -2, 4);
    g.closePath();
    paint(g, h, 1.1);
    g.restore();
    if (blood) splat(g, 6, -16, 3.2, 31);
  } else if (id === "wolf") {
    legs([-12, 18], 2.8, 20, dark, 3);
    // a bushy tail
    blobs(g, [[36, -8, 10, 4.5, 0.4], [44, -3, 6, 3.4, 0.6]], c);
    g.beginPath();
    g.moveTo(-24, -9);
    g.bezierCurveTo(-25, -22, -10, -27, 2, -25);
    g.bezierCurveTo(16, -24, 30, -22, 31, -11);
    g.bezierCurveTo(31, -2, 18, 1, 2, 0);
    g.bezierCurveTo(-12, 1, -23, 1, -24, -9);
    paint(g, c, 1.2);
    ell(g, 2, -4, 20, 4);
    g.fillStyle = alpha(light, 0.6);
    g.fill();
    legs([-17, 13], 3.2, 20, c, 4);
    // ruff and head
    blobs(g, [[-24, -12, 9, 10, 0], [-30, -8, 6, 7, 0]], light);
    g.beginPath();
    g.moveTo(-28, -18);
    g.bezierCurveTo(-36, -20, -44, -14, -48, -8);
    g.lineTo(-58, -4);
    g.bezierCurveTo(-60, -2, -59, 2, -55, 2);
    g.bezierCurveTo(-46, 3, -36, 2, -28, -2);
    g.closePath();
    paint(g, c, 1.1);
    ell(g, -58, -2, 2.2, 1.6);
    paint(g, "#141010", 0.6);
    // tongue out
    ell(g, -52, 3.6, 3, 1.4, 0.2);
    paint(g, "#d86a7a", 0.6);
    g.beginPath();
    g.moveTo(-44, -9);
    g.quadraticCurveTo(-42, -7.6, -40, -9);
    g.lineWidth = 0.8;
    g.strokeStyle = OL;
    g.stroke();
    for (const [x, r] of [[-34, -0.4], [-30, -0.1]]) {
      g.beginPath();
      g.moveTo(x - 3, -17);
      g.lineTo(x + 2, -28);
      g.lineTo(x + 4, -16);
      g.closePath();
      paint(g, x < -32 ? shade(c, -0.15) : c, 1);
      void r;
    }
    if (blood) splat(g, 4, -14, 3, 32);
  } else {
    legs([-12, 20], 4, 15, dark, 2);
    g.beginPath();
    g.moveTo(-26, -10);
    g.bezierCurveTo(-28, -28, -8, -34, 6, -31);
    g.bezierCurveTo(22, -29, 34, -24, 34, -12);
    g.bezierCurveTo(34, 0, 20, 3, 4, 2);
    g.bezierCurveTo(-14, 2, -25, 2, -26, -10);
    paint(g, c, 1.2);
    // bristles along the spine
    g.strokeStyle = shade(c, -0.55);
    g.lineWidth = 1.2;
    for (let x = -18; x < 26; x += 3) {
      const y = -29 + Math.abs(x - 4) * 0.12;
      g.beginPath();
      g.moveTo(x - 1.5, y + 1);
      g.lineTo(x, y - 3);
      g.lineTo(x + 1.5, y + 1);
      g.stroke();
    }
    ell(g, 4, -4, 22, 4.5);
    g.fillStyle = alpha(light, 0.45);
    g.fill();
    legs([-17, 15], 5, 16, c, 3);
    // the big head with its snout disc and tusks
    g.beginPath();
    g.moveTo(-24, -22);
    g.bezierCurveTo(-36, -22, -46, -14, -52, -6);
    g.bezierCurveTo(-55, -1, -52, 4, -46, 4);
    g.bezierCurveTo(-36, 4, -28, 2, -22, -4);
    g.closePath();
    paint(g, c, 1.1);
    ell(g, -53, -1, 3.4, 5, 0.3);
    paint(g, "#c08878", 1);
    ell(g, -53.6, -2.4, 0.8, 1.1);
    paint(g, "#3a1a14", 0);
    ell(g, -53, 1, 0.8, 1.1);
    paint(g, "#3a1a14", 0);
    g.beginPath();
    g.moveTo(-47, 1);
    g.quadraticCurveTo(-46, -6, -40, -8);
    g.lineWidth = 3.4;
    g.strokeStyle = OL;
    g.stroke();
    g.lineWidth = 2.2;
    g.strokeStyle = look.horn;
    g.stroke();
    g.beginPath();
    g.moveTo(-40, -13);
    g.quadraticCurveTo(-38, -11.6, -36, -13);
    g.lineWidth = 0.8;
    g.strokeStyle = OL;
    g.stroke();
    g.beginPath();
    g.moveTo(-30, -20);
    g.lineTo(-26, -30);
    g.lineTo(-23, -19);
    g.closePath();
    paint(g, c, 0.9);
    if (blood) splat(g, 8, -18, 3.4, 33);
  }
}

/** the end of a run: the mount on its side and the rider thrown in front of it */
export function fallenFrame(S: number, rider: RiderId, mount: MountId, look: Look, blood = true): Spr {
  return bake(S, FALLEN.w, FALLEN.h, FALLEN.ax, FALLEN.ay, (g) => {
    g.save();
    g.translate(-16, -12);
    lyingMount(g, mount, look, blood);
    g.restore();
    g.save();
    g.translate(18, 22);
    g.rotate(Math.PI / 2 - 0.2);
    g.scale(1.15, 1.15);
    lyingRider(g, rider, look, blood);
    g.restore();
  });
}

/* ======================================================================
 * Monsters (coming at you)
 * ==================================================================== */

// the colour of something that has been dead a while and walks anyway

export const MONSTER_BOX: Record<MonsterId, { w: number; h: number }> = Object.fromEntries(
  (Object.keys(FORM_OF) as MonsterId[]).map((id) => [id, KING_BOX[FORM_OF[id]]]),
) as Record<MonsterId, { w: number; h: number }>;

/** the hunt is one king with seven faces: each creature is painted as the face it belongs to (night-art.ts) */
export function monsterFrames(S: number, id: MonsterId): Spr[] {
  return kingFrames(S, FORM_OF[id]);
}

/* ======================================================================
 * The land: one set per biome
 * ==================================================================== */

export type Land = {
  ground: Spr;
  tree: Spr[];
  boulder: Spr[];
  menhir: Spr;
  stone: Spr;
  log: Spr;
  thorns: Spr;
  arch: Spr;
  pit: Spr[];
};

export const GROUND_TILE = 160;

function groundTile(S: number, b: Biome & { soft?: boolean }): Spr {
  const T = GROUND_TILE;
  return bake(S, T, T, 0, 0, (g) => {
    g.fillStyle = b.ground[0];
    g.fillRect(0, 0, T, T);
    const r = rnd(b.from + 7);
    const wrap = (fn: (x: number, y: number) => void, x: number, y: number, pad: number) => {
      for (const dx of [-T, 0, T])
        for (const dy of [-T, 0, T]) if (x + dx > -pad && x + dx < T + pad && y + dy > -pad && y + dy < T + pad) fn(x + dx, y + dy);
    };
    for (let i = 0; i < 14; i++) {
      const x = r() * T;
      const y = r() * T;
      const rx = 18 + r() * 34;
      const ry = 10 + r() * 18;
      wrap((xx, yy) => {
        ell(g, xx, yy, rx, ry);
        g.fillStyle = alpha(b.ground[1], 0.35);
        g.fill();
      }, x, y, 40);
    }
    if (b.foliage === 0 && !b.soft)
      for (let i = 0; i < 6; i++) {
        const x = r() * T;
        const y = r() * T;
        const pts: [number, number][] = [[x, y]];
        for (let k = 0; k < 4; k++) pts.push([pts[k][0] + (r() - 0.5) * 14, pts[k][1] + (r() - 0.5) * 14]);
        g.strokeStyle = "rgba(20,18,14,0.45)";
        g.lineWidth = 0.7;
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
        g.stroke();
      }
    for (let i = 0; i < 90; i++) {
      const x = r() * T;
      const y = r() * T;
      const c = b.specks[i % b.specks.length];
      wrap((xx, yy) => {
        ell(g, xx, yy, 0.6 + r() * 0.9, 0.5 + r() * 0.5);
        g.fillStyle = c;
        g.fill();
      }, x, y, 3);
    }
    // grass tufts
    for (let i = 0; i < (b.foliage === 0 ? 14 : 22); i++) {
      const x = r() * T;
      const y = r() * T;
      wrap((xx, yy) => {
        g.strokeStyle = b.soft ? alpha(b.grass, 0.6) : i % 3 ? b.grass : shade(b.grass, 0.15);
        g.lineWidth = 0.8;
        g.beginPath();
        for (const d of [-1.6, 0, 1.6]) {
          g.moveTo(xx, yy);
          g.quadraticCurveTo(xx + d, yy - 2, xx + d * 1.5, yy - 3.5 - Math.abs(d) * 0.3);
        }
        g.stroke();
      }, x, y, 5);
    }
    // the night's grass: a few long blades here and there in two quiet tones, and a flower now and then
    if (b.soft)
      for (let i = 0; i < 17; i++) {
        const x = r() * T;
        const y = r() * T;
        const h = 5 + r() * 4;
        const lean = (r() - 0.4) * 2;
        const col = i % 2 ? alpha(b.grass, 0.75) : alpha(shade(b.ground[0], 0.22), 0.75);
        const fl = b.flowers.length && i % 8 === 0 ? b.flowers[i % b.flowers.length] : null;
        wrap((xx, yy) => {
          g.strokeStyle = col;
          g.lineWidth = 1;
          g.beginPath();
          for (const d of [-3, 0, 3]) {
            g.moveTo(xx + d * 0.3, yy);
            g.quadraticCurveTo(xx + d * 0.6 + lean * 0.4, yy - h * 0.6, xx + d + lean, yy - h * (d ? 0.8 : 1));
          }
          g.stroke();
          if (fl) {
            ell(g, xx + lean, yy - h - 1, 1.7, 1.5);
            g.fillStyle = fl;
            g.fill();
          }
        }, x, y, 12);
      }
    // clumps of longer grass: a dark heart, blades leaning the same way as the wind, lighter tips
    if (b.foliage > 0 && !b.soft)
      for (let i = 0; i < 16; i++) {
        const x = r() * T;
        const y = r() * T;
        const n = 5 + Math.floor(r() * 4);
        const hgt = 7 + r() * 5;
        const lean = 0.6 + r() * 0.8;
        const blades = Array.from({ length: n }, (_, k) => [(k - (n - 1) / 2) * 1.1 + (r() - 0.5) * 0.6, hgt * (0.65 + r() * 0.45)]);
        wrap((xx, yy) => {
          ell(g, xx, yy + 0.4, n * 0.8, 1.4);
          g.fillStyle = alpha(shade(b.grass, -0.45), 0.35);
          g.fill();
          for (const [dx, h] of blades) {
            g.strokeStyle = shade(b.grass, -0.38);
            g.lineWidth = 1.1;
            g.beginPath();
            g.moveTo(xx + dx, yy);
            g.quadraticCurveTo(xx + dx + lean * 0.6, yy - h * 0.6, xx + dx + lean * 1.6 + dx * 0.3, yy - h);
            g.stroke();
            g.strokeStyle = shade(b.grass, 0.28);
            g.lineWidth = 0.7;
            g.beginPath();
            g.moveTo(xx + dx + lean * 0.9 + dx * 0.15, yy - h * 0.62);
            g.quadraticCurveTo(xx + dx + lean * 1.3, yy - h * 0.85, xx + dx + lean * 1.6 + dx * 0.3, yy - h);
            g.stroke();
          }
        }, x, y, 14);
      }
    // no flowers baked into the ground: on a repeating tile even a few line up into a grid; the meadow is grass
  });
}

function tree(S: number, b: Biome, v: number): Spr {
  return bake(S, 76, 112, 38, 104, (g) => {
    const r = rnd(v * 977 + b.from + 3);
    // shadow on the ground
    ell(g, 3, 1, 20, 6);
    g.fillStyle = "rgba(0,0,0,0.28)";
    g.fill();
    // trunk with roots
    const tr = b.trunk;
    g.beginPath();
    g.moveTo(-11, 1);
    g.quadraticCurveTo(-6, -2, -6, -10);
    g.lineTo(-4.5, -40);
    g.lineTo(4.5, -40);
    g.lineTo(6, -10);
    g.quadraticCurveTo(6, -2, 11, 1);
    g.quadraticCurveTo(0, -2, -11, 1);
    paint(g, tr, 1.2);
    g.strokeStyle = shade(tr, -0.3);
    g.lineWidth = 0.7;
    for (const x of [-1.6, 1.2]) {
      g.beginPath();
      g.moveTo(x, -4);
      g.lineTo(x + 0.6, -36);
      g.stroke();
    }
    if (b.foliage === 0) {
      // dead, twisted branches
      const branch = (x: number, y: number, ang: number, len: number, w: number, depth: number) => {
        const x2 = x + Math.cos(ang) * len;
        const y2 = y + Math.sin(ang) * len;
        line(g, [[x, y], [(x + x2) / 2 + (r() - 0.5) * 4, (y + y2) / 2], [x2, y2]], w, b.leaves[0]);
        if (depth > 0) {
          branch(x2, y2, ang - 0.5 - r() * 0.3, len * 0.65, w * 0.65, depth - 1);
          branch(x2, y2, ang + 0.4 + r() * 0.3, len * 0.6, w * 0.6, depth - 1);
        }
      };
      branch(0, -42, -Math.PI / 2 - 0.5, 20 + v * 2, 3.4, 2);
      branch(0, -40, -Math.PI / 2 + 0.55, 19, 3.2, 2);
      branch(0, -44, -Math.PI / 2 + 0.05, 16, 2.6, 1);
      // hanging grey moss
      g.strokeStyle = "rgba(120,120,100,0.6)";
      g.lineWidth = 0.8;
      for (let i = 0; i < 4; i++) {
        const x = -14 + r() * 28;
        g.beginPath();
        g.moveTo(x, -62 + r() * 8);
        g.lineTo(x + 0.5, -50 + r() * 8);
        g.stroke();
      }
      return;
    }
    const [l1, l2] = b.leaves;
    const leaf = l1;
    const blobs: [number, number, number][] = [];
    const n = b.foliage === 1 ? 4 : 8;
    const size = b.foliage === 1 ? 0.7 : 1;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r() * 0.5;
      blobs.push([Math.cos(a) * 17 * size, -60 + Math.sin(a) * 12 * size - r() * 4, (12 + r() * 6) * size]);
    }
    blobs.push([0, -64, 17 * size]);
    if (b.foliage === 1) {
      line(g, [[0, -42], [-10, -56]], 2.4, tr);
      line(g, [[0, -42], [11, -58]], 2.4, tr);
    }
    // outline pass, then fills, then light on top
    for (const [x, y, rr] of blobs) {
      ell(g, x, y, rr + 1.1, rr * 0.9 + 1.1);
      g.fillStyle = OL;
      g.fill();
    }
    for (const [x, y, rr] of blobs) {
      ell(g, x, y, rr, rr * 0.9);
      g.fillStyle = shade(leaf, -0.18);
      g.fill();
    }
    for (const [x, y, rr] of blobs) {
      ell(g, x - 2, y - 3, rr * 0.75, rr * 0.62);
      g.fillStyle = leaf;
      g.fill();
    }
    for (const [x, y, rr] of blobs.slice(0, 5)) {
      ell(g, x - 4, y - 5, rr * 0.35, rr * 0.25);
      g.fillStyle = shade(leaf, 0.3);
      g.fill();
    }
    if (b.foliage === 1)
      for (let i = 0; i < 6; i++) {
        ell(g, -16 + r() * 32, -74 + r() * 20, 2.5, 2);
        g.fillStyle = l2;
        g.fill();
      }
    if (b.foliage === 3) {
      for (let i = 0; i < 34; i++) {
        ell(g, -20 + r() * 40, -84 + r() * 30, 1.2, 1.1);
        g.fillStyle = i % 3 ? l2 : "#ffffff";
        g.fill();
      }
      for (let i = 0; i < 6; i++) {
        ell(g, -14 + r() * 30, -2 + r() * 5, 0.9, 0.6);
        g.fillStyle = l2;
        g.fill();
      }
    }
  });
}

export function rock(g: G, b: Biome, pts: [number, number][], seed: number) {
  const r = rnd(seed);
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= pts.length; i++) {
    const p = pts[i % pts.length];
    const q = pts[(i - 1) % pts.length];
    g.quadraticCurveTo(q[0], q[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  }
  g.closePath();
  paint(g, b.rock, 1.3);
  g.save();
  g.clip();
  // light from the upper left, shadow on the right
  const gr = g.createLinearGradient(-30, -60, 30, 0);
  gr.addColorStop(0, "rgba(255,255,240,0.28)");
  gr.addColorStop(0.55, "rgba(255,255,255,0)");
  gr.addColorStop(1, "rgba(0,0,0,0.3)");
  g.fillStyle = gr;
  g.fillRect(-60, -120, 120, 130);
  g.strokeStyle = shade(b.rock, -0.35);
  g.lineWidth = 0.8;
  for (let i = 0; i < 3; i++) {
    const x = -14 + r() * 28;
    const y = -30 + r() * 20;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 10, y + 6 + r() * 6);
    g.lineTo(x + (r() - 0.5) * 12, y + 12 + r() * 4);
    g.stroke();
  }
  if (b.foliage >= 1)
    for (let i = 0; i < 4; i++) {
      ell(g, -16 + r() * 22, -36 + r() * 10, 5 + r() * 5, 2.5 + r() * 2);
      g.fillStyle = alpha(b.moss, 0.85);
      g.fill();
    }
  g.restore();
}

/** a pit of green fire that, land by land, turns back into the well it once was */
function pitFrame(S: number, b: Biome, f: number): Spr {
  const stage = b.well ?? 0;
  return bake(S, 84, 118, 42, 96, (g) => {
    const t = f / 6;
    const water = stage >= 3;
    // the ground round it: scorched, or moss again
    ell(g, 0, -8, 36, 15);
    g.fillStyle = water ? "rgba(70,120,50,0.5)" : "rgba(10,14,8,0.55)";
    g.fill();
    if (!water) {
      g.strokeStyle = alpha(b.glow, 0.55 * (1 - stage * 0.3));
      g.lineWidth = 0.9;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + 0.3;
        g.beginPath();
        g.moveTo(Math.cos(a) * 24, -8 + Math.sin(a) * 10);
        g.lineTo(Math.cos(a + 0.12) * 34, -8 + Math.sin(a + 0.12) * 14);
        g.stroke();
      }
    }
    // the hole: lit from inside, or full of clear water
    ell(g, 0, -8, 27, 11.5);
    paint(g, water ? "#1d3a40" : "#0a1406", 1.4);
    if (water) {
      const wg = g.createRadialGradient(-6, -10, 1, 0, -8, 26);
      wg.addColorStop(0, "#e8fdff");
      wg.addColorStop(0.35, "#7fd6e0");
      wg.addColorStop(1, "#2a7a8a");
      ell(g, 0, -8, 25, 10);
      g.fillStyle = wg;
      g.fill();
      // the shine, moving a little
      g.strokeStyle = "rgba(255,255,255,0.7)";
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(-6 + Math.sin(t * TAU) * 2, -11, 9, 2.2, -0.1, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
    } else {
      const k = [0.72, 0.6, 0.42][stage] ?? 0.72;
      const gr = g.createRadialGradient(0, -7, 1, 0, -8, 26);
      gr.addColorStop(0, alpha(shade(b.glow, 0.45), k));
      gr.addColorStop(0.2, alpha(shade(b.glow, 0.25), k));
      gr.addColorStop(0.55, alpha(b.glow, k));
      gr.addColorStop(1, alpha(b.glow, 0));
      ell(g, 0, -8, 25, 10);
      g.fillStyle = gr;
      g.fill();
    }
    const stonesRing = (front: boolean) => {
      // the stones of the old well: the first few, then a broken ring, then the whole of it
      const stones = [0, 5, 10, 16][stage] ?? 0;
      const gaps = stage === 1 ? [1, 2, 4, 6, 7, 9, 11, 12, 14, 15] : stage === 2 ? [3, 8, 12] : [];
      const r = rnd(7);
      for (let i = 0; i < 16 && stones; i++) {
        if (gaps.includes(i)) continue;
        if (!water && (Math.sin((i / 16) * TAU) > 0) !== front) continue;
        const a = (i / 16) * TAU;
        const sx = Math.cos(a) * 29;
        const sy = -8 + Math.sin(a) * 12.5;
        const w = 5 + r() * 2;
        ell(g, sx, sy, w, 3.6 + r());
        paint(g, stage >= 3 ? "#9a968a" : r() < 0.5 ? "#6e6a60" : "#5e5a52", 1.1);
      }
    };
    if (water) {
      stonesRing(true);
      return;
    }
    stonesRing(false);
    // a soft halo
    g.globalCompositeOperation = "lighter";
    const hk = [0.16, 0.13, 0.08][stage] ?? 0.16; // quieter than what she looks for
    const halo = g.createRadialGradient(0, -20, 4, 0, -20, 42);
    halo.addColorStop(0, alpha(b.glow, hk));
    halo.addColorStop(1, alpha(b.glow, 0));
    g.fillStyle = halo;
    g.fillRect(-42, -96, 84, 104);
    // the flames: tall in the rot, lower land by land, only embers at the last
    const tall = [1, 0.55, 0.2][stage] ?? 1;
    const rr = rnd(11);
    for (let i = 0; i < 9; i++) {
      const x = -20 + i * 5 + (rr() - 0.5) * 3;
      const ph = t * TAU + i * 1.7;
      const hgt = (36 + Math.sin(ph) * 12 + rr() * 18 - Math.abs(x) * 0.7) * tall;
      const w = 5 + rr() * 3;
      const sway = Math.sin(ph * 1.3) * 4;
      const fg = g.createLinearGradient(0, -8, 0, -8 - hgt);
      fg.addColorStop(0, alpha(shade(b.glow, 0.45), 0.8));
      fg.addColorStop(0.4, alpha(b.glow, 0.6));
      fg.addColorStop(1, alpha(b.glow, 0));
      g.beginPath();
      g.moveTo(x - w, -8);
      g.bezierCurveTo(x - w, -8 - hgt * 0.4, x + sway - 1, -8 - hgt * 0.7, x + sway, -8 - hgt);
      g.bezierCurveTo(x + sway + 1, -8 - hgt * 0.7, x + w, -8 - hgt * 0.4, x + w, -8);
      g.closePath();
      g.fillStyle = fg;
      g.fill();
    }
    // embers
    for (let i = 0; i < 8; i++) {
      const y = -10 - ((t * 80 + i * 23) % (80 * tall + 10));
      const x = -18 + ((i * 37) % 36) + Math.sin(t * TAU + i) * 3;
      ell(g, x, y, 0.9, 0.9);
      g.fillStyle = alpha(shade(b.glow, 0.5), Math.max(0, 1 - (-y - 10) / (80 * tall + 10)));
      g.fill();
    }
    g.globalCompositeOperation = "source-over";
    stonesRing(true);
  });
}

/** snow lying on a sprite: the top few pixels of everything in it, white */
function snowed(S: number, s: Spr, deep: number): Spr {
  const cut = document.createElement("canvas");
  cut.width = s.c.width;
  cut.height = s.c.height;
  const c = cut.getContext("2d")!;
  c.drawImage(s.c, 0, 0);
  c.globalCompositeOperation = "destination-out";
  // what has something of its own just above it stays bare
  c.drawImage(s.c, 0, deep * S);
  c.drawImage(s.c, 0, deep * S * 0.6);
  c.globalCompositeOperation = "source-in";
  c.fillStyle = "#f4f8fc";
  c.fillRect(0, 0, cut.width, cut.height);
  const out = document.createElement("canvas");
  out.width = s.c.width;
  out.height = s.c.height;
  const g = out.getContext("2d")!;
  g.drawImage(s.c, 0, 0);
  g.drawImage(cut, 0, 0);
  return { ...s, c: out };
}

/** one land's ground, trees and stones; with `snow`, the same land after the first snow */
export function landSet(S: number, b: Biome & { snow?: boolean }): Land {
  const l = bareLand(S, b);
  if (!b.snow) return l;
  const w = (x: Spr, d: number) => snowed(S, x, d);
  return {
    ...l, tree: l.tree.map((t) => w(t, 2.2)), boulder: l.boulder.map((t) => w(t, 6)), menhir: w(l.menhir, 5), stone: w(l.stone, 4), log: w(l.log, 3.6),
    thorns: w(l.thorns, 1.6), arch: w(l.arch, 5),
  };
}

/** only the ground of a land: what stands on it is painted by night-art.ts */
export const landGround = (S: number, b: Biome & { snow?: boolean }): Spr => groundTile(S, b);
function bareLand(S: number, b: Biome): Land {
  return {
    ground: groundTile(S, b),
    tree: [0, 1, 2].map((v) => tree(S, b, v)),
    boulder: [0, 1].map((v) =>
      bake(S, 70, 60, 35, 52, (g) => {
        ell(g, 4, 1, 30, 7);
        g.fillStyle = "rgba(0,0,0,0.3)";
        g.fill();
        rock(g, b, v ? [[-28, 0], [-30, -20], [-18, -40], [2, -46], [22, -36], [30, -14], [26, 0]] : [[-26, 0], [-24, -26], [-8, -44], [14, -40], [28, -22], [28, 0]], v + 5);
      }),
    ),
    menhir: bake(S, 40, 92, 20, 86, (g) => {
      ell(g, 6, 1, 14, 4.5);
      g.fillStyle = "rgba(0,0,0,0.3)";
      g.fill();
      rock(g, b, [[-11, 0], [-12, -40], [-8, -76], [2, -82], [9, -70], [12, -30], [11, 0]], 9);
      // a carved spiral that glows in the rot
      g.strokeStyle = b.foliage === 0 ? alpha(b.glow, 0.7) : alpha(shade(b.rock, -0.4), 0.8);
      g.lineWidth = 1.1;
      g.beginPath();
      for (let a = 0; a < 3 * TAU; a += 0.2) g.lineTo(Math.cos(a) * a * 0.55, -44 + Math.sin(a) * a * 0.55);
      g.stroke();
    }),
    stone: bake(S, 30, 24, 15, 18, (g) => {
      ell(g, 2, 1, 12, 3.5);
      g.fillStyle = "rgba(0,0,0,0.3)";
      g.fill();
      rock(g, b, [[-11, 0], [-10, -9], [-2, -14], [8, -11], [11, 0]], 4);
    }),
    log: bake(S, 112, 34, 56, 24, (g) => {
      ell(g, 2, 2, 50, 5);
      g.fillStyle = "rgba(0,0,0,0.3)";
      g.fill();
      const tr = shade(b.trunk, 0.1);
      g.beginPath();
      g.moveTo(-46, -14);
      g.lineTo(46, -14);
      g.quadraticCurveTo(51, -7, 46, 0);
      g.lineTo(-46, 0);
      g.closePath();
      paint(g, tr, 1.2);
      g.fillStyle = shade(tr, 0.2);
      g.fillRect(-46, -13, 92, 3);
      g.strokeStyle = shade(tr, -0.35);
      g.lineWidth = 0.7;
      for (let x = -40; x < 42; x += 9) {
        g.beginPath();
        g.moveTo(x, -9);
        g.lineTo(x + 6, -8);
        g.stroke();
      }
      ell(g, -46, -7, 4.5, 7);
      paint(g, "#c8a478", 1.1);
      ell(g, -46, -7, 2.4, 4);
      g.strokeStyle = "#8a6a44";
      g.lineWidth = 0.6;
      g.stroke();
      // a broken branch stub
      line(g, [[18, -13], [22, -22], [26, -24]], 2.4, tr);
      if (b.foliage >= 1)
        for (let x = -30; x < 40; x += 14) {
          ell(g, x, -13, 5, 1.8);
          g.fillStyle = alpha(b.moss, 0.9);
          g.fill();
        }
    }),
    thorns: bake(S, 104, 34, 52, 24, (g) => {
      ell(g, 0, 2, 46, 5);
      g.fillStyle = "rgba(0,0,0,0.3)";
      g.fill();
      const r = rnd(21);
      const c = b.foliage === 0 ? "#3a3026" : "#2f4a26";
      for (let i = 0; i < 18; i++) {
        const x0 = -42 + r() * 84;
        g.beginPath();
        g.moveTo(x0, 0);
        g.bezierCurveTo(x0 + (r() - 0.5) * 20, -10 - r() * 6, x0 + (r() - 0.5) * 24, -14, x0 + (r() - 0.5) * 30, -4 - r() * 8);
        g.lineWidth = 2.6;
        g.strokeStyle = OL;
        g.stroke();
        g.lineWidth = 1.5;
        g.strokeStyle = c;
        g.stroke();
      }
      g.fillStyle = "#d8d0b8";
      for (let i = 0; i < 26; i++) {
        const x = -42 + r() * 84;
        const y = -2 - r() * 13;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 1.2, y - 2.2);
        g.lineTo(x + 0.6, y);
        g.fill();
      }
      for (let i = 0; i < 8; i++) {
        ell(g, -38 + r() * 76, -4 - r() * 10, 1.3, 1.3);
        g.fillStyle = b.foliage === 3 ? "#ff9ab4" : "#a8202a";
        g.fill();
      }
    }),
    arch: bake(S, 140, 118, 70, 104, (g) => {
      // the shadow of the lintel on the ground: that is where you duck
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(-34, -6, 68, 10);
      for (const s of [-1, 1]) {
        ell(g, s * 46 + 4, 1, 12, 4);
        g.fillStyle = "rgba(0,0,0,0.3)";
        g.fill();
        g.save();
        g.translate(s * 46, 0);
        rock(g, b, [[-10, 0], [-11, -40], [-9, -72], [9, -74], [11, -38], [10, 0]], 13 + s);
        g.restore();
      }
      g.save();
      g.translate(0, -76);
      rock(g, b, [[-62, 6], [-60, -8], [-30, -18], [0, -21], [30, -18], [60, -8], [62, 6], [30, 2], [0, 0], [-30, 2]], 17);
      g.restore();
      g.strokeStyle = shade(b.rock, -0.45);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(-6, -95);
      g.lineTo(-4, -76);
      g.moveTo(6, -95);
      g.lineTo(4, -76);
      g.stroke();
    }),
    pit: [0, 1, 2, 3, 4, 5].map((f) => pitFrame(S, b, f)),
  };
}

export function allLands(S: number): Land[] {
  return BIOMES.map((b) => landSet(S, b));
}

/* ======================================================================
 * Things to pick up, companions, small things
 * ==================================================================== */

export type Picks = Record<"soul" | "bow" | "sword" | "trap" | "rune" | "heart" | "hound" | "raven" | "doe", Spr>;

/** icons for the HUD are drawn without the soft light around them */
let glowOn = true;

function glow(g: G, r: number, c = "rgba(255,240,160,0.35)") {
  if (!glowOn) return;
  const gr = g.createRadialGradient(0, -r, 1, 0, -r, r);
  gr.addColorStop(0, c);
  gr.addColorStop(1, "rgba(255,240,160,0)");
  g.fillStyle = gr;
  g.fillRect(-r, -2 * r, 2 * r, 2 * r);
}

export function companionArt(g: G, id: "hound" | "raven" | "doe", f: number, sitting: boolean) {
  const a = Math.sin((f / 2) * TAU);
  if (id === "hound") {
    const c = "#6e6e78";
    if (!sitting) for (const s of [-1, 1]) line(g, [[s * 4, -12], [s * 4.5, -6], [s * 4, -1 + (s * a > 0 ? -2 : 0)]], 2.4, shade(c, -0.25));
    ell(g, 0, -15, 7, 8);
    paint(g, c, 1.1);
    ell(g, 0, -11, 5, 4);
    paint(g, "#9a9aa4", 0);
    g.beginPath();
    g.moveTo(-5, -20);
    g.bezierCurveTo(-6, -14, -3, -10, 0, -9);
    g.bezierCurveTo(3, -10, 6, -14, 5, -20);
    g.bezierCurveTo(3, -24, -3, -24, -5, -20);
    paint(g, c, 1);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 3, -22);
      g.lineTo(s * 6.5, -27);
      g.lineTo(s * 6, -19);
      g.closePath();
      paint(g, c, 0.9);
      ell(g, s * 2, -17, 0.9, 0.9);
      paint(g, "#f0c84a", 0);
    }
    ell(g, 0, -10, 1.5, 1);
    paint(g, "#111", 0);
  } else if (id === "raven") {
    const c = "#1c1c28";
    const up = sitting ? 0 : a;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 2, -14);
      g.quadraticCurveTo(s * 8, -20 - up * 6, s * 14, -14 - up * 8);
      g.quadraticCurveTo(s * 8, -12 - up * 3, s * 2, -10);
      paint(g, c, 0.9);
    }
    ell(g, 0, -12, 3, 5);
    paint(g, c, 1);
    ell(g, 0, -18, 2.6, 2.6);
    paint(g, c, 1);
    g.beginPath();
    g.moveTo(-0.8, -17);
    g.lineTo(0, -13.5);
    g.lineTo(0.8, -17);
    paint(g, "#3a3a44", 0.5);
    for (const s of [-1, 1]) {
      ell(g, s * 1.2, -18.6, 0.5, 0.5);
      paint(g, "#f0c84a", 0);
    }
  } else {
    const c = "#c08a5a";
    if (!sitting) for (const s of [-1, 1]) line(g, [[s * 3, -12], [s * 3.5, -6], [s * 3, -1 + (s * a > 0 ? -2.5 : 0)]], 1.8, shade(c, -0.25));
    ell(g, 0, -15, 6, 8);
    paint(g, c, 1.1);
    for (const [x, y] of [[-2, -17], [2.5, -15], [-1, -12], [1.5, -19]]) {
      ell(g, x, y, 0.8, 0.8);
      paint(g, "#f6f1e4", 0);
    }
    g.beginPath();
    g.moveTo(-3.5, -22);
    g.bezierCurveTo(-4, -17, -2, -14, 0, -13);
    g.bezierCurveTo(2, -14, 4, -17, 3.5, -22);
    g.bezierCurveTo(2, -25, -2, -25, -3.5, -22);
    paint(g, c, 1);
    ell(g, 0, -14, 1.6, 1.2);
    paint(g, "#2a1a10", 0);
    for (const s of [-1, 1]) {
      ell(g, s * 5, -23, 1.6, 3, s * 0.9);
      paint(g, c, 0.8);
      ell(g, s * 1.6, -19, 0.8, 1);
      paint(g, "#111", 0);
    }
  }
}

/** how much bigger things lying on the ground are drawn than the art (big enough to see at speed) */
export const PICK_SCALE = 1.8;

export function pickSprites(S: number, big = true): Picks {
  const box = (fn: (g: G) => void, w = 30, h = 30, k = big ? PICK_SCALE : 1) =>
    bake(S, w * k, h * k, (w / 2) * k, (h - 3) * k, (g) => {
      g.scale(k, k);
      fn(g);
    });
  const small = big ? 1.4 : 1;
  return {
    soul: box((g) => {
      // a soul-light: a small pale flame cupping a heart
      glow(g, 12, "rgba(184,255,224,0.45)");
      g.beginPath();
      g.moveTo(0, -18);
      g.bezierCurveTo(6, -11, 6, -4, 0, -2);
      g.bezierCurveTo(-6, -4, -6, -11, 0, -18);
      const gr = g.createLinearGradient(0, -18, 0, -2);
      gr.addColorStop(0, "#ffffff");
      gr.addColorStop(1, "#8ae8c8");
      g.fillStyle = gr;
      g.fill();
      g.lineWidth = 0.8;
      g.strokeStyle = "rgba(40,90,80,0.9)";
      g.stroke();
      g.save();
      g.translate(0, 1.5);
      g.scale(0.38, 0.38);
      heartShape(g, "#e8607a", "#ffd0da", "rgba(0,0,0,0)");
      g.restore();
    }, 20, 24, small),
    bow: box((g) => {
      glow(g, 14);
      g.beginPath();
      g.moveTo(-3, -24);
      g.quadraticCurveTo(-12, -13, -3, -2);
      g.lineWidth = 3.4;
      g.strokeStyle = OL;
      g.stroke();
      g.lineWidth = 2.2;
      g.strokeStyle = "#a06a30";
      g.stroke();
      g.beginPath();
      g.moveTo(-3, -24);
      g.lineTo(-3, -2);
      g.lineWidth = 0.6;
      g.strokeStyle = "#f6f1e4";
      g.stroke();
      line(g, [[-9, -13], [9, -13]], 1.2, "#e8dcc0");
      g.beginPath();
      g.moveTo(9, -15.5);
      g.lineTo(13, -13);
      g.lineTo(9, -10.5);
      paint(g, "#d8dce4", 0.8);
      line(g, [[-10, -15], [-8, -13], [-10, -11]], 1, "#d0303a", false);
    }),
    sword: box((g) => {
      glow(g, 14);
      g.save();
      g.translate(0, -13);
      g.rotate(-0.75);
      g.beginPath();
      g.moveTo(-1.6, -12);
      g.lineTo(0, -16);
      g.lineTo(1.6, -12);
      g.lineTo(1.6, 5);
      g.lineTo(-1.6, 5);
      g.closePath();
      paint(g, "#e4e8f0", 0.9);
      g.fillStyle = "#ffffff";
      g.fillRect(-0.4, -12, 0.8, 16);
      line(g, [[-5, 5.5], [5, 5.5]], 1.8, "#f0c85a");
      line(g, [[0, 6.5], [0, 11]], 2, "#5a3a22");
      g.restore();
    }),
    trap: box((g) => {
      glow(g, 13, "rgba(160,255,120,0.25)");
      ell(g, 0, -6, 11, 5);
      paint(g, "#5a3a22", 1.1);
      ell(g, 0, -6, 7.5, 3);
      paint(g, "#1a1008", 0);
      g.fillStyle = "#d8c8a0";
      for (let i = -4; i <= 4; i++) {
        g.beginPath();
        g.moveTo(i * 2 - 0.8, -8.5);
        g.lineTo(i * 2, -12 - (i % 2));
        g.lineTo(i * 2 + 0.8, -8.5);
        g.fill();
      }
    }, 30, 22),
    rune: box((g) => {
      // a standing rune-stone, its ogham strokes glowing
      glow(g, 14, "rgba(160,230,255,0.35)");
      g.beginPath();
      g.moveTo(-6, -2);
      g.lineTo(-7, -18);
      g.quadraticCurveTo(0, -27, 7, -18);
      g.lineTo(6, -2);
      g.closePath();
      paint(g, "#8a8478", 1.2);
      line(g, [[0, -22], [0, -4]], 1.2, "#a8e8ff", false);
      for (const [y, d] of [[-19, -1], [-16, 1], [-12, -1], [-8, 1]] as [number, number][]) line(g, [[0, y], [d * 4, y + 1]], 1.1, "#a8e8ff", false);
      ell(g, -3, -6, 2.4, 1.2);
      paint(g, "#5a7a3a", 0);
    }),
    heart: box((g) => {
      glow(g, 12, "rgba(255,120,140,0.3)");
      heartShape(g, "#e8304a", "#ffb0c0");
    }, 26, 24),
    hound: box((g) => {
      glow(g, 16, "rgba(200,220,255,0.3)");
      companionArt(g, "hound", 0, true);
    }, 34, 34, small),
    raven: box((g) => {
      glow(g, 16, "rgba(200,220,255,0.3)");
      companionArt(g, "raven", 0, true);
    }, 34, 34, small),
    doe: box((g) => {
      glow(g, 16, "rgba(200,220,255,0.3)");
      companionArt(g, "doe", 0, true);
    }, 34, 34, small),
  };
}

function heartShape(g: G, fill: string, shine: string, edge = OL) {
  g.beginPath();
  g.moveTo(0, -3);
  g.bezierCurveTo(-11, -10, -7, -20, 0, -15);
  g.bezierCurveTo(7, -20, 11, -10, 0, -3);
  paint(g, fill, 1.1, edge);
  ell(g, -3.5, -14, 1.6, 1.1, -0.5);
  paint(g, shine, 0);
}

export type IconId = keyof Picks | "heartEmpty";

/** the same pictures as on the ground, as image URLs for the HUD and the touch buttons */
export function iconUrls(): Record<IconId, string> {
  glowOn = false;
  try {
    const p = pickSprites(3, false);
    const out = {} as Record<IconId, string>;
    for (const k of Object.keys(p) as (keyof Picks)[]) out[k] = p[k].c.toDataURL();
    out.heartEmpty = bake(3, 26, 24, 13, 21, (g) => heartShape(g, "#2a2022", "#2a2022", "#9a8a8c")).c.toDataURL();
    return out;
  } finally {
    glowOn = true;
  }
}

export function companionRun(S: number, id: "hound" | "raven" | "doe"): Spr[] {
  return [0, 1].map((f) => bake(S, 34, 34, 17, 31, (g) => companionArt(g, id, f, false)));
}

export function letterStone(S: number, ch: string): Spr {
  const k = 1.5;
  return bake(S, 30 * k, 34 * k, 15 * k, 30 * k, (g) => {
    g.scale(k, k);
    glow(g, 15);
    ell(g, 0, -10, 10, 10);
    paint(g, "#8a8478", 1.2);
    ell(g, -2, -13, 6, 5);
    g.fillStyle = "rgba(255,255,255,0.15)";
    g.fill();
    g.fillStyle = "#fff4a0";
    g.font = "bold 13px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(ch, 0, -9.5);
  });
}

export function trapSet(S: number): Spr {
  return bake(S, 30, 20, 15, 14, (g) => {
    ell(g, 0, -4, 11, 5);
    paint(g, "#5a3a22", 1.1);
    ell(g, 0, -4, 7.5, 3);
    paint(g, "#1a1008", 0);
    g.fillStyle = "#d8c8a0";
    for (let i = -4; i <= 4; i++) {
      g.beginPath();
      g.moveTo(i * 2 - 0.8, -6.5);
      g.lineTo(i * 2, -10 - (i % 2));
      g.lineTo(i * 2 + 0.8, -6.5);
      g.fill();
    }
  });
}

/* ---------------- what the rot left: burnt-out houses, and bones ---------------- */

const CHAR = "#2a2420";
const CHAR_L = "#4a3e34";
const ASH = "#6a645c";

/** burnt-out ruins, solid: a corner of wall with its chimney, a fallen roof of beams, a cart on its side */
export function ruinSprites(S: number): Spr[] {
  return [0, 1, 2].map((v) =>
    bake(S, 96, 86, 48, 80, (g) => {
      const r = rnd(v * 31 + 7);
      ell(g, 0, 0, 44, 9);
      g.fillStyle = "rgba(20,16,14,0.45)";
      g.fill();
      for (let k = 0; k < 10; k++) {
        ell(g, (r() - 0.5) * 80, (r() - 0.6) * 10, 4 + r() * 6, 2 + r() * 2);
        paint(g, r() < 0.5 ? ASH : CHAR, 0);
      }
      if (v === 0) {
        // a corner of stone wall, and the chimney still standing
        g.beginPath();
        g.moveTo(-40, 0);
        g.lineTo(-40, -30);
        g.lineTo(-30, -38);
        g.lineTo(-18, -30);
        g.lineTo(-8, -40);
        g.lineTo(-2, -26);
        g.lineTo(6, -18);
        g.lineTo(6, 0);
        g.closePath();
        paint(g, "#5a5248", 1.3);
        g.strokeStyle = "rgba(20,16,14,0.6)";
        g.lineWidth = 0.8;
        for (let y = -6; y > -36; y -= 7)
          for (let x = -38 + ((y / 7) % 2) * 5; x < 4; x += 10) g.strokeRect(x, y - 6, 10, 7);
        g.fillStyle = "rgba(10,8,6,0.55)";
        g.fillRect(-40, -30, 46, 14);
        g.beginPath();
        g.rect(20, -74, 14, 74);
        paint(g, "#4e463e", 1.3);
        g.fillStyle = "rgba(10,8,6,0.6)";
        g.fillRect(20, -74, 14, 30);
        line(g, [[6, -8], [40, -2]], 3.4, CHAR);
        line(g, [[-14, -4], [14, -14]], 3, CHAR_L);
      } else if (v === 1) {
        // the roof came down: charred beams, crossed, and a door frame
        g.beginPath();
        g.moveTo(-34, 0);
        g.lineTo(-34, -46);
        g.lineTo(-18, -46);
        g.lineTo(-18, 0);
        g.lineWidth = 5;
        g.strokeStyle = OL;
        g.stroke();
        g.lineWidth = 3;
        g.strokeStyle = CHAR_L;
        g.stroke();
        for (const [x0, y0, x1, y1] of [[-40, -6, 38, -40], [-30, -38, 40, -4], [-10, 0, 30, -30], [0, -2, -24, -24]]) line(g, [[x0, y0], [x1, y1]], 4.2, CHAR);
        for (let k = 0; k < 5; k++) {
          const x = -20 + k * 12;
          g.fillStyle = "rgba(255,120,40,0.35)";
          g.fillRect(x, -12 - (k % 2) * 8, 2, 2);
        }
      } else {
        // a cart on its side, one wheel in the air
        g.beginPath();
        g.moveTo(-36, -4);
        g.lineTo(-30, -30);
        g.lineTo(24, -30);
        g.lineTo(30, -4);
        g.closePath();
        paint(g, CHAR_L, 1.3);
        for (let x = -26; x < 26; x += 9) line(g, [[x, -28], [x + 4, -6]], 1.2, CHAR, false);
        ell(g, 22, -44, 14, 14);
        paint(g, "rgba(0,0,0,0)", 3);
        ell(g, 22, -44, 14, 14);
        g.lineWidth = 2;
        g.strokeStyle = CHAR_L;
        g.stroke();
        for (let k = 0; k < 6; k++) {
          const an = (k / 6) * TAU;
          line(g, [[22, -44], [22 + Math.cos(an) * 13, -44 + Math.sin(an) * 13]], 1.2, CHAR_L, false);
        }
        line(g, [[-36, -6], [-56, 2]], 3, CHAR);
      }
    }),
  );
}

/** bones and ash on the ground, flat; you ride over them */
export function boneSprites(S: number): Spr[] {
  return [0, 1, 2, 3, 4].map((v) =>
    bake(S, 60, 30, 30, 22, (g) => {
      const r = rnd(v * 17 + 3);
      if (v === 4) {
        // a heap of meat, what the rot left of a deer, with flies
        ell(g, 0, 0, 22, 7);
        g.fillStyle = "rgba(60,10,12,0.5)";
        g.fill();
        for (const [x, y, rx, ry, c] of [[-8, -3, 9, 5, "#7a1a1e"], [5, -4, 10, 6, "#9a2a2a"], [-1, -7, 7, 4.5, "#b8484a"], [10, -1, 6, 3.5, "#6a1418"]] as [number, number, number, number, string][]) {
          ell(g, x, y, rx, ry, 0.2);
          paint(g, c, 1);
        }
        g.strokeStyle = "#e8d8c0";
        g.lineWidth = 0.8;
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          g.moveTo(-6 + k * 5, -8);
          g.quadraticCurveTo(-3 + k * 5, -12, 0 + k * 5, -8);
          g.stroke();
        }
        line(g, [[8, -6], [20, -12]], 2, BONE_C);
        g.fillStyle = "#101010";
        for (const [x, y] of [[-12, -14], [6, -16], [14, -11]]) g.fillRect(x, y, 1.4, 1.4);
        return;
      }
      ell(g, 0, 0, 24, 7);
      g.fillStyle = v === 3 ? "rgba(70,64,56,0.55)" : "rgba(40,34,30,0.35)";
      g.fill();
      const n = v === 3 ? 2 : 5 + v * 2;
      for (let k = 0; k < n; k++) {
        const x = (r() - 0.5) * 36;
        const y = (r() - 0.5) * 8;
        const an = r() * TAU;
        const len = 6 + r() * 7;
        line(g, [[x - Math.cos(an) * len / 2, y - Math.sin(an) * len / 2], [x + Math.cos(an) * len / 2, y + Math.sin(an) * len / 2]], 1.8, BONE_C);
        for (const e of [-1, 1]) {
          ell(g, x + (Math.cos(an) * len / 2) * e, y + (Math.sin(an) * len / 2) * e, 1.5, 1.5);
          paint(g, BONE_C, 0.5);
        }
      }
      if (v === 0 || v === 2) {
        // a skull
        ell(g, 4, -4, 5.5, 4.8);
        paint(g, BONE_C, 0.9);
        ell(g, 2.4, -4.5, 1.3, 1.4);
        paint(g, "#1a1410", 0);
        ell(g, 5.8, -4.5, 1.3, 1.4);
        paint(g, "#1a1410", 0);
        g.fillStyle = "#1a1410";
        g.fillRect(3.2, -1.6, 2, 1.2);
      }
      if (v === 2) {
        // a ribcage
        for (let k = 0; k < 4; k++) {
          g.beginPath();
          g.moveTo(-14, -6 + k * 3);
          g.quadraticCurveTo(-8, -10 + k * 3, -2, -6 + k * 3);
          g.lineWidth = 1.2;
          g.strokeStyle = BONE_C;
          g.stroke();
        }
      }
      if (v === 3) line(g, [[-18, 2], [16, -3]], 3.2, CHAR);
    }),
  );
}
const BONE_C = "#d8cfba";
