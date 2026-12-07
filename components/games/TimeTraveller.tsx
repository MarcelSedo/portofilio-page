"use client";

import { Atkinson_Hyperlegible, Cormorant_Garamond, JetBrains_Mono } from "next/font/google";
import {
  memo,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { CLASSIC_FAME, KINDS, cards, sourceUrl, type CultureCard, type Kind } from "@/content/games/britain";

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
type Screen = "room" | "play" | "over";
type TurnPhase = "arrive" | "drawers";
type DeckKind = "mixed" | Kind;
type RelicId = "watch" | "cog" | "sonic" | "sleigh" | "seal" | "bluebox";

interface RewardState {
  isHit: boolean;
  points: 0 | 10 | 15 | 30 | 60 | 85 | 100;
  tierName: string;
  relicId: RelicId;
  relicName: string;
  card: Card;
  pendingGameOver: boolean;
}

const STORAGE_KEY = "time-traveller-strange-archive-v1";
const KIND_ORDER: Kind[] = ["book", "art", "music", "stage", "film"];

const MODE_LABELS: Record<Mode, string> = {
  daily: "The Daily Express",
  precision: "Paradox Signal",
  endless: "The Grand Archive",
};

const RELIC_CATALOGUE: Record<RelicId, { name: string; tier: string; points: number }> = {
  watch: { name: "Brass Pocket Watch", tier: "Routine", points: 10 },
  cog: { name: "Chronometer Escapement", tier: "Notable", points: 15 },
  sonic: { name: "Sonic Resonator", tier: "Rare", points: 30 },
  sleigh: { name: "Wellsian Time Sleigh", tier: "Exceptional", points: 60 },
  seal: { name: "Gallifreyan Wax Seal", tier: "Extraordinary", points: 85 },
  bluebox: { name: "The Blue Box", tier: "Masterful", points: 100 },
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

/* --------------------------------------------------------------------------- 6-Tier Scoring (10, 15, 30, 60, 85, 100) */
function evaluateDrawerSpan(lowYear: number, highYear: number) {
  const span = Math.max(1, highYear - lowYear);

  if (span <= 20) {
    return { points: 100 as const, tierName: "Masterful", relicId: "bluebox" as RelicId, relicName: "The Blue Box" };
  }
  if (span <= 50) {
    return {
      points: 85 as const,
      tierName: "Extraordinary",
      relicId: "seal" as RelicId,
      relicName: "Gallifreyan Wax Seal",
    };
  }
  if (span <= 100) {
    return {
      points: 60 as const,
      tierName: "Exceptional",
      relicId: "sleigh" as RelicId,
      relicName: "Wellsian Time Sleigh",
    };
  }
  if (span <= 200) {
    return {
      points: 30 as const,
      tierName: "Rare",
      relicId: "sonic" as RelicId,
      relicName: "Sonic Resonator",
    };
  }
  if (span <= 380) {
    return {
      points: 15 as const,
      tierName: "Notable",
      relicId: "cog" as RelicId,
      relicName: "Chronometer Escapement",
    };
  }
  return {
    points: 10 as const,
    tierName: "Routine",
    relicId: "watch" as RelicId,
    relicName: "Brass Pocket Watch",
  };
}

/* --------------------------------------------------------------------------- Production Card System: Single Central Engraved Emblem per Category */
const SpecimenEmblem = memo(function SpecimenEmblem({ kind, id }: { kind: Kind; id: string }) {
  // Subtle deterministic variation across 2,000+ cards from id hash
  const variant = id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 3;

  return (
    <svg viewBox="0 0 120 96" aria-hidden="true" focusable="false">
      {/* Subtle antique engraved frame & radial sun-lines */}
      <rect x="6" y="6" width="108" height="84" fill="none" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1" />
      <circle cx="60" cy="48" r="34" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="2 3" />
      <circle cx="60" cy="48" r="26" fill="currentColor" fillOpacity="0.06" />

      {kind === "book" && (
        /* Engraved Folio & Quill / Candle */
        <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 28,64 L 28,32 Q 44,28 60,35 Q 76,28 92,32 L 92,64 Q 76,59 60,66 Q 44,59 28,64 Z" strokeWidth="2" />
          <line x1="60" y1="35" x2="60" y2="66" strokeWidth="1.6" />
          <line x1="35" y1="41" x2="53" y2="43" strokeWidth="1.2" opacity="0.7" />
          <line x1="35" y1="48" x2="53" y2="50" strokeWidth="1.2" opacity="0.7" />
          <line x1="35" y1="55" x2="50" y2="56" strokeWidth="1.2" opacity="0.7" />
          <line x1="67" y1="43" x2="85" y2="41" strokeWidth="1.2" opacity="0.7" />
          <line x1="67" y1="50" x2="85" y2="48" strokeWidth="1.2" opacity="0.7" />
          {variant !== 0 && (
            <path d="M 76,22 C 84,18 88,26 78,36 L 68,46" strokeWidth="1.6" />
          )}
        </g>
      )}

      {kind === "art" && (
        /* Botanical / Fine Art Cameo Frame & Palette/Brush */
        <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="60" cy="48" rx="22" ry="28" strokeWidth="2.2" />
          <ellipse cx="60" cy="48" rx="18" ry="24" strokeWidth="1" strokeDasharray="3 2" />
          {variant === 0 ? (
            /* Botanical fern sprig */
            <>
              <path d="M 60,67 Q 58,48 62,29" strokeWidth="1.6" />
              <path d="M 60,58 Q 50,55 48,50 M 60,50 Q 49,47 47,41 M 61,41 Q 52,38 51,33" strokeWidth="1.4" />
              <path d="M 60,55 Q 70,52 72,47 M 60,46 Q 71,43 73,38 M 61,37 Q 69,35 70,30" strokeWidth="1.4" />
            </>
          ) : (
            /* Classical bust / landscape horizon */
            <>
              <path d="M 44,56 Q 53,44 62,53 T 76,52" strokeWidth="1.6" />
              <circle cx="53" cy="39" r="3.5" strokeWidth="1.4" />
            </>
          )}
        </g>
      )}

      {kind === "music" && (
        /* Brass Lyre & Tuning Fork */
        <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 44,26 C 34,36 38,58 50,64 L 70,64 C 82,58 86,36 76,26" strokeWidth="2.2" />
          <path d="M 44,26 C 48,26 49,32 45,34" strokeWidth="1.8" />
          <path d="M 76,26 C 72,26 71,32 75,34" strokeWidth="1.8" />
          <line x1="42" y1="33" x2="78" y2="33" strokeWidth="1.8" />
          <rect x="46" y="64" width="28" height="5" rx="1" strokeWidth="1.6" />
          <line x1="53" y1="33" x2="53" y2="64" strokeWidth="1.2" opacity="0.75" />
          <line x1="60" y1="33" x2="60" y2="64" strokeWidth="1.2" opacity="0.75" />
          <line x1="67" y1="33" x2="67" y2="64" strokeWidth="1.2" opacity="0.75" />
        </g>
      )}

      {kind === "stage" && (
        /* Proscenium Curtains & Dramatic Mask */
        <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 32,26 L 88,26" strokeWidth="2.4" />
          <path d="M 34,26 Q 42,46 33,68" strokeWidth="1.8" />
          <path d="M 86,26 Q 78,46 87,68" strokeWidth="1.8" />
          <path d="M 48,36 C 48,54 53,63 60,65 C 67,63 72,54 72,36 Z" strokeWidth="2" />
          <circle cx="55" cy="46" r="2" fill="currentColor" />
          <circle cx="65" cy="46" r="2" fill="currentColor" />
          <path d="M 55,55 Q 60,59 65,55" strokeWidth="1.6" />
        </g>
      )}

      {kind === "film" && (
        /* Victorian Magic Lantern / Cinematograph Reel */
        <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="42" r="14" strokeWidth="2" />
          <circle cx="48" cy="42" r="4" strokeWidth="1.5" />
          <circle cx="72" cy="42" r="14" strokeWidth="2" />
          <circle cx="72" cy="42" r="4" strokeWidth="1.5" />
          <rect x="42" y="56" width="36" height="12" rx="2" strokeWidth="1.8" />
          <polygon points="78,59 90,55 90,69 78,65" strokeWidth="1.6" />
        </g>
      )}
    </svg>
  );
});

/* --------------------------------------------------------------------------- Reward Relic Illustrations (Victorian Museum Plate) */
const RewardRelicPlate = memo(function RewardRelicPlate({
  relicId,
  isHit,
}: {
  relicId: RelicId;
  isHit: boolean;
}) {
  if (!isHit) {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="44" fill="#2a1111" stroke="#b91c1c" strokeWidth="2.5" />
        <circle cx="60" cy="60" r="34" fill="none" stroke="#f87171" strokeWidth="1.2" strokeDasharray="4 3" />
        <path d="M 54,28 L 63,48 L 53,64 L 65,90" fill="none" stroke="#fca5a5" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  switch (relicId) {
    case "bluebox":
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <radialGradient id="tt-bb-aura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#091526" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="56" fill="url(#tt-bb-aura)" />
          {/* Lantern */}
          <rect x="56" y="12" width="8" height="8" rx="1.5" fill="#fef08a" stroke="#1e3a8a" strokeWidth="1.5" />
          {/* Tiered Roof */}
          <polygon points="36,26 84,26 78,20 42,20" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1" />
          <rect x="33" y="26" width="54" height="8" fill="#0f172a" stroke="#60a5fa" strokeWidth="1" />
          <rect x="38" y="28.5" width="44" height="3" fill="#f8fafc" />
          {/* Main Cabinet */}
          <rect x="36" y="34" width="48" height="68" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="1.5" />
          <line x1="60" y1="34" x2="60" y2="102" stroke="#0f172a" strokeWidth="2.5" />
          {/* Glowing Windows */}
          <rect x="41" y="40" width="14" height="15" fill="#e0f2fe" stroke="#172554" strokeWidth="1.2" />
          <rect x="65" y="40" width="14" height="15" fill="#e0f2fe" stroke="#172554" strokeWidth="1.2" />
          <line x1="48" y1="40" x2="48" y2="55" stroke="#1e3a8a" strokeWidth="1" />
          <line x1="72" y1="40" x2="72" y2="55" stroke="#1e3a8a" strokeWidth="1" />
          {/* Panels & Notice Sign */}
          <rect x="41" y="60" width="14" height="15" fill="#f8fafc" />
          <rect x="65" y="60" width="14" height="15" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="0.9" />
          <rect x="41" y="80" width="14" height="15" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="0.9" />
          <rect x="65" y="80" width="14" height="15" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="0.9" />
          <rect x="30" y="102" width="60" height="6" fill="#0f172a" stroke="#60a5fa" strokeWidth="1" />
        </svg>
      );

    case "seal":
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="46" fill="#7c2424" stroke="#ebd09b" strokeWidth="3" />
          <circle cx="60" cy="60" r="36" fill="none" stroke="#ebd09b" strokeWidth="1.5" strokeDasharray="5 3" />
          <circle cx="60" cy="60" r="24" fill="#991b1b" stroke="#f6e3b4" strokeWidth="2" />
          <circle cx="60" cy="60" r="10" fill="#ebd09b" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <line
              key={deg}
              x1="60"
              y1="24"
              x2="60"
              y2="36"
              stroke="#ebd09b"
              strokeWidth="2"
              transform={`rotate(${deg} 60 60)`}
            />
          ))}
        </svg>
      );

    case "sleigh":
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <ellipse cx="82" cy="56" rx="14" ry="34" fill="#5ec4b6" fillOpacity="0.28" stroke="#ebd09b" strokeWidth="2.5" />
          <ellipse cx="82" cy="56" rx="7" ry="22" fill="#e0f2fe" fillOpacity="0.55" />
          <path d="M 32,42 L 32,76 L 68,76 L 68,66 L 44,66 L 44,42 Z" fill="#7c2424" stroke="#ebd09b" strokeWidth="2" />
          <path d="M 22,84 L 94,84 Q 102,84 102,76" fill="none" stroke="#ebd09b" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case "sonic":
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="84" cy="36" r="18" fill="#5ec4b6" fillOpacity="0.24" stroke="#5ec4b6" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="84" cy="36" r="9" fill="#5ec4b6" />
          <line x1="28" y1="92" x2="76" y2="44" stroke="#cbd5e1" strokeWidth="9" strokeLinecap="round" />
          <line x1="28" y1="92" x2="48" y2="72" stroke="#c89d54" strokeWidth="11" strokeLinecap="round" />
          <line x1="66" y1="54" x2="77" y2="43" stroke="#ebd09b" strokeWidth="6" strokeLinecap="round" />
        </svg>
      );

    case "cog":
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="36" fill="none" stroke="#c89d54" strokeWidth="9" strokeDasharray="9 6" />
          <circle cx="60" cy="60" r="26" fill="none" stroke="#ebd09b" strokeWidth="2.5" />
          <line x1="60" y1="34" x2="60" y2="86" stroke="#c89d54" strokeWidth="3" />
          <line x1="34" y1="60" x2="86" y2="60" stroke="#c89d54" strokeWidth="3" />
          <circle cx="60" cy="60" r="8" fill="#1a1510" stroke="#ebd09b" strokeWidth="2.5" />
        </svg>
      );

    case "watch":
    default:
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="20" r="7" fill="none" stroke="#ebd09b" strokeWidth="2.5" />
          <circle cx="60" cy="64" r="36" fill="#c89d54" stroke="#ebd09b" strokeWidth="2.5" />
          <circle cx="60" cy="64" r="29" fill="#f4ebd9" stroke="#6e501e" strokeWidth="1.5" />
          <line x1="60" y1="64" x2="60" y2="43" stroke="#1a1510" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="60" y1="64" x2="76" y2="69" stroke="#7c2424" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="60" cy="64" r="3" fill="#1a1510" />
        </svg>
      );
  }
});

/* --------------------------------------------------------------------------- Strange Horticulture Cozy Study Room Scene (Interactive Menu Objects) */
function CozyArchiveRoom({
  onEnterMuseum,
  onOpenCollection,
  onOpenHowToPlay,
  onOpenSettings,
  collectedCount,
  mode,
}: {
  onEnterMuseum: () => void;
  onOpenCollection: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  collectedCount: number;
  mode: Mode;
}) {
  return (
    <div className="tt-room">
      {/* Atmospheric Room Backdrop: Rainy Window, Bookshelves, Candlelight & Evelyn Wren */}
      <svg
        className="tt-room-backdrop"
        viewBox="0 0 1000 620"
        aria-hidden="true"
        focusable="false"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="tt-room-lamp" cx="28%" cy="46%" r="55%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.24" />
            <stop offset="45%" stopColor="#10b981" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#09130f" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="tt-rain-glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#132930" />
            <stop offset="65%" stopColor="#1f3f47" />
            <stop offset="100%" stopColor="#2f5254" />
          </linearGradient>
        </defs>

        {/* Deep Forest & Mahogany Room Wall */}
        <rect width="1000" height="620" fill="#0d1914" />

        {/* Left Rainy Mullioned Window */}
        <rect x="64" y="54" width="230" height="310" rx="4" fill="url(#tt-rain-glass)" stroke="#3b2314" strokeWidth="6" />
        {/* Misty Evening Silhouettes & Rain Streaks */}
        <path d="M 64,295 Q 140,275 215,295 T 294,285 L 294,364 L 64,364 Z" fill="#102226" />
        <g stroke="#bae6fd" strokeOpacity="0.22" strokeWidth="1.2" strokeLinecap="round">
          <line x1="105" y1="84" x2="96" y2="126" />
          <line x1="162" y1="110" x2="152" y2="158" />
          <line x1="234" y1="78" x2="225" y2="122" />
          <line x1="128" y1="184" x2="118" y2="236" />
          <line x1="205" y1="176" x2="195" y2="228" />
          <line x1="256" y1="210" x2="246" y2="255" />
        </g>
        {/* Window Crossbars */}
        <line x1="179" y1="54" x2="179" y2="364" stroke="#2c190e" strokeWidth="5" />
        <line x1="64" y1="158" x2="294" y2="158" stroke="#2c190e" strokeWidth="4" />
        <line x1="64" y1="262" x2="294" y2="262" stroke="#2c190e" strokeWidth="4" />

        {/* Right Tall Wooden Archive Bookcase */}
        <rect x="650" y="42" width="290" height="340" fill="#1b0f08" stroke="#4d311c" strokeWidth="4" />
        {[110, 178, 246, 314].map((y, row) => (
          <g key={row}>
            <line x1="654" y1={y} x2="936" y2={y} stroke="#4d311c" strokeWidth="4" />
            {Array.from({ length: 18 }).map((_, b) => {
              const colors = ["#6b2121", "#184d3f", "#1c3b5c", "#7c5015", "#4c1b3d", "#3a2314"];
              const bh = 38 + ((b * 7 + row * 5) % 18);
              return (
                <rect
                  key={b}
                  x={662 + b * 15}
                  y={y - bh}
                  width="11.5"
                  height={bh}
                  rx="1"
                  fill={colors[(b + row) % colors.length]}
                  stroke="#0f0804"
                  strokeWidth="0.8"
                />
              );
            })}
          </g>
        ))}

        {/* Archivist Evelyn Wren seated gently behind the counter */}
        <g transform="translate(435, 165)">
          {/* Soft warm silhouette & attire */}
          <path d="M 18,215 C 22,155 44,140 75,140 C 106,140 128,155 132,215 Z" fill="#3a2618" stroke="#1c110a" strokeWidth="2" />
          <polygon points="56,141 94,141 88,215 62,215" fill="#163c31" />
          <polygon points="63,132 87,132 82,158 68,158" fill="#f4ebd9" />
          {/* Bun & Head */}
          <circle cx="75" cy="54" r="18" fill="#462014" />
          <path d="M 52,86 C 52,64 98,64 98,86 C 98,110 88,125 75,125 C 62,125 52,110 52,86 Z" fill="#ecc4a6" />
          <path d="M 51,88 C 50,65 65,56 75,58 C 85,56 100,65 99,88 C 94,74 84,70 75,71 C 66,70 56,74 51,88 Z" fill="#462014" />
          {/* Gold Spectacles */}
          <circle cx="65" cy="90" r="8.5" fill="none" stroke="#ebd09b" strokeWidth="1.6" />
          <circle cx="85" cy="90" r="8.5" fill="none" stroke="#ebd09b" strokeWidth="1.6" />
          <line x1="73.5" y1="90" x2="76.5" y2="90" stroke="#ebd09b" strokeWidth="1.6" />
          <circle cx="65" cy="90" r="2.2" fill="#1e293b" />
          <circle cx="85" cy="90" r="2.2" fill="#1e293b" />
          <path d="M 68,109 Q 75,114 82,109" fill="none" stroke="#7c2424" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        {/* Foreground Mahogany Curator's Counter */}
        <rect x="0" y="362" width="1000" height="258" fill="#1d110a" stroke="#6e501e" strokeWidth="2.5" />
        <rect x="18" y="378" width="964" height="224" fill="#140c07" stroke="rgba(200,157,84,0.22)" strokeWidth="1.5" />

        {/* Emerald Banker's Lamp on Left of Desk */}
        <rect x="112" y="352" width="38" height="10" rx="2" fill="#c89d54" />
        <rect x="128" y="310" width="6" height="42" fill="#ebd09b" />
        <path d="M 102,312 Q 131,286 160,312 Z" fill="#10b981" stroke="#ebd09b" strokeWidth="1.8" />

        {/* Warm Candle & Lamp Glow + Floating Dust Motes */}
        <rect width="1000" height="620" fill="url(#tt-room-lamp)" />
        <circle cx="240" cy="230" r="2" fill="#fef3c7" opacity="0.65" />
        <circle cx="360" cy="195" r="1.6" fill="#fde68a" opacity="0.55" />
        <circle cx="585" cy="220" r="2.2" fill="#fef3c7" opacity="0.6" />
        <circle cx="410" cy="275" r="1.5" fill="#fde68a" opacity="0.5" />
      </svg>

      {/* Room Title Plaque */}
      <header className="tt-room-header">
        <span className="tt-room-sub">THE BRITISH TIME MUSEUM · EST. 1889</span>
        <h1 className="tt-room-title">Time Traveller</h1>
        <p className="tt-room-whisper">
          “Rain against the panes, tea by the inkwell—choose an object on the desk to begin.”
        </p>
      </header>

      {/* Interactive Objects in the Room (Menu Actions) */}
      <nav className="tt-room-objects" aria-label="Archive room objects">
        {/* 1. Open Book on the Desk -> Enter the Museum */}
        <button type="button" className="tt-room-item is-book" onClick={onEnterMuseum}>
          <svg className="tt-item-art" viewBox="0 0 110 72" aria-hidden="true">
            <path d="M 12,56 L 12,18 Q 34,12 55,22 Q 76,12 98,18 L 98,56 Q 76,49 55,60 Q 34,49 12,56 Z" fill="#f4ebd9" stroke="#ebd09b" strokeWidth="2" />
            <line x1="55" y1="22" x2="55" y2="60" stroke="#8f6d34" strokeWidth="2" />
            <line x1="21" y1="29" x2="47" y2="32" stroke="#6e501e" strokeWidth="1.5" />
            <line x1="21" y1="38" x2="47" y2="41" stroke="#6e501e" strokeWidth="1.5" />
            <line x1="63" y1="32" x2="89" y2="29" stroke="#6e501e" strokeWidth="1.5" />
            <line x1="63" y1="41" x2="89" y2="38" stroke="#6e501e" strokeWidth="1.5" />
            {/* Crimson bookmark ribbon */}
            <polygon points="52,60 58,60 58,70 55,66 52,70" fill="#991b1b" />
          </svg>
          <span className="tt-item-tag">OPEN LEDGER</span>
          <strong>Enter the Museum</strong>
          <em>{MODE_LABELS[mode]}</em>
        </button>

        {/* 2. Wooden Card Catalogue -> My Collection */}
        <button type="button" className="tt-room-item is-cabinet" onClick={onOpenCollection}>
          <svg className="tt-item-art" viewBox="0 0 110 72" aria-hidden="true">
            <rect x="18" y="10" width="74" height="54" rx="2" fill="#3a2112" stroke="#c89d54" strokeWidth="2" />
            <rect x="24" y="16" width="29" height="19" fill="#26150b" stroke="#8f6d34" strokeWidth="1.2" />
            <rect x="57" y="16" width="29" height="19" fill="#26150b" stroke="#8f6d34" strokeWidth="1.2" />
            <rect x="24" y="39" width="29" height="19" fill="#26150b" stroke="#8f6d34" strokeWidth="1.2" />
            <rect x="57" y="39" width="29" height="19" fill="#26150b" stroke="#8f6d34" strokeWidth="1.2" />
            {/* Brass label holders */}
            <rect x="33" y="22" width="11" height="5" fill="#ebd09b" />
            <rect x="66" y="22" width="11" height="5" fill="#ebd09b" />
            <rect x="33" y="45" width="11" height="5" fill="#ebd09b" />
            <rect x="66" y="45" width="11" height="5" fill="#ebd09b" />
          </svg>
          <span className="tt-item-tag">CARD CATALOGUE</span>
          <strong>My Collection</strong>
          <em>{collectedCount} / 6 Relics</em>
        </button>

        {/* 3. Sealed Handbook -> How to Play */}
        <button type="button" className="tt-room-item is-guide" onClick={onOpenHowToPlay}>
          <svg className="tt-item-art" viewBox="0 0 110 72" aria-hidden="true">
            <rect x="24" y="12" width="62" height="48" rx="2" fill="#e5d6b8" stroke="#c89d54" strokeWidth="2" />
            <line x1="34" y1="24" x2="76" y2="24" stroke="#5c4932" strokeWidth="1.8" />
            <line x1="34" y1="33" x2="68" y2="33" stroke="#5c4932" strokeWidth="1.5" />
            {/* Crimson Wax Seal */}
            <circle cx="72" cy="46" r="9" fill="#8c2323" stroke="#ebd09b" strokeWidth="1.5" />
          </svg>
          <span className="tt-item-tag">CURATOR&apos;S NOTE</span>
          <strong>How to Play</strong>
          <em>Archive Rules</em>
        </button>

        {/* 4. Brass Desk Drawer -> Settings */}
        <button type="button" className="tt-room-item is-drawer" onClick={onOpenSettings}>
          <svg className="tt-item-art" viewBox="0 0 110 72" aria-hidden="true">
            <rect x="14" y="18" width="82" height="38" rx="2" fill="#2e1a0e" stroke="#c89d54" strokeWidth="2" />
            <rect x="20" y="24" width="70" height="26" fill="#211209" stroke="#8f6d34" strokeWidth="1.2" />
            {/* Brass handle & keyhole */}
            <path d="M 44,37 Q 55,44 66,37" fill="none" stroke="#ebd09b" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="55" cy="31" r="2.2" fill="#ebd09b" />
          </svg>
          <span className="tt-item-tag">DESK DRAWER</span>
          <strong>Settings</strong>
          <em>Mode &amp; Filters</em>
        </button>
      </nav>
    </div>
  );
}

/* --------------------------------------------------------------------------- Main Component */
export function TimeTraveller() {
  const [screen, setScreen] = useState<Screen>("room");
  const [mode, setMode] = useState<Mode>("daily");
  const [phase, setPhase] = useState<TurnPhase>("arrive");

  // Settings / Collection Filters
  const [deckKind, setDeckKind] = useState<DeckKind>("mixed");
  const [classicsOnly, setClassicsOnly] = useState(true);

  // Timeline & Cards (oldest -> newest)
  const [anchors, setAnchors] = useState<Card[]>([]);
  const [queue, setQueue] = useState<Card[]>([]);
  const [currentCard, setCurrentCard] = useState<Card | null>(null);
  const [inspectedCard, setInspectedCard] = useState<Card | null>(null);

  // Selected Drawer Range
  const [rangeStart, setRangeStart] = useState(0);
  const [rangeEnd, setRangeEnd] = useState(1);

  // Score, Seals & Last Filed Card
  const [score, setScore] = useState(0);
  const [shields, setShields] = useState(3);
  const [hits, setHits] = useState(0);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);

  // Reward Overlay
const [reward, setReward] = useState<RewardState | null>(null);
const rewardBtnRef = useRef<HTMLButtonElement>(null);

  // Room Modals (Collection, How to Play, Settings)
  const collectionRef = useRef<HTMLDialogElement>(null);
  const howToPlayRef = useRef<HTMLDialogElement>(null);
  const settingsRef = useRef<HTMLDialogElement>(null);

  // Persisted Collection & Best Scores
  const [unlockedRelics, setUnlockedRelics] = useState<Partial<Record<RelicId, number>>>({});
  const [bestScore, setBestScore] = useState<Partial<Record<Mode, number>>>({});

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (raw.unlockedRelics) setUnlockedRelics(raw.unlockedRelics);
      if (raw.bestScore) setBestScore(raw.bestScore);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (reward) {
      rewardBtnRef.current?.focus();
    }
  }, [reward]);

  const saveProgress = (nextRelics: Partial<Record<RelicId, number>>, nextBest: Partial<Record<Mode, number>>) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ unlockedRelics: nextRelics, bestScore: nextBest }));
    } catch {
      /* ignore */
    }
  };

  /* --------------------------------------------------------------------------- Start Expedition */
  const startGame = (selectedMode: Mode = mode) => {
    const pool =
      selectedMode === "daily"
        ? cards.filter((c) => c.fame >= CLASSIC_FAME)
        : cards.filter((c) => (deckKind === "mixed" || c.kind === deckKind) && (!classicsOnly || c.fame >= CLASSIC_FAME));

    if (pool.length < 4) return;

    const rnd = selectedMode === "daily" ? seededRng(`uk-archive-${todayKey()}`) : Math.random;
    const shuffled = shuffleWith(pool, rnd);

    setMode(selectedMode);
    setScore(0);
    setShields(3);
    setHits(0);
    setLastPlacedId(null);
    setInspectedCard(null);
    setReward(null);
    setPhase("arrive");

    if (selectedMode === "precision") {
      const pair = [shuffled[0], shuffled[1]].sort((a, b) => a.year - b.year);
      setAnchors(pair);
      setCurrentCard(shuffled[2]);
      setQueue(shuffled.slice(3));
      setRangeStart(1);
      setRangeEnd(1);
    } else {
      const seedTwo = [shuffled[0], shuffled[1]].sort((a, b) => a.year - b.year);
      const deckCards = selectedMode === "daily" ? shuffled.slice(2, 12) : shuffled.slice(2);
      setAnchors(seedTwo);
      setCurrentCard(deckCards[0] ?? null);
      setQueue(deckCards.slice(1));
      setRangeStart(0);
      setRangeEnd(2);
    }

    setScreen("play");
  };

  /* --------------------------------------------------------------------------- Drawer Bounds & Selection */
  const drawerCount = anchors.length + 1;

  const getBounds = (s: number, e: number) => {
    const lowYear = s === 0 ? 1100 : anchors[s - 1].year;
    const highYear = e === anchors.length ? 2026 : anchors[e].year;
    return { lowYear, highYear };
  };

  const selectDrawer = (idx: number) => {
    setRangeStart(idx);
    setRangeEnd(idx);
  };

  const widenDrawers = () => {
    setRangeStart((s) => Math.max(0, s - 1));
    setRangeEnd((e) => Math.min(drawerCount - 1, e + 1));
  };

  const narrowDrawers = () => {
    if (rangeEnd - rangeStart >= 2) {
      setRangeStart((s) => s + 1);
      setRangeEnd((e) => e - 1);
    } else if (rangeEnd > rangeStart) {
      setRangeEnd((e) => e - 1);
    }
  };

  /* --------------------------------------------------------------------------- Phase 3: Evaluate & Trigger Reward */
  const commitToDrawer = () => {
    if (!currentCard || reward) return;
    const { lowYear, highYear } = getBounds(rangeStart, rangeEnd);
    const isHit = currentCard.year >= lowYear && currentCard.year <= highYear;

    if (isHit) {
      const outcome = evaluateDrawerSpan(lowYear, highYear);
      const nextScore = score + outcome.points;
      setScore(nextScore);
      setHits((h) => h + 1);

      const nextRelics = {
        ...unlockedRelics,
        [outcome.relicId]: (unlockedRelics[outcome.relicId] ?? 0) + 1,
      };
      setUnlockedRelics(nextRelics);
      saveProgress(nextRelics, bestScore);

      const pendingGameOver = mode !== "precision" && queue.length === 0;
      setReward({
        isHit: true,
        points: outcome.points,
        tierName: outcome.tierName,
        relicId: outcome.relicId,
        relicName: outcome.relicName,
        card: currentCard,
        pendingGameOver,
      });
    } else {
      const nextShields = shields - 1;
      setShields(nextShields);
      const pendingGameOver = nextShields <= 0 || (mode !== "precision" && queue.length === 0);

      setReward({
        isHit: false,
        points: 0,
        tierName: "Misfired",
        relicId: "watch",
        relicName: "Fractured Seal",
        card: currentCard,
        pendingGameOver,
      });
    }
  };

  /* --------------------------------------------------------------------------- Phase 4 -> Phase 1: Continue */
  const continueExpedition = () => {
    if (!reward) return;
    const finishedCard = reward.card;
    const shouldEnd = reward.pendingGameOver;
    setReward(null);

    if (shouldEnd) {
      const updatedBest = { ...bestScore, [mode]: Math.max(bestScore[mode] ?? 0, score) };
      setBestScore(updatedBest);
      saveProgress(unlockedRelics, updatedBest);
      setScreen("over");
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
      const nextPair = [pool[0], pool[1]].sort((a, b) => a.year - b.year);
      setAnchors(nextPair);
      setCurrentCard(pool[2]);
      setQueue(pool.slice(3));
      setRangeStart(1);
      setRangeEnd(1);
      setLastPlacedId(null);
      setPhase("arrive");
      return;
    }

    const nextAnchors = [...anchors, finishedCard].sort((a, b) => a.year - b.year);
    const [nextCard, ...restQueue] = queue;

    setAnchors(nextAnchors);
    setLastPlacedId(finishedCard.id);

    if (!nextCard) {
      const updatedBest = { ...bestScore, [mode]: Math.max(bestScore[mode] ?? 0, score) };
      setBestScore(updatedBest);
      saveProgress(unlockedRelics, updatedBest);
      setScreen("over");
      return;
    }

    setCurrentCard(nextCard);
    setQueue(restQueue);

    const newDrawers = nextAnchors.length + 1;
    const insertedAt = nextAnchors.findIndex((c) => c.id === finishedCard.id);
    setRangeStart(Math.max(0, insertedAt - 1));
    setRangeEnd(Math.min(newDrawers - 1, insertedAt + 1));
    setPhase("arrive");
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (reward) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        continueExpedition();
      }
      return;
    }
    if (screen !== "play") return;

    if (phase === "arrive" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      setPhase("drawers");
      return;
    }

    if (phase === "drawers") {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setRangeStart((s) => Math.max(0, s - 1));
        setRangeEnd((end) => Math.max(0, end - 1));
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setRangeStart((s) => Math.min(drawerCount - 1, s + 1));
        setRangeEnd((end) => Math.min(drawerCount - 1, end + 1));
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        narrowDrawers();
      } else if (e.key === "-") {
        e.preventDefault();
        widenDrawers();
      }
    }
  };

  const { lowYear, highYear } =
    screen === "play" ? getBounds(rangeStart, rangeEnd) : { lowYear: 1100, highYear: 2026 };
  const preview = evaluateDrawerSpan(lowYear, highYear);
  const deckCount = queue.length + (currentCard ? 1 : 0);
  const collectedCount = Object.keys(unlockedRelics).length;

  return (
    <div
      className={`tt-shell ${displaySerif.variable} ${reading.variable} ${mono.variable}`}
      onKeyDown={onKeyDown}
    >
      <style>{STYLES}</style>

      {/* =====================================================================
          PHASE 4: VISUAL REWARD OVERLAY (DARK BACKDROP + RELIC + BIG SCORE)
         ===================================================================== */}
      {reward && (
        <div
          className="tt-reward-veil"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tt-reward-points"
          onClick={continueExpedition}
        >
          <div
            className={`tt-reward-card ${reward.isHit ? "is-hit" : "is-miss"}${
              reward.points === 100 ? " is-masterful" : ""
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tt-reward-art">
              <RewardRelicPlate relicId={reward.relicId} isHit={reward.isHit} />
            </div>

            <div id="tt-reward-points" className="tt-reward-num">
              {reward.isHit ? `+${reward.points}` : "−1 SEAL"}
            </div>

            <div className="tt-reward-tier">{reward.isHit ? reward.tierName : "SEAL FRACTURED"}</div>
            <div className="tt-reward-relic">{reward.relicName}</div>

            <div className="tt-reward-specimen">
              {reward.card.title} · <strong>{reward.card.year}</strong>
            </div>

            <button ref={rewardBtnRef} type="button" className="tt-brass-btn" onClick={continueExpedition}>
              {reward.pendingGameOver ? "CLOSE LEDGER →" : "NEXT SPECIMEN →"}
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          ROOM DIALOGS: MY COLLECTION / HOW TO PLAY / SETTINGS
         ===================================================================== */}
      <dialog ref={collectionRef} className="tt-room-dialog" aria-labelledby="tt-col-title">
        <div className="tt-dlg-head">
          <h2 id="tt-col-title">My Collection</h2>
          <span>{collectedCount} / 6 Relics Discovered</span>
        </div>
        <div className="tt-relic-grid">
          {(Object.keys(RELIC_CATALOGUE) as RelicId[]).map((rid) => {
            const info = RELIC_CATALOGUE[rid];
            const count = unlockedRelics[rid] ?? 0;
            return (
              <div key={rid} className={`tt-relic-cell${count > 0 ? " is-found" : ""}`}>
                <div className="tt-relic-thumb">
                  <RewardRelicPlate relicId={rid} isHit={count > 0} />
                </div>
                <strong>{count > 0 ? info.name : "Unclaimed Relic"}</strong>
                <span>
                  {info.tier} · +{info.points}
                </span>
                {count > 0 && <em>×{count}</em>}
              </div>
            );
          })}
        </div>
        <form method="dialog" className="tt-dlg-foot">
          <button className="tt-brass-btn">RETURN TO ROOM</button>
        </form>
      </dialog>

      <dialog ref={howToPlayRef} className="tt-room-dialog" aria-labelledby="tt-how-title">
        <div className="tt-dlg-head">
          <h2 id="tt-how-title">How to Play</h2>
          <span>Curator&apos;s Instructions</span>
        </div>
        <ol className="tt-how-list">
          <li>
            <strong>Inspect the Specimen:</strong> A British work arrives on the desk without its date.
          </li>
          <li>
            <strong>Open the Drawers:</strong> Choose the chronological drawer where the work belongs.
          </li>
          <li>
            <strong>Earn Rare Relics:</strong> Narrower year intervals award <strong>10, 15, 30, 60, 85, or 100</strong> points and unlock museum artefacts.
          </li>
        </ol>
        <form method="dialog" className="tt-dlg-foot">
          <button className="tt-brass-btn">UNDERSTOOD</button>
        </form>
      </dialog>

      <dialog ref={settingsRef} className="tt-room-dialog" aria-labelledby="tt-set-title">
        <div className="tt-dlg-head">
          <h2 id="tt-set-title">Archive Settings</h2>
          <span>Expedition &amp; Department</span>
        </div>

        <div className="tt-set-group">
          <span className="tt-set-label">EXPEDITION MODE</span>
          <div className="tt-set-pills">
            {(["daily", "precision", "endless"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`tt-pill-btn${mode === m ? " is-active" : ""}`}
                onClick={() => setMode(m)}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>
        </div>

        <div className="tt-set-group">
          <span className="tt-set-label">DEPARTMENT (PARADOX &amp; GRAND ARCHIVE)</span>
          <div className="tt-set-pills">
            {(["mixed", ...KIND_ORDER] as DeckKind[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`tt-pill-btn${deckKind === k ? " is-active" : ""}`}
                onClick={() => setDeckKind(k)}
              >
                {k === "mixed" ? `All (${cards.length})` : KINDS[k].plural}
              </button>
            ))}
          </div>
        </div>

        <label className="tt-set-check">
          <input type="checkbox" checked={classicsOnly} onChange={(e) => setClassicsOnly(e.target.checked)} />
          <span>Canonical classics only</span>
        </label>

        <form method="dialog" className="tt-dlg-foot">
          <button className="tt-brass-btn">SAVE &amp; CLOSE</button>
        </form>
      </dialog>

      {/* =====================================================================
          SCREEN 1: COZY VICTORIAN ARCHIVE ROOM (STRANGE HORTICULTURE MENU)
         ===================================================================== */}
      {screen === "room" && (
        <CozyArchiveRoom
          onEnterMuseum={() => startGame(mode)}
          onOpenCollection={() => collectionRef.current?.showModal()}
          onOpenHowToPlay={() => howToPlayRef.current?.showModal()}
          onOpenSettings={() => settingsRef.current?.showModal()}
          collectedCount={collectedCount}
          mode={mode}
        />
      )}

      {/* =====================================================================
          SCREEN 2: STEP-BY-STEP ARCHIVE DESK (PHASE 1 ARRIVE -> PHASE 2 DRAWERS)
         ===================================================================== */}
      {screen === "play" && currentCard && (
        <main className="tt-desk">
          {/* Quiet Top Bar */}
          <header className="tt-desk-bar">
            <div className="tt-desk-status">
              <span className="tt-desk-mode">{MODE_LABELS[mode]}</span>
              <span className="tt-desk-chip">
                SCORE <strong>{score}</strong>
              </span>
              <span className="tt-desk-chip tt-seals" aria-label={`${shields} of 3 seals intact`}>
                {"◈".repeat(shields) + "◇".repeat(3 - shields)}
              </span>
            </div>

            <button type="button" className="tt-ghost-btn" onClick={() => setScreen("room")}>
              LEAVE DESK
            </button>
          </header>

          {/* PHASE 1: SPECIMEN CARD LANDS IN FOREGROUND FOCUS */}
          {phase === "arrive" && (
            <div className="tt-arrive-stage">
              <div className={`tt-stack-pile${deckCount > 1 ? " has-cards" : ""}`}>
                <article className={`tt-specimen-card k-${currentCard.kind}`}>
                  <div className="tt-card-band">
                    <span className="tt-cat-seal">{KINDS[currentCard.kind].label}</span>
                    <span className="tt-card-no">
                      {mode === "daily" ? `${hits + 1} / 10` : `${deckCount} LEFT`}
                    </span>
                  </div>

                  <div className="tt-emblem-box">
                    <SpecimenEmblem kind={currentCard.kind} id={currentCard.id} />
                  </div>

                  <div className="tt-card-text">
                    <h2>{currentCard.title}</h2>
                    <p>{currentCard.creator}</p>
                  </div>
                </article>
              </div>

              <button type="button" className="tt-brass-btn tt-arrive-btn" onClick={() => setPhase("drawers")}>
                OPEN ARCHIVE DRAWERS →
              </button>
            </div>
          )}

          {/* PHASE 2: DOCKED CARD ON SIDE + MAHOGANY ARCHIVE DRAWERS */}
          {phase === "drawers" && (
            <div className="tt-sorting-board">
              <aside className="tt-dock-col">
                <button
                  type="button"
                  className={`tt-mini-card k-${currentCard.kind}`}
                  onClick={() => setPhase("arrive")}
                  title="Inspect card closer"
                >
                  <div className="tt-mini-emblem">
                    <SpecimenEmblem kind={currentCard.kind} id={currentCard.id} />
                  </div>
                  <div className="tt-mini-copy">
                    <span className="tt-cat-seal">{KINDS[currentCard.kind].label}</span>
                    <strong>{currentCard.title}</strong>
                    <span>{currentCard.creator}</span>
                  </div>
                </button>

                <div className="tt-drawer-control">
                  <span className="tt-ctrl-eyebrow">OPEN DRAWER SPAN</span>
                  <strong className="tt-ctrl-years">
                    {lowYear} — {highYear}
                  </strong>
                  <span className="tt-ctrl-tier">
                    {preview.tierName} · <strong>+{preview.points}</strong>
                  </span>

                  {mode !== "precision" && (
                    <div className="tt-ctrl-step">
                      <button
                        type="button"
                        className="tt-ghost-btn"
                        onClick={widenDrawers}
                        disabled={rangeStart === 0 && rangeEnd === drawerCount - 1}
                      >
                        WIDEN −
                      </button>
                      <button
                        type="button"
                        className="tt-ghost-btn"
                        onClick={narrowDrawers}
                        disabled={rangeStart === rangeEnd}
                      >
                        NARROW +
                      </button>
                    </div>
                  )}

                  <button type="button" className="tt-brass-btn is-full" onClick={commitToDrawer}>
                    SLIDE INTO DRAWER →
                  </button>
                </div>
              </aside>

              {/* Mahogany Apothecary Drawers & Filed Specimens */}
              <section className="tt-cabinet" aria-label="Archive drawers">
                <div className="tt-cabinet-rail">
                  {Array.from({ length: drawerCount }).map((_, idx) => {
                    const isOpen = idx >= rangeStart && idx <= rangeEnd;
                    const anchorCard = anchors[idx];
                    const { lowYear: dLow, highYear: dHigh } = getBounds(idx, idx);
                    const isJustFiled = Boolean(anchorCard && lastPlacedId === anchorCard.id);
                    const isInspected = Boolean(anchorCard && inspectedCard?.id === anchorCard.id);

                    return (
                      <div key={idx} className="tt-cabinet-row">
                        <button
                          type="button"
                          className={`tt-drawer-box${isOpen ? " is-open" : ""}`}
                          onClick={() => selectDrawer(idx)}
                          aria-pressed={isOpen}
                        >
                          <span className="tt-brass-plate">
                            {dLow} — {dHigh}
                          </span>
                          <span className="tt-drawer-pull" aria-hidden="true" />
                          <span className="tt-drawer-state">{isOpen ? "OPEN" : "PULL"}</span>
                        </button>

                        {anchorCard && (
                          <div className={`tt-filed-plaque k-${anchorCard.kind}${isJustFiled ? " is-fresh" : ""}`}>
                            <button
                              type="button"
                              className="tt-plaque-btn"
                              onClick={() =>
                                setInspectedCard((prev) => (prev?.id === anchorCard.id ? null : anchorCard))
                              }
                            >
                              <span className="tt-plaque-year">{anchorCard.year}</span>
                              <strong>{anchorCard.title}</strong>
                            </button>

                            {isInspected && (
                              <div className="tt-plaque-details">
                                <span>{anchorCard.creator}</span>
                                <a href={sourceUrl(anchorCard)} target="_blank" rel="noreferrer">
                                  Record ↗
                                </a>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </main>
      )}

      {/* =====================================================================
          SCREEN 3: EXPEDITION CLOSED LEDGER
         ===================================================================== */}
      {screen === "over" && (
        <section className="tt-over-ledger">
          <span className="tt-room-sub">EXPEDITION COMPLETE</span>
          <h2>{MODE_LABELS[mode]}</h2>
          <div className="tt-over-row">
            <div>
              <span>SCORE</span>
              <strong>{score}</strong>
            </div>
            <div>
              <span>FILED</span>
              <strong>{hits}</strong>
            </div>
            <div>
              <span>RECORD</span>
              <strong>{bestScore[mode] ?? score}</strong>
            </div>
          </div>
          <div className="tt-over-actions">
            <button type="button" className="tt-brass-btn" onClick={() => startGame(mode)}>
              NEW EXPEDITION →
            </button>
            <button type="button" className="tt-ghost-btn" onClick={() => setScreen("room")}>
              RETURN TO ROOM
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
  --wood-dark: #140c07;
  --wood-mid: #24140c;
  --wood-drawer: #321c11;
  --forest: #0e1c17;
  --forest-l: #162c24;
  --brass: #c89d54;
  --brass-l: #ebd09b;
  --brass-d: #6e501e;
  --paper: #f4ebd9;
  --paper-d: #e5d6b8;
  --ink: #1a1510;
  --crimson: #7c2424;
  --emerald: #1d5c4b;

  width: 100%;
  max-width: 100%;
  height: 100dvh;
  max-height: 100dvh;
  font-family: var(--tt-text), system-ui, sans-serif;
  color: #f3ece0;
  background: radial-gradient(circle at 50% 35%, #1c120b 0%, #0b0704 100%);
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  border: 2px solid var(--brass-d);
}
.tt-shell *, .tt-shell *::before, .tt-shell *::after { box-sizing: border-box; }

/* ---------------- Buttons ---------------- */
.tt-brass-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 18px;
  border: 1.5px solid var(--brass-l);
  cursor: pointer;
  font: 700 11.5px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink);
  background: linear-gradient(180deg, #e5c68b 0%, #c29548 100%);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.55);
  transition: transform 0.14s ease, filter 0.14s ease;
}
.tt-brass-btn:hover:not(:disabled) { filter: brightness(1.07); transform: translateY(-1px); }
.tt-brass-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.tt-brass-btn.is-full { width: 100%; }

.tt-ghost-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 11px;
  border: 1px solid rgba(200, 157, 84, 0.45);
  background: rgba(20, 12, 7, 0.9);
  color: var(--brass-l);
  cursor: pointer;
  font: 600 10.5px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.tt-ghost-btn:hover:not(:disabled) { border-color: var(--brass-l); background: rgba(38, 22, 13, 0.96); }
.tt-ghost-btn:disabled { opacity: 0.35; cursor: not-allowed; }

/* ===========================================================================
   1. COZY VICTORIAN ARCHIVE ROOM (STRANGE HORTICULTURE STYLE MENU)
   =========================================================================== */
.tt-room {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px 24px 22px;
}
.tt-room-backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.tt-room-header {
  position: relative;
  z-index: 2;
  max-width: 540px;
  margin: 0 auto;
  text-align: center;
  padding: 12px 18px;
  background: rgba(14, 24, 20, 0.82);
  border: 1px solid rgba(200, 157, 84, 0.35);
  backdrop-filter: blur(3px);
}
.tt-room-sub {
  display: block;
  font: 500 9.5px/1.2 var(--tt-mono), monospace;
  letter-spacing: 0.12em;
  color: var(--brass);
}
.tt-room-title {
  margin: 4px 0;
  font: 700 clamp(32px, 4.2vw, 46px)/1 var(--tt-display), Georgia, serif;
  color: var(--paper);
}
.tt-room-whisper {
  margin: 0;
  font: italic 600 15px/1.35 var(--tt-display), Georgia, serif;
  color: #d6cec0;
}

/* Interactive Objects Arranged on the Curator's Counter */
.tt-room-objects {
  position: relative;
  z-index: 2;
  max-width: 880px;
  width: 100%;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.tt-room-item {
  padding: 12px 10px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 4px;
  cursor: pointer;
  background: rgba(20, 12, 7, 0.88);
  border: 1.5px solid var(--brass-d);
  color: var(--paper);
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.72);
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}
.tt-room-item.is-book { border-color: var(--brass); }
.tt-room-item:hover,
.tt-room-item:focus-visible {
  outline: none;
  transform: translateY(-5px);
  border-color: var(--brass-l);
  box-shadow: 0 18px 34px rgba(0, 0, 0, 0.85), 0 0 20px rgba(235, 208, 155, 0.18);
}
.tt-item-art {
  width: 96px;
  height: 62px;
  margin-bottom: 4px;
  filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.65));
}
.tt-item-tag {
  font: 500 8.5px/1 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--brass);
}
.tt-room-item strong {
  font: 700 19px/1.1 var(--tt-display), Georgia, serif;
  color: var(--paper);
}
.tt-room-item em {
  font: 500 10.5px/1.2 var(--tt-mono), monospace;
  font-style: normal;
  color: #9eb3aa;
}

/* ===========================================================================
   2. STEP-BY-STEP ARCHIVE DESK
   =========================================================================== */
.tt-desk {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 14px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: radial-gradient(circle at 50% 35%, #162c24 0%, #0b1612 80%);
}

.tt-desk-bar {
  max-width: 920px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 14px;
  background: rgba(20, 12, 7, 0.94);
  border: 1px solid var(--brass-d);
}
.tt-desk-status { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.tt-desk-mode { font: 700 16px/1 var(--tt-display), Georgia, serif; color: var(--brass-l); }
.tt-desk-chip {
  padding: 4px 8px;
  background: rgba(14, 28, 23, 0.9);
  border: 1px solid rgba(200, 157, 84, 0.28);
  font: 500 10.5px/1 var(--tt-mono), monospace;
  color: #b7c4be;
}
.tt-desk-chip strong { color: var(--paper); }
.tt-seals { color: var(--brass-l) !important; letter-spacing: 2px; }

/* PHASE 1: SPECIMEN CARD IN FOREGROUND FOCUS */
.tt-arrive-stage {
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  animation: tt-card-land 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes tt-card-land {
  0% { opacity: 0; transform: translateY(-22px) scale(1.04); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

.tt-stack-pile {
  position: relative;
  width: min(320px, 86vw);
}
.tt-stack-pile.has-cards::before,
.tt-stack-pile.has-cards::after {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--paper-d);
  border: 2px solid var(--brass-d);
  pointer-events: none;
}
.tt-stack-pile.has-cards::before { transform: translate(7px, 7px) rotate(1.5deg); z-index: -1; }
.tt-stack-pile.has-cards::after { transform: translate(13px, 13px) rotate(3deg); z-index: -2; opacity: 0.7; }

.tt-specimen-card {
  --k: #334155;
  background: var(--paper);
  color: var(--ink);
  border: 2.5px solid var(--brass-l);
  box-shadow: 0 24px 52px rgba(0, 0, 0, 0.85);
  display: flex;
  flex-direction: column;
}
.tt-specimen-card.k-book, .tt-mini-card.k-book, .tt-filed-plaque.k-book { --k: #7c2424; }
.tt-specimen-card.k-art, .tt-mini-card.k-art, .tt-filed-plaque.k-art { --k: #8f5d16; }
.tt-specimen-card.k-music, .tt-mini-card.k-music, .tt-filed-plaque.k-music { --k: #1e4268; }
.tt-specimen-card.k-stage, .tt-mini-card.k-stage, .tt-filed-plaque.k-stage { --k: #5c1d48; }
.tt-specimen-card.k-film, .tt-mini-card.k-film, .tt-filed-plaque.k-film { --k: #283033; }

.tt-card-band {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 7px 11px;
  background: var(--wood-mid);
  border-bottom: 1.5px solid var(--brass-d);
}
.tt-cat-seal {
  padding: 2px 6px;
  font: 700 9px/1 var(--tt-mono), monospace;
  text-transform: uppercase;
  color: #fff;
  background: var(--k);
}
.tt-card-no { font: 500 9.5px/1 var(--tt-mono), monospace; color: var(--brass-l); }

.tt-emblem-box {
  padding: 14px;
  background: #ede1c9;
  color: var(--k);
  border-bottom: 2.5px solid var(--k);
  display: grid;
  place-items: center;
}
.tt-emblem-box svg { width: 144px; height: 115px; display: block; }

.tt-card-text {
  padding: 13px 15px 15px;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tt-card-text h2 {
  margin: 0;
  font: 700 23px/1.12 var(--tt-display), Georgia, serif;
  color: var(--ink);
}
.tt-card-text p { margin: 0; font-size: 13.5px; color: #4d3f30; }
.tt-arrive-btn { width: min(320px, 86vw); }

/* PHASE 2: DOCKED CARD + APOTHECARY ARCHIVE DRAWERS */
.tt-sorting-board {
  max-width: 920px;
  width: 100%;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  gap: 18px;
  flex: 1;
  min-height: 0;
}

.tt-dock-col { display: flex; flex-direction: column; gap: 12px; }
.tt-mini-card {
  --k: #334155;
  padding: 0;
  text-align: left;
  cursor: pointer;
  background: var(--paper);
  color: var(--ink);
  border: 2px solid var(--brass);
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
}
.tt-mini-card:hover { border-color: var(--brass-l); }
.tt-mini-emblem {
  padding: 8px;
  background: #ede1c9;
  color: var(--k);
  border-bottom: 2px solid var(--k);
  display: grid;
  place-items: center;
}
.tt-mini-emblem svg { width: 84px; height: 66px; display: block; }
.tt-mini-copy {
  padding: 9px 10px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tt-mini-copy strong { font: 700 17px/1.15 var(--tt-display), Georgia, serif; }
.tt-mini-copy span:last-child { font-size: 12px; color: #4d3f30; }

.tt-drawer-control {
  padding: 12px;
  background: rgba(20, 12, 7, 0.94);
  border: 1.5px solid var(--brass-d);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tt-ctrl-eyebrow { font: 500 9px/1 var(--tt-mono), monospace; color: #a8b5af; letter-spacing: 0.06em; }
.tt-ctrl-years { font: 700 18px/1.1 var(--tt-mono), monospace; color: var(--brass-l); }
.tt-ctrl-tier { font: 500 11px/1.2 var(--tt-mono), monospace; color: #8fd3c1; }
.tt-ctrl-step { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 2px; }

/* Wooden Archive Cabinet with Pull-Out Drawers */
.tt-cabinet {
  background: rgba(20, 12, 7, 0.9);
  border: 2px solid var(--brass-d);
  padding: 14px;
  overflow-y: auto;
  min-height: 0;
  box-shadow: inset 0 0 24px rgba(0, 0, 0, 0.7);
}
.tt-cabinet-rail {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 480px;
  margin: 0 auto;
}
.tt-cabinet-row { display: flex; flex-direction: column; gap: 7px; }

.tt-drawer-box {
  width: 100%;
  padding: 10px 14px;
  cursor: pointer;
  background: linear-gradient(180deg, #3b2214 0%, #28160c 100%);
  border: 1.5px solid var(--brass-d);
  box-shadow: 0 5px 12px rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.tt-drawer-box:hover { border-color: var(--brass); transform: translateX(4px); }
.tt-drawer-box.is-open {
  transform: translateX(10px);
  background: linear-gradient(180deg, #4b2c1a 0%, #331c10 100%);
  border: 2px solid var(--brass-l);
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.75), 0 0 0 2px rgba(235, 208, 155, 0.22);
}

.tt-brass-plate {
  padding: 4px 10px;
  background: linear-gradient(180deg, #ebd09b 0%, #c89d54 100%);
  color: var(--ink);
  border: 1px solid #5c3e12;
  font: 700 12px/1 var(--tt-mono), monospace;
}
.tt-drawer-pull {
  width: 34px;
  height: 8px;
  border-radius: 4px;
  border: 2px solid var(--brass);
}
.tt-drawer-state {
  font: 700 9.5px/1 var(--tt-mono), monospace;
  color: var(--brass-l);
  letter-spacing: 0.08em;
}

/* Filed Specimen Plaque Between Drawers */
.tt-filed-plaque {
  --k: #334155;
  margin-left: 18px;
  background: var(--paper);
  color: var(--ink);
  border: 1.5px solid var(--brass);
  border-left: 5px solid var(--k);
  box-shadow: 0 5px 12px rgba(0, 0, 0, 0.5);
}
.tt-filed-plaque.is-fresh {
  border-color: var(--brass-l);
  box-shadow: 0 0 0 2px rgba(235, 208, 155, 0.65);
}
.tt-plaque-btn {
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 7px 11px;
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
}
.tt-plaque-year {
  padding: 2px 6px;
  background: var(--wood-mid);
  color: var(--brass-l);
  font: 700 10.5px/1.1 var(--tt-mono), monospace;
}
.tt-plaque-btn strong {
  font: 700 16px/1.15 var(--tt-display), Georgia, serif;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tt-plaque-details {
  padding: 5px 11px 6px;
  background: var(--paper-d);
  border-top: 1px dashed rgba(110, 80, 30, 0.35);
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: #4d3f30;
}
.tt-plaque-details a { font: 700 10px/1 var(--tt-mono), monospace; color: var(--crimson); text-decoration: none; }

/* ===========================================================================
   3. PHASE 4: VISUAL REWARD OVERLAY
   =========================================================================== */
.tt-reward-veil {
  position: absolute;
  inset: 0;
  z-index: 40;
  background: rgba(5, 10, 8, 0.9);
  display: grid;
  place-items: center;
  padding: 20px;
}
.tt-reward-card {
  max-width: 340px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
  animation: tt-reward-rise 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes tt-reward-rise {
  0% { opacity: 0; transform: scale(0.9); }
  100% { opacity: 1; transform: scale(1); }
}
.tt-reward-art {
  width: 132px;
  height: 132px;
  border: 2.5px solid var(--brass);
  background: #0d1915;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.85);
}
.tt-reward-card.is-masterful .tt-reward-art {
  border-color: #7dd3fc;
  box-shadow: 0 0 40px rgba(56, 189, 248, 0.45), 0 18px 40px rgba(0, 0, 0, 0.85);
}
.tt-reward-card.is-miss .tt-reward-art { border-color: #b91c1c; }
.tt-reward-art svg { width: 100%; height: 100%; display: block; }

.tt-reward-num {
  font: 700 48px/1 var(--tt-mono), monospace;
  color: var(--brass-l);
}
.tt-reward-card.is-masterful .tt-reward-num { color: #7dd3fc; }
.tt-reward-card.is-miss .tt-reward-num { color: #f87171; font-size: 32px; }

.tt-reward-tier {
  font: 700 11px/1 var(--tt-mono), monospace;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #8fd3c1;
}
.tt-reward-card.is-miss .tt-reward-tier { color: #fca5a5; }

.tt-reward-relic {
  font: 700 24px/1.1 var(--tt-display), Georgia, serif;
  color: var(--paper);
}
.tt-reward-specimen {
  font-size: 13.5px;
  color: #cbd5d0;
  margin-bottom: 6px;
}

/* ===========================================================================
   4. ROOM DIALOGS & FINAL LEDGER
   =========================================================================== */
.tt-room-dialog {
  width: min(500px, 92vw);
  padding: 20px;
  border: 2px solid var(--brass);
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.88);
}
.tt-room-dialog::backdrop { background: rgba(5, 10, 8, 0.84); }
.tt-dlg-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  border-bottom: 1px solid rgba(110, 80, 30, 0.3);
  padding-bottom: 8px;
  margin-bottom: 14px;
}
.tt-dlg-head h2 { margin: 0; font: 700 24px/1 var(--tt-display), Georgia, serif; color: var(--wood-mid); }
.tt-dlg-head span { font: 500 10.5px/1 var(--tt-mono), monospace; color: var(--emerald); }

.tt-relic-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}
.tt-relic-cell {
  position: relative;
  padding: 8px;
  background: var(--paper-d);
  border: 1px solid rgba(110, 80, 30, 0.3);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  opacity: 0.45;
}
.tt-relic-cell.is-found { opacity: 1; border-color: var(--brass); }
.tt-relic-thumb { width: 52px; height: 52px; background: #0d1915; border: 1px solid var(--brass-d); }
.tt-relic-thumb svg { width: 100%; height: 100%; display: block; }
.tt-relic-cell strong { font: 700 13px/1.15 var(--tt-display), Georgia, serif; }
.tt-relic-cell span { font: 500 9.5px/1 var(--tt-mono), monospace; color: #5c4932; }
.tt-relic-cell em {
  position: absolute;
  top: 4px;
  right: 6px;
  font: 700 9.5px/1 var(--tt-mono), monospace;
  font-style: normal;
  color: var(--crimson);
}

.tt-how-list {
  margin: 0 0 16px;
  padding-left: 20px;
  display: grid;
  gap: 8px;
  font-size: 14px;
  line-height: 1.45;
}

.tt-set-group { margin-bottom: 14px; }
.tt-set-label { display: block; font: 700 9.5px/1 var(--tt-mono), monospace; color: #5c4932; margin-bottom: 6px; }
.tt-set-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.tt-pill-btn {
  padding: 6px 10px;
  border: 1px solid var(--brass-d);
  background: var(--paper-d);
  color: var(--ink);
  cursor: pointer;
  font: 500 10.5px/1 var(--tt-mono), monospace;
}
.tt-pill-btn.is-active { background: var(--wood-mid); color: var(--brass-l); border-color: var(--brass); font-weight: 700; }
.tt-set-check { display: flex; align-items: center; gap: 8px; font-size: 13.5px; margin-bottom: 16px; cursor: pointer; }
.tt-dlg-foot { display: flex; justify-content: flex-end; }

.tt-over-ledger {
  margin: auto;
  max-width: 440px;
  width: 100%;
  padding: 26px 20px;
  text-align: center;
  background: rgba(20, 12, 7, 0.95);
  border: 2px solid var(--brass);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}
.tt-over-ledger h2 { margin: 0; font: 700 32px/1.05 var(--tt-display), Georgia, serif; color: var(--paper); }
.tt-over-row { display: flex; gap: 10px; }
.tt-over-row div {
  padding: 10px 14px;
  background: var(--forest);
  border: 1px solid var(--brass-d);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tt-over-row span { font: 500 9px var(--tt-mono), monospace; color: #a8b5af; }
.tt-over-row strong { font: 700 19px var(--tt-mono), monospace; color: var(--brass-l); }
.tt-over-actions { display: flex; gap: 10px; }

/* ===========================================================================
   5. RESPONSIVE
   =========================================================================== */
@media (max-width: 780px) {
  .tt-shell {
    height: auto;
    max-height: none;
    min-height: 100dvh;
    overflow-y: auto;
  }
  .tt-room { padding: 14px; gap: 16px; }
  .tt-room-objects { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tt-sorting-board { display: flex; flex-direction: column; gap: 12px; }
  .tt-mini-card { flex-direction: row; }
  .tt-mini-emblem { width: 96px; flex: none; border-bottom: 0; border-right: 2px solid var(--k); }
}
`;