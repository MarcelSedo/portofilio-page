/**
 * The rare places on the road: a lone fairy thorn hung with rags, a dolmen, an ogham stone, the old round tower.
 * Drawn in the same plain way as the rest of the land; what makes them magic is light, and it is drawn live
 * by the game (the ribbons stirring, the ogham lighting notch by notch, the fairy ring's glow).
 */
import type { Biome } from "./config";
import { kellsSprite } from "./art-kells";
import { OL, TAU, alpha, bake, ell, line, paint, rnd, rock, shade, type Spr } from "./sprites";

type G = CanvasRenderingContext2D;
export type Marks = { thorn: Spr; dolmen: Spr; ogham: Spr; tower: Spr; oak: Spr };

/** where the rags hang from the fairy thorn (from its foot) */
export const THORN_RAGS: [number, number, string][] = [
  [-19, -50, "#c8303a"], [-8, -55, "#f4efe2"], [5, -57, "#3a8a4a"], [17, -52, "#4a6ac8"], [-1, -49, "#e8b830"],
];
/** the notches of the ogham stone, up its left edge: [y from the foot, length] */
export const OGHAM_NOTCHES: [number, number][] = [
  [-20, 5], [-24, 5], [-28, 5], [-37, 7], [-45, 4], [-49, 4], [-53, 4], [-57, 4], [-64, 6], [-68, 6],
];

export function markSet(S: number, b: Biome): Marks {
  return { thorn: fairyThorn(S, b), dolmen: dolmen(S, b), ogham: oghamStone(S, b), tower: kellsSprite(S, "tower", b), oak: kellsSprite(S, "oak", b) };
}

/** the lone hawthorn the fairies own: low, crooked, alone in its field */
function fairyThorn(S: number, b: Biome): Spr {
  return bake(S, 80, 100, 40, 92, (g) => {
    const r = rnd(b.from + 61);
    ell(g, 3, 1, 20, 5.5);
    g.fillStyle = "rgba(0,0,0,0.28)";
    g.fill();
    const tr = shade(b.trunk, -0.05);
    // the trunk: a twist, leaning, as if it had stood a long wind
    g.beginPath();
    g.moveTo(-10, 1);
    g.quadraticCurveTo(-4, -8, -8, -22);
    g.bezierCurveTo(-11, -32, -4, -40, -1, -46);
    g.lineTo(6, -46);
    g.bezierCurveTo(2, -38, -3, -30, 1, -20);
    g.quadraticCurveTo(4, -8, 11, 1);
    g.quadraticCurveTo(0, -2, -10, 1);
    paint(g, tr, 1.2);
    g.strokeStyle = shade(tr, -0.35);
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(-3, -4);
    g.quadraticCurveTo(-6, -22, -2, -40);
    g.stroke();
    // crooked boughs
    line(g, [[0, -44], [-12, -50], [-21, -48]], 2.4, tr);
    line(g, [[3, -45], [13, -54], [22, -51]], 2.4, tr);
    line(g, [[1, -46], [-2, -58]], 2, tr);
    if (b.foliage === 0) {
      // bare: thin twigs only
      for (const [x, y, a] of [[-21, -48, -2.4], [22, -51, -0.7], [-2, -58, -1.6], [-12, -50, -1.9], [13, -54, -1.1]] as const)
        line(g, [[x, y], [x + Math.cos(a) * 7, y + Math.sin(a) * 7]], 1.1, tr);
      return;
    }
    // a low, flat crown, small leaves, and blossom or haws
    const blobs: [number, number, number][] = [[-18, -54, 9], [-7, -60, 11], [6, -61, 11], [17, -56, 9], [0, -52, 9], [-12, -49, 7], [13, -50, 7]];
    for (const [x, y, rr] of blobs) {
      ell(g, x, y, rr + 1.1, rr * 0.8 + 1.1);
      g.fillStyle = OL;
      g.fill();
    }
    const leaf = b.leaves[0];
    for (const [x, y, rr] of blobs) {
      ell(g, x, y, rr, rr * 0.8);
      g.fillStyle = shade(leaf, -0.15);
      g.fill();
    }
    for (const [x, y, rr] of blobs) {
      ell(g, x - 1.5, y - 2, rr * 0.7, rr * 0.5);
      g.fillStyle = leaf;
      g.fill();
    }
    const dots = b.foliage >= 2 ? 30 : 8;
    for (let i = 0; i < dots; i++) {
      const [x, y, rr] = blobs[Math.floor(r() * blobs.length)];
      ell(g, x + (r() - 0.5) * rr * 1.5, y + (r() - 0.5) * rr, 1.1, 1);
      g.fillStyle = b.foliage >= 2 ? (i % 5 ? "#ffffff" : "#ffd0e0") : "#a8202a";
      g.fill();
    }
  });
}

/** a portal tomb: two stones standing, a great slab laid on them, and the dark under it */
function dolmen(S: number, b: Biome): Spr {
  return bake(S, 100, 76, 50, 66, (g) => {
    ell(g, 2, 1, 42, 7);
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.fill();
    // the dark under the slab
    const dk = g.createLinearGradient(0, -36, 0, 0);
    dk.addColorStop(0, "#050605");
    dk.addColorStop(1, "#1a1c16");
    g.fillStyle = dk;
    g.beginPath();
    g.moveTo(-18, 0);
    g.lineTo(-17, -34);
    g.lineTo(17, -34);
    g.lineTo(18, 0);
    g.closePath();
    g.fill();
    rock(g, b, [[-31, 0], [-32, -26], [-26, -36], [-16, -35], [-14, 0]], 31);
    rock(g, b, [[14, 0], [15, -35], [25, -37], [32, -27], [31, 0]], 32);
    g.save();
    g.translate(0, -38);
    rock(g, b, [[-42, 5], [-40, -5], [-16, -11], [18, -10], [42, -3], [40, 6], [0, 8]], 33);
    g.restore();
  });
}

/** a standing stone with ogham cut up its edge (the game lights the notches as she passes) */
function oghamStone(S: number, b: Biome): Spr {
  return bake(S, 40, 96, 20, 88, (g) => {
    ell(g, 5, 1, 13, 4.5);
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.fill();
    rock(g, b, [[-9, 0], [-10, -38], [-8, -72], [0, -80], [8, -70], [10, -34], [9, 0]], 41);
    // the stem line, and the notches cut across it
    g.strokeStyle = shade(b.rock, -0.45);
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(-7.5, -14);
    g.lineTo(-7, -72);
    g.stroke();
    g.lineWidth = 1.2;
    for (const [y, len] of OGHAM_NOTCHES) {
      g.beginPath();
      g.moveTo(-7.5, y);
      g.lineTo(-7.5 + len, y - 0.8);
      g.stroke();
    }
  });
}

/** the fairy ring: a ring of small pale toadstools in darker grass, glowing a little (drawn live) */
export function drawFairyRing(g: G, x: number, y: number, t: number, b: Biome, lit: number) {
  g.save();
  g.translate(x, y);
  // the darker ring the mushrooms keep in the grass
  g.strokeStyle = b.foliage === 0 ? "rgba(20,22,16,0.35)" : "rgba(30,60,20,0.35)";
  g.lineWidth = 7;
  g.beginPath();
  g.ellipse(0, 0, 32, 13, 0, 0, TAU);
  g.stroke();
  // the light inside it
  const pulse = 0.55 + 0.25 * Math.sin(t * 2) + lit * 0.4;
  const gl = g.createRadialGradient(0, -2, 2, 0, -2, 38);
  gl.addColorStop(0, `rgba(210,255,220,${(0.5 * pulse).toFixed(3)})`);
  gl.addColorStop(1, "rgba(210,255,220,0)");
  g.globalCompositeOperation = "lighter";
  g.fillStyle = gl;
  g.beginPath();
  g.ellipse(0, -2, 38, 18, 0, 0, TAU);
  g.fill();
  // motes rising
  for (let i = 0; i < 7; i++) {
    const ph = (t * 0.35 + i / 7) % 1;
    const a = i * 2.4;
    const mx = Math.cos(a) * 24 * (1 - ph * 0.4);
    const my = Math.sin(a) * 9 - ph * 34;
    g.fillStyle = `rgba(230,255,230,${((1 - ph) * 0.8 * pulse).toFixed(3)})`;
    g.beginPath();
    g.arc(mx, my, 1.2, 0, TAU);
    g.fill();
  }
  g.globalCompositeOperation = "source-over";
  // twelve toadstools, the far ones first
  const caps = b.foliage === 0 ? "#b0a890" : "#efe4c8";
  const pts = Array.from({ length: 12 }, (_, i) => (i / 12) * TAU + 0.2).sort((p, q) => Math.sin(p) - Math.sin(q));
  for (const a of pts) {
    const mx = Math.cos(a) * 32;
    const my = Math.sin(a) * 13;
    const s = 0.8 + ((a * 7) % 1) * 0.5;
    g.fillStyle = "#e8e0cc";
    g.strokeStyle = OL;
    g.lineWidth = 0.8;
    g.beginPath();
    g.rect(mx - 1 * s, my - 4 * s, 2 * s, 4 * s);
    g.fill();
    g.stroke();
    g.beginPath();
    g.ellipse(mx, my - 4 * s, 3.6 * s, 2.2 * s, 0, Math.PI, TAU);
    g.closePath();
    g.fillStyle = caps;
    g.fill();
    g.stroke();
  }
  g.restore();
}

/** the rags on the fairy thorn, stirring in the air */
export function drawRags(g: G, x: number, y: number, t: number, k = 1) {
  g.save();
  g.lineCap = "round";
  THORN_RAGS.forEach(([dx, dy, col], i) => {
    const sw = Math.sin(t * 2.2 + i * 1.3) * 2.6 * k;
    const len = 9 + (i % 3) * 3;
    g.strokeStyle = OL;
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(x + dx, y + dy);
    g.quadraticCurveTo(x + dx + sw, y + dy + len * 0.5, x + dx + sw * 1.6, y + dy + len);
    g.stroke();
    g.strokeStyle = col;
    g.lineWidth = 2;
    g.stroke();
  });
  g.restore();
}

/** the notches of the ogham stone lit, one after another, up to n of them */
export function drawOghamLight(g: G, x: number, y: number, n: number, t: number) {
  g.save();
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < Math.min(n, OGHAM_NOTCHES.length); i++) {
    const [ny, len] = OGHAM_NOTCHES[i];
    const a = 0.7 + 0.3 * Math.sin(t * 5 + i);
    const gr = g.createRadialGradient(x - 7.5 + len / 2, y + ny, 0, x - 7.5 + len / 2, y + ny, 9);
    gr.addColorStop(0, alpha("#9affe0", 0.6 * a));
    gr.addColorStop(1, alpha("#9affe0", 0));
    g.fillStyle = gr;
    g.fillRect(x - 18, y + ny - 9, 26, 18);
    g.strokeStyle = alpha("#e8fff6", a);
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x - 7.5, y + ny);
    g.lineTo(x - 7.5 + len, y + ny - 0.8);
    g.stroke();
  }
  g.restore();
}
