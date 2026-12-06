import type { Kind } from "@/content/games/britain";
import type { Motif } from "./poster";

export const W = 120;
export const H = 75;
export interface PixelRect {
  x: number;
  y: number;
  w: number;
  h: number;
  c: string;
}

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
  readonly w: number;
  readonly h: number;
  private buf: string[];

  constructor(w: number, h: number, fill = "#0e1714") {
    this.w = w;
    this.h = h;
    this.buf = new Array<string>(w * h).fill(fill);
  }

  px(x: number, y: number, c: string) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix >= 0 && ix < this.w && iy >= 0 && iy < this.h) {
      this.buf[iy * this.w + ix] = c;
    }
  }

  rect(x: number, y: number, w: number, h: number, c: string) {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.w, Math.floor(x + w));
    const y1 = Math.min(this.h, Math.floor(y + h));
    for (let yy = y0; yy < y1; yy++) {
      const row = yy * this.w;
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
    const maxX = Math.min(this.w - 1, Math.ceil(Math.max(x1, x2, x3)));
    const minY = Math.max(0, Math.floor(Math.min(y1, y2, y3)));
    const maxY = Math.min(this.h - 1, Math.ceil(Math.max(y1, y2, y3)));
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

  /** Ordered 16-bit Bayer dithered vertical gradient */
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
      for (let x = 0; x < this.w; x++) {
        const threshold = bayer[y & 3][x & 3];
        this.px(x, y, frac > threshold ? cB : cA);
      }
    }
  }

  stars(rnd: () => number, yMax: number, count: number) {
    const colors = ["#fef9c3", "#fde68a", "#e2e8f0", "#cbd5e1"];
    for (let i = 0; i < count; i++) {
      const x = Math.floor(rnd() * this.w);
      const y = Math.floor(rnd() * yMax);
      this.px(x, y, colors[Math.floor(rnd() * colors.length)]);
    }
  }

  toRects(): PixelRect[] {
    const out: PixelRect[] = [];
    for (let y = 0; y < this.h; y++) {
      let x = 0;
      const row = y * this.w;
      while (x < this.w) {
        const c = this.buf[row + x];
        let w = 1;
        while (x + w < this.w && this.buf[row + x + w] === c) w++;
        out.push({ x, y, w, h: 1, c });
        x += w;
      }
    }
    return out;
  }
}

/* ===========================================================================
   1. START SCREEN RAILWAY & MUSEUM POSTERS (160 × 100 · GWR / British Museum)
   =========================================================================== */

export type ModeCover = "daily" | "precision" | "endless";

export function modeCoverArt(mode: ModeCover): PixelRect[] {
  const W = 160;
  const H = 100;
  const rnd = makeRng(hashStr(`british-museum-poster:${mode}`));
  const cv = new PixelCanvas(W, H, "#0e1714");

  if (mode === "daily") {
    // POSTER 1: "THE DAILY EXPRESS" — Crimson Steam Locomotive crossing a Viaduct past Big Ben & Police Box
    cv.ditherSky(0, 68, ["#14242b", "#1e3a4c", "#475569", "#b45309", "#f59e0b", "#fef3c7"]);
    cv.stars(rnd, 28, 22);

    // Distant Westminster & St Paul's Silhouette in golden mist
    cv.rect(0, 52, W, 16, "#1e293b");
    cv.circle(34, 50, 12, "#293548"); // St Paul's Dome
    cv.rect(33, 35, 2, 5, "#475569");
    // Elizabeth Tower (Big Ben)
    cv.rect(118, 22, 13, 46, "#172033");
    cv.tri(116, 22, 124, 9, 133, 22, "#0f172a");
    cv.circle(124, 31, 4.5, "#fef3c7");
    cv.px(124, 31, "#0f172a");
    cv.px(125, 29, "#0f172a");

    // Stone Railway Viaduct Arches
    cv.rect(0, 64, W, 36, "#2c221e");
    cv.rect(0, 62, W, 3, "#57443a");
    for (let ax = 12; ax < 148; ax += 32) {
      cv.rect(ax, 70, 20, 30, "#0e1714");
      cv.circle(ax + 10, 72, 10, "#0e1714");
    }

    // Plume of Steam & Temporal Embers
    const steamClouds = [
      [26, 46, 7], [35, 42, 9], [46, 37, 11], [59, 32, 12], [74, 29, 10], [88, 27, 8],
    ];
    for (const [sx, sy, sr] of steamClouds) {
      cv.circle(sx, sy, sr, "#cbd5e1");
      cv.circle(sx - 1, sy - 1, sr - 2, "#f8fafc");
    }

    // Crimson & Brass Steam Locomotive on Viaduct
    cv.rect(14, 54, 46, 8, "#7f1d1d"); // Boiler
    cv.rect(14, 54, 46, 2, "#b91c1c"); // Top highlight
    cv.rect(24, 53, 2, 10, "#d9a441"); // Brass boiler bands
    cv.rect(38, 53, 2, 10, "#d9a441");
    cv.rect(18, 48, 4, 6, "#1e293b"); // Funnel
    cv.rect(17, 47, 6, 1, "#d9a441"); // Brass rim
    cv.rect(48, 47, 13, 15, "#7f1d1d"); // Cab
    cv.rect(46, 46, 16, 2, "#1e293b"); // Cab roof
    cv.rect(51, 49, 6, 5, "#fef3c7"); // Warm cab glow
    // Driving Wheels
    for (const wx of [22, 31, 40, 52]) {
      cv.circle(wx, 61, 3, "#1e293b");
      cv.px(wx, 61, "#d9a441");
    }
    // Passenger Carriages
    cv.rect(63, 49, 34, 13, "#4a2518"); // GWR Chocolate
    cv.rect(63, 52, 34, 5, "#f4ebd9"); // GWR Cream
    for (let win = 66; win <= 91; win += 6) cv.rect(win, 53, 4, 3, "#fde68a");

    // Subtle Blue Police Box on Platform Right
    cv.rect(136, 44, 14, 18, "#1e3a8a");
    cv.rect(135, 42, 16, 2, "#172554");
    cv.rect(142, 39, 2, 3, "#fef9c3");
    cv.rect(138, 46, 4, 4, "#e0f2fe");
    cv.rect(144, 46, 4, 4, "#e0f2fe");
  } else if (mode === "precision") {
    // POSTER 2: "PARADOX SIGNAL" — Victorian Signal Box & Suspended Brass Station Clock over Twin Tracks
    cv.ditherSky(0, 66, ["#131c1a", "#1e322c", "#2d4a41", "#52796f", "#cad2c5"]);
    // Glass & Iron Station Canopy Arch
    cv.ring(80, 74, 84, 80, "#1c1917");
    cv.ring(80, 74, 72, 70, "#292524");
    for (let rx = 10; rx <= 150; rx += 20) {
      cv.rect(rx, 0, 1, 34, "#292524");
    }

    // Distant Medieval Abbey (Left) & Georgian Observatory (Right)
    cv.tri(14, 66, 28, 34, 42, 66, "#1f2937");
    cv.rect(24, 26, 8, 16, "#1f2937");
    cv.circle(132, 48, 12, "#1f2937");
    cv.rect(120, 48, 24, 18, "#1f2937");

    // Perspective Railway Tracks & Ballast
    cv.rect(0, 66, W, 34, "#1c1917");
    cv.tri(74, 66, 24, 100, 56, 100, "#44403c");
    cv.tri(86, 66, 104, 100, 136, 100, "#44403c");
    for (let y = 68; y < 100; y += 4) {
      const spread = (y - 64) * 1.4;
      cv.rect(80 - spread, y, spread * 2, 1, "#292524");
    }

    // Giant Suspended Victorian Brass Station Clock
    cv.rect(79, 0, 2, 22, "#44403c"); // Hanging iron rod
    cv.circle(80, 44, 24, "#4a3219"); // Outer bronze shadow
    cv.circle(80, 44, 22, "#c89d54"); // Brass bezel
    cv.ring(80, 44, 22, 20, "#f3d999"); // Rim highlight
    cv.circle(80, 44, 18, "#f7f1e1"); // Enamel dial
    // Roman-style hour ticks
    for (let a = 0; a < 12; a++) {
      const rad = (a * Math.PI) / 6;
      const tx = Math.round(80 + Math.sin(rad) * 14);
      const ty = Math.round(44 - Math.cos(rad) * 14);
      cv.rect(tx, ty, 2, 2, "#1c1917");
    }
    // Clock Hands
    cv.rect(79, 31, 2, 14, "#1c1917");
    cv.rect(80, 43, 10, 2, "#1c1917");
    cv.rect(71, 48, 11, 1, "#991b1b"); // Crimson second hand
    cv.circle(80, 44, 2, "#c89d54");
  } else {
    // POSTER 3: "THE GRAND ARCHIVE" — Victorian Time Museum Gallery with Illuminated Vitrines
    cv.rect(0, 0, W, H, "#121d19");
    // Arched Clerestory Windows & Warm Amber Museum Light
    for (const wx of [34, 80, 126]) {
      cv.rect(wx - 14, 12, 28, 36, "#2c221e");
      cv.circle(wx, 14, 14, "#2c221e");
      cv.ditherSky(4, 46, ["#78350f", "#b45309", "#f59e0b", "#fef3c7"]);
      // Window iron lattice
      cv.rect(wx - 1, 2, 2, 46, "#1c1917");
      cv.rect(wx - 14, 24, 28, 2, "#1c1917");
    }
    // Museum Hunter-Green Walls & Dark Mahogany Pillars
    cv.rect(0, 0, 18, 72, "#13231e");
    cv.rect(50, 0, 14, 72, "#13231e");
    cv.rect(96, 0, 14, 72, "#13231e");
    cv.rect(142, 0, 18, 72, "#13231e");
    // Brass Cornice Molding
    cv.rect(0, 48, W, 3, "#c89d54");
    cv.rect(0, 51, W, 2, "#5c4018");

    // Checkered Marble Gallery Floor
    cv.rect(0, 70, W, 30, "#1c1917");
    for (let y = 72; y < 100; y += 5) {
      for (let x = (y % 10 === 0 ? 0 : 10); x < W; x += 20) {
        cv.rect(x, y, 10, 4, "#292524");
      }
    }

    // Three Illuminated Glass & Mahogany Museum Vitrines
    const cases = [
      { x: 18, relic: "crown" },
      { x: 64, relic: "astrolabe" },
      { x: 110, relic: "folio" },
    ] as const;

    for (const c of cases) {
      // Mahogany Pedestal Base
      cv.rect(c.x, 66, 32, 18, "#3b2316");
      cv.rect(c.x + 2, 68, 28, 14, "#26150c");
      cv.rect(c.x - 1, 65, 34, 2, "#c89d54");
      // Glass Case Frame
      cv.rect(c.x + 2, 42, 28, 23, "#1b362e");
      cv.rect(c.x + 3, 43, 26, 21, "#26493f");
      cv.rect(c.x + 2, 42, 28, 1, "#e5c585");
      cv.rect(c.x + 2, 42, 1, 23, "#c89d54");
      cv.rect(c.x + 29, 42, 1, 23, "#c89d54");

      // Artefact Inside Vitrine
      if (c.relic === "crown") {
        cv.rect(c.x + 10, 54, 12, 5, "#d9a441");
        cv.tri(c.x + 10, 54, c.x + 12, 49, c.x + 14, 54, "#f3d999");
        cv.tri(c.x + 14, 54, c.x + 16, 48, c.x + 18, 54, "#f3d999");
        cv.tri(c.x + 18, 54, c.x + 20, 49, c.x + 22, 54, "#f3d999");
        cv.px(c.x + 16, 56, "#b91c1c");
      } else if (c.relic === "astrolabe") {
        cv.ring(c.x + 16, 53, 7, 5, "#e5c585");
        cv.ring(c.x + 16, 53, 4, 3, "#c89d54");
        cv.rect(c.x + 15, 45, 2, 16, "#f3d999");
      } else {
        cv.rect(c.x + 8, 52, 8, 7, "#f4ebd9");
        cv.rect(c.x + 16, 52, 8, 7, "#e6d7b9");
        cv.rect(c.x + 10, 54, 4, 1, "#7c2424");
        cv.rect(c.x + 18, 54, 4, 1, "#1e3a8a");
      }
    }
  }

  return cv.toRects();
}

/* ===========================================================================
   2. CHIEF ARCHIVIST WREN PORTRAIT (48 × 56 · Expressive 16-Bit Curator)
   =========================================================================== */

export function wrenPortraitArt(mood: "calm" | "happy" | "worried"): PixelRect[] {
  const cv = new PixelCanvas(48, 56, "#162621");

  // Warm Mahogany Library Backdrop & Books
  cv.rect(2, 2, 44, 52, "#241610");
  cv.rect(4, 4, 40, 48, "#182823");
  const spines = ["#7c2424", "#1e3a5f", "#4a3219", "#2d5a4c"];
  for (let i = 0; i < 9; i++) {
    cv.rect(5 + i * 4, 6 + (i % 2), 3, 14 - (i % 2), spines[i % spines.length]);
  }
  cv.rect(4, 20, 40, 2, "#4a2c18");

  // Chestnut Hair (Back & Crown)
  cv.circle(24, 21, 11, "#5c3018");
  cv.rect(13, 19, 22, 13, "#5c3018");
  cv.rect(16, 11, 16, 4, "#7a4426"); // Hair highlight

  // Tweed Waistcoat & Jacket Shoulders
  cv.rect(8, 38, 32, 18, "#2c3e35"); // British tweed green
  cv.rect(15, 38, 18, 18, "#5c4028"); // Warm brown waistcoat
  cv.rect(20, 38, 8, 14, "#f4ebd9"); // Crisp cream shirtfront
  // Emerald Cravat & Brass Pin
  cv.rect(22, 39, 4, 9, "#1d5c4b");
  cv.rect(23, 42, 2, 2, "#e5c585");
  // Brass Watch Chain across waistcoat
  cv.rect(16, 48, 7, 1, "#d9a441");
  cv.rect(25, 48, 7, 1, "#d9a441");

  // Neck & Face
  cv.rect(21, 32, 6, 6, "#dca47e");
  cv.rect(16, 17, 16, 15, "#f2c9a0");
  cv.rect(17, 30, 14, 3, "#e5b388"); // Chin shading
  // Rosy cheeks
  cv.rect(17, 25, 2, 2, "#e08e79");
  cv.rect(29, 25, 2, 2, "#e08e79");

  // Hair Fringe
  cv.rect(15, 14, 18, 4, "#7a4426");
  cv.rect(14, 17, 3, 7, "#5c3018");
  cv.rect(31, 17, 3, 7, "#5c3018");

  // Brass Spectacles & Eyes
  cv.rect(17, 21, 6, 4, "#d9a441");
  cv.rect(25, 21, 6, 4, "#d9a441");
  cv.rect(23, 22, 2, 1, "#d9a441"); // Bridge
  cv.rect(18, 22, 4, 2, "#eef6f8");
  cv.rect(26, 22, 4, 2, "#eef6f8");

  if (mood === "happy") {
    cv.rect(19, 22, 2, 1, "#1c1917");
    cv.rect(27, 22, 2, 1, "#1c1917");
    cv.rect(21, 28, 6, 1, "#9b4a42");
    cv.px(20, 27, "#9b4a42");
    cv.px(27, 27, "#9b4a42");
  } else if (mood === "worried") {
    cv.rect(19, 22, 2, 2, "#1c1917");
    cv.rect(27, 22, 2, 2, "#1c1917");
    cv.rect(18, 19, 4, 1, "#3a2418");
    cv.rect(26, 19, 4, 1, "#3a2418");
    cv.rect(21, 29, 6, 1, "#9b4a42");
  } else {
    cv.rect(19, 22, 2, 2, "#1c1917");
    cv.rect(27, 22, 2, 2, "#1c1917");
    cv.rect(21, 28, 6, 1, "#9b4a42");
  }

  return cv.toRects();
}

/* ===========================================================================
   3. ARTEFACT & CULTURE CARD VIGNETTES (120 × 75 · 16-Bit Museum Plates)
   =========================================================================== */

function drawVortexBlueBox(cv: PixelCanvas, rnd: () => number) {
  cv.ditherSky(0, cv.h, ["#09131c", "#13293d", "#1b4363", "#0e1b24"]);
  cv.ring(60, 38, 44, 41, "#2b6cb0");
  cv.ring(60, 38, 32, 30, "#4fd1c5");
  cv.stars(rnd, cv.h, 28);

  cv.rect(58, 13, 4, 4, "#fef9c3");
  cv.rect(49, 17, 22, 3, "#1d4ed8");
  cv.rect(46, 20, 28, 5, "#0f172a");
  cv.rect(49, 21, 22, 2, "#f8fafc");
  cv.rect(48, 25, 24, 39, "#1e40af");
  cv.rect(59, 25, 2, 39, "#172554");
  cv.rect(51, 28, 7, 8, "#e0f2fe");
  cv.rect(62, 28, 7, 8, "#e0f2fe");
  cv.rect(51, 38, 7, 7, "#f8fafc");
  cv.rect(62, 38, 7, 7, "#1d4ed8");
  cv.rect(44, 64, 32, 5, "#172554");
}

function drawLondonTwilight(cv: PixelCanvas, rnd: () => number, isModern = false) {
  cv.ditherSky(0, 52, isModern ? ["#0e1726", "#1e293b", "#334155", "#475569"] : ["#1f1612", "#4a2518", "#92400e", "#d97706"]);
  cv.stars(rnd, 28, 16);
  cv.circle(94, 17, 6, "#fef3c7");

  cv.rect(0, 39, cv.w, 15, "#141c24");
  cv.circle(30, 38, 10, "#1f2937");
  cv.rect(29, 24, 2, 5, "#d9a441");
  // Big Ben
  cv.rect(72, 16, 11, 38, "#1f2937");
  cv.tri(70, 16, 77, 6, 85, 16, "#0f172a");
  cv.circle(77, 24, 4, "#fef3c7");

  // Thames
  cv.ditherSky(52, 75, ["#0f172a", "#1e293b", "#090d16"]);
  for (let i = 0; i < 12; i++) {
    cv.rect(73 + (i % 3), 54 + i * 1.6, 6 - (i % 3), 1, "#e5c585");
  }

  // Red Routemaster Bus on Embankment
  cv.rect(0, 49, cv.w, 3, "#334155");
  cv.rect(12, 36, 28, 13, "#991b1b");
  cv.rect(15, 38, 22, 4, "#fef3c7");
  cv.rect(15, 44, 18, 3, "#fde68a");
  cv.circle(18, 49, 2.5, "#090d16");
  cv.circle(34, 49, 2.5, "#090d16");
}

function drawAviationCliffs(cv: PixelCanvas, rnd: () => number) {
  cv.ditherSky(0, 54, ["#1e3a5f", "#2b6cb0", "#63b3ed", "#ebf8ff"]);
  cv.circle(26, 18, 7, "#f8fafc");
  cv.circle(33, 19, 6, "#f8fafc");
  cv.ditherSky(54, 75, ["#1e4e68", "#153e52", "#0f2937"]);
  for (let i = 0; i < 14; i++) {
    cv.rect(Math.floor(rnd() * 110), 56 + Math.floor(rnd() * 16), 7, 1, "#90cdf4");
  }
  // White Cliffs of Dover
  cv.tri(0, 34, 46, 54, 0, 54, "#f1f5f9");
  cv.tri(0, 34, 24, 54, 0, 54, "#cbd5e1");
  cv.rect(0, 32, 26, 3, "#1d5c4b");
  // Spitfire
  cv.rect(56, 30, 34, 4, "#334155");
  cv.tri(66, 30, 76, 19, 81, 30, "#475569");
  cv.tri(66, 34, 76, 44, 81, 34, "#1e293b");
  cv.rect(90, 27, 2, 9, "#94a3b8");
  cv.circle(70, 32, 2.5, "#1d4ed8");
  cv.px(70, 32, "#dc2626");
}

function drawFantasyQuest(cv: PixelCanvas, rnd: () => number) {
  cv.ditherSky(0, 52, ["#0c1512", "#162b24", "#234237", "#3d6b5b"]);
  cv.stars(rnd, 32, 22);
  cv.circle(26, 17, 7, "#fef3c7");
  cv.tri(10, 54, 42, 18, 72, 54, "#1e293b");
  cv.tri(42, 18, 52, 30, 34, 30, "#e2e8f0");
  cv.tri(50, 54, 86, 22, 116, 54, "#0f172a");
  cv.rect(0, 54, cv.w, 21, "#0d2b22");
  cv.ring(60, 44, 8, 6, "#d9a441");
  cv.ring(60, 44, 7, 6, "#fef3c7");
}

function drawDystopiaEye(cv: PixelCanvas) {
  cv.ditherSky(0, 56, ["#18181b", "#3f3f46", "#7f1d1d", "#991b1b"]);
  cv.circle(60, 28, 16, "#fef2f2");
  cv.circle(60, 28, 10, "#991b1b");
  cv.circle(60, 28, 5, "#09090b");
  cv.px(57, 25, "#ffffff");
  cv.rect(0, 40, 22, 35, "#09090b");
  cv.rect(98, 38, 22, 37, "#09090b");
  cv.rect(45, 55, 30, 20, "#18181b");
}

function drawStonehengeSolstice(cv: PixelCanvas) {
  cv.ditherSky(0, 52, ["#2c1810", "#7c2d12", "#d97706", "#fef3c7"]);
  cv.circle(60, 44, 14, "#fffbeb");
  cv.ditherSky(52, 75, ["#132a1e", "#1b4332", "#081c15"]);
  cv.rect(24, 32, 8, 22, "#292524");
  cv.rect(40, 32, 8, 22, "#292524");
  cv.rect(21, 27, 30, 5, "#44403c");
  cv.rect(72, 30, 8, 24, "#1c1917");
  cv.rect(88, 30, 8, 24, "#1c1917");
  cv.rect(69, 25, 30, 5, "#292524");
}

function drawMaritimeGalleon(cv: PixelCanvas, rnd: () => number) {
  cv.ditherSky(0, 50, ["#0f172a", "#1e3a5f", "#4a7c9b", "#e0f2fe"]);
  cv.stars(rnd, 20, 10);
  cv.ditherSky(50, 75, ["#153e52", "#0f2937", "#091922"]);
  cv.tri(32, 45, 88, 45, 78, 56, "#5c3018");
  cv.rect(40, 42, 42, 4, "#7a4426");
  cv.rect(59, 12, 2, 32, "#3b2316");
  cv.rect(61, 15, 14, 12, "#f4ebd9");
  cv.rect(61, 29, 16, 10, "#e6d7b9");
  cv.rect(59, 10, 6, 3, "#991b1b");
}

function drawRetroArcade(cv: PixelCanvas, rnd: () => number) {
  cv.rect(0, 0, cv.w, cv.h, "#0c1512");
  cv.stars(rnd, 44, 24);
  cv.rect(0, 45, cv.w, 30, "#13231e");
  for (let y = 48; y < 75; y += 5) cv.rect(0, y, cv.w, 1, "#2d5a4c");
  cv.ring(60, 26, 14, 12, "#c89d54");
  cv.ring(60, 26, 8, 7, "#5ec4b6");
}

function drawBookLibrary(cv: PixelCanvas, rnd: () => number, hueSeed: number) {
  const isNight = hueSeed % 2 === 0;
  cv.rect(0, 0, cv.w, cv.h, "#24130b");
  cv.rect(38, 7, 44, 44, "#3b2316");
  cv.ditherSky(9, 49, isNight ? ["#0e1726", "#1e293b", "#334155"] : ["#7c2d12", "#d97706", "#fef3c7"]);
  if (isNight) {
    cv.stars(rnd, 40, 12);
    cv.circle(68, 19, 5, "#fef3c7");
  }
  cv.rect(59, 9, 2, 40, "#24130b");
  cv.rect(40, 28, 40, 2, "#24130b");

  const bookColors = ["#7c2424", "#1e3a5f", "#1d5c4b", "#78350f", "#4a2518"];
  for (let shelf = 12; shelf <= 42; shelf += 15) {
    cv.rect(5, shelf + 11, 28, 2, "#3b2316");
    cv.rect(87, shelf + 11, 28, 2, "#3b2316");
    for (let b = 0; b < 6; b++) {
      cv.rect(6 + b * 4.4, shelf + (b % 2), 3.5, 11 - (b % 2), bookColors[(b + hueSeed) % bookColors.length]);
      cv.rect(88 + b * 4.4, shelf + ((b + 1) % 2), 3.5, 11 - ((b + 1) % 2), bookColors[(b + hueSeed + 2) % bookColors.length]);
    }
  }
  cv.rect(0, 52, cv.w, 23, "#3b2316");
  cv.rect(0, 52, cv.w, 2, "#6e472b");
  cv.rect(35, 56, 24, 13, "#f4ebd9");
  cv.rect(61, 56, 24, 13, "#e6d7b9");
  cv.rect(22, 53, 5, 10, "#c89d54");
  cv.rect(24, 47, 2, 5, "#fef3c7");
}

function drawArtGallery(cv: PixelCanvas, rnd: () => number, hueSeed: number) {
  cv.rect(0, 0, cv.w, cv.h, "#13231e");
  cv.rect(12, 5, 96, 65, "#78521e");
  cv.rect(15, 8, 90, 59, "#c89d54");
  cv.rect(18, 11, 84, 53, "#4a3219");
  const skies = [
    ["#1e3a5f", "#4a7c9b", "#d97706", "#fef3c7"],
    ["#2c1810", "#7c2424", "#d97706", "#fde68a"],
    ["#14242b", "#334155", "#94a3b8", "#f8fafc"],
  ];
  cv.ditherSky(13, 45, skies[hueSeed % skies.length]);
  cv.circle(70, 30, 7, "#fffbeb");
  cv.ditherSky(45, 62, ["#153e52", "#1e3a5f", "#0f172a"]);
  cv.tri(20, 45, 42, 24, 62, 45, "#1e293b");
  for (let y = 47; y < 60; y += 3) cv.rect(65 + Math.floor(rnd() * 4), y, 10, 1, "#fde68a");
}

function drawMusicHall(cv: PixelCanvas, hueSeed: number) {
  cv.ditherSky(0, 54, ["#1a1412", "#3b1d1d", "#5c2424", "#7c2424"]);
  cv.rect(30, 10, 60, 44, "#2c1810");
  for (let x = 35; x <= 83; x += 5) {
    const dist = Math.abs(59 - x);
    const pipeH = 34 - Math.floor(dist * 0.7);
    cv.rect(x, 48 - pipeH, 3, pipeH, x % 10 === 0 ? "#e5c585" : "#c89d54");
  }
  cv.rect(0, 54, cv.w, 21, "#4a1818");
  cv.rect(0, 54, cv.w, 2, "#c89d54");
  if (hueSeed % 2 === 0) {
    cv.rect(42, 42, 30, 10, "#0c0f14");
    cv.tri(42, 42, 60, 32, 72, 42, "#1e293b");
  } else {
    cv.circle(56, 47, 7, "#991b1b");
    cv.rect(61, 32, 2, 15, "#e5c585");
  }
}

function drawStageCurtains(cv: PixelCanvas) {
  cv.rect(0, 0, cv.w, 55, "#0e1217");
  cv.tri(60, 2, 30, 56, 90, 56, "#1f2937");
  cv.ditherSky(55, 75, ["#5c3018", "#7a4426", "#3b2316"]);
  cv.rect(0, 0, 22, 56, "#7c2424");
  cv.rect(98, 0, 22, 56, "#7c2424");
  cv.rect(0, 0, cv.w, 7, "#5c1818");
  cv.rect(0, 7, cv.w, 2, "#c89d54");
  cv.rect(56, 35, 8, 19, "#f4ebd9");
  cv.circle(60, 30, 4, "#f2c9a0");
  cv.rect(57, 25, 6, 2, "#c89d54");
}

function drawCinemaSilverScreen(cv: PixelCanvas, rnd: () => number) {
  cv.rect(0, 0, cv.w, cv.h, "#0c1214");
  cv.rect(18, 7, 84, 48, "#c89d54");
  cv.ditherSky(20, 52, ["#0f172a", "#334155", "#64748b", "#cbd5e1"]);
  cv.circle(80, 20, 5, "#f8fafc");
  cv.tri(25, 52, 45, 30, 65, 52, "#0f172a");
  for (let x = 10; x <= 100; x += 15) {
    cv.rect(x, 60, 11, 15, "#5c1818");
  }
  cv.stars(rnd, 6, 4);
}

export function cardArt(id: string, kind: Kind, motif?: Motif): PixelRect[] {
  const seed = hashStr(`${id}:${kind}:${motif ?? ""}`);
  const rnd = makeRng(seed);
  const cv = new PixelCanvas(120, 75);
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