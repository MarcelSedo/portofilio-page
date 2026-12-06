"use client";

import { Atkinson_Hyperlegible, Cormorant_Garamond, JetBrains_Mono } from "next/font/google";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  useId,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { CLASSIC_FAME, KINDS, cards, sourceUrl, type CultureCard, type Kind } from "@/content/games/britain";
import { cardArt } from "./cardArt";
import type { Motif } from "./poster";

const displaySerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  variable: "--tt-display",
  display: "swap",
});
const reading = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--tt-text",
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--tt-mono",
  display: "swap",
});

type Card = CultureCard;
type Mode = "daily" | "precision" | "endless";
type Screen = "menu" | "play" | "over";
type DeckKind = "mixed" | Kind;
type Mood = "calm" | "happy" | "worried" | "pinpoint";
type CatchId = "watch" | "cog" | "sonic" | "sleigh" | "seal" | "bluebox";

interface RoundResult {
  isHit: boolean;
  isPinpoint: boolean;
  catchId: CatchId;
  catchName: string;
  tierLabel: string;
  emotionLabel: string;
  pointsEarned: number;
  chronovoreBonus: number;
  card: Card;
  windowText: string;
  pendingGameOver: boolean;
}

const STORAGE_KEY = "time-traveller-archive-v7";
const KIND_ORDER: Kind[] = ["book", "art", "music", "stage", "film"];

const MODE_LABELS: Record<Mode, string> = {
  daily: "The Daily Express",
  precision: "Paradox Signal",
  endless: "The Grand Archive",
};

/* --------------------------------------------------------------------------- Seeded RNG */
function seededRng(seedStr: string) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 16777619);
  }
  let s = h >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWith<T>(list: T[], rnd: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const todayKey = () => new Date().toISOString().slice(0, 10);
const pickLine = (lines: string[], seed: number) => lines[Math.abs(seed) % lines.length];

/* --------------------------------------------------------------------------- Curator Wren Dialogue Bank */
const WREN_LINES = {
  welcome:
    "Good evening. Tea is cooling beside the inkwell, and nine centuries of British culture await your pocket watch.",
  dailyStart:
    "Ten shared works from today's manifest. Narrow your brass calipers if you dare—The Blue Box only answers tight windows.",
  precisionStart:
    "Two fixed markers on the baize, one uncatalogued parcel. Decide whether it precedes, bridges, or follows them.",
  endlessStart:
    "The Grand Archive is open. Lay each specimen cleanly into the spine before our three Brass Seals fracture.",
  narrowAim: [
    "Steady hands now—that is a razor-thin rift you have set on the chronometer.",
    "Bold calibration. If this holds, the entire gallery will hum.",
    "Such precision would make the Greenwich Observatory proud.",
  ],
  wideAim: [
    "A prudent margin, though a wider net yields quieter Artron readings.",
    "Playing it safe on the baize? Very well—let us see where the ink settles.",
  ],
  hitNormal: [
    "Cleanly catalogued. Listen to that brass detent click into the spine.",
    "Right where the annals said it would be. Another page secured.",
    "Splendid work—the chronology holds without a tremor.",
  ],
  hitPinpoint: [
    "By the Great Clock! Look at the azure shimmer over the blotter—The Blue Box has answered!",
    "Extraordinary! You threaded the needle of history to within a generation.",
    "Hold still—do you hear that wheezing resonance? Pure temporal harmony.",
  ],
  miss: [
    "Oh dear—listen to that hairspring snap. Even seasoned curators misread a date now and then.",
    "A hairline fracture in the Brass Seal. Wipe the nib and steady your aim for the next parcel.",
    "History is stubbornly untidy; that specimen belongs in another chapter altogether.",
  ],
};

/* --------------------------------------------------------------------------- British Time-Travel Relic Evaluation */
function evaluateWindow(lowYear: number, highYear: number, streak: number) {
  const span = Math.max(1, highYear - lowYear);
  const streakBonus = Math.min(streak * 15, 75);

  if (span <= 25) {
    return {
      catchId: "bluebox" as CatchId,
      catchName: "The Blue Box Commission",
      tierLabel: "PINPOINT LOCK · 5×",
      emotionLabel: "TEMPORAL PHENOMENON · MATERIALISATION COMPLETE",
      ae: 400 + streakBonus * 2,
      isPinpoint: true,
    };
  }
  if (span <= 60) {
    return {
      catchId: "seal" as CatchId,
      catchName: "Gallifreyan Brass Seal",
      tierLabel: "TIGHT RIFT · 3.5×",
      emotionLabel: "SPLENDID · HIGH TEMPORAL RESONANCE",
      ae: 260 + Math.round(streakBonus * 1.5),
      isPinpoint: false,
    };
  }
  if (span <= 120) {
    return {
      catchId: "sleigh" as CatchId,
      catchName: "Wellsian Time Sleigh",
      tierLabel: "SHARP AIM · 2.5×",
      emotionLabel: "EXCELLENT · BRASS RAILS HUMMING",
      ae: 160 + streakBonus,
      isPinpoint: false,
    };
  }
  if (span <= 250) {
    return {
      catchId: "sonic" as CatchId,
      catchName: "Sonic Resonator",
      tierLabel: "STEADY WINDOW · 1.5×",
      emotionLabel: "CATALOGUED · TIMELINE STABILISED",
      ae: 90 + Math.round(streakBonus * 0.5),
      isPinpoint: false,
    };
  }
  return {
    catchId: "cog" as CatchId,
    catchName: "Chronometer Escapement",
    tierLabel: "BROAD SPAN · 1×",
    emotionLabel: "RECORDED · GEARS IN MOTION",
    ae: 50,
    isPinpoint: false,
  };
}

/* --------------------------------------------------------------------------- Tier 1 Environment: Engraved Victorian Gentleman's Desk */
export const GentlemanDeskBackdrop = memo(function GentlemanDeskBackdrop({
  surge = false,
  pinpoint = false,
}: {
  surge?: boolean;
  pinpoint?: boolean;
}) {
  return (
    <div
      className={`tt-desk-surface${surge ? " is-surge" : ""}${pinpoint ? " is-pinpoint" : ""}`}
      aria-hidden="true"
    >
      {/* Green Leather Desk Blotter with Gold-Tooled Filigree Frame */}
      <div className="tt-leather-blotter">
        <div className="tt-blotter-corner is-tl" />
        <div className="tt-blotter-corner is-tr" />
        <div className="tt-blotter-corner is-bl" />
        <div className="tt-blotter-corner is-br" />
      </div>

      {/* Rare Temporal Astrolabe Phenomenon on Pinpoint Lock */}
      {pinpoint && (
        <svg className="tt-temporal-phenomenon" viewBox="0 0 400 400">
          <defs>
            <radialGradient id="tt-vortex-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#ebd09b" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#0f221b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="200" cy="200" r="190" fill="url(#tt-vortex-glow)" />
          <g className="tt-astrolabe-ring-outer">
            <circle cx="200" cy="200" r="158" fill="none" stroke="#ebd09b" strokeWidth="1.2" strokeDasharray="6 4" />
            <circle cx="200" cy="200" r="144" fill="none" stroke="#7dd3fc" strokeWidth="0.9" strokeOpacity="0.7" />
          </g>
          <g className="tt-astrolabe-ring-inner">
            <circle cx="200" cy="200" r="106" fill="none" stroke="#c89d54" strokeWidth="1.4" strokeDasharray="12 6 2 6" />
            <polygon points="200,82 206,104 194,104" fill="#ebd09b" opacity="0.8" />
            <polygon points="200,318 206,296 194,296" fill="#7dd3fc" opacity="0.8" />
          </g>
        </svg>
      )}

      {/* Top-Left: Engraved Gold Hunter Pocket Watch & Albert Fob Chain */}
      <svg className="tt-desk-prop is-tl" viewBox="0 0 140 140">
        <defs>
          <radialGradient id="tt-gold-case" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#f6e3b4" />
            <stop offset="55%" stopColor="#c89d54" />
            <stop offset="100%" stopColor="#6e4d1b" />
          </radialGradient>
          <radialGradient id="tt-enamel-dial" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#fffdf8" />
            <stop offset="80%" stopColor="#f3e8d2" />
            <stop offset="100%" stopColor="#dcc9a3" />
          </radialGradient>
        </defs>
        {/* Albert chain */}
        <path
          d="M 6,16 Q 28,22 46,35 T 74,40"
          fill="none"
          stroke="#c89d54"
          strokeWidth="3"
          strokeDasharray="5 3"
          strokeLinecap="round"
        />
        <path
          d="M 6,16 Q 28,22 46,35 T 74,40"
          fill="none"
          stroke="#f6e3b4"
          strokeWidth="1"
          strokeDasharray="5 3"
          strokeLinecap="round"
        />
        {/* Opened hinged lid */}
        <ellipse cx="106" cy="76" rx="22" ry="30" fill="url(#tt-gold-case)" stroke="#5c3e12" strokeWidth="1.5" />
        <ellipse cx="106" cy="76" rx="17" ry="24" fill="none" stroke="#f6e3b4" strokeWidth="0.9" strokeDasharray="3 2" />
        {/* Crown & bow */}
        <circle cx="74" cy="34" r="7" fill="none" stroke="#dfc084" strokeWidth="2.5" />
        <rect x="70" y="38" width="8" height="7" rx="1.5" fill="url(#tt-gold-case)" stroke="#5c3e12" strokeWidth="1" />
        {/* Main watch case */}
        <circle cx="74" cy="76" r="33" fill="url(#tt-gold-case)" stroke="#4d330e" strokeWidth="1.8" />
        <circle cx="74" cy="76" r="28" fill="url(#tt-enamel-dial)" stroke="#7c5822" strokeWidth="1.2" />
        <circle cx="74" cy="76" r="24" fill="none" stroke="#9c7a44" strokeWidth="0.6" strokeDasharray="1.5 2.5" />
        {/* Hour ticks */}
        <line x1="74" y1="51" x2="74" y2="55" stroke="#1a1510" strokeWidth="1.8" />
        <line x1="99" y1="76" x2="95" y2="76" stroke="#1a1510" strokeWidth="1.8" />
        <line x1="74" y1="101" x2="74" y2="97" stroke="#1a1510" strokeWidth="1.8" />
        <line x1="49" y1="76" x2="53" y2="76" stroke="#1a1510" strokeWidth="1.8" />
        {/* Sub-seconds dial */}
        <circle cx="74" cy="87" r="6" fill="none" stroke="#8a6c3e" strokeWidth="0.7" />
        <line x1="74" y1="87" x2="77" y2="84" stroke="#8c2323" strokeWidth="1" />
        {/* Breguet hands */}
        <line x1="74" y1="76" x2="74" y2="57" stroke="#16213e" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="74" y1="76" x2="88" y2="71" stroke="#16213e" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="74" cy="76" r="2.2" fill="#c89d54" stroke="#1a1510" strokeWidth="0.8" />
      </svg>

      {/* Top-Right: Brass Desk Chronometer & Tortoiseshell Magnifying Glass */}
      <svg className="tt-desk-prop is-tr" viewBox="0 0 140 140">
        {/* Magnifying glass */}
        <g transform="rotate(-32 46 58)">
          <rect x="43" y="76" width="6" height="34" rx="2" fill="#4a2314" stroke="#241008" strokeWidth="1.2" />
          <rect x="42.5" y="73" width="7" height="5" rx="1" fill="#c89d54" />
          <circle cx="46" cy="54" r="21" fill="url(#tt-gold-case)" stroke="#5c3e12" strokeWidth="1.5" />
          <circle cx="46" cy="54" r="17" fill="#bae6fd" fillOpacity="0.28" stroke="#f6e3b4" strokeWidth="0.9" />
          <path d="M 35,46 A 13,13 0 0,1 51,40" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeOpacity="0.65" strokeLinecap="round" />
        </g>
        {/* Brass Desk Chronometer */}
        <rect x="74" y="86" width="54" height="9" rx="2" fill="#5c3e12" stroke="#2e1d06" strokeWidth="1.2" />
        <rect x="79" y="82" width="44" height="5" rx="1" fill="#c89d54" />
        <circle cx="101" cy="58" r="25" fill="url(#tt-gold-case)" stroke="#4d330e" strokeWidth="1.6" />
        <circle cx="101" cy="58" r="20" fill="url(#tt-enamel-dial)" stroke="#7c5822" strokeWidth="1" />
        <line x1="101" y1="58" x2="101" y2="43" stroke="#1a1510" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="101" y1="58" x2="112" y2="62" stroke="#1a1510" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="101" cy="58" r="2" fill="#8c2323" />
      </svg>

      {/* Bottom-Left: Faceted Crystal Inkwell, Gold-Nib Fountain Pen & Wax Seal */}
      <svg className="tt-desk-prop is-bl" viewBox="0 0 140 140">
        {/* Crystal Inkwell */}
        <polygon points="22,98 58,98 52,74 28,74" fill="#1e3a44" fillOpacity="0.88" stroke="#94a3b8" strokeWidth="1.2" />
        <polygon points="27,94 53,94 49,78 31,78" fill="#0c1920" />
        <rect x="31" y="66" width="18" height="8" rx="1.5" fill="url(#tt-gold-case)" stroke="#5c3e12" strokeWidth="1" />
        <ellipse cx="40" cy="64" rx="7" ry="3.5" fill="#ebd09b" stroke="#5c3e12" strokeWidth="1" />
        {/* Crimson Wax Seal */}
        <circle cx="84" cy="84" r="13" fill="#8c2323" stroke="#571212" strokeWidth="1.5" />
        <circle cx="84" cy="84" r="9.5" fill="#a82828" stroke="#ebd09b" strokeWidth="0.8" />
        <path d="M 80,81 L 84,88 L 88,81" fill="none" stroke="#ebd09b" strokeWidth="1.4" />
        {/* Fountain Pen */}
        <g transform="rotate(-11 72 114)">
          <rect x="24" y="110" width="76" height="7" rx="3" fill="#4a1d12" stroke="#240c06" strokeWidth="1.1" />
          <rect x="52" y="110" width="20" height="7" fill="#7c2d12" opacity="0.7" />
          <rect x="94" y="109.5" width="6" height="8" fill="#ebd09b" />
          <polygon points="100,110.5 115,113.5 100,116.5" fill="#f6e3b4" stroke="#6e4d1b" strokeWidth="0.8" />
          <line x1="104" y1="113.5" x2="114" y2="113.5" stroke="#4d330e" strokeWidth="0.7" />
        </g>
      </svg>

      {/* Bottom-Right: Brass Divider Compass & Precision Balance Gears */}
      <svg className="tt-desk-prop is-br" viewBox="0 0 140 140">
        {/* Interlocking Escapement Gears */}
        <circle cx="96" cy="96" r="18" fill="none" stroke="#c89d54" strokeWidth="4" strokeDasharray="4 3" />
        <circle cx="96" cy="96" r="12" fill="none" stroke="#ebd09b" strokeWidth="1.4" />
        <line x1="96" y1="84" x2="96" y2="108" stroke="#c89d54" strokeWidth="1.5" />
        <line x1="84" y1="96" x2="108" y2="96" stroke="#c89d54" strokeWidth="1.5" />
        <circle cx="96" cy="96" r="3" fill="#1c110a" stroke="#ebd09b" strokeWidth="1.2" />

        <circle cx="70" cy="110" r="11" fill="none" stroke="#9e7432" strokeWidth="3" strokeDasharray="3 2.5" />
        <circle cx="70" cy="110" r="5" fill="none" stroke="#dfc084" strokeWidth="1.2" />

        {/* Brass Divider Compass */}
        <g transform="rotate(24 46 76)">
          <circle cx="46" cy="46" r="5.5" fill="url(#tt-gold-case)" stroke="#4d330e" strokeWidth="1.2" />
          <polygon points="43,51 45,51 40,98 38,98" fill="#dfc084" stroke="#5c3e12" strokeWidth="0.8" />
          <polygon points="47,51 49,51 54,98 52,98" fill="#c89d54" stroke="#5c3e12" strokeWidth="0.8" />
          <line x1="39" y1="98" x2="37.5" y2="107" stroke="#e2e8f0" strokeWidth="1.2" />
          <line x1="53" y1="98" x2="54.5" y2="107" stroke="#e2e8f0" strokeWidth="1.2" />
        </g>
      </svg>
    </div>
  );
});

/* --------------------------------------------------------------------------- Tier 2 Artifact: 16-Bit Museum Plate Art (120x75) */
const PixelArt = memo(function PixelArt({ id, kind, motif }: { id: string; kind: Kind; motif?: Motif }) {
  const rects = useMemo(() => cardArt(id, kind, motif), [id, kind, motif]);
  return (
    <svg
      viewBox="0 0 120 75"
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
    </svg>
  );
});

/* --------------------------------------------------------------------------- Tier 1 Lithograph Posters (320x200) */
const ModeArt = memo(function ModeArt({ mode }: { mode: Mode }) {
  if (mode === "daily") {
    /* Inspired by Cecil King's LMS / The Merseyside Express (1937): Steam locomotive emerging from temporal mist */
    return (
      <svg viewBox="0 0 320 200" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="tt-exp-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#132a2e" />
            <stop offset="52%" stopColor="#274e52" />
            <stop offset="100%" stopColor="#d99b52" />
          </linearGradient>
          <radialGradient id="tt-exp-lamp" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#fcd34d" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fcd34d" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="tt-exp-steam" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#f4ebd9" stopOpacity="0.92" />
            <stop offset="60%" stopColor="#cbd5e1" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#274e52" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#tt-exp-sky)" />
        {/* Sun / Temporal disc low in the mist */}
        <circle cx="248" cy="64" r="34" fill="#f6d58e" opacity="0.32" />
        <circle cx="248" cy="64" r="20" fill="#fef3c7" opacity="0.55" />

        {/* Distant Stone Viaduct */}
        <path d="M 0,138 L 155,126 L 155,155 L 0,168 Z" fill="#162529" opacity="0.7" />
        <circle cx="35" cy="149" r="9" fill="#274e52" opacity="0.6" />
        <circle cx="68" cy="146" r="9" fill="#274e52" opacity="0.6" />
        <circle cx="101" cy="143" r="9" fill="#274e52" opacity="0.6" />

        {/* Billowing Temporal Steam Plume */}
        <path
          d="M 135,96 C 110,62 68,54 32,74 C 12,85 -4,68 -10,44 L -10,12 C 42,6 98,18 144,68 Z"
          fill="url(#tt-exp-steam)"
        />
        <ellipse cx="118" cy="72" rx="36" ry="20" fill="#f8fafc" opacity="0.38" />
        <ellipse cx="78" cy="54" rx="44" ry="22" fill="#e2e8f0" opacity="0.28" />

        {/* Railway Track & Embankment */}
        <polygon points="0,174 320,126 320,200 0,200" fill="#121817" />
        <line x1="0" y1="176" x2="320" y2="128" stroke="#c89d54" strokeWidth="2.2" />
        <line x1="25" y1="194" x2="320" y2="136" stroke="#8f6d34" strokeWidth="1.6" />

        {/* Streamlined Crimson & Brass Steam Locomotive */}
        <g transform="translate(118, 62)">
          {/* Boiler & Crimson Streamlined Casing */}
          <path d="M 28,24 L 118,12 L 128,48 L 24,68 Z" fill="#7c2424" stroke="#3b0d0d" strokeWidth="1.5" />
          <path d="M 32,33 L 120,20 L 123,26 L 31,40 Z" fill="#ebd09b" />
          {/* Smokebox front */}
          <ellipse cx="32" cy="48" rx="18" ry="23" fill="#1c1917" stroke="#c89d54" strokeWidth="2" />
          <circle cx="32" cy="48" r="12" fill="#292524" stroke="#78716c" strokeWidth="1" />
          {/* Smokestack */}
          <rect x="36" y="13" width="11" height="14" rx="1.5" fill="#1c1917" stroke="#c89d54" strokeWidth="1.2" />
          {/* Brass Headlamp Beam */}
          <polygon points="31,45 -118,86 -118,142" fill="url(#tt-exp-lamp)" />
          <circle cx="31" cy="46" r="4.5" fill="#fffbeb" stroke="#c89d54" strokeWidth="1.5" />
          {/* Driving Wheels */}
          <circle cx="62" cy="68" r="13" fill="#1c1917" stroke="#c89d54" strokeWidth="2.5" />
          <circle cx="62" cy="68" r="5" fill="#7c2424" />
          <circle cx="94" cy="62" r="13" fill="#1c1917" stroke="#c89d54" strokeWidth="2.5" />
          <circle cx="94" cy="62" r="5" fill="#7c2424" />
          <line x1="46" y1="71" x2="108" y2="60" stroke="#ebd09b" strokeWidth="2.5" strokeLinecap="round" />
        </g>

        {/* Foreground Temporal Mist Drift */}
        <path d="M 0,152 Q 95,134 185,156 T 320,144 L 320,200 L 0,200 Z" fill="#0f221b" opacity="0.62" />
        <path d="M 110,176 Q 210,156 320,174 L 320,200 L 110,200 Z" fill="#f4ebd9" opacity="0.16" />
      </svg>
    );
  }

  if (mode === "precision") {
    /* Inspired by Hampton Court Palace Astronomical Clock (1885): Gilded astronomical dial & branching timelines */
    return (
      <svg viewBox="0 0 320 200" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="tt-ast-bg" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#1c3547" />
            <stop offset="65%" stopColor="#0f1c29" />
            <stop offset="100%" stopColor="#080e14" />
          </radialGradient>
          <radialGradient id="tt-ast-gold" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#f6e3b4" />
            <stop offset="60%" stopColor="#c89d54" />
            <stop offset="100%" stopColor="#6e4d1b" />
          </radialGradient>
        </defs>
        <rect width="320" height="200" fill="url(#tt-ast-bg)" />

        {/* Branching Golden Timeline Filaments */}
        <path d="M 0,100 C 62,100 78,46 160,46 C 242,46 258,100 320,100" fill="none" stroke="#ebd09b" strokeWidth="1.2" opacity="0.45" />
        <path d="M 0,100 C 62,100 78,154 160,154 C 242,154 258,100 320,100" fill="none" stroke="#5ec4b6" strokeWidth="1.2" opacity="0.45" />
        <line x1="0" y1="100" x2="320" y2="100" stroke="#c89d54" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.6" />

        {/* Astronomical Clock Outer Frame */}
        <circle cx="160" cy="100" r="82" fill="#14110f" stroke="url(#tt-ast-gold)" strokeWidth="6" />
        <circle cx="160" cy="100" r="73" fill="none" stroke="#ebd09b" strokeWidth="1" strokeDasharray="2 4" />
        {/* 24-Hour Zodiac & Chapter Ring */}
        <circle cx="160" cy="100" r="62" fill="#12263a" stroke="#c89d54" strokeWidth="2.5" />
        <circle cx="160" cy="100" r="46" fill="#0d1b2a" stroke="#ebd09b" strokeWidth="1.2" />
        {/* Eccentric Lunar / Astrolabe Rete Ring */}
        <circle cx="168" cy="92" r="32" fill="none" stroke="#c89d54" strokeWidth="2" />

        {/* Cardinal & Ordinal Sunburst Rays */}
        {Array.from({ length: 12 }).map((_, i) => {
          const deg = i * 30;
          return (
            <g key={i} transform={`rotate(${deg} 160 100)`}>
              <line x1="160" y1="22" x2="160" y2="30" stroke="#ebd09b" strokeWidth="1.8" />
              <line x1="160" y1="54" x2="160" y2="86" stroke="#c89d54" strokeWidth="0.8" opacity="0.55" />
            </g>
          );
        })}

        {/* Gilded Sun & Moon Pointers */}
        <line x1="160" y1="100" x2="212" y2="62" stroke="#f6e3b4" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="204" cy="68" r="7" fill="#fcd34d" stroke="#78350f" strokeWidth="1.2" />
        <line x1="160" y1="100" x2="112" y2="132" stroke="#5ec4b6" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="120" cy="127" r="5.5" fill="#e0f2fe" />

        {/* Central Earth Globe Boss */}
        <circle cx="160" cy="100" r="12" fill="url(#tt-ast-gold)" stroke="#291d0a" strokeWidth="1.5" />
        <circle cx="160" cy="100" r="5" fill="#1d5c4b" />
      </svg>
    );
  }

  /* Grand Archive: Soaring Candlelit Victorian Museum Library */
  return (
    <svg viewBox="0 0 320 200" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="tt-lib-glow" cx="50%" cy="56%" r="58%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.42" />
          <stop offset="45%" stopColor="#92400e" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#140b06" stopOpacity="0.96" />
        </radialGradient>
        <linearGradient id="tt-lib-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1f1109" />
          <stop offset="50%" stopColor="#3b2112" />
          <stop offset="100%" stopColor="#1a0e07" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="#170d07" />

      {/* Vaulted Archway & Towering Mahogany Bookcases */}
      <path d="M 38,200 L 38,76 A 122,72 0 0,1 282,76 L 282,200 Z" fill="url(#tt-lib-wood)" stroke="#6e501e" strokeWidth="2" />
      <path d="M 76,200 L 76,92 A 84,54 0 0,1 244,92 L 244,200 Z" fill="#23130a" stroke="#c89d54" strokeWidth="1.2" opacity="0.85" />
      <path d="M 112,200 L 112,106 A 48,36 0 0,1 208,106 L 208,200 Z" fill="#140b06" stroke="#8f6d34" strokeWidth="1" />

      {/* Bookshelf Tiers & Colorful Leather Bindings */}
      {[46, 74, 102, 130].map((y, row) => (
        <g key={row}>
          <line x1="42" y1={y} x2="278" y2={y} stroke="#6e501e" strokeWidth="2.5" />
          {Array.from({ length: 24 }).map((_, b) => {
            const bx = 48 + b * 9.4;
            const bh = 15 + ((b * 7 + row * 3) % 8);
            const colors = ["#7c2424", "#1d5c4b", "#1e4268", "#8f5d16", "#5c1d48", "#4a2c18"];
            return (
              <rect
                key={b}
                x={bx}
                y={y - bh}
                width="7.2"
                height={bh}
                fill={colors[(b + row) % colors.length]}
                stroke="#120a05"
                strokeWidth="0.6"
              />
            );
          })}
        </g>
      ))}

      {/* Rolling Brass Library Ladder */}
      <line x1="214" y1="26" x2="236" y2="178" stroke="#c89d54" strokeWidth="2.4" />
      <line x1="228" y1="26" x2="250" y2="178" stroke="#c89d54" strokeWidth="2.4" />
      {[48, 72, 96, 120, 144].map((ry, idx) => (
        <line key={idx} x1={217 + idx * 3.5} y1={ry} x2={231 + idx * 3.5} y2={ry} stroke="#ebd09b" strokeWidth="1.6" />
      ))}

      {/* Foreground Reading Table & Emerald Banker's Lamp */}
      <rect x="64" y="164" width="192" height="36" fill="#2b170c" stroke="#c89d54" strokeWidth="1.5" />
      {/* Open Folio */}
      <polygon points="104,164 142,158 146,164 102,168" fill="#f4ebd9" />
      <polygon points="142,158 180,164 182,168 146,164" fill="#e5d6b8" />
      {/* Banker's Lamp */}
      <rect x="206" y="159" width="18" height="5" rx="1" fill="#c89d54" />
      <rect x="213" y="143" width="4" height="16" fill="#ebd09b" />
      <path d="M 201,144 Q 215,132 229,144 Z" fill="#10b981" stroke="#ebd09b" strokeWidth="1.2" />

      {/* Warm Candlelight & Floating Dust Motes */}
      <rect width="320" height="200" fill="url(#tt-lib-glow)" />
      <circle cx="152" cy="88" r="1.5" fill="#fef3c7" opacity="0.85" />
      <circle cx="174" cy="112" r="1.8" fill="#fde68a" opacity="0.75" />
      <circle cx="132" cy="124" r="1.3" fill="#fef3c7" opacity="0.8" />
      <circle cx="192" cy="96" r="1.4" fill="#fde68a" opacity="0.7" />
    </svg>
  );
});

/* --------------------------------------------------------------------------- Tier 1 Character Portrait: Archivist Evelyn Wren */
const WrenPortrait = memo(function WrenPortrait({ mood }: { mood: Mood }) {
  const instanceId = useId().replace(/:/g, "");
  const bgId = `tt-wren-bg-${instanceId}`;
  const hairId = `tt-wren-hair-${instanceId}`;
  const skinId = `tt-wren-skin-${instanceId}`;

  return (
    <svg
      className={`tt-wren-svg is-${mood}`}
      viewBox="0 0 120 140"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={bgId} cx="50%" cy="38%" r="65%">
          <stop offset="0%" stopColor={mood === "pinpoint" ? "#1e4d5c" : "#1d3d33"} />
          <stop offset="100%" stopColor="#0c1915" />
        </radialGradient>
        <linearGradient id={hairId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6b3423" />
          <stop offset="100%" stopColor="#36170e" />
        </linearGradient>
        <linearGradient id={skinId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f7dcc6" />
          <stop offset="100%" stopColor="#e2b898" />
        </linearGradient>
      </defs>

      <rect width="120" height="140" fill={`url(#${bgId})`} />

      {/* Pinpoint Temporal Aura */}
      {mood === "pinpoint" && (
        <g opacity="0.75">
          <circle cx="60" cy="58" r="46" fill="none" stroke="#7dd3fc" strokeWidth="1.2" strokeDasharray="4 4" />
          <circle cx="22" cy="30" r="2" fill="#fef08a" />
          <circle cx="98" cy="36" r="2.2" fill="#7dd3fc" />
        </g>
      )}

      {/* Swept-Up Edwardian Bun & Brass Hairpin */}
      <circle cx="60" cy="24" r="16" fill={`url(#${hairId})`} stroke="#260f08" strokeWidth="1.2" />
      <line x1="42" y1="18" x2="78" y2="27" stroke="#ebd09b" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="78" cy="27" r="2.8" fill="#c89d54" />

      {/* Tweed Jacket & Emerald Waistcoat */}
      <path d="M 16,140 C 18,104 34,94 60,94 C 86,94 102,104 104,140 Z" fill="#4a3525" stroke="#24180f" strokeWidth="1.5" />
      <polygon points="44,95 76,95 72,140 48,140" fill="#174236" stroke="#c89d54" strokeWidth="1" />
      {/* High Cream Blouse Collar & Cameo Brooch */}
      <polygon points="49,88 71,88 67,108 53,108" fill="#f4ebd9" />
      <ellipse cx="60" cy="100" rx="4.5" ry="5.5" fill="#7c2424" stroke="#ebd09b" strokeWidth="1.2" />
      {/* Brass Watch Chain draped across waistcoat */}
      <path d="M 48,116 Q 60,124 72,116" fill="none" stroke="#ebd09b" strokeWidth="1.4" strokeDasharray="3 2" />

      {/* Neck & Face */}
      <rect x="53" y="76" width="14" height="16" rx="4" fill={`url(#${skinId})`} />
      <path d="M 40,52 C 40,34 80,34 80,52 C 80,72 71,84 60,84 C 49,84 40,72 40,52 Z" fill={`url(#${skinId})`} stroke="#b38466" strokeWidth="1" />

      {/* Front Hair Waves */}
      <path d="M 39,54 C 38,34 52,26 60,28 C 68,26 82,34 81,54 C 77,42 68,38 60,39 C 52,38 43,42 39,54 Z" fill={`url(#${hairId})`} />

      {/* Eyebrows (expressive per mood) */}
      {mood === "worried" ? (
        <>
          <path d="M 45,49 Q 51,46 56,49" fill="none" stroke="#3b1a10" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M 64,49 Q 69,46 75,49" fill="none" stroke="#3b1a10" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : mood === "pinpoint" ? (
        <>
          <path d="M 45,46 Q 51,42 56,46" fill="none" stroke="#3b1a10" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M 64,46 Q 69,42 75,46" fill="none" stroke="#3b1a10" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M 45,48 Q 51,45 56,48" fill="none" stroke="#3b1a10" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M 64,48 Q 69,45 75,48" fill="none" stroke="#3b1a10" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {/* Eyes */}
      <circle cx="51" cy="55" r={mood === "pinpoint" ? 3.1 : 2.5} fill="#1f2937" />
      <circle cx="69" cy="55" r={mood === "pinpoint" ? 3.1 : 2.5} fill="#1f2937" />
      <circle cx="51.8" cy="54.2" r="0.9" fill="#ffffff" />
      <circle cx="69.8" cy="54.2" r="0.9" fill="#ffffff" />

      {/* Gold Wire Spectacles */}
      <circle cx="51" cy="55" r="7.5" fill="none" stroke="#ebd09b" strokeWidth="1.4" />
      <circle cx="69" cy="55" r="7.5" fill="none" stroke="#ebd09b" strokeWidth="1.4" />
      <line x1="58.5" y1="55" x2="61.5" y2="55" stroke="#ebd09b" strokeWidth="1.4" />
      {(mood === "happy" || mood === "pinpoint") && (
        <line x1="47" y1="51" x2="52" y2="56" stroke="#ffffff" strokeWidth="1.2" opacity="0.75" />
      )}

      {/* Nose & Mouth */}
      <path d="M 60,56 L 58.5,64 L 61.5,64.5" fill="none" stroke="#b38466" strokeWidth="1.2" strokeLinecap="round" />
      {mood === "happy" && (
        <path d="M 53,71 Q 60,77 67,71" fill="none" stroke="#7c2424" strokeWidth="1.8" strokeLinecap="round" />
      )}
      {mood === "pinpoint" && (
        <ellipse cx="60" cy="72" rx="3.2" ry="3.8" fill="#7c2424" />
      )}
      {mood === "worried" && (
        <path d="M 54,74 Q 60,70 66,74" fill="none" stroke="#7c2424" strokeWidth="1.7" strokeLinecap="round" />
      )}
      {mood === "calm" && (
        <path d="M 54,72 Q 60,75 66,72" fill="none" stroke="#7c2424" strokeWidth="1.6" strokeLinecap="round" />
      )}

      {/* Contextual Gesture / Prop per Mood */}
      {mood === "calm" && (
        <g>
          {/* Open Archival Ledger */}
          <polygon points="24,116 56,111 58,136 26,140" fill="#f4ebd9" stroke="#6e501e" strokeWidth="1" />
          <polygon points="56,111 88,116 86,140 58,136" fill="#e5d6b8" stroke="#6e501e" strokeWidth="1" />
          <line x1="32" y1="120" x2="50" y2="117" stroke="#8a7456" strokeWidth="1" />
          <line x1="64" y1="117" x2="80" y2="120" stroke="#8a7456" strokeWidth="1" />
        </g>
      )}
      {mood === "happy" && (
        <g>
          {/* Raised Brass Pocket Watch */}
          <circle cx="92" cy="108" r="10" fill="#c89d54" stroke="#5c3e12" strokeWidth="1.2" />
          <circle cx="92" cy="108" r="7.5" fill="#fffdf8" />
          <line x1="92" y1="108" x2="92" y2="103" stroke="#1a1510" strokeWidth="1.2" />
          <line x1="92" y1="108" x2="96" y2="108" stroke="#7c2424" strokeWidth="1.2" />
        </g>
      )}
      {mood === "pinpoint" && (
        <g>
          {/* Held Magnifying Glass with Cyan Spark */}
          <circle cx="90" cy="104" r="11" fill="#bae6fd" fillOpacity="0.35" stroke="#ebd09b" strokeWidth="2.2" />
          <line x1="82" y1="112" x2="73" y2="125" stroke="#4a2314" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="90" cy="104" r="3" fill="#fef08a" />
        </g>
      )}
      {mood === "worried" && (
        <g>
          {/* Hand raised toward spectacles */}
          <ellipse cx="83" cy="70" rx="5.5" ry="7" fill={`url(#${skinId})`} stroke="#b38466" strokeWidth="1" />
        </g>
      )}
    </svg>
  );
});

/* --------------------------------------------------------------------------- Relic Stamp Icons (Modal) */
const CatchPixelArt = memo(function CatchPixelArt({ catchId }: { catchId: CatchId }) {
  switch (catchId) {
    case "watch":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#240e0e" />
          <rect x="10" y="2" width="4" height="2" fill="#c89d54" />
          <rect x="7" y="6" width="10" height="12" fill="#c89d54" />
          <rect x="8" y="8" width="8" height="8" fill="#f4ebd9" />
          <rect x="11" y="9" width="2" height="3" fill="#991b1b" />
          <rect x="13" y="12" width="2" height="2" fill="#991b1b" />
        </svg>
      );
    case "cog":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#12211c" />
          <rect x="10" y="3" width="4" height="18" fill="#856028" />
          <rect x="3" y="10" width="18" height="4" fill="#856028" />
          <rect x="6" y="6" width="12" height="12" fill="#c89d54" />
          <rect x="8" y="8" width="8" height="8" fill="#f3d999" />
          <rect x="10" y="10" width="4" height="4" fill="#12211c" />
        </svg>
      );
    case "sonic":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#12211c" />
          <rect x="16" y="4" width="4" height="4" fill="#5ec4b6" />
          <rect x="14" y="6" width="2" height="2" fill="#f3d999" />
          <rect x="11" y="9" width="4" height="4" fill="#cbd5e1" />
          <rect x="8" y="12" width="4" height="4" fill="#94a3b8" />
          <rect x="5" y="15" width="4" height="4" fill="#c89d54" />
        </svg>
      );
    case "sleigh":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#181412" />
          <rect x="16" y="5" width="2" height="12" fill="#f3d999" />
          <rect x="15" y="8" width="4" height="6" fill="#5ec4b6" />
          <rect x="6" y="7" width="3" height="8" fill="#7c2424" />
          <rect x="6" y="13" width="8" height="3" fill="#991b1b" />
          <rect x="4" y="16" width="15" height="2" fill="#c89d54" />
        </svg>
      );
    case "seal":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#1b1410" />
          <rect x="6" y="6" width="12" height="12" fill="#7c2424" />
          <rect x="8" y="8" width="8" height="8" fill="#f3d999" />
          <rect x="10" y="10" width="4" height="4" fill="#c89d54" />
        </svg>
      );
    case "bluebox":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#0e1726" />
          <rect x="11" y="1" width="2" height="2" fill="#fef3c7" />
          <rect x="7" y="3" width="10" height="2" fill="#1d4ed8" />
          <rect x="6" y="5" width="12" height="2" fill="#0f172a" />
          <rect x="7" y="5" width="10" height="1" fill="#f8fafc" />
          <rect x="6" y="7" width="12" height="14" fill="#1e40af" />
          <rect x="8" y="8" width="3" height="3" fill="#e0f2fe" />
          <rect x="13" y="8" width="3" height="3" fill="#e0f2fe" />
          <rect x="8" y="12" width="3" height="3" fill="#f8fafc" />
          <rect x="5" y="21" width="14" height="2" fill="#172554" />
        </svg>
      );
  }
});

/* --------------------------------------------------------------------------- Railway Parcel Waybill (Mystery Card) */
function MysteryTicketCard({ card, slotting }: { card: Card; slotting: boolean }) {
  return (
    <article className={`tt-waybill k-${card.kind}${slotting ? " is-dispatching" : ""}`}>
      <div className="tt-waybill-eyelet" aria-hidden="true" />
      <header className="tt-waybill-head">
        <span className="tt-waybill-kind">{KINDS[card.kind].label}</span>
        <span className="tt-waybill-year">YEAR · ????</span>
      </header>

      <div className="tt-waybill-art">
        <PixelArt id={card.id} kind={card.kind} motif={card.motif} />
      </div>

      <div className="tt-waybill-body">
        <span className="tt-waybill-stamp">SPECIMEN TO FILE</span>
        <h3 className="tt-waybill-title">{card.title}</h3>
        <p className="tt-waybill-creator">{card.creator}</p>
      </div>
    </article>
  );
}

/* --------------------------------------------------------------------------- Compact Archive Card on Timeline */
function ArchivePlaque({
  card,
  highlight,
  neighborGlow,
  expanded,
  onToggle,
}: {
  card: Card;
  highlight: boolean;
  neighborGlow: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={`tt-timeline-card k-${card.kind}${highlight ? " is-illuminated" : ""}${
        neighborGlow ? " is-neighbor" : ""
      }`}
    >
      <button type="button" className="tt-tc-btn" onClick={onToggle} aria-expanded={expanded}>
        <div className="tt-tc-thumb">
          <PixelArt id={card.id} kind={card.kind} motif={card.motif} />
        </div>
        <div className="tt-tc-info">
          <div className="tt-tc-meta">
            <span className="tt-tc-year">{card.year}</span>
            <span className="tt-tc-kind">{KINDS[card.kind].label}</span>
            {highlight && <span className="tt-tc-filed-tag">FILED</span>}
          </div>
          <span className="tt-tc-title">{card.title}</span>
        </div>
      </button>

      {expanded && (
        <div className="tt-tc-drawer">
          <span>{card.creator}</span>
          <a href={sourceUrl(card)} target="_blank" rel="noreferrer">
            Archive Record ↗
          </a>
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------- Vintage Railway & Museum Poster Card */
function ExhibitionPoster({
  modeKey,
  plateNo,
  subtitle,
  title,
  description,
  ctaLabel,
  bestScore,
  featured = false,
  onSelect,
}: {
  modeKey: Mode;
  plateNo: string;
  subtitle: string;
  title: string;
  description: string;
  ctaLabel: string;
  bestScore: number;
  featured?: boolean;
  onSelect: (m: Mode) => void;
}) {
  const handleKey = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(modeKey);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      className={`tt-poster${featured ? " is-featured" : ""}`}
      onClick={() => onSelect(modeKey)}
      onKeyDown={handleKey}
      aria-label={`${title}: ${ctaLabel}`}
    >
      <div className="tt-poster-header">
        <span>{plateNo}</span>
        <span>{subtitle}</span>
      </div>

      <div className="tt-poster-art">
        <ModeArt mode={modeKey} />
      </div>

      <div className="tt-poster-body">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>

      <footer className="tt-poster-foot">
        <span className="tt-poster-cta">{ctaLabel}</span>
        {bestScore > 0 && <span className="tt-poster-record">BEST · {bestScore} AE</span>}
      </footer>
    </article>
  );
}

/* --------------------------------------------------------------------------- Main Game Component */
export function TimeTraveller() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [mode, setMode] = useState<Mode>("daily");

  // Catalogue filters
  const [deckKind, setDeckKind] = useState<DeckKind>("mixed");
  const [classicsOnly, setClassicsOnly] = useState(true);

  // Timeline & Cards
  const [anchors, setAnchors] = useState<Card[]>([]);
  const [queue, setQueue] = useState<Card[]>([]);
  const [currentCard, setCurrentCard] = useState<Card | null>(null);
  const [expandedPlaqueId, setExpandedPlaqueId] = useState<string | null>(null);

  // Range selection
  const [rangeStart, setRangeStart] = useState(0);
  const [rangeEnd, setRangeEnd] = useState(1);

  // Artron Energy (AE), Brass Seals & Tactile Animations
  const [artron, setArtron] = useState(0);
  const [shields, setShields] = useState(3);
  const [streak, setStreak] = useState(0);
  const [pinpointStreak, setPinpointStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);
  const [lastLinkCard, setLastLinkCard] = useState<Card | null>(null);
  const [vortexSurge, setVortexSurge] = useState(false);
  const [pinpointPhenomenon, setPinpointPhenomenon] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);

  // Round Accession Modal
  const [roundModal, setRoundModal] = useState<RoundResult | null>(null);
  const modalBtnRef = useRef<HTMLButtonElement>(null);

  // Chief Archivist Wren state & Curator's Ledger dialog
  const [wrenText, setWrenText] = useState(WREN_LINES.welcome);
  const [wrenMood, setWrenMood] = useState<Mood>("calm");
  const wrenDialogRef = useRef<HTMLDialogElement>(null);

  // Saved personal records
  const [bestArtron, setBestArtron] = useState<Partial<Record<Mode, number>>>({});
  const [dailyDone, setDailyDone] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (raw.bestArtron) setBestArtron(raw.bestArtron);
      if (raw.lastDaily === todayKey()) setDailyDone(true);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (roundModal) {
      modalBtnRef.current?.focus();
    }
  }, [roundModal]);

  const openWrenPopup = () => {
    wrenDialogRef.current?.showModal();
  };

  /* --------------------------------------------------------------------------- Start Expedition */
  const startGame = (selectedMode: Mode) => {
    const pool =
      selectedMode === "daily"
        ? cards.filter((c) => c.fame >= CLASSIC_FAME)
        : cards.filter((c) => (deckKind === "mixed" || c.kind === deckKind) && (!classicsOnly || c.fame >= CLASSIC_FAME));

    if (pool.length < 4) return;

    const rnd = selectedMode === "daily" ? seededRng(`uk-vortex-${todayKey()}`) : Math.random;
    const shuffled = shuffleWith(pool, rnd);

    setMode(selectedMode);
    setArtron(0);
    setShields(3);
    setStreak(0);
    setPinpointStreak(0);
    setHits(0);
    setLastPlacedId(null);
    setLastLinkCard(null);
    setExpandedPlaqueId(null);
    setRoundModal(null);
    setPinpointPhenomenon(false);
    setIsDispatching(false);
    setWrenMood("calm");

    if (selectedMode === "precision") {
      const pair = [shuffled[0], shuffled[1]].sort((a, b) => b.year - a.year);
      setAnchors(pair);
      setCurrentCard(shuffled[2]);
      setQueue(shuffled.slice(3));
      setRangeStart(1);
      setRangeEnd(1);
      setWrenText(WREN_LINES.precisionStart);
    } else {
      const seedTwo = [shuffled[0], shuffled[1]].sort((a, b) => b.year - a.year);
      const deckCards = selectedMode === "daily" ? shuffled.slice(2, 12) : shuffled.slice(2);
      setAnchors(seedTwo);
      setCurrentCard(deckCards[0] ?? null);
      setQueue(deckCards.slice(1));
      setRangeStart(0);
      setRangeEnd(2);
      setWrenText(selectedMode === "daily" ? WREN_LINES.dailyStart : WREN_LINES.endlessStart);
    }

    setScreen("play");
  };

  /* --------------------------------------------------------------------------- Timeline Bounds & Wren Reactions */
  const slotCount = anchors.length + 1;

  const getBounds = (s: number, e: number) => {
    const topYear = s === 0 ? 2026 : anchors[s - 1].year;
    const bottomYear = e === anchors.length ? 1100 : anchors[e].year;
    return { topYear, bottomYear };
  };

  const reactToWindowChange = (s: number, e: number) => {
    const { topYear, bottomYear } = getBounds(s, e);
    const span = topYear - bottomYear;
    if (span <= 60) {
      setWrenMood("pinpoint");
      setWrenText(pickLine(WREN_LINES.narrowAim, span + hits));
    } else if (span >= 450 && mode !== "precision") {
      setWrenMood("calm");
      setWrenText(pickLine(WREN_LINES.wideAim, span + hits));
    }
  };

  const selectSlot = (idx: number) => {
    setRangeStart(idx);
    setRangeEnd(idx);
    reactToWindowChange(idx, idx);
  };

  const widenWindow = () => {
    const ns = Math.max(0, rangeStart - 1);
    const ne = Math.min(slotCount - 1, rangeEnd + 1);
    setRangeStart(ns);
    setRangeEnd(ne);
    reactToWindowChange(ns, ne);
  };

  const narrowWindow = () => {
    let ns = rangeStart;
    let ne = rangeEnd;
    if (rangeEnd - rangeStart >= 2) {
      ns = rangeStart + 1;
      ne = rangeEnd - 1;
    } else if (rangeEnd > rangeStart) {
      ne = rangeEnd - 1;
    }
    setRangeStart(ns);
    setRangeEnd(ne);
    reactToWindowChange(ns, ne);
  };

  /* --------------------------------------------------------------------------- Commit Placement */
  const commitDrop = () => {
    if (!currentCard || roundModal || isDispatching) return;
    const { topYear, bottomYear } = getBounds(rangeStart, rangeEnd);
    const isHit = currentCard.year <= topYear && currentCard.year >= bottomYear;

    setIsDispatching(true);
    setTimeout(() => setIsDispatching(false), 380);

    let nextArtron = artron;
    let nextShields = shields;
    let nextStreak = streak;
    let nextPinpointStreak = pinpointStreak;
    let pendingGameOver = false;

    if (isHit) {
      const outcome = evaluateWindow(bottomYear, topYear, streak);
      nextStreak = streak + 1;
      nextPinpointStreak = outcome.isPinpoint ? pinpointStreak + 1 : 0;

      const chronovoreBonus = nextPinpointStreak > 0 && nextPinpointStreak % 3 === 0 ? 500 : 0;
      const totalEarned = outcome.ae + chronovoreBonus;

      nextArtron = artron + totalEarned;
      setArtron(nextArtron);
      setStreak(nextStreak);
      setPinpointStreak(nextPinpointStreak);
      setHits((h) => h + 1);
      setVortexSurge(true);
      setTimeout(() => setVortexSurge(false), 950);

      if (outcome.isPinpoint) {
        setWrenMood("pinpoint");
        setPinpointPhenomenon(true);
        setTimeout(() => setPinpointPhenomenon(false), 2600);
        setWrenText(
          `${pickLine(WREN_LINES.hitPinpoint, hits)} "${currentCard.title}" (${currentCard.year}) locked inside ${bottomYear}–${topYear} (+${totalEarned} AE).`
        );
      } else {
        setWrenMood("happy");
        setWrenText(
          `${pickLine(WREN_LINES.hitNormal, hits)} "${currentCard.title}" (${currentCard.year}) placed inside ${bottomYear}–${topYear} (+${totalEarned} AE).`
        );
      }

      if (mode !== "precision" && queue.length === 0) {
        pendingGameOver = true;
      }

      setRoundModal({
        isHit: true,
        isPinpoint: outcome.isPinpoint,
        catchId: outcome.catchId,
        catchName: outcome.catchName,
        tierLabel: outcome.tierLabel,
        emotionLabel: outcome.emotionLabel,
        pointsEarned: outcome.ae,
        chronovoreBonus,
        card: currentCard,
        windowText: `${bottomYear} – ${topYear}`,
        pendingGameOver,
      });
    } else {
      nextStreak = 0;
      nextPinpointStreak = 0;
      nextShields = shields - 1;
      setStreak(0);
      setPinpointStreak(0);
      setShields(nextShields);
      setWrenMood("worried");

      setWrenText(
        `${pickLine(WREN_LINES.miss, shields)} "${currentCard.title}" dates from ${currentCard.year}, outside ${bottomYear}–${topYear}.`
      );

      if (nextShields <= 0 || (mode !== "precision" && queue.length === 0)) {
        pendingGameOver = true;
      }

      setRoundModal({
        isHit: false,
        isPinpoint: false,
        catchId: "watch",
        catchName: "Fractured Mainspring",
        tierLabel: "MISFILED CARD · −1 SEAL",
        emotionLabel: "TIMELINE DISCREPANCY",
        pointsEarned: 0,
        chronovoreBonus: 0,
        card: currentCard,
        windowText: `${bottomYear} – ${topYear}`,
        pendingGameOver,
      });
    }

    setLastLinkCard(currentCard);
  };

  /* --------------------------------------------------------------------------- Advance After Modal */
  const advanceAfterModal = () => {
    if (!roundModal) return;
    const finishedCard = roundModal.card;
    const shouldEnd = roundModal.pendingGameOver;
    setRoundModal(null);

    if (shouldEnd) {
      finishRun(artron);
      return;
    }

    if (mode === "precision") {
      let pool = queue;
      if (pool.length < 3) {
        const customPool = cards.filter(
          (c) => (deckKind === "mixed" || c.kind === deckKind) && (!classicsOnly || c.fame >= CLASSIC_FAME)
        );
        pool = shuffleWith(customPool, Math.random);
      }
      const nextPair = [pool[0], pool[1]].sort((a, b) => b.year - a.year);
      setAnchors(nextPair);
      setCurrentCard(pool[2]);
      setQueue(pool.slice(3));
      setRangeStart(1);
      setRangeEnd(1);
      setLastPlacedId(null);
      return;
    }

    const nextAnchors = [...anchors, finishedCard].sort((a, b) => b.year - a.year);
    const [nextCard, ...restQueue] = queue;

    setAnchors(nextAnchors);
    setLastPlacedId(finishedCard.id);

    if (!nextCard) {
      finishRun(artron);
      return;
    }

    setCurrentCard(nextCard);
    setQueue(restQueue);

    const newSlots = nextAnchors.length + 1;
    const insertedAt = nextAnchors.findIndex((c) => c.id === finishedCard.id);
    setRangeStart(Math.max(0, insertedAt - 1));
    setRangeEnd(Math.min(newSlots - 1, insertedAt + 1));
  };

  const finishRun = (finalAe: number) => {
    const prev = bestArtron[mode] ?? 0;
    const updated = { ...bestArtron, [mode]: Math.max(prev, finalAe) };
    setBestArtron(updated);
    if (mode === "daily") setDailyDone(true);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          bestArtron: updated,
          lastDaily: mode === "daily" ? todayKey() : undefined,
        })
      );
    } catch {
      /* ignore */
    }

    setScreen("over");
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    // Native buttons already handle Enter/Space. A shell-level handler here
    // would activate the modal action twice when the focused button is used.
    if (roundModal) return;

    const target = e.target as HTMLElement | null;
    const isInteractiveTarget =
      target?.closest("button, a, input, select, textarea, summary, [contenteditable='true']") != null;
    if (isInteractiveTarget) return;
    if (screen !== "play") return;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const ns = Math.max(0, rangeStart - 1);
      const ne = Math.max(0, rangeEnd - 1);
      setRangeStart(ns);
      setRangeEnd(ne);
      reactToWindowChange(ns, ne);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const ns = Math.min(slotCount - 1, rangeStart + 1);
      const ne = Math.min(slotCount - 1, rangeEnd + 1);
      setRangeStart(ns);
      setRangeEnd(ne);
      reactToWindowChange(ns, ne);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      narrowWindow();
    } else if (e.key === "-") {
      e.preventDefault();
      widenWindow();
    }
  };

  const { topYear, bottomYear } =
    screen === "play" ? getBounds(rangeStart, rangeEnd) : { topYear: 2026, bottomYear: 1100 };
  const preview = evaluateWindow(bottomYear, topYear, streak);
  const lastPlacedIdx = lastPlacedId ? anchors.findIndex((a) => a.id === lastPlacedId) : -1;

  return (
    <div
      className={`tt-shell ${displaySerif.variable} ${reading.variable} ${mono.variable}`}
      onKeyDown={onKeyDown}
    >
      <style>{STYLES}</style>

      {/* Tier 1 Environment: Engraved Victorian Gentleman's Desk & Green Leather Blotter */}
      <GentlemanDeskBackdrop surge={vortexSurge} pinpoint={pinpointPhenomenon} />

      {/* ACCESSION STAMP MODAL */}
      {roundModal && (
        <div
          className="tt-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tt-rm-title"
        >
          <div
            className={`tt-accession-modal ${roundModal.isHit ? "is-hit" : "is-miss"}${
              roundModal.isPinpoint ? " is-pinpoint" : ""
            }`}
          >
            {/* Physical Archival Stamp Impression */}
            <div className="tt-stamp-seal" aria-hidden="true">
              {roundModal.isHit ? "ACCESSIONED · VERIFIED" : "DISCREPANCY · SEAL BROKEN"}
            </div>

            <span className="tt-rm-emotion">{roundModal.emotionLabel}</span>

            <div className="tt-rm-art">
              <CatchPixelArt catchId={roundModal.catchId} />
            </div>

            <h3 className="tt-rm-catch">{roundModal.catchName}</h3>
            <span className="tt-rm-tier">{roundModal.tierLabel}</span>

            <div id="tt-rm-title" className="tt-rm-big-score">
              {roundModal.isHit ? `+${roundModal.pointsEarned} AE` : "−1 BRASS SEAL"}
            </div>

            {roundModal.chronovoreBonus > 0 && (
              <div className="tt-rm-chronovore">
                ★ TRIPLE PINPOINT COMMISSION · +{roundModal.chronovoreBonus} AE
              </div>
            )}

            <p className="tt-rm-detail">
              <strong>{roundModal.card.title}</strong> ({roundModal.card.year})
              <br />
              <span>
                {roundModal.isHit
                  ? `Slotted cleanly inside ${roundModal.windowText}`
                  : `Outside slot ${roundModal.windowText}`}
              </span>
            </p>

            <button
              ref={modalBtnRef}
              type="button"
              className="tt-brass-btn is-full"
              onClick={advanceAfterModal}
            >
              {roundModal.pendingGameOver ? "CLOSE LEDGER →" : "NEXT SPECIMEN →"}
            </button>
          </div>
        </div>
      )}

      {/* Curator Wren's Field Notes Dialog */}
      <dialog ref={wrenDialogRef} className="tt-dialog" aria-labelledby="tt-wren-modal-title">
        <div className="tt-dialog-head">
          <div className="tt-dialog-avatar">
            <WrenPortrait mood={wrenMood} />
          </div>
          <div>
            <span className="tt-dialog-eyebrow">CURATOR&apos;S DESK · GALLERY IX</span>
            <h2 id="tt-wren-modal-title" className="tt-dialog-title">
              Archivist Evelyn Wren
            </h2>
          </div>
        </div>

        <p className="tt-dialog-msg">“{wrenText}”</p>

        {lastLinkCard && (
          <p className="tt-dialog-link">
            <a href={sourceUrl(lastLinkCard)} target="_blank" rel="noreferrer">
              Inspect {lastLinkCard.title} in the National Archive ↗
            </a>
          </p>
        )}

        <div className="tt-dialog-help">
          <strong>HOW TO CATALOGUE ON THE DESK</strong>
          <ul>
            <li>Click any dashed <strong>+</strong> slot between the cards to aim your chronometer.</li>
            <li>Narrower year gaps summon rarer British relics (≤ 25 yrs = <strong>The Blue Box</strong>, 5× AE).</li>
            <li>Click any filed card on the timeline to inspect its creator and archive record.</li>
          </ul>
        </div>

        <form method="dialog" className="tt-dialog-foot">
          <button className="tt-brass-btn">RETURN TO DESK</button>
        </form>
      </dialog>

      {/* Top Desk Bar (Play & Results Screens) */}
      {screen !== "menu" && (
        <header className="tt-station-bar">
          <div className="tt-station-brand">
            <span className="tt-station-seal">✦</span>
            <div>
              <strong>TIME TRAVELLER</strong>
              <span>{MODE_LABELS[mode]}</span>
            </div>
          </div>

          {screen === "play" && (
            <dl className="tt-hud">
              <div className="tt-stat">
                <dt>ARTRON</dt>
                <dd>{artron} AE</dd>
              </div>
              <div className="tt-stat">
                <dt>CHAIN</dt>
                <dd>{streak}×</dd>
              </div>
              <div className="tt-stat">
                <dt>SEALS</dt>
                <dd className="tt-seals" aria-label={`${shields} of 3 brass seals intact`}>
                  {"◈".repeat(shields) + "◇".repeat(3 - shields)}
                </dd>
              </div>
              {mode === "daily" && (
                <div className="tt-stat">
                  <dt>CARDS</dt>
                  <dd>{queue.length + 1}</dd>
                </div>
              )}
            </dl>
          )}

          <div className="tt-bar-actions">
            <button type="button" className="tt-ghost-btn" onClick={openWrenPopup}>
              CURATOR
            </button>
            <button type="button" className="tt-ghost-btn" onClick={() => setScreen("menu")}>
              DESK LOBBY
            </button>
          </div>
        </header>
      )}

      {/* =====================================================================
          1. GENTLEMAN'S STUDY DESK LOBBY (START SCREEN — UNCHANGED COMPOSITION)
         ===================================================================== */}
      {screen === "menu" && (
        <main className="tt-lobby">
          <header className="tt-lobby-head">
            <div className="tt-lobby-titleblock">
              <div className="tt-plaque-eyebrow">
                <span>THE BRITISH TIME MUSEUM</span>
                <span aria-hidden="true">·</span>
                <span>1136–2023</span>
              </div>
              <h1 className="tt-grand-title">Time Traveller</h1>
              <p className="tt-grand-lead">
                Nine centuries of British literature, painting, music, theatre and cinema laid out across the curator&apos;s desk.
              </p>
            </div>

            <button
              type="button"
              className="tt-curator-card"
              onClick={openWrenPopup}
              aria-label="Speak with Chief Archivist Wren"
            >
              <div className="tt-curator-frame">
                <WrenPortrait mood={wrenMood} />
              </div>
              <div className="tt-curator-note">
                <span className="tt-curator-role">CHIEF ARCHIVIST EVELYN WREN</span>
                <p>“{wrenText}”</p>
                <span className="tt-curator-link">Open curator&apos;s ledger →</span>
              </div>
            </button>
          </header>

          {/* Three Lithograph Railway & Museum Exhibition Cards */}
          <section className="tt-posters-grid" aria-label="Choose an exhibition mode">
            <ExhibitionPoster
              modeKey="daily"
              plateNo="PLATFORM 01"
              subtitle={`SEED · ${todayKey()}`}
              title="The Daily Express"
              description="Ten shared works departing today. Lock tight chronometer gaps to summon The Blue Box."
              ctaLabel={dailyDone ? "BOARD AGAIN →" : "BOARD EXPRESS →"}
              bestScore={bestArtron.daily ?? 0}
              featured
              onSelect={startGame}
            />

            <ExhibitionPoster
              modeKey="precision"
              plateNo="SIGNAL BOX 02"
              subtitle="1-BETWEEN-2"
              title="Paradox Signal"
              description="Two archive cards on the desk, one mystery parcel. Slot it before, between, or after."
              ctaLabel="SET POINTS →"
              bestScore={bestArtron.precision ?? 0}
              onSelect={startGame}
            />

            <ExhibitionPoster
              modeKey="endless"
              plateNo="GALLERY 03"
              subtitle="CURATOR'S RUN"
              title="The Grand Archive"
              description="Build a chronological spine of British works before your three Brass Seals fracture."
              ctaLabel="ENTER GALLERY →"
              bestScore={bestArtron.endless ?? 0}
              onSelect={startGame}
            />
          </section>

          {/* Mahogany Card-Catalogue Filter Drawer */}
          <section className="tt-catalogue-drawer" aria-label="Archive collection filters">
            <div className="tt-catalogue-top">
              <span className="tt-catalogue-label">ARCHIVE COLLECTION (PARADOX SIGNAL &amp; GRAND ARCHIVE)</span>
              <label className="tt-catalogue-check">
                <input
                  type="checkbox"
                  checked={classicsOnly}
                  onChange={(e) => setClassicsOnly(e.target.checked)}
                />
                <span>Canonical classics only (uncheck for deep cuts)</span>
              </label>
            </div>

            <div className="tt-catalogue-tabs" role="radiogroup" aria-label="Collection department">
              {(["mixed", ...KIND_ORDER] as DeckKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={deckKind === k}
                  className={`tt-cat-tab${deckKind === k ? " is-active" : ""}`}
                  onClick={() => setDeckKind(k)}
                >
                  {k === "mixed" ? `Complete Archive (${cards.length})` : KINDS[k].plural}
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* =====================================================================
          2. COMPACT DESK BOARD: MYSTERY CARD + CARD TIMELINE (PLAY SCREEN)
         ===================================================================== */}
      {screen === "play" && currentCard && (
        <main className="tt-play">
          {/* Live Curator Wren Reaction Strip */}
          <button
            type="button"
            className={`tt-live-wren is-${wrenMood}`}
            onClick={openWrenPopup}
            aria-label="Archivist Evelyn Wren's live commentary"
          >
            <div className="tt-live-wren-avatar">
              <WrenPortrait mood={wrenMood} />
            </div>
            <div className="tt-live-wren-copy">
              <span className="tt-live-wren-tag">ARCHIVIST WREN</span>
              <p>“{wrenText}”</p>
            </div>
          </button>

          <div className="tt-play-workspace">
            <section className="tt-desk-col" aria-label="Card to place">
              <MysteryTicketCard card={currentCard} slotting={isDispatching} />

              <div className="tt-chronometer">
                <div className="tt-chrono-readout">
                  <span>SELECTED GAP</span>
                  <strong>
                    {bottomYear} — {topYear}
                  </strong>
                  <em>
                    {preview.catchName} (+{preview.ae} AE)
                  </em>
                </div>

                {mode !== "precision" && (
                  <div className="tt-chrono-adjust">
                    <button
                      type="button"
                      className="tt-ghost-btn is-sm"
                      onClick={narrowWindow}
                      disabled={rangeStart === rangeEnd}
                    >
                      NARROW +
                    </button>
                    <button
                      type="button"
                      className="tt-ghost-btn is-sm"
                      onClick={widenWindow}
                      disabled={rangeStart === 0 && rangeEnd === slotCount - 1}
                    >
                      WIDEN −
                    </button>
                  </div>
                )}

                <button type="button" className="tt-brass-btn is-full" onClick={commitDrop}>
                  PLACE CARD IN SLOT →
                </button>
              </div>
            </section>

            <section className="tt-gallery-shaft" aria-label="Chronological archive cards, newest at top">
              <div className="tt-shaft-head">
                <span>▲ PRESENT (2026)</span>
                <span>CLICK A DASHED + SLOT BETWEEN CARDS</span>
              </div>

              <div className="tt-ruler-track">
                {Array.from({ length: slotCount }).map((_, idx) => {
                  const isSelected = idx >= rangeStart && idx <= rangeEnd;
                  const anchorBelow = anchors[idx];
                  const { topYear: sTop, bottomYear: sBot } = getBounds(idx, idx);
                  const isJustPlaced = Boolean(anchorBelow && lastPlacedId === anchorBelow.id);
                  const isNeighbor =
                    lastPlacedIdx !== -1 && (idx === lastPlacedIdx - 1 || idx === lastPlacedIdx + 1);

                  return (
                    <div key={idx} className="tt-ruler-row">
                      <div
                        className={`tt-axis-col${isSelected ? " is-aimed" : ""}${
                          isJustPlaced ? " is-illuminated-axis" : ""
                        }`}
                        aria-hidden="true"
                      >
                        <span className="tt-axis-tick" />
                        <span className="tt-axis-year">{sTop}</span>
                      </div>

                      <div className="tt-ruler-content">
                        <button
                          type="button"
                          className={`tt-drop-slot${isSelected ? " is-selected" : ""}`}
                          onClick={() => selectSlot(idx)}
                          aria-pressed={isSelected}
                        >
                          <span className="tt-slot-plus" aria-hidden="true">
                            +
                          </span>
                          <span className="tt-slot-label">
                            {isSelected
                              ? `TARGET SLOT · ${sBot} — ${sTop}`
                              : `PLACE HERE · ${sBot} — ${sTop}`}
                          </span>
                        </button>

                        {anchorBelow && (
                          <ArchivePlaque
                            card={anchorBelow}
                            highlight={isJustPlaced}
                            neighborGlow={isNeighbor}
                            expanded={expandedPlaqueId === anchorBelow.id}
                            onToggle={() =>
                              setExpandedPlaqueId((prev) => (prev === anchorBelow.id ? null : anchorBelow.id))
                            }
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
                <div className="tt-shaft-foot">▼ ORIGIN (1100 AD)</div>
              </div>
            </section>
          </div>
        </main>
      )}

      {/* =====================================================================
          3. ARCHIVAL LEDGER (RESULTS SCREEN)
         ===================================================================== */}
      {screen === "over" && (
        <section className="tt-ledger">
          <span className="tt-plaque-eyebrow">EXHIBITION LEDGER CLOSED</span>
          <h2>{MODE_LABELS[mode]}</h2>
          <p className="tt-ledger-sub">“{wrenText}”</p>
          <div className="tt-ledger-grid">
            <div>
              <span>ARTRON RECORDED</span>
              <strong>{artron} AE</strong>
            </div>
            <div>
              <span>CARDS PLACED</span>
              <strong>{hits}</strong>
            </div>
            <div>
              <span>DESK RECORD</span>
              <strong>{bestArtron[mode] ?? artron} AE</strong>
            </div>
          </div>
          <div className="tt-ledger-actions">
            <button type="button" className="tt-brass-btn" onClick={() => startGame(mode)}>
              NEW EXPEDITION →
            </button>
            <button type="button" className="tt-ghost-btn" onClick={() => setScreen("menu")}>
              RETURN TO LOBBY
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------- Styles */
const STYLES = `
.tt-shell {
  --walnut: #1c110a;
  --walnut-d: #120b06;
  --mahogany: #26170f;
  --leather: #11261f;
  --leather-d: #0b1914;
  --brass: #c89d54;
  --brass-l: #ebd09b;
  --brass-d: #6e501e;
  --parchment: #f4ebd9;
  --parchment-d: #e5d6b8;
  --ink: #1a1510;
  --crimson: #7c2424;
  --emerald: #1d5c4b;

  width: 100%;
  max-width: 100%;
  font-family: var(--tt-text), system-ui, sans-serif;
  color: #f3ece0;
  background:
    repeating-linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.015) 0px,
      rgba(255, 255, 255, 0.015) 2px,
      transparent 2px,
      transparent 16px
    ),
    radial-gradient(circle at 50% 20%, #2e1c11 0%, #190f08 65%, #0f0905 100%);
  padding: 28px 26px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-height: 700px;
  position: relative;
  overflow-x: hidden;
  border: 2px solid var(--brass-d);
  box-shadow:
    inset 0 0 0 1px rgba(235, 208, 155, 0.14),
    0 24px 60px rgba(0, 0, 0, 0.8);
}
.tt-shell *, .tt-shell *::before, .tt-shell *::after { box-sizing: border-box; }

/* ---------------- Tier 1 Environment: Engraved Victorian Desk ---------------- */
.tt-desk-surface {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  transition: filter 0.6s ease;
}
.tt-desk-surface.is-surge { filter: brightness(1.14); }
.tt-desk-surface.is-pinpoint { filter: brightness(1.22) saturate(1.1); }

.tt-leather-blotter {
  position: absolute;
  inset: 14px;
  background:
    radial-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 0) 0 0 / 6px 6px,
    radial-gradient(circle at 50% 18%, #18362c 0%, #0f231c 65%, #091611 100%);
  border: 1px solid rgba(200, 157, 84, 0.45);
  box-shadow:
    inset 0 0 0 4px rgba(11, 25, 20, 0.88),
    inset 0 0 0 5px rgba(200, 157, 84, 0.3),
    0 10px 30px rgba(0, 0, 0, 0.65);
}

.tt-blotter-corner {
  position: absolute;
  width: 24px;
  height: 24px;
  border-color: rgba(235, 208, 155, 0.45);
  border-style: solid;
}
.tt-blotter-corner.is-tl { top: 8px; left: 8px; border-width: 1.5px 0 0 1.5px; }
.tt-blotter-corner.is-tr { top: 8px; right: 8px; border-width: 1.5px 1.5px 0 0; }
.tt-blotter-corner.is-bl { bottom: 8px; left: 8px; border-width: 0 0 1.5px 1.5px; }
.tt-blotter-corner.is-br { bottom: 8px; right: 8px; border-width: 0 1.5px 1.5px 0; }

.tt-desk-prop {
  position: absolute;
  width: 108px;
  height: 108px;
  opacity: 0.94;
  filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.78));
}
.tt-desk-prop.is-tl { top: 2px; left: 2px; }
.tt-desk-prop.is-tr { top: 2px; right: 2px; }
.tt-desk-prop.is-bl { bottom: 2px; left: 2px; }
.tt-desk-prop.is-br { bottom: 2px; right: 2px; }

/* Pinpoint Temporal Phenomenon */
.tt-temporal-phenomenon {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 440px;
  height: 440px;
  transform: translate(-50%, -50%);
  animation: tt-phenomenon-fade 2.6s ease-out forwards;
}
.tt-astrolabe-ring-outer {
  transform-origin: 200px 200px;
  animation: tt-spin-cw 12s linear infinite;
}
.tt-astrolabe-ring-inner {
  transform-origin: 200px 200px;
  animation: tt-spin-ccw 9s linear infinite;
}
@keyframes tt-spin-cw { to { transform: rotate(360deg); } }
@keyframes tt-spin-ccw { to { transform: rotate(-360deg); } }
@keyframes tt-phenomenon-fade {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(0.85); }
  18% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
  80% { opacity: 0.9; }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(1.06); }
}

/* ---------------- Buttons & Controls ---------------- */
.tt-brass-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 15px;
  border: 1px solid var(--brass-l);
  cursor: pointer;
  font: 700 11px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink);
  background: linear-gradient(180deg, #dfc084 0%, #c29548 100%);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.45);
  transition: transform 0.12s ease, filter 0.12s ease;
}
.tt-brass-btn:hover:not(:disabled) { filter: brightness(1.07); transform: translateY(-1px); }
.tt-brass-btn:active:not(:disabled) { transform: translateY(1px); }
.tt-brass-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.tt-brass-btn.is-full { width: 100%; }

.tt-ghost-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px 11px;
  border: 1px solid rgba(200, 157, 84, 0.45);
  background: rgba(28, 17, 10, 0.85);
  color: var(--brass-l);
  cursor: pointer;
  font: 500 10.5px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.tt-ghost-btn:hover:not(:disabled) {
  border-color: var(--brass-l);
  background: rgba(43, 29, 21, 0.95);
}
.tt-ghost-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.tt-ghost-btn.is-sm { padding: 7px 8px; font-size: 10px; }

/* ---------------- Top Desk Bar (Play / Results) ---------------- */
.tt-station-bar, .tt-lobby, .tt-play, .tt-ledger { position: relative; z-index: 2; }

.tt-station-bar {
  max-width: 720px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  padding: 10px 14px;
  background: rgba(28, 17, 10, 0.94);
  border: 1px solid var(--brass-d);
}
.tt-station-brand { display: flex; align-items: center; gap: 10px; }
.tt-station-seal {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border: 1px solid var(--brass);
  color: var(--brass-l);
  font-size: 12px;
}
.tt-station-brand strong {
  display: block;
  font: 700 17px/1 var(--tt-display), Georgia, serif;
  color: var(--brass-l);
}
.tt-station-brand span {
  display: block;
  font: 500 10px/1.2 var(--tt-mono), monospace;
  color: #a8b5af;
  text-transform: uppercase;
}

.tt-hud { display: flex; gap: 16px; margin: 0; }
.tt-stat dt { font: 500 9px/1 var(--tt-mono), monospace; color: #9aa8a2; letter-spacing: 0.06em; }
.tt-stat dd { margin: 3px 0 0; font: 700 13.5px/1 var(--tt-mono), monospace; color: var(--parchment); }
.tt-seals { color: var(--brass-l) !important; letter-spacing: 2px; }
.tt-bar-actions { display: flex; gap: 8px; }

/* ===========================================================================
   1. GENTLEMAN'S STUDY DESK LOBBY (START SCREEN)
   =========================================================================== */
.tt-lobby {
  max-width: 960px;
  width: 100%;
  min-width: 0;
  margin: 0 auto;
  padding: 6px 12px;
  display: flex;
  flex-direction: column;
  gap: 22px;
  flex: 1;
}

.tt-lobby-head {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.05fr);
  gap: 20px;
  align-items: center;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(200, 157, 84, 0.3);
}
.tt-lobby-titleblock { min-width: 0; }

.tt-plaque-eyebrow {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  font: 500 10px/1.2 var(--tt-mono), monospace;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--brass);
}
.tt-grand-title {
  margin: 6px 0;
  font: 700 clamp(32px, 4.4vw, 48px)/1 var(--tt-display), Georgia, serif;
  color: var(--parchment);
}
.tt-grand-lead {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.5;
  color: #cbd5d0;
  max-width: 46ch;
}

/* Integrated Chief Archivist Wren Card */
.tt-curator-card {
  min-width: 0;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  text-align: left;
  cursor: pointer;
  background: rgba(28, 17, 10, 0.92);
  border: 1px solid var(--brass-d);
  color: var(--parchment);
  transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
}
.tt-curator-card:hover {
  border-color: var(--brass);
  background: rgba(38, 23, 15, 0.97);
  transform: translateY(-1px);
}
.tt-curator-frame {
  width: 68px;
  height: 80px;
  flex: none;
  border: 2px solid var(--brass);
  background: #0c1915;
  overflow: hidden;
  box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.6);
}
.tt-curator-frame svg {
  width: 100%;
  height: 100%;
  display: block;
}
.tt-curator-note { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.tt-curator-role {
  font: 700 9.5px/1 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--brass);
}
.tt-curator-note p {
  margin: 0;
  font: italic 600 14.5px/1.35 var(--tt-display), Georgia, serif;
  color: var(--parchment);
}
.tt-curator-link {
  font: 500 10px/1 var(--tt-mono), monospace;
  color: #93c5b7;
  margin-top: 2px;
}

/* Three Lithograph Exhibition Cards */
.tt-posters-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  width: 100%;
  min-width: 0;
}

.tt-poster {
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  user-select: none;
  background: var(--parchment);
  color: var(--ink);
  border: 2px solid var(--brass-d);
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.52);
  transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
}
.tt-poster.is-featured { border-color: var(--brass); }
.tt-poster:hover,
.tt-poster:focus-visible {
  outline: none;
  transform: translateY(-4px);
  border-color: var(--brass-l);
  box-shadow: 0 18px 34px rgba(0, 0, 0, 0.72);
}

.tt-poster-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  background: var(--mahogany);
  color: var(--brass-l);
  font: 500 9px/1 var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  border-bottom: 1px solid var(--brass-d);
}

.tt-poster-art {
  width: 100%;
  background: #0e1714;
  border-bottom: 2px solid var(--mahogany);
  overflow: hidden;
}
.tt-poster-art svg {
  display: block;
  width: 100%;
  max-width: 100%;
  aspect-ratio: 320 / 200;
  height: auto;
  transition: transform 0.35s ease;
}
.tt-poster:hover .tt-poster-art svg { transform: scale(1.03); }

.tt-poster-body {
  padding: 13px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}
.tt-poster-body h2 {
  margin: 0;
  font: 700 21px/1.1 var(--tt-display), Georgia, serif;
  color: var(--mahogany);
}
.tt-poster-body p {
  margin: 0;
  font-size: 13px;
  line-height: 1.42;
  color: #3d3328;
}

.tt-poster-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 14px;
  background: var(--parchment-d);
  border-top: 1px solid rgba(110, 80, 30, 0.25);
}
.tt-poster-cta {
  font: 700 10.5px/1 var(--tt-mono), monospace;
  letter-spacing: 0.05em;
  color: var(--crimson);
}
.tt-poster:hover .tt-poster-cta { text-decoration: underline; }
.tt-poster-record {
  font: 500 9.5px/1 var(--tt-mono), monospace;
  color: #5c4932;
}

/* Mahogany Card-Catalogue Filter Drawer */
.tt-catalogue-drawer {
  padding: 12px 14px;
  background: rgba(28, 17, 10, 0.88);
  border: 1px solid rgba(200, 157, 84, 0.32);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.tt-catalogue-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.tt-catalogue-label {
  font: 500 9.5px/1.2 var(--tt-mono), monospace;
  letter-spacing: 0.07em;
  color: var(--brass);
}
.tt-catalogue-check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #dcd4c6;
  cursor: pointer;
}
.tt-catalogue-check input { width: 15px; height: 15px; accent-color: var(--brass); }

.tt-catalogue-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.tt-cat-tab {
  padding: 6px 10px;
  border: 1px solid rgba(200, 157, 84, 0.32);
  background: rgba(14, 27, 23, 0.85);
  color: #d6cec0;
  cursor: pointer;
  font: 500 10.5px/1.1 var(--tt-mono), monospace;
}
.tt-cat-tab:hover { border-color: var(--brass); }
.tt-cat-tab.is-active {
  background: var(--parchment);
  color: var(--mahogany);
  border-color: var(--brass-l);
  font-weight: 700;
}

/* ===========================================================================
   2. COMPACT DESK BOARD: WREN COMMENTARY + MYSTERY CARD + TIMELINE (PLAY)
   =========================================================================== */
.tt-play {
  max-width: 720px;
  width: 100%;
  min-width: 0;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  min-height: 0;
}

/* Live Curator Wren Strip on Play Screen */
.tt-live-wren {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  text-align: left;
  cursor: pointer;
  background: rgba(28, 17, 10, 0.92);
  border: 1px solid var(--brass-d);
  color: var(--parchment);
  transition: border-color 0.2s ease, background 0.2s ease;
}
.tt-live-wren:hover { border-color: var(--brass); background: rgba(38, 23, 15, 0.96); }
.tt-live-wren.is-pinpoint { border-color: #7dd3fc; box-shadow: 0 0 16px rgba(125, 211, 252, 0.22); }
.tt-live-wren.is-happy { border-color: var(--brass-l); }
.tt-live-wren.is-worried { border-color: #b91c1c; }

.tt-live-wren-avatar {
  width: 44px;
  height: 52px;
  flex: none;
  border: 1.5px solid var(--brass);
  background: #0c1915;
  overflow: hidden;
}
.tt-live-wren-avatar svg { width: 100%; height: 100%; display: block; }
.tt-live-wren-copy { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.tt-live-wren-tag {
  font: 700 9px/1 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--brass);
}
.tt-live-wren-copy p {
  margin: 0;
  font: italic 600 13.5px/1.3 var(--tt-display), Georgia, serif;
  color: var(--parchment);
}

.tt-play-workspace {
  display: grid;
  grid-template-columns: 210px minmax(0, 1fr);
  gap: 18px;
  flex: 1;
  min-height: 0;
}

.tt-desk-col { display: flex; flex-direction: column; gap: 12px; min-width: 0; }

/* Mystery Card to Place (Tier 2 Pixel Art Plate inside Parchment Waybill) */
.tt-waybill {
  --k: #334155;
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--parchment);
  color: var(--ink);
  border: 2px solid var(--brass);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.55);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease;
}
.tt-waybill.is-dispatching {
  transform: translateX(48px) scale(0.94);
  opacity: 0.35;
}
.tt-waybill.k-book { --k: #7c2424; }
.tt-waybill.k-art { --k: #8f5d16; }
.tt-waybill.k-music { --k: #1e4268; }
.tt-waybill.k-stage { --k: #5c1d48; }
.tt-waybill.k-film { --k: #283033; }

.tt-waybill-eyelet {
  width: 9px;
  height: 9px;
  margin: 6px auto 0;
  border-radius: 50%;
  background: var(--leather);
  border: 2px solid var(--brass);
}
.tt-waybill-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 5px 9px;
  border-bottom: 1px dashed rgba(110, 80, 30, 0.4);
}
.tt-waybill-kind {
  padding: 2px 6px;
  font: 700 9px/1 var(--tt-mono), monospace;
  text-transform: uppercase;
  color: #fff;
  background: var(--k);
}
.tt-waybill-year {
  font: 700 10.5px/1 var(--tt-mono), monospace;
  color: var(--mahogany);
}
.tt-waybill-art {
  background: #0e1714;
  border-top: 1px solid var(--brass-d);
  border-bottom: 2px solid var(--k);
}
.tt-waybill-art svg {
  display: block;
  width: 100%;
  aspect-ratio: 120 / 75;
  height: auto;
  image-rendering: pixelated;
}
.tt-waybill-body {
  padding: 9px 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tt-waybill-stamp {
  font: 700 8.5px/1 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--crimson);
}
.tt-waybill-title {
  margin: 0;
  font: 700 17px/1.15 var(--tt-display), Georgia, serif;
  color: var(--ink);
}
.tt-waybill-creator {
  margin: 0;
  font-size: 12px;
  color: #4d3f30;
}

/* Brass Chronometer Lock */
.tt-chronometer {
  padding: 10px;
  background: rgba(28, 17, 10, 0.94);
  border: 1px solid var(--brass-d);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tt-chrono-readout { display: flex; flex-direction: column; gap: 3px; }
.tt-chrono-readout span { font: 500 9px/1 var(--tt-mono), monospace; color: #a8b5af; letter-spacing: 0.06em; }
.tt-chrono-readout strong { font: 700 16px/1.15 var(--tt-mono), monospace; color: var(--brass-l); }
.tt-chrono-readout em { font: 500 10.5px/1.2 var(--tt-mono), monospace; font-style: normal; color: #8fd3c1; }
.tt-chrono-adjust { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }

/* Chronological Card Spine */
.tt-gallery-shaft {
  background: rgba(11, 22, 18, 0.88);
  border: 1px solid rgba(200, 157, 84, 0.35);
  overflow-y: auto;
  max-height: 540px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.tt-shaft-head, .tt-shaft-foot {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font: 500 9px/1.2 var(--tt-mono), monospace;
  letter-spacing: 0.05em;
  color: #a8b5af;
}

.tt-ruler-track {
  display: flex;
  flex-direction: column;
  max-width: 400px;
  width: 100%;
  margin: 0 auto;
}
.tt-ruler-row {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 10px;
  align-items: stretch;
}
.tt-axis-col {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-end;
  padding-right: 9px;
  border-right: 2px solid var(--brass-d);
  transition: border-color 0.25s ease, background 0.25s ease;
}
.tt-axis-col.is-aimed {
  border-right-color: #6ee7b7;
  background: linear-gradient(90deg, transparent, rgba(110, 231, 183, 0.14));
}
.tt-axis-col.is-illuminated-axis {
  border-right-color: var(--brass-l);
  background: linear-gradient(90deg, transparent, rgba(235, 208, 155, 0.22));
}
.tt-axis-tick {
  position: absolute;
  right: -2px;
  bottom: 18px;
  width: 8px;
  height: 2px;
  background: var(--brass);
}
.tt-axis-year {
  font: 700 10.5px/1 var(--tt-mono), monospace;
  color: var(--brass-l);
  padding-bottom: 14px;
}

.tt-ruler-content {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 4px 0;
  min-width: 0;
}

/* Prominent Dashed Card-Drop Slots with "+" */
.tt-drop-slot {
  width: 100%;
  padding: 8px 10px;
  cursor: pointer;
  border: 2px dashed rgba(217, 178, 111, 0.52);
  background: rgba(244, 235, 217, 0.05);
  color: #e6dcc8;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font: 700 10.5px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.04em;
  transition: transform 0.12s ease, background 0.12s ease, border-color 0.12s ease;
}
.tt-slot-plus {
  width: 18px;
  height: 18px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid rgba(235, 208, 155, 0.65);
  background: rgba(28, 17, 10, 0.8);
  color: var(--brass-l);
  font: 700 13px/1 var(--tt-mono), monospace;
}
.tt-drop-slot:hover {
  border-color: var(--brass-l);
  background: rgba(200, 157, 84, 0.18);
  color: #fff;
  transform: translateY(-1px);
}
.tt-drop-slot:hover .tt-slot-plus {
  background: var(--brass);
  color: var(--ink);
}
.tt-drop-slot.is-selected {
  border: 2px dashed #6ee7b7;
  background: rgba(29, 92, 75, 0.55);
  color: #ecfdf5;
  box-shadow: 0 0 0 2px rgba(110, 231, 183, 0.22);
}
.tt-drop-slot.is-selected .tt-slot-plus {
  border-color: #a7f3d0;
  background: #6ee7b7;
  color: #06281e;
}

/* Compact Timeline Archive Card + Physical Slotting Animation */
.tt-timeline-card {
  --k: #334155;
  display: flex;
  flex-direction: column;
  background: var(--parchment);
  color: var(--ink);
  border: 1px solid var(--brass-d);
  border-left: 5px solid var(--k);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.42);
  transition: box-shadow 0.35s ease, border-color 0.35s ease;
}
.tt-timeline-card.k-book { --k: #7c2424; }
.tt-timeline-card.k-art { --k: #8f5d16; }
.tt-timeline-card.k-music { --k: #1e4268; }
.tt-timeline-card.k-stage { --k: #5c1d48; }
.tt-timeline-card.k-film { --k: #283033; }

.tt-timeline-card.is-neighbor {
  border-color: rgba(235, 208, 155, 0.75);
  box-shadow: 0 0 12px rgba(200, 157, 84, 0.24);
}
.tt-timeline-card.is-illuminated {
  border-color: var(--brass-l);
  box-shadow:
    0 0 0 2px rgba(235, 208, 155, 0.72),
    0 0 24px rgba(200, 157, 84, 0.55);
  animation: tt-card-slot-in 0.75s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes tt-card-slot-in {
  0% {
    opacity: 0;
    transform: translateX(-28px) scale(1.04);
    filter: brightness(1.35);
  }
  60% {
    opacity: 1;
    transform: translateX(3px) scale(1.01);
  }
  100% {
    opacity: 1;
    transform: translateX(0) scale(1);
    filter: brightness(1);
  }
}

.tt-tc-btn {
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 6px 9px;
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
}
.tt-tc-btn:hover { background: rgba(200, 157, 84, 0.14); }

.tt-tc-thumb {
  width: 54px;
  height: 34px;
  flex: none;
  border: 1px solid var(--brass-d);
  background: #0e1714;
}
.tt-tc-thumb svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }

.tt-tc-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tt-tc-meta {
  display: flex;
  align-items: center;
  gap: 6px;
}
.tt-tc-year {
  padding: 1px 5px;
  background: var(--mahogany);
  color: var(--brass-l);
  font: 700 10px/1.2 var(--tt-mono), monospace;
}
.tt-tc-kind {
  padding: 1px 5px;
  background: var(--k);
  color: #fff;
  font: 500 8.5px/1.2 var(--tt-mono), monospace;
  text-transform: uppercase;
}
.tt-tc-filed-tag {
  padding: 1px 5px;
  border: 1px solid var(--emerald);
  color: var(--emerald);
  font: 700 8px/1.1 var(--tt-mono), monospace;
}
.tt-tc-title {
  font: 700 15.5px/1.15 var(--tt-display), Georgia, serif;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tt-tc-drawer {
  padding: 6px 9px 7px;
  background: var(--parchment-d);
  border-top: 1px dashed rgba(110, 80, 30, 0.35);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: #443728;
}
.tt-tc-drawer a {
  font: 700 10px/1 var(--tt-mono), monospace;
  color: var(--crimson);
  text-decoration: none;
}

/* ===========================================================================
   3. MODALS & ARCHIVAL STAMP ANIMATION
   =========================================================================== */
.tt-modal-backdrop {
  position: absolute;
  inset: 0;
  z-index: 35;
  background: rgba(7, 13, 11, 0.84);
  display: grid;
  place-items: center;
  padding: 16px;
}
.tt-accession-modal {
  width: min(370px, 92vw);
  padding: 20px 18px;
  text-align: center;
  background: var(--parchment);
  color: var(--ink);
  border: 2px solid var(--brass);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.85);
}
.tt-accession-modal.is-miss { border-color: var(--crimson); }
.tt-accession-modal.is-pinpoint {
  border-color: #38bdf8;
  box-shadow: 0 0 36px rgba(56, 189, 248, 0.35), 0 22px 50px rgba(0, 0, 0, 0.85);
}

/* Physical Archival Rubber Stamp */
.tt-stamp-seal {
  padding: 4px 10px;
  border: 2px solid var(--emerald);
  color: var(--emerald);
  font: 700 9.5px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  transform: rotate(-2deg);
  animation: tt-stamp-slam 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}
.tt-accession-modal.is-miss .tt-stamp-seal {
  border-color: var(--crimson);
  color: var(--crimson);
  transform: rotate(2deg);
}
@keyframes tt-stamp-slam {
  0% { opacity: 0; transform: scale(2.1) rotate(-10deg); }
  70% { opacity: 1; transform: scale(0.94) rotate(-1.5deg); }
  100% { opacity: 1; transform: scale(1) rotate(-2deg); }
}

.tt-rm-emotion {
  font: 700 9.5px/1.2 var(--tt-mono), monospace;
  letter-spacing: 0.07em;
  color: var(--emerald);
  margin-top: 2px;
}
.tt-accession-modal.is-miss .tt-rm-emotion { color: var(--crimson); }
.tt-rm-art {
  width: 64px;
  height: 64px;
  border: 2px solid var(--brass-d);
  background: #12211c;
  margin: 2px 0;
}
.tt-rm-art svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.tt-rm-catch {
  margin: 0;
  font: 700 21px/1.1 var(--tt-display), Georgia, serif;
  color: var(--mahogany);
}
.tt-rm-tier { font: 500 10px/1 var(--tt-mono), monospace; color: #5c4932; }
.tt-rm-big-score {
  margin: 4px 0;
  font: 700 25px/1.1 var(--tt-mono), monospace;
  color: var(--emerald);
}
.tt-accession-modal.is-miss .tt-rm-big-score { color: var(--crimson); }
.tt-rm-chronovore {
  padding: 5px 9px;
  background: var(--parchment-d);
  border: 1px solid var(--brass);
  font: 700 10px/1.2 var(--tt-mono), monospace;
  color: var(--mahogany);
}
.tt-rm-detail { margin: 2px 0 8px; font-size: 13.5px; line-height: 1.4; color: var(--ink); }
.tt-rm-detail span { font-size: 12px; color: #4d3f30; }

.tt-dialog {
  width: min(460px, 92vw);
  padding: 20px;
  border: 2px solid var(--brass);
  background: var(--parchment);
  color: var(--ink);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85);
}
.tt-dialog::backdrop { background: rgba(7, 13, 11, 0.8); }
.tt-dialog-head { display: flex; align-items: center; gap: 14px; margin-bottom: 12px; }
.tt-dialog-avatar {
  width: 64px;
  height: 75px;
  flex: none;
  border: 2px solid var(--brass);
  background: #0c1915;
  overflow: hidden;
}
.tt-dialog-avatar svg { width: 100%; height: 100%; display: block; }
.tt-dialog-eyebrow { font: 700 9.5px/1 var(--tt-mono), monospace; color: var(--emerald); letter-spacing: 0.08em; }
.tt-dialog-title { margin: 3px 0 0; font: 700 23px/1.1 var(--tt-display), Georgia, serif; color: var(--mahogany); }
.tt-dialog-msg { margin: 0 0 12px; font: italic 600 15.5px/1.45 var(--tt-display), Georgia, serif; color: var(--ink); }
.tt-dialog-link { margin: 0 0 12px; font-size: 13px; font-weight: 700; }
.tt-dialog-link a { color: var(--crimson); }
.tt-dialog-help {
  padding: 11px 12px;
  background: var(--parchment-d);
  border: 1px solid rgba(110, 80, 30, 0.35);
  font-size: 12.5px;
  margin-bottom: 14px;
}
.tt-dialog-help strong { font-family: var(--tt-mono), monospace; font-size: 10px; display: block; margin-bottom: 5px; }
.tt-dialog-help ul { margin: 0; padding-left: 18px; display: grid; gap: 4px; }
.tt-dialog-foot { display: flex; justify-content: flex-end; }

.tt-ledger {
  margin: auto;
  max-width: 500px;
  width: 100%;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 24px 20px;
  background: rgba(28, 17, 10, 0.94);
  border: 1px solid var(--brass);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.7);
}
.tt-ledger h2 { margin: 0; font: 700 30px/1.05 var(--tt-display), Georgia, serif; color: var(--parchment); }
.tt-ledger-sub { margin: 0; max-width: 44ch; color: #d6cec0; font: italic 600 15px/1.45 var(--tt-display), Georgia, serif; }
.tt-ledger-grid { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.tt-ledger-grid div {
  padding: 10px 14px;
  background: var(--leather);
  border: 1px solid var(--brass-d);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tt-ledger-grid span { font: 500 9px var(--tt-mono), monospace; color: #a8b5af; }
.tt-ledger-grid strong { font: 700 17px var(--tt-mono), monospace; color: var(--brass-l); }
.tt-ledger-actions { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }

/* ===========================================================================
   4. RESPONSIVE / MOBILE
   =========================================================================== */
@media (max-width: 860px) {
  .tt-shell {
    padding: 16px 14px;
    min-height: 100dvh;
  }
  .tt-leather-blotter { inset: 8px; }
  .tt-desk-prop { width: 64px; height: 64px; opacity: 0.72; }
  .tt-lobby {
    padding: 4px 6px;
    gap: 16px;
  }
  .tt-lobby-head {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    padding-bottom: 12px;
  }
  .tt-posters-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }

  .tt-play-workspace {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .tt-desk-col {
    display: grid;
    grid-template-columns: 132px minmax(0, 1fr);
    gap: 10px;
    align-items: stretch;
  }
  .tt-waybill-body { padding: 7px 8px; }
  .tt-waybill-title { font-size: 14.5px; }
  .tt-chronometer { justify-content: space-between; padding: 9px; }
  .tt-ruler-row { grid-template-columns: 42px minmax(0, 1fr); gap: 7px; }
  .tt-axis-year { font-size: 9.5px; }
  .tt-gallery-shaft { max-height: 50vh; padding: 10px 8px; }
}
`;