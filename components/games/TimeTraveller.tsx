"use client";

import { Atkinson_Hyperlegible, Cormorant_Garamond, JetBrains_Mono } from "next/font/google";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { CLASSIC_FAME, KINDS, cards, sourceUrl, type CultureCard, type Kind } from "@/content/games/britain";
import { cardArt, modeCoverArt, wrenPortraitArt } from "./cardArt";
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
type Mood = "calm" | "happy" | "worried";
type CatchId = "watch" | "cog" | "sonic" | "sleigh" | "seal" | "bluebox";

interface RoundResult {
  isHit: boolean;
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

const STORAGE_KEY = "time-traveller-archive-v6";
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
    let t = Math.imul(s ^ (s >>> 15), s | 1);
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

/* --------------------------------------------------------------------------- British Time-Travel Relic Evaluation */
function evaluateWindow(lowYear: number, highYear: number, streak: number) {
  const span = Math.max(1, highYear - lowYear);
  const streakBonus = Math.min(streak * 15, 75);

  if (span <= 25) {
    return {
      catchId: "bluebox" as CatchId,
      catchName: "The Blue Box Commission",
      tierLabel: "PINPOINT LOCK · 5×",
      emotionLabel: "REMARKABLE · MATERIALISATION COMPLETE",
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

/* --------------------------------------------------------------------------- British Gentleman's Desk Backdrop */
export const GentlemanDeskBackdrop = memo(function GentlemanDeskBackdrop({ surge = false }: { surge?: boolean }) {
  return (
    <div className={`tt-desk-surface${surge ? " is-surge" : ""}`} aria-hidden="true">
      {/* Green Leather Desk Blotter with Gold-Tooled Border */}
      <div className="tt-leather-blotter" />

      {/* Top-Left: Gold Hunter Pocket Watch & Fob Chain */}
      <svg className="tt-desk-prop is-tl" viewBox="0 0 64 64" shapeRendering="crispEdges">
        {/* Brass chain links */}
        <rect x="4" y="8" width="4" height="2" fill="#c89d54" />
        <rect x="9" y="10" width="4" height="2" fill="#ebd09b" />
        <rect x="14" y="12" width="4" height="2" fill="#c89d54" />
        <rect x="19" y="15" width="3" height="2" fill="#ebd09b" />
        {/* Pocket watch bow & crown */}
        <rect x="33" y="10" width="6" height="2" fill="#ebd09b" />
        <rect x="32" y="12" width="2" height="3" fill="#c89d54" />
        <rect x="38" y="12" width="2" height="3" fill="#c89d54" />
        <rect x="34" y="14" width="4" height="3" fill="#c89d54" />
        {/* Watch outer gold case */}
        <rect x="26" y="17" width="20" height="24" fill="#8f6624" />
        <rect x="24" y="19" width="24" height="20" fill="#c89d54" />
        <rect x="25" y="18" width="22" height="22" fill="#dfc084" />
        {/* Enamel dial */}
        <rect x="27" y="20" width="18" height="18" fill="#f7f0e2" />
        <rect x="28" y="21" width="16" height="16" fill="#fffcf5" />
        {/* Sub-dial & hands */}
        <rect x="34" y="31" width="4" height="4" fill="#e5d6b8" />
        <rect x="35" y="22" width="2" height="8" fill="#1a1510" />
        <rect x="36" y="28" width="6" height="2" fill="#1a1510" />
        <rect x="31" y="26" width="5" height="1" fill="#8c2323" />
        {/* Opened hinged lid */}
        <rect x="48" y="20" width="10" height="18" fill="#a87b32" />
        <rect x="49" y="22" width="8" height="14" fill="#ebd09b" />
      </svg>

      {/* Top-Right: Brass Desk Chronometer & Magnifying Glass */}
      <svg className="tt-desk-prop is-tr" viewBox="0 0 64 64" shapeRendering="crispEdges">
        {/* Brass Desk Clock */}
        <rect x="30" y="34" width="24" height="4" fill="#6e501e" />
        <rect x="32" y="14" width="20" height="20" fill="#c89d54" />
        <rect x="34" y="16" width="16" height="16" fill="#f7f0e2" />
        <rect x="41" y="18" width="2" height="7" fill="#1a1510" />
        <rect x="42" y="23" width="5" height="2" fill="#1a1510" />
        <rect x="40" y="11" width="4" height="3" fill="#ebd09b" />
        {/* Magnifying Glass */}
        <rect x="12" y="16" width="12" height="12" fill="#c89d54" />
        <rect x="14" y="18" width="8" height="8" fill="#a7d8de" />
        <rect x="15" y="19" width="3" height="2" fill="#ffffff" />
        <rect x="22" y="28" width="3" height="3" fill="#8f6624" />
        <rect x="24" y="30" width="3" height="3" fill="#4a2518" />
        <rect x="26" y="32" width="3" height="3" fill="#3b1d12" />
      </svg>

      {/* Bottom-Left: Crystal Inkwell, Fountain Pen & Red Wax Seal */}
      <svg className="tt-desk-prop is-bl" viewBox="0 0 64 64" shapeRendering="crispEdges">
        {/* Crystal & Brass Inkwell */}
        <rect x="10" y="34" width="16" height="12" fill="#385966" />
        <rect x="12" y="36" width="12" height="8" fill="#152229" />
        <rect x="14" y="30" width="8" height="4" fill="#c89d54" />
        <rect x="15" y="28" width="6" height="2" fill="#ebd09b" />
        {/* Tortoiseshell & Gold Fountain Pen */}
        <rect x="14" y="52" width="34" height="3" fill="#4a2518" />
        <rect x="22" y="52" width="12" height="3" fill="#7c2d12" />
        <rect x="34" y="52" width="3" height="3" fill="#ebd09b" />
        <rect x="48" y="52" width="5" height="3" fill="#dfc084" />
        <rect x="53" y="53" width="3" height="1" fill="#fffbeb" />
        {/* Red Wax Seal Stamp */}
        <rect x="34" y="36" width="10" height="10" fill="#8c2323" />
        <rect x="36" y="38" width="6" height="6" fill="#b91c1c" />
        <rect x="38" y="40" width="2" height="2" fill="#ebd09b" />
      </svg>

      {/* Bottom-Right: Spare Mainspring Gears & Brass Divider Compass */}
      <svg className="tt-desk-prop is-br" viewBox="0 0 64 64" shapeRendering="crispEdges">
        {/* Brass Watch Gears */}
        <rect x="38" y="36" width="12" height="12" fill="#c89d54" />
        <rect x="40" y="38" width="8" height="8" fill="#ebd09b" />
        <rect x="42" y="40" width="4" height="4" fill="#1e130c" />
        <rect x="28" y="44" width="8" height="8" fill="#8f6624" />
        <rect x="30" y="46" width="4" height="4" fill="#c89d54" />
        {/* Brass Divider Compass */}
        <rect x="16" y="24" width="4" height="4" fill="#ebd09b" />
        <rect x="15" y="28" width="2" height="16" fill="#c89d54" />
        <rect x="19" y="28" width="2" height="16" fill="#c89d54" />
        <rect x="14" y="44" width="1" height="4" fill="#e2e8f0" />
        <rect x="21" y="44" width="1" height="4" fill="#e2e8f0" />
      </svg>
    </div>
  );
});

/* --------------------------------------------------------------------------- 16-Bit Museum Plate Art (120x75) */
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

/* --------------------------------------------------------------------------- 16-Bit Railway & Museum Poster (160x100) */
const ModeArt = memo(function ModeArt({ mode }: { mode: Mode }) {
  const rects = useMemo(() => modeCoverArt(mode), [mode]);
  return (
    <svg
      viewBox="0 0 160 100"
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

/* --------------------------------------------------------------------------- 16-Bit Chief Archivist Wren Portrait (48x56) */
const WrenPortrait = memo(function WrenPortrait({ mood }: { mood: Mood }) {
  const rects = useMemo(() => wrenPortraitArt(mood), [mood]);
  return (
    <svg viewBox="0 0 48 56" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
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
function MysteryTicketCard({ card }: { card: Card }) {
  return (
    <article className={`tt-waybill k-${card.kind}`}>
      <div className="tt-waybill-eyelet" aria-hidden="true" />
      <header className="tt-waybill-head">
        <span className="tt-waybill-kind">{KINDS[card.kind].label}</span>
        <span className="tt-waybill-year">YEAR · ????</span>
      </header>

      <div className="tt-waybill-art">
        <PixelArt id={card.id} kind={card.kind} motif={card.motif} />
      </div>

      <div className="tt-waybill-body">
        <span className="tt-waybill-stamp">CARD TO PLACE</span>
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
  expanded,
  onToggle,
}: {
  card: Card;
  highlight: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className={`tt-timeline-card k-${card.kind}${highlight ? " is-illuminated" : ""}`}>
      <button type="button" className="tt-tc-btn" onClick={onToggle} aria-expanded={expanded}>
        <div className="tt-tc-thumb">
          <PixelArt id={card.id} kind={card.kind} motif={card.motif} />
        </div>
        <div className="tt-tc-info">
          <div className="tt-tc-meta">
            <span className="tt-tc-year">{card.year}</span>
            <span className="tt-tc-kind">{KINDS[card.kind].label}</span>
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

  // Artron Energy (AE) & Brass Seals
  const [artron, setArtron] = useState(0);
  const [shields, setShields] = useState(3);
  const [streak, setStreak] = useState(0);
  const [pinpointStreak, setPinpointStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);
  const [lastLinkCard, setLastLinkCard] = useState<Card | null>(null);
  const [vortexSurge, setVortexSurge] = useState(false);

  // Round Accession Modal
  const [roundModal, setRoundModal] = useState<RoundResult | null>(null);
  const modalBtnRef = useRef<HTMLButtonElement>(null);

  // Chief Archivist Wren state & Curator's Ledger dialog
  const [wrenText, setWrenText] = useState(
    "Good evening. Set your pocket watch and slot each British archive card into its rightful place between the years."
  );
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
    setWrenMood("calm");

    if (selectedMode === "precision") {
      const pair = [shuffled[0], shuffled[1]].sort((a, b) => b.year - a.year);
      setAnchors(pair);
      setCurrentCard(shuffled[2]);
      setQueue(shuffled.slice(3));
      setRangeStart(1);
      setRangeEnd(1);
      setWrenText("Paradox Signal: Click a dashed + slot before, between, or after these two cards.");
    } else {
      const seedTwo = [shuffled[0], shuffled[1]].sort((a, b) => b.year - a.year);
      const deckCards = selectedMode === "daily" ? shuffled.slice(2, 12) : shuffled.slice(2);
      setAnchors(seedTwo);
      setCurrentCard(deckCards[0] ?? null);
      setQueue(deckCards.slice(1));
      setRangeStart(0);
      setRangeEnd(2);
      setWrenText(
        selectedMode === "daily"
          ? `The Daily Express (${todayKey()}): Click any dashed + slot between the cards to aim, then place your card.`
          : "The Grand Archive: Slot each card into the right dashed + gap before your three Brass Seals fracture."
      );
    }

    setScreen("play");
  };

  /* --------------------------------------------------------------------------- Timeline Bounds */
  const slotCount = anchors.length + 1;

  const getBounds = (s: number, e: number) => {
    const topYear = s === 0 ? 2026 : anchors[s - 1].year;
    const bottomYear = e === anchors.length ? 1100 : anchors[e].year;
    return { topYear, bottomYear };
  };

  const selectSlot = (idx: number) => {
    setRangeStart(idx);
    setRangeEnd(idx);
  };

  const widenWindow = () => {
    setRangeStart((s) => Math.max(0, s - 1));
    setRangeEnd((e) => Math.min(slotCount - 1, e + 1));
  };

  const narrowWindow = () => {
    if (rangeEnd - rangeStart >= 2) {
      setRangeStart((s) => s + 1);
      setRangeEnd((e) => e - 1);
    } else if (rangeEnd > rangeStart) {
      setRangeEnd((e) => e - 1);
    }
  };

  /* --------------------------------------------------------------------------- Commit Placement */
  const commitDrop = () => {
    if (!currentCard || roundModal) return;
    const { topYear, bottomYear } = getBounds(rangeStart, rangeEnd);
    const isHit = currentCard.year <= topYear && currentCard.year >= bottomYear;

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
      setWrenMood("happy");
      setVortexSurge(true);
      setTimeout(() => setVortexSurge(false), 900);

      setWrenText(
        `Splendid! "${currentCard.title}" (${currentCard.year}) fits inside ${bottomYear}–${topYear}. ${outcome.catchName} (+${totalEarned} AE).`
      );

      if (mode !== "precision" && queue.length === 0) {
        pendingGameOver = true;
      }

      setRoundModal({
        isHit: true,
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
        `Misfiled! "${currentCard.title}" dates from ${currentCard.year}, outside ${bottomYear}–${topYear}. One Brass Seal fractured.`
      );

      if (nextShields <= 0 || (mode !== "precision" && queue.length === 0)) {
        pendingGameOver = true;
      }

      setRoundModal({
        isHit: false,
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
    if (roundModal) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        advanceAfterModal();
      }
      return;
    }
    if (screen !== "play") return;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setRangeStart((s) => Math.max(0, s - 1));
      setRangeEnd((end) => Math.max(0, end - 1));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setRangeStart((s) => Math.min(slotCount - 1, s + 1));
      setRangeEnd((end) => Math.min(slotCount - 1, end + 1));
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      narrowWindow();
    } else if (e.key === "-") {
      e.preventDefault();
      widenWindow();
    }
  };

  const { topYear, bottomYear } = screen === "play" ? getBounds(rangeStart, rangeEnd) : { topYear: 2026, bottomYear: 1100 };
  const preview = evaluateWindow(bottomYear, topYear, streak);

  return (
    <div
      className={`tt-shell ${displaySerif.variable} ${reading.variable} ${mono.variable}`}
      onKeyDown={onKeyDown}
    >
      <style>{STYLES}</style>

      {/* British Gentleman's Walnut Desk, Green Leather Blotter, Pocket Watches & Fountain Pen */}
      <GentlemanDeskBackdrop surge={vortexSurge} />

      {/* ACCESSION STAMP MODAL */}
      {roundModal && (
        <div
          className="tt-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tt-rm-title"
          onClick={advanceAfterModal}
        >
          <div
            className={`tt-accession-modal ${roundModal.isHit ? "is-hit" : "is-miss"}`}
            onClick={(e) => e.stopPropagation()}
          >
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
                  ? `Placed inside ${roundModal.windowText}`
                  : `Outside slot ${roundModal.windowText}`}
              </span>
            </p>

            <button
              ref={modalBtnRef}
              type="button"
              className="tt-brass-btn is-full"
              onClick={advanceAfterModal}
            >
              {roundModal.pendingGameOver ? "CLOSE LEDGER →" : "NEXT CARD →"}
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
            <span className="tt-dialog-eyebrow">CURATOR&apos;S DESK · PLATFORM IX</span>
            <h2 id="tt-wren-modal-title" className="tt-dialog-title">
              Archivist Evelyn Wren
            </h2>
          </div>
        </div>

        <p className="tt-dialog-msg">{wrenText}</p>

        {lastLinkCard && (
          <p className="tt-dialog-link">
            <a href={sourceUrl(lastLinkCard)} target="_blank" rel="noreferrer">
              Inspect {lastLinkCard.title} in the National Archive ↗
            </a>
          </p>
        )}

        <div className="tt-dialog-help">
          <strong>HOW TO PLAY ON THE ARCHIVE DESK</strong>
          <ul>
            <li>Click any dashed <strong>+</strong> slot between the cards to aim your chronometer.</li>
            <li>Narrower year gaps summon rarer British relics (≤ 25 yrs = <strong>The Blue Box</strong>, 5× AE).</li>
            <li>Click any placed archive card on the desk to inspect its creator.</li>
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
              NOTES
            </button>
            <button type="button" className="tt-ghost-btn" onClick={() => setScreen("menu")}>
              DESK LOBBY
            </button>
          </div>
        </header>
      )}

      {/* =====================================================================
          1. GENTLEMAN'S STUDY DESK LOBBY (START SCREEN)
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
                <span className="tt-curator-role">CHIEF ARCHIVIST WREN</span>
                <p>“{wrenText}”</p>
                <span className="tt-curator-link">Open calibration notes →</span>
              </div>
            </button>
          </header>

          {/* Three Well-Spaced Railway & Museum Exhibition Cards */}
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
          <section className="tt-desk-col" aria-label="Card to place">
            <MysteryTicketCard card={currentCard} />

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

                return (
                  <div key={idx} className="tt-ruler-row">
                    <div className={`tt-axis-col${isSelected ? " is-aimed" : ""}`} aria-hidden="true">
                      <span className="tt-axis-tick" />
                      <span className="tt-axis-year">{anchorBelow ? anchorBelow.year : "1100"}</span>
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
                          highlight={lastPlacedId === anchorBelow.id}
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
        </main>
      )}

      {/* =====================================================================
          3. ARCHIVAL LEDGER (RESULTS SCREEN)
         ===================================================================== */}
      {screen === "over" && (
        <section className="tt-ledger">
          <span className="tt-plaque-eyebrow">EXHIBITION LEDGER CLOSED</span>
          <h2>{MODE_LABELS[mode]}</h2>
          <p className="tt-ledger-sub">{wrenText}</p>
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
      rgba(255, 255, 255, 0.014) 0px,
      rgba(255, 255, 255, 0.014) 2px,
      transparent 2px,
      transparent 14px
    ),
    radial-gradient(circle at 50% 20%, #2c1b10 0%, #190f08 65%, #0f0905 100%);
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

/* ---------------- British Gentleman's Desk & Green Leather Blotter ---------------- */
.tt-desk-surface {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  transition: filter 0.6s ease;
}
.tt-desk-surface.is-surge { filter: brightness(1.16); }

.tt-leather-blotter {
  position: absolute;
  inset: 14px;
  background: radial-gradient(circle at 50% 15%, #173329 0%, #0f221b 65%, #0a1712 100%);
  border: 1px solid rgba(200, 157, 84, 0.42);
  box-shadow:
    inset 0 0 0 4px rgba(11, 25, 20, 0.85),
    inset 0 0 0 5px rgba(200, 157, 84, 0.28),
    0 10px 30px rgba(0, 0, 0, 0.65);
}

.tt-desk-prop {
  position: absolute;
  width: 84px;
  height: 84px;
  opacity: 0.92;
  filter: drop-shadow(0 5px 8px rgba(0, 0, 0, 0.75));
  image-rendering: pixelated;
}
.tt-desk-prop.is-tl { top: 6px; left: 6px; }
.tt-desk-prop.is-tr { top: 6px; right: 6px; }
.tt-desk-prop.is-bl { bottom: 6px; left: 6px; }
.tt-desk-prop.is-br { bottom: 6px; right: 6px; }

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
   1. GENTLEMAN'S STUDY DESK LOBBY (START SCREEN — WELL-SPACED & RESPONSIVE)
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
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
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
  gap: 12px;
  padding: 12px 14px;
  text-align: left;
  cursor: pointer;
  background: rgba(28, 17, 10, 0.9);
  border: 1px solid var(--brass-d);
  color: var(--parchment);
  transition: border-color 0.15s ease, background 0.15s ease;
}
.tt-curator-card:hover {
  border-color: var(--brass);
  background: rgba(38, 23, 15, 0.96);
}
.tt-curator-frame {
  width: 56px;
  height: 66px;
  flex: none;
  border: 2px solid var(--brass);
  background: #12211c;
}
.tt-curator-frame svg {
  width: 100%;
  height: 100%;
  display: block;
  image-rendering: pixelated;
}
.tt-curator-note { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.tt-curator-role {
  font: 700 9.5px/1 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--brass);
}
.tt-curator-note p {
  margin: 0;
  font: italic 600 14px/1.35 var(--tt-display), Georgia, serif;
  color: var(--parchment);
}
.tt-curator-link {
  font: 500 10px/1 var(--tt-mono), monospace;
  color: #93c5b7;
  margin-top: 2px;
}

/* Three Well-Spaced Exhibition Cards */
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
  box-shadow: 0 18px 34px rgba(0, 0, 0, 0.7);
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
}
.tt-poster-art svg {
  display: block;
  width: 100%;
  max-width: 100%;
  aspect-ratio: 160 / 100;
  height: auto;
  image-rendering: pixelated;
}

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
   2. COMPACT DESK BOARD: MYSTERY CARD + CARD TIMELINE (PLAY SCREEN)
   =========================================================================== */
.tt-play {
  max-width: 680px;
  width: 100%;
  min-width: 0;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 205px minmax(0, 1fr);
  gap: 18px;
  flex: 1;
  min-height: 0;
}

.tt-desk-col { display: flex; flex-direction: column; gap: 12px; min-width: 0; }

/* Mystery Card to Place */
.tt-waybill {
  --k: #334155;
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--parchment);
  color: var(--ink);
  border: 2px solid var(--brass);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.55);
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

/* Chronological Card Spine (Compact width so cards look like cards, not wide strips) */
.tt-gallery-shaft {
  background: rgba(11, 22, 18, 0.88);
  border: 1px solid rgba(200, 157, 84, 0.35);
  overflow-y: auto;
  max-height: 580px;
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
  max-width: 390px;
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
}
.tt-axis-col.is-aimed {
  border-right-color: #6ee7b7;
  background: linear-gradient(90deg, transparent, rgba(110, 231, 183, 0.14));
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

/* Compact Timeline Archive Card */
.tt-timeline-card {
  --k: #334155;
  display: flex;
  flex-direction: column;
  background: var(--parchment);
  color: var(--ink);
  border: 1px solid var(--brass-d);
  border-left: 5px solid var(--k);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.42);
}
.tt-timeline-card.k-book { --k: #7c2424; }
.tt-timeline-card.k-art { --k: #8f5d16; }
.tt-timeline-card.k-music { --k: #1e4268; }
.tt-timeline-card.k-stage { --k: #5c1d48; }
.tt-timeline-card.k-film { --k: #283033; }

.tt-timeline-card.is-illuminated {
  border-color: var(--brass-l);
  box-shadow:
    0 0 0 2px rgba(235, 208, 155, 0.6),
    0 0 20px rgba(200, 157, 84, 0.45);
  animation: tt-card-settle 0.8s ease-out;
}
@keyframes tt-card-settle {
  0% { filter: brightness(1.3); transform: scale(1.02); }
  100% { filter: brightness(1); transform: scale(1); }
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
   3. MODALS & RESULTS LEDGER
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
  width: min(360px, 92vw);
  padding: 20px 18px;
  text-align: center;
  background: var(--parchment);
  color: var(--ink);
  border: 2px solid var(--brass);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.85);
}
.tt-accession-modal.is-miss { border-color: var(--crimson); }
.tt-rm-emotion {
  font: 700 10px/1.2 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--emerald);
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
  width: 54px;
  height: 64px;
  border: 2px solid var(--brass);
  background: #12211c;
}
.tt-dialog-avatar svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.tt-dialog-eyebrow { font: 700 9.5px/1 var(--tt-mono), monospace; color: var(--emerald); letter-spacing: 0.08em; }
.tt-dialog-title { margin: 3px 0 0; font: 700 23px/1.1 var(--tt-display), Georgia, serif; color: var(--mahogany); }
.tt-dialog-msg { margin: 0 0 12px; font-size: 14.5px; line-height: 1.5; }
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
.tt-ledger-sub { margin: 0; max-width: 44ch; color: #d6cec0; font-size: 14px; line-height: 1.45; }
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
   4. RESPONSIVE / MOBILE (FITS VIEWPORT CLEANLY WITHOUT OVERFLOW)
   =========================================================================== */
@media (max-width: 860px) {
  .tt-shell {
    padding: 16px 14px;
    min-height: 100dvh;
  }
  .tt-leather-blotter { inset: 8px; }
  .tt-desk-prop { width: 54px; height: 54px; opacity: 0.7; }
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

  .tt-play {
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
  .tt-gallery-shaft { max-height: 54vh; padding: 10px 8px; }
}
`;