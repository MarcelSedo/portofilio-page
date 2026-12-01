/* The land at the sides of the road: things she cannot reach, but that make the land a place.
   A cliff of high rock, a canyon with a river far below, a lake, the ruin of an abbey or a castle, a row of
   standing stones. Each comes in two states: grim (the rot has it: grey stone, dead water, bare rock) and
   restored (moss and ivy, flowers at the foot, clear water, birds). `k` runs from 0 (grim) to 1 (restored). */

type G = CanvasRenderingContext2D;

export type LandmarkKind = "cliff" | "canyon" | "lake" | "abbey" | "castle" | "menhirs";
export type Piece = { x: number; y: number; what: "arcade" | "gable" | "keep" | "tower" | "wall" | "menhir" | "shrub"; seed: number; w: number; h: number };
export type Landmark = {
  kind: LandmarkKind;
  side: -1 | 1;
  /** where the reachable land ends, in world x (the middle of the stretch) */
  edge: number;
  y0: number;
  y1: number;
  seed: number;
  /** 0 grim … 1 restored */
  k: number;
  /** on the wander: seconds ridden alongside it, and when it was restored */
  near: number;
  restoredAt?: number;
  cleared: number;
  pieces: Piece[];
};

export const LANDMARK_NAMES: Record<LandmarkKind, string> = {
  cliff: "the high rock",
  canyon: "the gorge",
  lake: "the lake",
  abbey: "the abbey",
  castle: "the castle",
  menhirs: "the standing stones",
};

export function rnd(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}
const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
const mix = (a: string, b: string, k: number) => {
  const pa = a.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  const pb = b.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(",")})`;
};

/** where the edge runs at depth y: it comes in from outside at both ends, and wobbles a little */
export function edgeAt(L: Landmark, y: number) {
  const ramp = 260;
  const taper = Math.min(smooth((y - L.y0) / ramp), smooth((L.y1 - y) / ramp));
  const wob = Math.sin(y * 0.011 + L.seed) * 14 + Math.sin(y * 0.031 + L.seed * 2) * 6;
  return L.edge + L.side * ((1 - taper) * 520 + wob);
}

/** the upright things of a landmark, laid out once when it is made */
export function piecesFor(L: Landmark): Piece[] {
  const r = rnd(L.seed * 7 + 3);
  const out: Piece[] = [];
  const out0 = (d: number) => L.edge + L.side * d;
  const mid = (L.y0 + L.y1) / 2;
  if (L.kind === "abbey") {
    out.push({ x: out0(80), y: mid - 220, what: "gable", seed: 1, w: 120, h: 170 });
    for (let k = 0; k < 3; k++) out.push({ x: out0(85 + (k % 2) * 20), y: mid - 60 + k * 140, what: "arcade", seed: k + 2, w: 150, h: 130 + r() * 30 });
    out.push({ x: out0(90), y: mid + 360, what: "gable", seed: 9, w: 90, h: 120 });
  } else if (L.kind === "castle") {
    out.push({ x: out0(90), y: mid - 80, what: "keep", seed: 1, w: 110, h: 180 });
    out.push({ x: out0(50), y: mid - 300, what: "tower", seed: 2, w: 54, h: 110 });
    out.push({ x: out0(70), y: mid + 120, what: "wall", seed: 3, w: 140, h: 60 });
    out.push({ x: out0(50), y: mid + 300, what: "tower", seed: 4, w: 54, h: 96 });
  } else if (L.kind === "menhirs") {
    const n = 7 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) out.push({ x: out0(40 + r() * 90), y: L.y0 + 260 + (k / n) * (L.y1 - L.y0 - 520), what: "menhir", seed: k, w: 18 + r() * 8, h: 40 + r() * 34 });
  } else if (L.kind === "cliff") {
    for (let k = 0; k < 6; k++) out.push({ x: out0(40 + r() * 100), y: L.y0 + 260 + r() * (L.y1 - L.y0 - 520), what: "shrub", seed: k, w: 30, h: 26 });
  }
  return out;
}

/* ---------------- the ground beyond the edge ---------------- */

/** fill from the edge outwards (to the side of the screen), between two depths */
function beyond(g: G, L: Landmark, sx: (x: number) => number, sy: (y: number) => number, W: number, top: number, bot: number, inset = 0) {
  const far = L.side > 0 ? W + 40 : -40;
  g.beginPath();
  g.moveTo(far, sy(top));
  for (let y = top; y <= bot; y += 16) g.lineTo(sx(edgeAt(L, y) + L.side * inset), sy(y));
  g.lineTo(sx(edgeAt(L, bot) + L.side * inset), sy(bot));
  g.lineTo(far, sy(bot));
  g.closePath();
}

export function drawLandmarkGround(g: G, L: Landmark, sx: (x: number) => number, sy: (y: number) => number, W: number, H: number, wy0: number, wy1: number, t: number) {
  const top = Math.max(L.y0, wy0);
  const bot = Math.min(L.y1, wy1);
  if (bot <= top) return;
  const k = L.k;
  g.save();
  const r = rnd(L.seed);
  if (L.kind === "cliff") {
    // the cast shadow on the road side
    g.save();
    beyond(g, L, sx, sy, W, top, bot, -40);
    g.fillStyle = "rgba(10,14,8,0.22)";
    g.fill();
    g.restore();
    // the rock mass
    beyond(g, L, sx, sy, W, top, bot);
    g.fillStyle = mix("8a8780", "9c9a88", k);
    g.fill();
    // the face, a band along the edge, lit or shadowed by the side it faces
    g.save();
    beyond(g, L, sx, sy, W, top, bot);
    g.clip();
    g.lineCap = "round";
    for (let d = 0; d < 34; d += 6) {
      g.strokeStyle = L.side > 0 ? `rgba(255,250,230,${(0.18 - d * 0.004).toFixed(3)})` : `rgba(20,16,12,${(0.4 - d * 0.009).toFixed(3)})`;
      g.lineWidth = 6;
      g.beginPath();
      for (let y = top; y <= bot; y += 16) {
        const x = sx(edgeAt(L, y) + L.side * d);
        if (y === top) g.moveTo(x, sy(y));
        else g.lineTo(x, sy(y));
      }
      g.stroke();
    }
    // strata and cracks on the top
    g.strokeStyle = "rgba(40,36,30,0.35)";
    g.lineWidth = 1.5;
    for (let n = 0; n < 9; n++) {
      const d = 50 + n * 34 + r() * 10;
      g.beginPath();
      for (let y = top; y <= bot; y += 24) {
        const x = sx(edgeAt(L, y) + L.side * (d + Math.sin(y * 0.02 + n) * 6));
        if (y === top) g.moveTo(x, sy(y));
        else g.lineTo(x, sy(y));
      }
      g.stroke();
    }
    // moss, once restored
    if (k > 0.02) {
      for (let n = 0; n < 40; n++) {
        const y = top + ((n * 97 + L.seed * 13) % Math.max(1, bot - top));
        const x = sx(edgeAt(L, y) + L.side * (30 + ((n * 53) % 220)));
        g.fillStyle = `rgba(90,150,60,${(0.45 * k).toFixed(3)})`;
        g.beginPath();
        g.ellipse(x, sy(y), 14 + (n % 4) * 5, 6 + (n % 3) * 2, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  } else if (L.kind === "canyon") {
    // the lip, then the drop: rock going down into the dark, a river far below, the far wall lit
    beyond(g, L, sx, sy, W, top, bot);
    g.fillStyle = "#2a2622";
    g.fill();
    g.save();
    beyond(g, L, sx, sy, W, top, bot);
    g.clip();
    const bands = [
      [0, mix("6e6458", "7a6e5c", k)],
      [30, mix("4e463e", "5a5044", k)],
      [70, mix("2c2622", "3a3228", k)],
      [120, mix("181412", "203028", k)],
    ] as const;
    for (const [d, c] of bands) {
      beyond(g, L, sx, sy, W, top, bot, d);
      g.fillStyle = c;
      g.fill();
    }
    // the river at the bottom
    g.lineCap = "round";
    g.strokeStyle = k > 0.5 ? "#3a86c0" : "#16201c";
    g.lineWidth = 12;
    g.beginPath();
    for (let y = top; y <= bot; y += 16) {
      const x = sx(edgeAt(L, y) + L.side * (110 + Math.sin(y * 0.01 + L.seed) * 14));
      if (y === top) g.moveTo(x, sy(y));
      else g.lineTo(x, sy(y));
    }
    g.stroke();
    if (k > 0.5) {
      g.strokeStyle = "rgba(220,245,255,0.6)";
      g.lineWidth = 2;
      g.setLineDash([4, 14]);
      g.lineDashOffset = -t * 30;
      g.stroke();
      g.setLineDash([]);
    }
    // the far wall, catching the light
    beyond(g, L, sx, sy, W, top, bot, 140);
    g.fillStyle = mix("7a7064", "8e8268", k);
    g.fill();
    if (k > 0.02) {
      for (let n = 0; n < 24; n++) {
        const y = top + ((n * 131 + L.seed * 7) % Math.max(1, bot - top));
        const d = [12, 40, 150, 175][n % 4];
        g.fillStyle = `rgba(90,160,70,${(0.6 * k).toFixed(3)})`;
        g.beginPath();
        g.ellipse(sx(edgeAt(L, y) + L.side * d), sy(y), 10, 4, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
    // the lip: a grass edge on the near side
    g.strokeStyle = mix("4a5a32", "5a8a3a", k);
    g.lineWidth = 5;
    g.beginPath();
    for (let y = top; y <= bot; y += 16) {
      const x = sx(edgeAt(L, y) - L.side * 2);
      if (y === top) g.moveTo(x, sy(y));
      else g.lineTo(x, sy(y));
    }
    g.stroke();
  } else if (L.kind === "lake") {
    // the shore, then the water
    beyond(g, L, sx, sy, W, top, bot, -8);
    g.fillStyle = mix("8a7a5a", "c8b488", k);
    g.fill();
    beyond(g, L, sx, sy, W, top, bot, 4);
    g.fillStyle = mix("232c28", "3a86c0", k);
    g.fill();
    g.save();
    beyond(g, L, sx, sy, W, top, bot, 4);
    g.clip();
    beyond(g, L, sx, sy, W, top, bot, 60);
    g.fillStyle = mix("1a2220", "2e74aa", k);
    g.fill();
    // ripples
    g.strokeStyle = k > 0.5 ? "rgba(230,248,255,0.55)" : "rgba(120,140,110,0.35)";
    g.lineWidth = 1.5;
    for (let n = 0; n < 30; n++) {
      const y = top + ((n * 89 + L.seed * 5) % Math.max(1, bot - top));
      const x = sx(edgeAt(L, y) + L.side * (30 + ((n * 61) % 260)));
      const ph = (t * 0.6 + n * 0.37) % 1;
      g.globalAlpha = Math.sin(ph * Math.PI);
      g.beginPath();
      g.arc(x, sy(y), 6 + ph * 6, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
    }
    g.globalAlpha = 1;
    // lilies, or scum
    for (let n = 0; n < 18; n++) {
      const y = top + ((n * 151 + L.seed * 3) % Math.max(1, bot - top));
      const x = sx(edgeAt(L, y) + L.side * (24 + ((n * 37) % 120)));
      if (k > 0.5) {
        g.fillStyle = "#4a9a3a";
        g.beginPath();
        g.arc(x, sy(y), 5, 0.3, Math.PI * 2);
        g.lineTo(x, sy(y));
        g.fill();
        if (n % 3 === 0) {
          g.fillStyle = "#ffd0e8";
          g.beginPath();
          g.arc(x + 1, sy(y) - 1, 2.2, 0, Math.PI * 2);
          g.fill();
        }
      } else {
        g.fillStyle = "rgba(90,100,60,0.5)";
        g.beginPath();
        g.ellipse(x, sy(y), 10, 4, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
    // reeds along the shore
    g.strokeStyle = mix("6a6a4a", "4a7a32", k);
    g.lineWidth = 1.6;
    for (let y = Math.ceil(top / 22) * 22; y < bot; y += 22) {
      const x = sx(edgeAt(L, y) + L.side * 6);
      for (let q = -2; q <= 2; q++) {
        g.beginPath();
        g.moveTo(x + q * 2, sy(y));
        g.lineTo(x + q * 3 + Math.sin(t * 2 + y) * 1.5, sy(y) - 12 - Math.abs(q) * -2);
        g.stroke();
      }
      if (k > 0.5 && (y / 22) % 3 === 0) {
        g.fillStyle = "#6a4a2a";
        g.fillRect(x - 1.5, sy(y) - 16, 3, 7);
      }
    }
  } else {
    // ruins and stones stand on a grassy rise beyond a low wall
    beyond(g, L, sx, sy, W, top, bot);
    g.fillStyle = mix("4a4e38", "5e8a3e", k);
    g.globalAlpha = 0.65;
    g.fill();
    g.globalAlpha = 1;
    g.save();
    beyond(g, L, sx, sy, W, top, bot);
    g.clip();
    for (let n = 0; n < 50; n++) {
      const y = top + ((n * 71 + L.seed * 11) % Math.max(1, bot - top));
      const x = sx(edgeAt(L, y) + L.side * (14 + ((n * 43) % 300)));
      if (k > 0.3 && n % 2 === 0) {
        g.fillStyle = ["#ffd84a", "#ffffff", "#ff8ab0", "#b090ff"][n % 4];
        g.beginPath();
        g.arc(x, sy(y), 2, 0, Math.PI * 2);
        g.fill();
      } else {
        g.strokeStyle = k > 0.3 ? "rgba(60,110,40,0.6)" : "rgba(70,70,50,0.5)";
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x - 3, sy(y) - 3);
        g.lineTo(x, sy(y) + 1);
        g.lineTo(x + 3, sy(y) - 4);
        g.stroke();
      }
    }
    g.restore();
    // the low drystone wall along the edge
    for (let y = Math.ceil(top / 14) * 14; y < bot; y += 14) {
      const x = sx(edgeAt(L, y));
      g.fillStyle = (y / 14) % 2 ? mix("6a665c", "9a927c", k) : mix("5a564e", "8a826c", k);
      g.strokeStyle = "rgba(20,18,14,0.6)";
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect(x - 7, sy(y) - 8, 14, 11, 3);
      g.fill();
      g.stroke();
    }
  }
  g.restore();
  void H;
}

/* ---------------- the upright things: ruins, stones, shrubs ---------------- */

function stoneFill(k: number) {
  return mix("7a766e", "c2b498", k);
}
function ivy(g: G, x: number, y: number, h: number, k: number, seed: number) {
  if (k < 0.05) return;
  const r = rnd(seed + 50);
  g.save();
  g.globalAlpha = Math.min(0.85, k * 1.2);
  for (let n = 0; n < 2; n++) {
    let px = x + (r() - 0.5) * 30;
    let py = y;
    g.strokeStyle = "#3a6a2a";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(px, py);
    const len = h * (0.25 + r() * 0.35);
    for (let q = 0; q < len; q += 8) {
      px += (r() - 0.5) * 8;
      py -= 8;
      g.lineTo(px, py);
    }
    g.stroke();
    g.fillStyle = "#5aa040";
    for (let q = 0; q < len; q += 10) {
      g.beginPath();
      g.ellipse(px + (r() - 0.5) * 10, y - q, 2.4, 1.6, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  // flowers at the foot
  for (let n = 0; n < 6; n++) {
    g.fillStyle = ["#ffd84a", "#ffffff", "#ff8ab0"][n % 3];
    g.beginPath();
    g.arc(x + (r() - 0.5) * 50, y + 2 + r() * 4, 2, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}
/** a pointed (lancet) opening */
function lancet(g: G, x: number, y: number, w: number, h: number) {
  g.moveTo(x - w / 2, y);
  g.lineTo(x - w / 2, y - h + w * 0.7);
  g.quadraticCurveTo(x - w / 2, y - h, x, y - h - w * 0.15);
  g.quadraticCurveTo(x + w / 2, y - h, x + w / 2, y - h + w * 0.7);
  g.lineTo(x + w / 2, y);
  g.closePath();
}
/** a ragged top for a ruined wall */
function ragged(g: G, x0: number, x1: number, y: number, seed: number, depth: number) {
  const r = rnd(seed);
  g.lineTo(x1, y + r() * depth);
  for (let x = x1; x > x0; x -= 8) g.lineTo(x, y + r() * depth);
  g.lineTo(x0, y + r() * depth);
}

export function drawPiece(g: G, p: Piece, x: number, y: number, k: number, t: number) {
  const stone = stoneFill(k);
  g.save();
  g.lineJoin = "round";
  // a shadow at the foot
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.beginPath();
  g.ellipse(x, y + 2, p.w * 0.55, 7, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#2a2620";
  g.lineWidth = 2;
  if (p.what === "arcade") {
    // Rievaulx: a row of tall pointed arches, roofless, the top broken
    const n = 3;
    const w = p.w;
    g.fillStyle = stone;
    g.beginPath();
    g.moveTo(x - w / 2, y);
    g.lineTo(x - w / 2, y - p.h);
    ragged(g, x - w / 2, x + w / 2, y - p.h, p.seed, 18);
    g.lineTo(x + w / 2, y);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = k > 0.5 ? "#8ec0e8" : "#3a4048";
    g.beginPath();
    for (let i = 0; i < n; i++) lancet(g, x - w / 2 + (w / n) * (i + 0.5), y, (w / n) * 0.6, p.h * 0.7);
    g.fill();
    g.stroke();
    // string course
    g.strokeStyle = "rgba(40,36,30,0.4)";
    g.beginPath();
    g.moveTo(x - w / 2, y - p.h * 0.78);
    g.lineTo(x + w / 2, y - p.h * 0.78);
    g.stroke();
  } else if (p.what === "gable") {
    const w = p.w;
    g.fillStyle = stone;
    g.beginPath();
    g.moveTo(x - w / 2, y);
    g.lineTo(x - w / 2, y - p.h * 0.62);
    g.lineTo(x - w * 0.1, y - p.h);
    ragged(g, x - w * 0.1, x + w * 0.12, y - p.h, p.seed, 10);
    g.lineTo(x + w / 2, y - p.h * 0.55);
    g.lineTo(x + w / 2, y);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = k > 0.5 ? "#8ec0e8" : "#3a4048";
    g.beginPath();
    for (let i = -1; i <= 1; i++) lancet(g, x + i * w * 0.24, y - p.h * 0.12, w * 0.13, p.h * (i ? 0.42 : 0.55));
    g.fill();
    g.stroke();
  } else if (p.what === "keep") {
    // Scarborough: a tall square keep, one side torn away
    const w = p.w;
    g.fillStyle = stone;
    g.beginPath();
    g.moveTo(x - w / 2, y);
    g.lineTo(x - w / 2, y - p.h);
    for (let i = 0; i < 4; i++) {
      g.lineTo(x - w / 2 + i * 16, y - p.h);
      g.lineTo(x - w / 2 + i * 16, y - p.h - 9);
      g.lineTo(x - w / 2 + i * 16 + 9, y - p.h - 9);
      g.lineTo(x - w / 2 + i * 16 + 9, y - p.h);
    }
    ragged(g, x - w / 2 + 64, x + w / 2, y - p.h * 0.55, p.seed, 40);
    g.lineTo(x + w / 2, y);
    g.closePath();
    g.fill();
    g.stroke();
    // the shadowed side face
    g.fillStyle = "rgba(20,18,14,0.25)";
    g.fillRect(x + w * 0.2, y - p.h * 0.5, w * 0.3, p.h * 0.5);
    g.fillStyle = "#2a2620";
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(x - w * 0.3 + j * w * 0.3, y - p.h * 0.85 + i * p.h * 0.25, 4, 14);
  } else if (p.what === "tower") {
    const w = p.w;
    g.fillStyle = stone;
    g.beginPath();
    g.moveTo(x - w / 2, y);
    g.lineTo(x - w / 2, y - p.h);
    ragged(g, x - w / 2, x + w / 2, y - p.h, p.seed, 14);
    g.lineTo(x + w / 2, y);
    g.closePath();
    g.fill();
    g.stroke();
    // round: shaded at the sides
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    gr.addColorStop(0, "rgba(0,0,0,0.25)");
    gr.addColorStop(0.35, "rgba(255,255,255,0.08)");
    gr.addColorStop(1, "rgba(0,0,0,0.35)");
    g.fillStyle = gr;
    g.fillRect(x - w / 2, y - p.h, w, p.h);
    g.fillStyle = "#2a2620";
    g.fillRect(x - 2, y - p.h * 0.7, 4, 12);
  } else if (p.what === "wall") {
    const w = p.w;
    g.fillStyle = stone;
    g.beginPath();
    g.moveTo(x - w / 2, y);
    g.lineTo(x - w / 2, y - p.h);
    for (let i = 0; i < Math.floor(w / 18); i++) {
      g.lineTo(x - w / 2 + i * 18, y - p.h - 8);
      g.lineTo(x - w / 2 + i * 18 + 9, y - p.h - 8);
      g.lineTo(x - w / 2 + i * 18 + 9, y - p.h);
      g.lineTo(x - w / 2 + i * 18 + 18, y - p.h);
    }
    g.lineTo(x + w / 2, y);
    g.closePath();
    g.fill();
    g.stroke();
  } else if (p.what === "menhir") {
    g.fillStyle = stone;
    g.beginPath();
    g.moveTo(x - p.w / 2, y);
    g.quadraticCurveTo(x - p.w / 2 - 2, y - p.h * 0.8, x - 2, y - p.h);
    g.quadraticCurveTo(x + p.w / 2 + 2, y - p.h * 0.9, x + p.w / 2, y);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = k > 0.5 ? "#6ae07a" : "rgba(40,36,30,0.6)";
    g.lineWidth = 1.6;
    g.beginPath();
    for (let a = 0; a < 9; a += 0.3) g.lineTo(x + Math.cos(a) * a * 0.9, y - p.h * 0.55 + Math.sin(a) * a * 0.9);
    g.stroke();
    if (k > 0.5) {
      const gl = g.createRadialGradient(x, y - p.h * 0.55, 1, x, y - p.h * 0.55, 14);
      gl.addColorStop(0, `rgba(140,255,150,${(0.4 + 0.2 * Math.sin(t * 2 + p.seed)).toFixed(3)})`);
      gl.addColorStop(1, "rgba(140,255,150,0)");
      g.fillStyle = gl;
      g.fillRect(x - 14, y - p.h * 0.55 - 14, 28, 28);
    }
  } else if (p.what === "shrub") {
    g.fillStyle = k > 0.3 ? "#4a8a34" : "#5a5444";
    g.beginPath();
    g.ellipse(x, y - 10, 15, 11, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    if (k > 0.3) {
      g.fillStyle = "#ff9ac0";
      for (let n = 0; n < 5; n++) {
        g.beginPath();
        g.arc(x - 9 + n * 4.5, y - 13 + (n % 2) * 6, 2, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  if (p.what !== "shrub") ivy(g, x, y, p.h, k, p.seed);
  g.restore();
}

/** birds over a restored landmark */
export function drawBirds(g: G, x: number, y: number, t: number, seed: number) {
  g.strokeStyle = "rgba(30,30,30,0.7)";
  g.lineWidth = 1.4;
  for (let n = 0; n < 3; n++) {
    const a = t * 0.6 + n * 2.1 + seed;
    const bx = x + Math.cos(a) * 60;
    const by = y + Math.sin(a * 1.3) * 24;
    const f = Math.sin(t * 8 + n) * 3;
    g.beginPath();
    g.moveTo(bx - 6, by - f);
    g.quadraticCurveTo(bx - 3, by - 3, bx, by);
    g.quadraticCurveTo(bx + 3, by - 3, bx + 6, by - f);
    g.stroke();
  }
}
