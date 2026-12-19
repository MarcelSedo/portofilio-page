// The picture that goes with a shared Daily Folio result: Miss Wren, the name of the game, the score.
// Drawn as SVG, then painted onto a canvas so it can be shared or saved as a PNG.

import { wrenBustMarkup } from "./scenes";
import type { Heat } from "./mystery";

export interface ShareFacts {
  number: number;
  tries: number;
  solved: boolean;
  max: number;
  points: number;
  better: number | null;
  rows: { kind: Heat; year: Heat; maker: Heat }[];
}

const W = 1200;
const H = 630;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Finds the @font-face the page already loaded for a family, and inlines it, so the picture keeps the game's type. */
async function inlineFont(cssVar: string, as: string, weight: string): Promise<string> {
  try {
    const root = document.querySelector(".mw-root") ?? document.documentElement;
    const family = getComputedStyle(root).getPropertyValue(cssVar).split(",")[0].trim().replace(/^['"]|['"]$/g, "");
    if (!family) return "";
    const found: { rule: CSSFontFaceRule; base: string }[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSFontFaceRule && rule.style.getPropertyValue("font-family").replace(/['"]/g, "").trim() === family) found.push({ rule, base: sheet.href ?? location.href });
      }
    }
    // the Latin subset, at the weight we want if there is one
    const latin = (r: CSSFontFaceRule) => {
      const u = r.style.getPropertyValue("unicode-range");
      return !u || /U\+0000/i.test(u);
    };
    const pick =
      found.find((f) => latin(f.rule) && f.rule.style.getPropertyValue("font-weight").split(" ").includes(weight)) ??
      found.find((f) => latin(f.rule)) ??
      found[0];
    if (!pick) return "";
    const m = pick.rule.style.getPropertyValue("src").match(/url\(["']?([^"')]+)["']?\)/);
    if (!m) return "";
    const res = await fetch(new URL(m[1], pick.base).href);
    const bytes = new Uint8Array(await res.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return `@font-face{font-family:'${as}';font-weight:${weight};src:url(data:font/woff2;base64,${btoa(bin)}) format('woff2');}`;
  } catch {
    /* the picture falls back to Georgia */
  }
  return "";
}

export async function shareSvg(f: ShareFacts): Promise<string> {
  const fonts = (await inlineFont("--tt-display", "WrenDisplay", "700")) + (await inlineFont("--tt-mono", "WrenMono", "500"));
  const D = "WrenDisplay, Georgia, serif";
  const Mo = "WrenMono, 'Courier New', monospace";
  const col = { hit: "#2f7a4a", warm: "#a9761f", cold: "#3a3f55" } as const;
  const rows = f.rows.slice(0, 8);
  const gap = 5;
  const s = rows.length <= 4 ? 34 : Math.floor((226 - (rows.length - 1) * gap) / rows.length);
  const gridH = rows.length * (s + gap) - gap;
  const grid = rows
    .map((r, i) => [r.kind, r.year, r.maker].map((h, j) => `<rect x="${j * (s + gap)}" y="${i * (s + gap)}" width="${s}" height="${s}" rx="4" fill="${col[h]}" stroke="#ebd09b" stroke-opacity=".35"/>`).join(""))
    .join("");
  const score = f.solved ? String(f.tries) : "X";
  const cx = 830;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<style>${fonts}</style>
<defs><radialGradient id="bg" cx="25%" cy="45%" r="80%"><stop offset="0" stop-color="#2a5640"/><stop offset=".55" stop-color="#0f2a1c"/><stop offset="1" stop-color="#0a1a12"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect x="14" y="14" width="${W - 28}" height="${H - 28}" fill="none" stroke="#c89d54" stroke-width="2"/>
<rect x="22" y="22" width="${W - 44}" height="${H - 44}" fill="none" stroke="#c89d54" stroke-opacity=".45" stroke-width="1"/>
<svg x="40" y="${H - 540}" width="420" height="540" viewBox="400 150 198 262" preserveAspectRatio="xMidYMax meet">${wrenBustMarkup("sh")}</svg>
<text x="${cx}" y="98" text-anchor="middle" font-family="${Mo}" font-size="13" letter-spacing="4" fill="#d9b56a">EST. 1868 · BLOOMSBURY</text>
<text x="${cx}" y="166" text-anchor="middle" font-family="${D}" font-weight="700" font-size="62" fill="#f6ecd4">Miss Wren’s Home</text>
<text x="${cx}" y="206" text-anchor="middle" font-family="${D}" font-style="italic" font-weight="700" font-size="32" fill="#f2d58a">for Misplaced Masterpieces</text>
<line x1="${cx - 300}" y1="240" x2="${cx - 205}" y2="240" stroke="#c89d54"/><line x1="${cx + 205}" y1="240" x2="${cx + 300}" y2="240" stroke="#c89d54"/>
<text x="${cx}" y="245" text-anchor="middle" font-family="${Mo}" font-size="14" letter-spacing="4" fill="#c89d54">THE DAILY FOLIO · No. ${f.number}</text>
<text x="${cx - 30}" y="432" text-anchor="end" font-family="${D}" font-weight="700" font-size="170" fill="#fff3c4">${score}<tspan font-size="80" fill="#c89d54">/${f.max}</tspan></text>
<g transform="translate(${cx + 10} ${372 - gridH / 2})">${grid}</g>
<text x="${cx}" y="540" text-anchor="middle" font-family="${D}" font-weight="700" font-size="44" fill="#fff3c4">${esc(f.points.toLocaleString("en-GB"))} points</text>
${
  f.better !== null
    ? `<rect x="${cx - 170}" y="560" width="340" height="38" rx="19" fill="#8c2323"/><text x="${cx}" y="585" text-anchor="middle" font-family="${Mo}" font-size="15" letter-spacing="3" fill="#fff3c4">BETTER THAN ${f.better}% OF KEEPERS</text>`
    : ""
}
</svg>`;
}

export async function sharePng(f: ShareFacts): Promise<Blob | null> {
  const svg = await shareSvg(f);
  const img = new Image();
  img.decoding = "sync";
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    await new Promise<void>((ok, fail) => {
      img.onload = () => ok();
      img.onerror = () => fail(new Error("picture"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext("2d");
    if (!c) return null;
    c.drawImage(img, 0, 0, W, H);
    return await new Promise((ok) => canvas.toBlob((b) => ok(b), "image/png"));
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
