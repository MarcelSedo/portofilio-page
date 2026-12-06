import type { Kind } from "@/content/games/britain";
import type { Motif } from "./poster";

export interface PixelRect {
  x: number;
  y: number;
  w: number;
  h: number;
  c: string;
}

const W = 96;
const H = 60;

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class PixelCanvas {
  private buf: string[];

  constructor(fill = "#0b1021") {
    this.buf = new Array<string>(W * H).fill(fill);
  }

  px(x: number, y: number, c: string) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix >= 0 && ix < W && iy >= 0 && iy < H) {
      this.buf[iy * W + ix] = c;
    }
  }

  rect(x: number, y: number, w: number, h: number, c: string) {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(W, Math.floor(x + w));
    const y1 = Math.min(H, Math.floor(y + h));
    for (let yy = y0; yy < y1; yy++) {
      const row = yy * W;
      for (let xx = x0; xx < x1; xx++) {
        this.buf[row + xx] = c;
      }
    }
  }

  circle(cx: number, cy: number, r: number, c: string) {
    const r2 = r * r;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) this.px(x, y, c);
      }
    }
  }

  ring(cx: number, cy: number, rOut: number, rIn: number, c: string) {
    const o2 = rOut * rOut;
    const i2 = rIn * rIn;
    for (let y = Math.floor(cy - rOut); y <= Math.ceil(cy + rOut); y++) {
      for (let x = Math.floor(cx - rOut); x <= Math.ceil(cx + rOut); x++) {
        const d2 = (x - cx) ** 2 + (y - cy) ** 2;
        if (d2 <= o2 && d2 >= i2) this.px(x, y, c);
      }
    }
  }

  tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: string) {
    const minX = Math.max(0, Math.floor(Math.min(x1, x2, x3)));
    const maxX = Math.min(W - 1, Math.ceil(Math.max(x1, x2, x3)));
    const minY = Math.max(0, Math.floor(Math.min(y1, y2, y3)));
    const maxY = Math.min(H - 1, Math.ceil(Math.max(y1, y2, y3)));
    const area = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
    if (area === 0) return;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const w1 = ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) / area;
        const w2 = ((x3 - x2) * (y - y2) - (y3 - y2) * (x - x2)) / area;
        const w3 = ((x1 - x3) * (y - y3) - (y1 - y3) * (x - x3)) / area;
        if (w1 >= 0 && w2 >= 0 && w3 >= 0) this.px(x, y, c);
      }
    }
  }

  /** 16-bit ordered Bayer dithered vertical gradient */
  ditherSky(y0: number, y1: number, stops: string[]) {
    const bayer = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ];
    const span = Math.max(1, y1 - y0);
    const segs = stops.length - 1;
    for (let y = y0; y < y1; y++) {
      const t = ((y - y0) / span) * segs;
      const idx = Math.min(segs - 1, Math.floor(t));
      const frac = (t - idx) * 16;
      const cA = stops[idx];
      const cB = stops[idx + 1];
      for (let x = 0; x < W; x++) {
        const threshold = bayer[y & 3][x & 3];
        this.px(x, y, frac > threshold ? cB : cA);
      }
    }
  }

  stars(rnd: () => number, yMax: number, count: number) {
    const colors = ["#fffbeb", "#fef08a", "#bae6fd", "#e2e8f0"];
    for (let i = 0; i < count; i++) {
      const x = Math.floor(rnd() * W);
      const y = Math.floor(rnd() * yMax);
      const c = colors[Math.floor(rnd() * colors.length)];
      this.px(x, y, c);
      if (rnd() > 0.82) {
        this.px(x + 1, y, "#94a3b8");
        this.px(x - 1, y, "#94a3b8");
      }
    }
  }

  toRects(): PixelRect[] {
    const out: PixelRect[] = [];
    for (let y = 0; y < H; y++) {
      let x = 0;
      const row = y * W;
      while (x < W) {
        const c = this.buf[row + x];
        let w = 1;
        while (x + w < W && this.buf[row + x + w] === c) w++;
        out.push({ x, y, w, h: 1, c });
        x += w;
      }
    }
    return out;
  }
}

/* --------------------------------------------------------------------------- Bespoke Scenes */

function drawVortexBlueBox(cv: PixelCanvas, rnd: () => number) {
  cv.ditherSky(0, H, ["#070b1e", "#172554", "#1e3a8a", "#0f172a"]);
  cv.ring(48, 30, 38, 35, "#3b82f6");
  cv.ring(48, 30, 29, 27, "#5ec4b6");
  cv.ring(48, 30, 21, 19, "#fde047");
  cv.stars(rnd, H, 28);

  // Police Box
  cv.rect(46, 10, 4, 3, "#fef9c3");
  cv.rect(39, 13, 18, 3, "#1d4ed8");
  cv.rect(37, 16, 22, 4, "#0f172a");
  cv.rect(39, 17, 18, 2, "#f8fafc");
  cv.rect(38, 20, 20, 31, "#1e40af");
  cv.rect(47, 20, 2, 31, "#172554");
  // Windows
  cv.rect(40, 22, 6, 6, "#e0f2fe");
  cv.rect(50, 22, 6, 6, "#e0f2fe");
  cv.rect(42, 22, 1, 6, "#1e3a8a");
  cv.rect(52, 22, 1, 6, "#1e3a8a");
  // Door sign & panels
  cv.rect(40, 30, 6, 6, "#f8fafc");
  cv.rect(50, 30, 6, 6, "#1d4ed8");
  cv.rect(40, 38, 6, 7, "#1d4ed8");
  cv.rect(50, 38, 6, 7, "#1d4ed8");
  cv.rect(35, 51, 26, 4, "#172554");
}

function drawLondonTwilight(cv: PixelCanvas, rnd: () => number, isModern = false) {
  cv.ditherSky(0, 42, isModern ? ["#090d1f", "#1e1b4b", "#312e81", "#4c1d95"] : ["#1c1917", "#451a03", "#78350f", "#b45309"]);
  cv.stars(rnd, 24, 18);
  cv.circle(74, 14, 5, "#fef3c7");

  // Distant Skyline (St Paul's Dome + Buildings)
  cv.rect(0, 31, 96, 12, "#111827");
  cv.circle(24, 30, 8, "#1f2937");
  cv.rect(23, 19, 2, 4, "#fbbf24");
  // Big Ben Tower
  cv.rect(56, 14, 9, 29, "#1f2937");
  cv.tri(55, 14, 60, 6, 65, 14, "#0f172a");
  cv.circle(60, 20, 3, "#fef08a");
  cv.px(60, 20, "#0f172a");
  cv.px(61, 19, "#0f172a");

  // Thames River + Shimmering Reflections
  cv.ditherSky(42, 60, ["#0f172a", "#1e293b", "#090d16"]);
  for (let i = 0; i < 12; i++) {
    cv.rect(57 + (i % 3), 43 + i * 1.4, 5 - (i % 3), 1, "#fbbf24");
    cv.rect(72 + (i % 2), 43 + i * 1.4, 4, 1, "#fef3c7");
  }

  // Red Double-Decker Bus / Gaslamp on Embankment
  cv.rect(0, 39, 96, 3, "#334155");
  cv.rect(10, 29, 22, 10, "#dc2626");
  cv.rect(12, 31, 18, 3, "#fef08a");
  cv.rect(12, 35, 14, 3, "#fde047");
  cv.circle(14, 39, 2, "#090d16");
  cv.circle(28, 39, 2, "#090d16");
}

function drawAviationCliffs(cv: PixelCanvas, rnd: () => number) {
  cv.ditherSky(0, 44, ["#1e3a8a", "#2563eb", "#60a5fa", "#bae6fd"]);
  // Fluffy 16-bit clouds
  cv.circle(20, 14, 6, "#f8fafc");
  cv.circle(26, 15, 5, "#f8fafc");
  cv.circle(15, 16, 4, "#e2e8f0");
  cv.circle(76, 12, 5, "#f8fafc");

  // Channel Sea
  cv.ditherSky(44, 60, ["#0369a1", "#075985", "#0c4a6e"]);
  for (let i = 0; i < 14; i++) {
    cv.rect(Math.floor(rnd() * 86), 46 + Math.floor(rnd() * 12), 6, 1, "#7dd3fc");
  }

  // White Cliffs of Dover
  cv.tri(0, 28, 36, 44, 0, 44, "#f1f5f9");
  cv.tri(0, 28, 18, 44, 0, 44, "#cbd5e1");
  cv.rect(0, 26, 20, 3, "#15803d");

  // Spitfire Silhouette with RAF Roundel
  cv.rect(44, 24, 28, 3, "#334155");
  cv.tri(52, 24, 60, 15, 64, 24, "#475569");
  cv.tri(52, 27, 60, 35, 64, 27, "#1e293b");
  cv.tri(42, 24, 46, 18, 48, 24, "#334155");
  cv.rect(72, 22, 2, 7, "#94a3b8"); // Propeller blur
  cv.circle(55, 25, 2, "#2563eb");
  cv.px(55, 25, "#dc2626");
}

function drawFantasyQuest(cv: PixelCanvas, rnd: () => number) {
  cv.ditherSky(0, 42, ["#090d16", "#1e1b4b", "#312e81", "#0f766e"]);
  cv.stars(rnd, 26, 24);
  // Aurora / Moon
  cv.circle(22, 14, 6, "#fef08a");

  // Misty Mountains
  cv.tri(8, 44, 34, 14, 58, 44, "#1e293b");
  cv.tri(34, 14, 42, 24, 28, 24, "#e2e8f0"); // Snow cap
  cv.tri(40, 44, 68, 18, 92, 44, "#0f172a");
  cv.tri(68, 18, 75, 26, 62, 26, "#cbd5e1");

  // Forest & Glowing Golden Ring / Relic
  cv.rect(0, 44, 96, 16, "#064e3b");
  for (let x = 2; x < 94; x += 7) {
    cv.tri(x, 46, x + 3, 36 + (x % 5), x + 6, 46, "#022c22");
  }
  cv.ring(48, 35, 7, 5, "#fbbf24");
  cv.ring(48, 35, 6, 5, "#fef08a");
}

function drawDystopiaEye(cv: PixelCanvas) {
  cv.ditherSky(0, 46, ["#18181b", "#3f3f46", "#7f1d1d", "#991b1b"]);
  // Giant All-Seeing Eye
  cv.circle(48, 22, 13, "#fef2f2");
  cv.circle(48, 22, 8, "#dc2626");
  cv.circle(48, 22, 4, "#09090b");
  cv.px(46, 20, "#ffffff");
  // Searchlight cones
  cv.tri(48, 26, 16, 60, 34, 60, "rgba(254, 240, 138, 0.28)");
  cv.tri(48, 26, 62, 60, 80, 60, "rgba(254, 240, 138, 0.28)");
  // Brutalist Towers
  cv.rect(0, 32, 18, 28, "#09090b");
  cv.rect(78, 30, 18, 30, "#09090b");
  cv.rect(36, 44, 24, 16, "#18181b");
}

function drawStonehengeSolstice(cv: PixelCanvas) {
  cv.ditherSky(0, 42, ["#3b0764", "#9d174d", "#ea580c", "#fde047"]);
  cv.circle(48, 36, 11, "#fef9c3");
  // Salisbury Plain
  cv.ditherSky(42, 60, ["#14532d", "#166534", "#052e16"]);
  // Trilithon Megaliths
  cv.rect(20, 26, 6, 18, "#334155");
  cv.rect(32, 26, 6, 18, "#334155");
  cv.rect(18, 22, 22, 4, "#475569");

  cv.rect(58, 24, 6, 20, "#1e293b");
  cv.rect(70, 24, 6, 20, "#1e293b");
  cv.rect(56, 20, 22, 4, "#334155");
}

function drawMaritimeGalleon(cv: PixelCanvas, rnd: () => number) {
  cv.ditherSky(0, 40, ["#0f172a", "#1e3a8a", "#38bdf8", "#e0f2fe"]);
  cv.stars(rnd, 16, 10);
  // Rolling Waves
  cv.ditherSky(40, 60, ["#0284c7", "#0369a1", "#1e3a8a"]);
  for (let y = 42; y < 58; y += 4) {
    for (let x = (y % 8); x < 92; x += 14) {
      cv.rect(x, y, 7, 1, "#bae6fd");
    }
  }
  // Ship Hull & Billowing Sails
  cv.tri(26, 36, 70, 36, 62, 45, "#78350f");
  cv.rect(32, 34, 34, 3, "#92400e");
  cv.rect(47, 10, 2, 26, "#451a03");
  cv.rect(37, 14, 1, 20, "#451a03");
  cv.rect(57, 16, 1, 18, "#451a03");
  // Sails
  cv.rect(49, 12, 11, 10, "#fefce8");
  cv.rect(49, 24, 13, 8, "#fef3c7");
  cv.rect(39, 16, 7, 8, "#fefce8");
  // Red Ensign / Union Flag
  cv.rect(47, 8, 5, 3, "#dc2626");
}

function drawRetroArcade(cv: PixelCanvas, rnd: () => number) {
  cv.rect(0, 0, W, H, "#050814");
  cv.stars(rnd, 36, 32);
  // Perspective Neon Grid Floor
  cv.rect(0, 36, W, 24, "#0f172a");
  for (let y = 38; y < 60; y += 4) {
    cv.rect(0, y, W, 1, "#ec4899");
  }
  for (let i = -4; i <= 4; i++) {
    cv.tri(48 + i * 4, 36, 48 + i * 16, 60, 49 + i * 16, 60, "#38bdf8");
  }
  // Coriolis Wireframe Polygon in Space
  cv.ring(48, 20, 12, 10, "#5ec4b6");
  cv.ring(48, 20, 7, 6, "#fde047");
  cv.rect(45, 19, 6, 2, "#f8fafc");
}

/* --------------------------------------------------------------------------- Rich Genre Archetypes */

function drawBookLibrary(cv: PixelCanvas, rnd: () => number, hueSeed: number) {
  const isNight = hueSeed % 2 === 0;
  cv.rect(0, 0, W, H, "#29150c");
  // Arched Gothic / Georgian Window
  cv.rect(30, 6, 36, 36, "#451a03");
  cv.ditherSky(8, 40, isNight ? ["#090d16", "#1e1b4b", "#312e81"] : ["#7c2d12", "#ea580c", "#fde047"]);
  if (isNight) {
    cv.stars(rnd, 32, 12);
    cv.circle(54, 16, 4, "#fef08a");
  }
  // Mullions
  cv.rect(47, 8, 2, 32, "#29150c");
  cv.rect(32, 22, 32, 2, "#29150c");

  // Bookshelves on sides
  const bookColors = ["#991b1b", "#1e40af", "#065f46", "#92400e", "#6b21a8", "#b45309"];
  for (let shelf = 10; shelf <= 34; shelf += 12) {
    cv.rect(4, shelf + 9, 22, 2, "#451a03");
    cv.rect(70, shelf + 9, 22, 2, "#451a03");
    for (let b = 0; b < 6; b++) {
      cv.rect(5 + b * 3.5, shelf + (b % 2), 3, 9 - (b % 2), bookColors[(b + hueSeed) % bookColors.length]);
      cv.rect(71 + b * 3.5, shelf + ((b + 1) % 2), 3, 9 - ((b + 1) % 2), bookColors[(b + hueSeed + 2) % bookColors.length]);
    }
  }

  // Foreground Oak Desk + Open Folio + Candle
  cv.rect(0, 42, W, 18, "#451a03");
  cv.rect(0, 42, W, 2, "#78350f");
  // Open Book
  cv.rect(28, 45, 20, 11, "#fef3c7");
  cv.rect(49, 45, 20, 11, "#fde68a");
  cv.rect(48, 45, 1, 11, "#92400e");
  for (let l = 47; l <= 53; l += 2) {
    cv.rect(31, l, 14, 1, "#78350f");
    cv.rect(52, l, 14, 1, "#78350f");
  }
  // Brass Candlestick & Flame
  cv.rect(18, 43, 4, 8, "#d9a441");
  cv.rect(16, 51, 8, 2, "#b45309");
  cv.circle(20, 39, 3, "rgba(254, 240, 138, 0.35)");
  cv.rect(19, 38, 2, 4, "#fef08a");
}

function drawArtGallery(cv: PixelCanvas, rnd: () => number, hueSeed: number) {
  // Turner-style Romantic Landscape inside an Ornate Gold Gallery Frame
  cv.rect(0, 0, W, H, "#1e1b2e");
  // Ornate Brass Frame
  cv.rect(10, 4, 76, 52, "#b45309");
  cv.rect(12, 6, 72, 48, "#fbbf24");
  cv.rect(14, 8, 68, 44, "#78350f");

  // Painting Canvas (16,10 -> 80,50)
  const skies = [
    ["#1e3a8a", "#3b82f6", "#f59e0b", "#fef08a"],
    ["#31102f", "#9d174d", "#f97316", "#fde047"],
    ["#0f172a", "#334155", "#94a3b8", "#f8fafc"],
  ];
  cv.ditherSky(10, 36, skies[hueSeed % skies.length]);
  cv.circle(56, 24, 6, "#fef9c3");
  // Water / Valley
  cv.ditherSky(36, 50, ["#0369a1", "#1e3a8a", "#0f172a"]);
  // Headland / Castle Silhouette
  cv.tri(16, 36, 34, 20, 50, 36, "#1e293b");
  cv.rect(31, 16, 6, 6, "#0f172a");
  // Sun reflection on water
  for (let y = 37; y < 49; y += 2) {
    cv.rect(52 + (Math.floor(rnd() * 4)), y, 8, 1, "#fde047");
  }
}

function drawMusicHall(cv: PixelCanvas, hueSeed: number) {
  cv.ditherSky(0, 44, ["#1e1b4b", "#311042", "#581c87", "#701a75"]);
  // Golden Pipe Organ / Acoustic Arch
  cv.rect(24, 8, 48, 36, "#451a03");
  for (let x = 28; x <= 66; x += 4) {
    const dist = Math.abs(47 - x);
    const pipeH = 28 - Math.floor(dist * 0.6);
    cv.rect(x, 38 - pipeH, 2, pipeH, x % 8 === 0 ? "#fde047" : "#d9a441");
  }
  // Stage & Spotlights
  cv.rect(0, 44, W, 16, "#7f1d1d");
  cv.rect(0, 44, W, 2, "#fbbf24");
  cv.tri(20, 0, 36, 44, 52, 44, "rgba(254, 249, 195, 0.2)");
  cv.tri(76, 0, 44, 44, 62, 44, "rgba(94, 196, 182, 0.2)");

  // Grand Piano / Electric Guitar Silhouette
  if (hueSeed % 2 === 0) {
    cv.rect(34, 34, 24, 8, "#090d16");
    cv.tri(34, 34, 48, 26, 58, 34, "#1e293b");
    cv.rect(36, 42, 2, 7, "#090d16");
    cv.rect(54, 42, 2, 7, "#090d16");
  } else {
    cv.circle(44, 38, 6, "#dc2626");
    cv.rect(48, 26, 2, 12, "#fde047");
  }
}

function drawStageCurtains(cv: PixelCanvas) {
  cv.rect(0, 0, W, 44, "#090d16");
  // Dramatic Spotlight Cone
  cv.tri(48, 2, 24, 46, 72, 46, "#1e293b");
  cv.tri(48, 2, 32, 46, 64, 46, "#334155");

  // Wooden Thrust Stage
  cv.ditherSky(44, 60, ["#78350f", "#92400e", "#451a03"]);
  // Footlights
  for (let x = 22; x <= 74; x += 13) {
    cv.rect(x, 43, 3, 2, "#fef08a");
  }

  // Crimson Velvet Curtains with Gold Tassels
  cv.rect(0, 0, 18, 46, "#991b1b");
  cv.rect(14, 0, 4, 46, "#dc2626");
  cv.rect(78, 0, 18, 46, "#991b1b");
  cv.rect(78, 0, 4, 46, "#dc2626");
  cv.rect(0, 0, W, 6, "#7f1d1d");
  cv.rect(0, 6, W, 2, "#fbbf24");

  // Actor / Crown Prop on Stage
  cv.rect(45, 28, 6, 15, "#f8fafc");
  cv.circle(48, 24, 3, "#fde68a");
  cv.rect(46, 20, 4, 2, "#fbbf24");
}

function drawCinemaSilverScreen(cv: PixelCanvas, rnd: () => number) {
  cv.rect(0, 0, W, H, "#090d16");
  // Silver Screen Frame
  cv.rect(14, 6, 68, 38, "#d9a441");
  cv.ditherSky(16, 42, ["#0f172a", "#334155", "#64748b", "#cbd5e1"]);
  cv.circle(64, 16, 4, "#f8fafc");
  // Noir Detective / Manor Silhouette on Screen
  cv.tri(20, 42, 36, 24, 52, 42, "#090d16");
  cv.rect(33, 20, 6, 6, "#090d16");
  cv.rect(35, 22, 2, 2, "#fef08a");

  // Projector Beam from Top-Left
  cv.tri(0, 0, 16, 8, 16, 42, "rgba(254, 249, 195, 0.18)");
  // Cinema Velvet Seats in Foreground
  for (let x = 8; x <= 80; x += 12) {
    cv.rect(x, 48, 9, 12, "#7f1d1d");
    cv.rect(x + 1, 47, 7, 2, "#991b1b");
  }
  cv.stars(rnd, 5, 4);
}

/* --------------------------------------------------------------------------- Main Export */
/* --------------------------------------------------------------------------- Main Export */
export function cardArt(id: string, kind: Kind, motif?: Motif): PixelRect[] {
  const seed = hashStr(`${id}:${kind}:${motif ?? ""}`);
  const rnd = makeRng(seed);
  const cv = new PixelCanvas();
  const key = id.toLowerCase();
  const m: string = motif ?? "";

  if (key.includes("doctor-who") || key.includes("tardis") || key.includes("vortex") || key.includes("hitchhiker")) {
    drawVortexBlueBox(cv, rnd);
  } else if (
    key.includes("london") ||
    key.includes("tube") ||
    key.includes("sherlock") ||
    key.includes("dickens") ||
    key.includes("oliver") ||
    key.includes("jekyll") ||
    key.includes("bbc") ||
    key.includes("nhs") ||
    key.includes("fawlty") ||
    key.includes("yes-minister") ||
    key.includes("office")
  ) {
    drawLondonTwilight(cv, rnd, key.includes("2012") || key.includes("eye") || key.includes("office"));
  } else if (
    key.includes("spitfire") ||
    key.includes("battle-of-britain") ||
    key.includes("concorde") ||
    key.includes("flight")
  ) {
    drawAviationCliffs(cv, rnd);
  } else if (
    key.includes("hobbit") ||
    key.includes("ring") ||
    key.includes("potter") ||
    key.includes("arthur") ||
    key.includes("lion-the-witch") ||
    key.includes("northern-lights") ||
    key.includes("fable") ||
    m === "sword" ||
    m === "ghost"
  ) {
    drawFantasyQuest(cv, rnd);
  } else if (
    key.includes("1984") ||
    key.includes("orwell") ||
    key.includes("watchmen") ||
    key.includes("vendetta") ||
    key.includes("black-mirror") ||
    m === "eye"
  ) {
    drawDystopiaEye(cv);
  } else if (key.includes("stonehenge") || key.includes("darwin") || key.includes("dolly")) {
    drawStonehengeSolstice(cv);
  } else if (
    key.includes("ship") ||
    key.includes("trafalgar") ||
    key.includes("armada") ||
    key.includes("titanic") ||
    key.includes("channel-tunnel") ||
    m === "ship"
  ) {
    drawMaritimeGalleon(cv, rnd);
  } else if (
    key.includes("elite") ||
    key.includes("tomb-raider") ||
    key.includes("grand-theft-auto") ||
    key.includes("goldeneye") ||
    key.includes("lemmings") ||
    key.includes("wipeout") ||
    key.includes("runescape") ||
    key.includes("arkham") ||
    key.includes("monument-valley") ||
    key.includes("no-mans-sky") ||
    key.includes("littlebigplanet") ||
    key.includes("world-wide-web")
  ) {
    drawRetroArcade(cv, rnd);
  } else {
    // Rich Genre Archetypes
    switch (kind) {
      case "book":
        drawBookLibrary(cv, rnd, seed);
        break;
      case "art":
        drawArtGallery(cv, rnd, seed);
        break;
      case "music":
        drawMusicHall(cv, seed);
        break;
      case "stage":
        drawStageCurtains(cv);
        break;
      case "film":
        drawCinemaSilverScreen(cv, rnd);
        break;
    }
  }

  return cv.toRects();
}
export type ModeCover = "daily" | "precision" | "endless";

export function modeCoverArt(mode: ModeCover): PixelRect[] {
  const rnd = makeRng(hashStr(`mode-cover:${mode}`));
  const cv = new PixelCanvas("#070b1a");

  if (mode === "daily") {
    // 1. Swirling Cobalt & Teal Time Vortex + 3D Shaded Police Box
    cv.ditherSky(0, H, ["#050816", "#0f172a", "#172554", "#1e3a8a"]);
    cv.ring(48, 30, 44, 41, "#1d4ed8");
    cv.ring(48, 30, 35, 32, "#3b82f6");
    cv.ring(48, 30, 27, 25, "#5ec4b6");
    cv.ring(48, 30, 20, 18, "#fde047");
    cv.stars(rnd, H, 34);

    // Energy streaks
    for (let i = 0; i < 14; i++) {
      const sx = Math.floor(rnd() * 86);
      const sy = Math.floor(rnd() * 56);
      cv.rect(sx, sy, 5, 1, i % 2 === 0 ? "#5ec4b6" : "#fde047");
    }

    // Beacon light + halo
    cv.circle(47, 9, 4, "rgba(254, 240, 138, 0.35)");
    cv.rect(45, 7, 4, 3, "#fef9c3");

    // Stepped Roof (lit left, shaded right)
    cv.rect(38, 10, 10, 3, "#2563eb");
    cv.rect(48, 10, 9, 3, "#1e3a8a");
    cv.rect(36, 13, 12, 2, "#3b82f6");
    cv.rect(48, 13, 11, 2, "#172554");

    // Top Sign Box ("POLICE BOX")
    cv.rect(35, 15, 25, 4, "#090d16");
    cv.rect(37, 16, 21, 2, "#f8fafc");
    for (let x = 38; x <= 56; x += 3) cv.px(x, 16, "#090d16");

    // Main Body (3D split shading)
    cv.rect(36, 19, 12, 33, "#2563eb");
    cv.rect(48, 19, 11, 33, "#1e3a8a");
    cv.rect(47, 19, 2, 33, "#0f172a"); // Center door seam
    cv.rect(36, 19, 1, 33, "#60a5fa"); // Left edge rim highlight

    // Glowing Paned Windows
    cv.rect(39, 21, 6, 7, "#e0f2fe");
    cv.rect(50, 21, 6, 7, "#bae6fd");
    cv.rect(41, 21, 1, 7, "#1e3a8a");
    cv.rect(39, 24, 6, 1, "#1e3a8a");
    cv.rect(52, 21, 1, 7, "#172554");
    cv.rect(50, 24, 6, 1, "#172554");

    // Door Panels & White Notice Plaque
    cv.rect(39, 30, 6, 6, "#f8fafc");
    cv.rect(40, 31, 4, 1, "#1e3a8a");
    cv.rect(40, 33, 4, 1, "#64748b");
    cv.rect(50, 30, 6, 6, "#172554");
    cv.rect(39, 38, 6, 6, "#1d4ed8");
    cv.rect(50, 38, 6, 6, "#172554");
    cv.rect(39, 46, 6, 4, "#1d4ed8");
    cv.rect(50, 46, 6, 4, "#172554");

    // Base Plinth
    cv.rect(33, 52, 29, 4, "#172554");
    cv.rect(33, 52, 15, 1, "#3b82f6");
  } else if (mode === "precision") {
    // 2. Split Era Sky + Ornate Brass Chronometer & Cyan Lock Crosshair
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (x < 48) {
          cv.px(x, y, y < 22 ? "#2a0a12" : y < 40 ? "#5c1422" : "#881337");
        } else {
          cv.px(x, y, y < 22 ? "#071324" : y < 40 ? "#0f2942" : "#155e75");
        }
      }
    }
    cv.stars(rnd, 26, 20);

    // Left Silhouette: Medieval Battlements & Spire
    cv.rect(0, 38, 30, 22, "#14060a");
    cv.tri(6, 38, 13, 18, 20, 38, "#14060a");
    for (let x = 2; x < 28; x += 5) cv.rect(x, 35, 3, 3, "#14060a");

    // Right Silhouette: Big Ben & London Skyline
    cv.rect(66, 40, 30, 20, "#050b14");
    cv.rect(76, 20, 10, 40, "#050b14");
    cv.tri(75, 20, 81, 10, 87, 20, "#050b14");
    cv.circle(81, 26, 3, "#fef08a");

    // Glowing Vertical Temporal Rift
    cv.rect(47, 0, 2, H, "#5ec4b6");

    // Ornate Brass Pocket Chronometer
    cv.rect(45, 7, 6, 4, "#d9a441"); // Crown winder
    cv.ring(48, 10, 4, 3, "#fde047"); // Bow ring
    cv.circle(48, 31, 18, "#78350f"); // Shadow bezel
    cv.circle(47, 30, 18, "#d9a441"); // Brass casing
    cv.ring(47, 30, 18, 16, "#ffe2a0"); // Rim highlight
    cv.circle(47, 30, 14, "#fef3c7"); // Cream dial
    cv.circle(47, 30, 13, "#fffbeb");

    // Dial Ticks & Hands
    cv.rect(47, 18, 1, 3, "#78350f");
    cv.rect(47, 39, 1, 3, "#78350f");
    cv.rect(35, 30, 3, 1, "#78350f");
    cv.rect(56, 30, 3, 1, "#78350f");
    cv.rect(47, 22, 2, 9, "#0f172a"); // Minute hand
    cv.rect(47, 30, 7, 2, "#0f172a"); // Hour hand
    cv.rect(41, 26, 7, 1, "#dc2626"); // Red seconds hand

    // Cyan Targeting Reticle Brackets
    cv.rect(24, 10, 6, 2, "#5ec4b6");
    cv.rect(24, 10, 2, 6, "#5ec4b6");
    cv.rect(65, 10, 6, 2, "#5ec4b6");
    cv.rect(69, 10, 2, 6, "#5ec4b6");
    cv.rect(24, 49, 6, 2, "#5ec4b6");
    cv.rect(24, 45, 2, 6, "#5ec4b6");
    cv.rect(65, 49, 6, 2, "#5ec4b6");
    cv.rect(69, 45, 2, 6, "#5ec4b6");
  } else {
    // 3. Endless Drift: 900-Year Time Odyssey (Stonehenge -> Victorian Time Sleigh -> Modern Skyline)
    cv.ditherSky(0, 44, ["#070b1a", "#1e1b4b", "#4c1d95", "#9d174d", "#ea580c"]);
    cv.stars(rnd, 24, 24);
    cv.circle(78, 13, 5, "#fef9c3");
    cv.circle(76, 12, 4, "#070b1a"); // Crescent moon

    // Distant Mountain Ridge
    cv.tri(0, 44, 24, 24, 48, 44, "#1e1b4b");
    cv.tri(38, 44, 68, 22, 96, 44, "#172554");

    // Left Horizon: Stonehenge Silhouette
    cv.rect(8, 31, 3, 8, "#090d16");
    cv.rect(14, 31, 3, 8, "#090d16");
    cv.rect(7, 29, 11, 2, "#090d16");

    // Right Horizon: Clocktower & Spires
    cv.rect(80, 24, 5, 16, "#090d16");
    cv.tri(79, 24, 82, 17, 86, 24, "#090d16");
    cv.px(82, 27, "#fde047");

    // Foreground Valley & Glowing Golden-Teal Time Stream
    cv.ditherSky(42, 60, ["#090d16", "#0f172a", "#020617"]);
    for (let x = 0; x < W; x++) {
      const waveY = 47 + Math.round(Math.sin(x * 0.09) * 3);
      cv.rect(x, waveY, 1, 3, "#d9a441");
      cv.px(x, waveY + 1, "#fef08a");
      if (x % 3 === 0) cv.px(x, waveY - 2, "#5ec4b6");
    }

    // Wellsian Victorian Time Sleigh Gliding Rightwards
    // Propulsion Glow Trail
    cv.rect(16, 33, 18, 2, "#5ec4b6");
    cv.rect(22, 36, 12, 1, "#fde047");

    // Sleigh Brass Runners & Crimson Velvet Body
    cv.rect(34, 38, 28, 2, "#d9a441");
    cv.rect(32, 36, 3, 2, "#ffe2a0");
    cv.rect(61, 36, 3, 2, "#ffe2a0");
    cv.rect(37, 27, 5, 11, "#9f1239"); // High velvet seatback
    cv.rect(37, 34, 14, 4, "#be123c"); // Seat cushion
    cv.rect(47, 29, 2, 9, "#d9a441"); // Brass lever

    // Spinning Rear Crystal Dish
    cv.rect(55, 22, 3, 15, "#ffe2a0");
    cv.rect(54, 25, 5, 9, "#5ec4b6");
    cv.rect(56, 27, 2, 5, "#ecfeff");
  }

  return cv.toRects();
}