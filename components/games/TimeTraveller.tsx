"use client";

import {
  Caveat,
  IM_Fell_English,
  JetBrains_Mono,
  Libre_Caslon_Text,
  Playfair_Display,
} from "next/font/google";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  CLASSIC_FAME,
  KINDS,
  cards,
  sourceUrl,
  type CultureCard,
  type Kind,
} from "@/content/games/britain";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "900"],
  style: ["normal", "italic"],
  variable: "--tt-display",
  display: "swap",
});
const caslon = Libre_Caslon_Text({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--tt-text",
  display: "swap",
});
const fell = IM_Fell_English({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--tt-note",
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--tt-mono",
  display: "swap",
});
const caveat = Caveat({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--tt-hand",
  display: "swap",
});

type ViewLayer = "room" | "desk" | "exhibit" | "catalogue";
type RarityTier = 1 | 2 | 3 | 4; // 1 = Falzifikát, 2 = Bežný, 3 = Výnimočný, 4 = Unikátny

interface PlacedTimelineCard {
  card: CultureCard;
  correct: boolean;
  placedOrder: number;
}

interface CatalogueRecord {
  cardId: string;
  catNo: string;
  rarity: RarityTier;
  count: number;
  misdated: boolean;
}

interface RewardState {
  points: number;
  tierLabel: string;
  relicName: string;
  summary: string;
  correctCount: number;
  totalCount: number;
}

const RARITY_LABELS: Record<RarityTier, string> = {
  1: "Falzifikát",
  2: "Bežný",
  3: "Výnimočný",
  4: "Unikátny",
};

const WREN_QUOTES = [
  "„Nový prípad čaká na stole. Zoraďte diela na časovej osi od najstaršieho po najnovšie.“",
  "„Všímajte si sloh, médium a mená autorov — často prezradia storočie skôr než pečiatka.“",
  "„Ak máte v kartotéke dva duplikáty, môžete ich na stole vymeniť za indíciu obdobia.“",
  "„Aj zle datovaný exponát zostáva v archíve ako falzifikát — pre výstrahu budúcim kurátorom.“",
];

const ROUND_TARGET = 6;
const STORAGE_KEY = "british-time-museum-timeline-v2";

/* --------------------------------------------------------------------------- Safe Card Metadata Helpers */
function readCardMeta(card: CultureCard, keys: string[], fallback = ""): string {
  const rec = card as unknown as Record<string, unknown>;
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === "string" && val.trim().length > 0) return val.trim();
  }
  return fallback;
}

function getCardSubtitle(card: CultureCard): string {
  return readCardMeta(
    card,
    ["creator", "author", "artist", "maker", "subtitle", "person"],
    KINDS[card.kind]?.plural ?? "Britský archív"
  );
}

function getCardNote(card: CultureCard): string {
  return readCardMeta(
    card,
    ["clue", "hint", "summary", "description", "note", "context"],
    "Archívny záznam z britských zbierok. Overte chronologické zaradenie."
  );
}

function computeRarity(card: CultureCard, correct: boolean): RarityTier {
  if (!correct) return 1;
  if (card.fame >= CLASSIC_FAME + 2) return 4;
  if (card.fame >= CLASSIC_FAME) return 3;
  return 2;
}

function formatCatNo(card: CultureCard, idx: number): string {
  const yearPart = typeof card.year === "number" ? Math.abs(card.year) : 1850;
  return `MS-${yearPart}-${String(idx + 1).padStart(3, "0")}`;
}

function shuffleCards<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* --------------------------------------------------------------------------- Seeded Bookshelf Generator (1:1 from Mockup) */
function generateBookshelf() {
  let s = 7;
  const r = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const cols = ["#6b2121", "#184d3f", "#1c3b5c", "#7c5015", "#4c1b3d", "#3a2314", "#8f6d34", "#2e4a3a"];
  const books: { x: number; y: number; w: number; h: number; c: string; mark: boolean }[] = [];

  [128, 208, 288, 368].forEach((shelf) => {
    let x = 654;
    while (x < 936) {
      const w = 8 + r() * 7;
      const h = 44 + r() * 30;
      const c = cols[Math.floor(r() * cols.length)];
      books.push({ x, y: shelf - h, w, h, c, mark: r() < 0.35 });
      x += w + 1;
      if (r() < 0.08) x += 10;
    }
  });
  return books;
}

/* --------------------------------------------------------------------------- Main Component */
export function TimeTraveller() {
  const [view, setView] = useState<ViewLayer>("room");

  // Room & Evelyn Wren dialogue (hidden until clicked)
  const [wrenOpen, setWrenOpen] = useState(false);
  const [wrenQuoteIdx, setWrenQuoteIdx] = useState(0);
  const [wrenGesture, setWrenGesture] = useState(false);

  const guideDialogRef = useRef<HTMLDialogElement>(null);
  const drawerDialogRef = useRef<HTMLDialogElement>(null);

  // Settings / Archive Filters
  const [classicsOnly, setClassicsOnly] = useState(true);
  const [kindFilter, setKindFilter] = useState<"all" | Kind>("all");
  const [showLinkHints, setShowLinkHints] = useState(true);

  // Timeline Round State
  const [timeline, setTimeline] = useState<PlacedTimelineCard[]>([]);
  const [deck, setDeck] = useState<CultureCard[]>([]);
  const [activeCard, setActiveCard] = useState<CultureCard | null>(null);
  const [centuryHintActive, setCenturyHintActive] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Score, Seals & Persistent Catalogue
  const [score, setScore] = useState(0);
  const [seals, setSeals] = useState(3);
  const [records, setRecords] = useState<Record<string, CatalogueRecord>>({});
  const [drawerFilter, setDrawerFilter] = useState<"all" | Kind>("all");
  const [reward, setReward] = useState<RewardState | null>(null);

  const books = useMemo(() => generateBookshelf(), []);

  const pool = useMemo(() => {
    return cards.filter((c) => {
      if (classicsOnly && c.fame < CLASSIC_FAME) return false;
      if (kindFilter !== "all" && c.kind !== kindFilter) return false;
      return true;
    });
  }, [classicsOnly, kindFilter]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.score === "number") setScore(parsed.score);
        if (parsed.records && typeof parsed.records === "object") {
          setRecords(parsed.records);
        }
      }
    } catch {
      /* ignore */
    }
  }, []);

  const persistProgress = (nextScore: number, nextRecords: Record<string, CatalogueRecord>) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ score: nextScore, records: nextRecords })
      );
    } catch {
      /* ignore */
    }
  };

  const startTimelineRound = (customPool?: CultureCard[]) => {
    const source = (customPool ?? pool).length >= 3 ? (customPool ?? pool) : cards;
    const shuffled = shuffleCards(source);
    const anchor = shuffled[0];
    const rest = shuffled.slice(1, ROUND_TARGET);
    const nextActive = rest[0] ?? null;

    setTimeline(
      anchor
        ? [{ card: anchor, correct: true, placedOrder: 1 }]
        : []
    );
    setDeck(rest.slice(1));
    setActiveCard(nextActive);
    setCenturyHintActive(false);
    setLastFeedback(null);
    setSeals(3);
    setReward(null);

    if (anchor) {
      setRecords((prev) => {
        if (prev[anchor.id]) return prev;
        const idx = cards.findIndex((c) => c.id === anchor.id);
        return {
          ...prev,
          [anchor.id]: {
            cardId: anchor.id,
            catNo: formatCatNo(anchor, Math.max(0, idx)),
            rarity: computeRarity(anchor, true),
            count: 1,
            misdated: false,
          },
        };
      });
    }
  };

  useEffect(() => {
    startTimelineRound(pool);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleWrenClick = () => {
    setWrenGesture(false);
    requestAnimationFrame(() => setWrenGesture(true));
    if (!wrenOpen) {
      setWrenOpen(true);
    } else {
      setWrenQuoteIdx((idx) => (idx + 1) % WREN_QUOTES.length);
    }
  };

  const handlePlaceAtSlot = (slotIndex: number) => {
    if (!activeCard) return;

    const prevItem = slotIndex > 0 ? timeline[slotIndex - 1] : null;
    const nextItem = slotIndex < timeline.length ? timeline[slotIndex] : null;

    const afterPrev = !prevItem || prevItem.card.year <= activeCard.year;
    const beforeNext = !nextItem || activeCard.year <= nextItem.card.year;
    const isCorrect = afterPrev && beforeNext;

    const nextTimeline = [
      ...timeline,
      { card: activeCard, correct: isCorrect, placedOrder: timeline.length + 1 },
    ].sort((a, b) => a.card.year - b.card.year);

    const deltaPoints = isCorrect ? (centuryHintActive ? 15 : 25) : 0;
    const nextScore = score + deltaPoints;
    const nextSeals = isCorrect ? seals : Math.max(0, seals - 1);

    const cardIdx = Math.max(0, cards.findIndex((c) => c.id === activeCard.id));
    const existing = records[activeCard.id];
    const nextRecords: Record<string, CatalogueRecord> = {
      ...records,
      [activeCard.id]: existing
        ? {
            ...existing,
            count: existing.count + 1,
            rarity: isCorrect && existing.misdated ? computeRarity(activeCard, true) : existing.rarity,
            misdated: existing.misdated && !isCorrect,
          }
        : {
            cardId: activeCard.id,
            catNo: formatCatNo(activeCard, cardIdx),
            rarity: computeRarity(activeCard, isCorrect),
            count: 1,
            misdated: !isCorrect,
          },
    };

    setTimeline(nextTimeline);
    setScore(nextScore);
    setSeals(nextSeals);
    setRecords(nextRecords);
    persistProgress(nextScore, nextRecords);
    setCenturyHintActive(false);

    setLastFeedback({
      ok: isCorrect,
      text: isCorrect
        ? `Overené: „${activeCard.title}“ (${activeCard.year}) zapadá na os (+${deltaPoints} bodov).`
        : `Chybné datovanie: „${activeCard.title}“ patrí do roku ${activeCard.year}. Zaradené na správne miesto.`,
    });

    const roundEnded = deck.length === 0 || nextSeals === 0;
    if (roundEnded) {
      setActiveCard(null);
      const correctCount = nextTimeline.filter((t) => t.correct).length;
      const totalCount = nextTimeline.length;
      const bonus = nextSeals > 0 ? correctCount * 10 : 15;
      const finalScore = nextScore + bonus;
      setScore(finalScore);
      persistProgress(finalScore, nextRecords);

      setReward({
        points: bonus,
        tierLabel:
          correctCount === totalCount
            ? "EXTRAORDINARY · PERFECT CHRONOLOGY"
            : nextSeals > 0
            ? "CURATORIAL · VERIFIED"
            : "ARCHIVE · PARTIAL RECOVERY",
        relicName:
          correctCount === totalCount
            ? "Royal Greenwich Chronometer"
            : "Curator's Wax Seal",
        summary: `Na časovú os ste zaradili ${correctCount} z ${totalCount} diel bez chronologickej chyby.`,
        correctCount,
        totalCount,
      });
    } else {
      setActiveCard(deck[0]);
      setDeck(deck.slice(1));
    }
  };

  const duplicatesAvailable = useMemo(() => {
    return Object.values(records).reduce((sum, r) => sum + Math.max(0, r.count - 1), 0);
  }, [records]);

  const redeemDuplicatesForHint = () => {
    if (duplicatesAvailable < 2 || !activeCard || centuryHintActive) return;
    let toSpend = 2;
    const updated: Record<string, CatalogueRecord> = {};
    for (const [id, rec] of Object.entries(records)) {
      if (toSpend > 0 && rec.count > 1) {
        const take = Math.min(toSpend, rec.count - 1);
        updated[id] = { ...rec, count: rec.count - take };
        toSpend -= take;
      } else {
        updated[id] = rec;
      }
    }
    setRecords(updated);
    persistProgress(score, updated);
    setCenturyHintActive(true);
  };

  const literatureCount = timeline.filter((t) => t.card.kind === "book" || t.card.kind === "stage").length;
  const visualArtCount = timeline.filter((t) => t.card.kind === "art").length;
  const musicFilmCount = timeline.filter((t) => t.card.kind === "music" || t.card.kind === "film").length;

  const unlockedEntries = useMemo(() => {
    return Object.values(records)
      .map((rec) => {
        const card = cards.find((c) => c.id === rec.cardId);
        return card ? { rec, card } : null;
      })
      .filter((x): x is { rec: CatalogueRecord; card: CultureCard } => Boolean(x))
      .filter((x) => drawerFilter === "all" || x.card.kind === drawerFilter);
  }, [records, drawerFilter]);

  const lockedSampleCards = useMemo(() => {
    return cards
      .filter((c) => !records[c.id])
      .filter((c) => drawerFilter === "all" || c.kind === drawerFilter)
      .slice(0, Math.max(0, 6 - unlockedEntries.length));
  }, [records, drawerFilter, unlockedEntries.length]);

  const totalUnlocked = Object.keys(records).length;
  const exhibitPreview = timeline.slice(0, 4);

  return (
    <div
      className={`btm-root ${playfair.variable} ${caslon.variable} ${fell.variable} ${mono.variable} ${caveat.variable}`}
    >
      <style>{STYLES}</style>

      {/* Top Navigation Across the 4 Museum Layers */}
      <nav className="btm-tabs" aria-label="Obrazovky múzea">
        <button
          type="button"
          className={view === "room" ? "is-active" : ""}
          onClick={() => setView("room")}
        >
          1 · Archívna izba
        </button>
        <button
          type="button"
          className={view === "desk" ? "is-active" : ""}
          onClick={() => setView("desk")}
        >
          2 · Pracovný stôl
        </button>
        <button
          type="button"
          className={view === "exhibit" ? "is-active" : ""}
          onClick={() => setView("exhibit")}
        >
          3 · Výstava a odmena
        </button>
        <button
          type="button"
          className={view === "catalogue" ? "is-active" : ""}
          onClick={() => setView("catalogue")}
        >
          4 · Kartotéka ({totalUnlocked} / {cards.length})
        </button>
      </nav>

      {/* Dialog: Návod kurátora */}
      <dialog ref={guideDialogRef} className="btm-dialog" aria-labelledby="btm-guide-title">
        <h3 id="btm-guide-title">Pravidlá kurátora</h3>
        <ol>
          <li>
            <strong>Čítaj dokument na stole:</strong> Každý exponát nesie názov, autora a kontext, no rok vzniku je skrytý.
          </li>
          <li>
            <strong>Zaradzuj na časovú os:</strong> Klikni na voľný slot na časovej osi (pred, medzi alebo za už overené diela).
          </li>
          <li>
            <strong>Buduj kartotéku:</strong> Overené diela získavajú katalógové číslo. Dva duplikáty môžeš vymeniť za indíciu storočia.
          </li>
        </ol>
        <form method="dialog" className="btm-dialog-foot">
          <button className="btm-btn">Späť do izby</button>
        </form>
      </dialog>

      {/* Dialog: Zásuvka / Nastavenia */}
      <dialog ref={drawerDialogRef} className="btm-dialog" aria-labelledby="btm-drawer-title">
        <h3 id="btm-drawer-title">Nastavenia archívu</h3>
        <label className="btm-check">
          <input
            type="checkbox"
            checked={classicsOnly}
            onChange={(e) => {
              const val = e.target.checked;
              setClassicsOnly(val);
              const nextPool = cards.filter(
                (c) => (!val || c.fame >= CLASSIC_FAME) && (kindFilter === "all" || c.kind === kindFilter)
              );
              startTimelineRound(nextPool);
            }}
          />
          <span>Iba kľúčové klasické diela (odporúčané)</span>
        </label>
        <label className="btm-check">
          <input
            type="checkbox"
            checked={showLinkHints}
            onChange={(e) => setShowLinkHints(e.target.checked)}
          />
          <span>Zobrazovať časové rozpätia medzi kartami na osi</span>
        </label>
        <div className="btm-set-row">
          <span>Oddelenie archívu:</span>
          <div className="btm-pill-group">
            {(["all", "book", "art", "music", "stage", "film"] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={kindFilter === k ? "is-active" : ""}
                onClick={() => {
                  setKindFilter(k);
                  const nextPool = cards.filter(
                    (c) => (!classicsOnly || c.fame >= CLASSIC_FAME) && (k === "all" || c.kind === k)
                  );
                  startTimelineRound(nextPool);
                }}
              >
                {k === "all" ? "Všetky" : KINDS[k]?.plural ?? k}
              </button>
            ))}
          </div>
        </div>
        <form method="dialog" className="btm-dialog-foot">
          <button className="btm-btn">Hotovo</button>
        </form>
      </dialog>

      {/* =====================================================================
          1. ARCHÍVNA IZBA (1:1 UNCUT SVG FROM MOCKUP + DOCKED CARDS BELOW DESK)
         ===================================================================== */}
      {view === "room" && (
        <section className="btm-view" aria-label="Archívna izba">
          <div className="btm-room">
            <svg
              className="btm-scene"
              viewBox="0 0 1000 620"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <pattern id="damask" width="56" height="64" patternUnits="userSpaceOnUse">
                  <rect width="56" height="64" fill="#1a2f25" />
                  <path d="M28,6 L40,22 L28,38 L16,22 Z" fill="none" stroke="#2f4f41" strokeWidth="1.2" />
                  <path d="M28,22 C34,30 34,40 28,50 C22,40 22,30 28,22 Z" fill="#23402f" opacity=".9" />
                  <circle cx="0" cy="32" r="5" fill="#2f4f41" />
                  <circle cx="56" cy="32" r="5" fill="#2f4f41" />
                  <circle cx="28" cy="60" r="2" fill="#c89d54" opacity=".35" />
                </pattern>
                <pattern id="hatchInk" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
                  <line x1="0" y1="0" x2="0" y2="4" stroke="#140d07" strokeWidth="0.9" />
                </pattern>
                <pattern id="hatchBrass" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
                  <line x1="0" y1="0" x2="0" y2="5" stroke="#c89d54" strokeWidth="0.7" opacity=".35" />
                </pattern>
                <pattern id="brocade" width="12" height="12" patternUnits="userSpaceOnUse">
                  <path d="M6,1 L11,6 L6,11 L1,6 Z" fill="none" stroke="#c89d54" strokeWidth=".6" opacity=".55" />
                  <circle cx="6" cy="6" r=".9" fill="#c89d54" opacity=".6" />
                </pattern>
                <pattern id="chainLinks" width="10" height="12" patternUnits="userSpaceOnUse">
                  <ellipse cx="5" cy="3" rx="2.4" ry="3.2" fill="none" stroke="#c89d54" strokeWidth="1.1" />
                  <ellipse cx="5" cy="9" rx="2.4" ry="3.2" fill="none" stroke="#8f6d34" strokeWidth="1.1" />
                </pattern>
                <linearGradient id="woodDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#3a2214" />
                  <stop offset="1" stopColor="#1a0f08" />
                </linearGradient>
                <linearGradient id="deskTop" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#16372d" />
                  <stop offset="1" stopColor="#0b1f19" />
                </linearGradient>
                <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#2a4c52" />
                  <stop offset="1" stopColor="#0f2226" />
                </linearGradient>
                <linearGradient id="velvet" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#2e0c10" />
                  <stop offset=".45" stopColor="#6b1d24" />
                  <stop offset="1" stopColor="#2e0c10" />
                </linearGradient>
                <linearGradient id="brassG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f6e3b4" />
                  <stop offset=".5" stopColor="#c89d54" />
                  <stop offset="1" stopColor="#6e4d1b" />
                </linearGradient>
                <linearGradient id="jacket" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#3f2a1e" />
                  <stop offset="1" stopColor="#24160f" />
                </linearGradient>
                <linearGradient id="glassLamp" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fef3c7" stopOpacity=".55" />
                  <stop offset=".6" stopColor="#fde68a" stopOpacity=".18" />
                  <stop offset="1" stopColor="#78350f" stopOpacity=".35" />
                </linearGradient>
                <linearGradient id="paintingGlass" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity=".12" />
                  <stop offset=".5" stopColor="#fff" stopOpacity="0" />
                  <stop offset="1" stopColor="#fff" stopOpacity=".05" />
                </linearGradient>
                <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="#fde68a" stopOpacity=".5" />
                  <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="flame" cx="50%" cy="60%" r="55%">
                  <stop offset="0" stopColor="#fffbeb" />
                  <stop offset=".4" stopColor="#fde68a" />
                  <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="vignette" cx="50%" cy="42%" r="72%">
                  <stop offset=".5" stopColor="#000" stopOpacity="0" />
                  <stop offset="1" stopColor="#000" stopOpacity=".8" />
                </radialGradient>
                <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f3d2b8" />
                  <stop offset="1" stopColor="#e2b898" />
                </linearGradient>
              </defs>

              {/* stena: tapeta s damaskovym vzorom */}
              <rect width="1000" height="620" fill="url(#damask)" />
              <rect width="1000" height="400" fill="#000" opacity=".15" />

              {/* lista a obkladacky */}
              <rect x="0" y="398" width="1000" height="222" fill="url(#woodDark)" />
              <g fill="none" stroke="#4d311c" strokeWidth="3">
                <rect x="24" y="420" width="200" height="170" />
                <rect x="256" y="420" width="200" height="170" />
                <rect x="488" y="420" width="200" height="170" />
              </g>
              <rect x="0" y="396" width="1000" height="5" fill="#6e501e" />

              {/* okno s dazdom a zaclonami */}
              <rect x="66" y="64" width="232" height="300" fill="url(#glass)" stroke="#2c190e" strokeWidth="12" />
              <g stroke="#bae6fd" strokeOpacity=".18" strokeWidth="1.2" strokeLinecap="round">
                <line x1="96" y1="90" x2="88" y2="130" />
                <line x1="140" y1="110" x2="132" y2="158" />
                <line x1="210" y1="84" x2="202" y2="124" />
                <line x1="120" y1="200" x2="112" y2="240" />
                <line x1="236" y1="190" x2="226" y2="236" />
                <line x1="170" y1="260" x2="162" y2="300" />
              </g>
              <path d="M70,300 Q120,270 160,300 T 294,290 L294,364 L70,364 Z" fill="#0c1c1f" />
              <line x1="179" y1="64" x2="179" y2="364" stroke="#2c190e" strokeWidth="6" />
              <line x1="66" y1="186" x2="298" y2="186" stroke="#2c190e" strokeWidth="5" />
              <line x1="30" y1="40" x2="334" y2="40" stroke="#c89d54" strokeWidth="6" strokeLinecap="round" />
              <path d="M36,44 C58,130 46,260 70,372 L34,372 Z" fill="url(#velvet)" />
              <path d="M328,44 C306,130 318,260 292,372 L330,372 Z" fill="url(#velvet)" />
              <g stroke="#1a0608" strokeOpacity=".5" strokeWidth="2" fill="none">
                <path d="M50,60 C66,150 58,250 66,360" />
                <path d="M314,60 C298,150 306,250 300,360" />
              </g>

              {/* tmava rytina v tmavom ramci, pasivna (nekliká sa) */}
              <rect x="322" y="88" width="112" height="150" fill="#0d0805" stroke="#5a4426" strokeWidth="3" />
              <rect x="331" y="97" width="94" height="132" fill="#3b2f20" />
              <rect x="331" y="97" width="94" height="132" fill="url(#hatchInk)" opacity=".75" />
              <circle cx="378" cy="150" r="36" fill="none" stroke="#120b06" strokeWidth="1.6" />
              <circle cx="378" cy="150" r="22" fill="none" stroke="#120b06" strokeWidth="1.2" />
              <line x1="378" y1="150" x2="378" y2="114" stroke="#120b06" strokeWidth="1.6" />
              <line x1="378" y1="150" x2="402" y2="164" stroke="#120b06" strokeWidth="2" />
              <g fill="#120b06">
                <circle cx="378" cy="150" r="2" />
                <circle cx="352" cy="120" r="1.3" />
                <circle cx="404" cy="122" r="1.3" />
                <circle cx="352" cy="180" r="1.3" />
                <circle cx="404" cy="180" r="1.3" />
              </g>
              <rect x="331" y="97" width="94" height="132" fill="url(#paintingGlass)" />
              <rect x="331" y="97" width="94" height="132" fill="#000" opacity=".3" />
              <text
                x="378" y="222" textAnchor="middle"
                fontFamily="IM Fell English,Georgia,serif" fontStyle="italic" fontSize="10" fill="#8a7656"
              >
                An Orrery, engraved 1868
              </text>

              {/* kniznica vpravo */}
              <rect x="628" y="26" width="344" height="18" fill="#3a2214" stroke="#6e501e" strokeWidth="2" />
              <rect x="640" y="44" width="320" height="356" fill="#120a05" />
              <rect x="640" y="44" width="320" height="356" fill="url(#hatchBrass)" opacity=".3" />
              <g fill="#4d311c">
                <rect x="652" y="128" width="296" height="8" />
                <rect x="652" y="208" width="296" height="8" />
                <rect x="652" y="288" width="296" height="8" />
                <rect x="652" y="368" width="296" height="8" />
                <rect x="640" y="392" width="320" height="8" />
              </g>
              <g id="books">
                {books.map((b, i) => (
                  <g key={i}>
                    <rect
                      x={b.x.toFixed(1)} y={b.y.toFixed(1)} width={b.w.toFixed(1)} height={b.h.toFixed(1)}
                      fill={b.c} stroke="#0f0804" strokeWidth="0.8"
                    />
                    {b.mark && (
                      <rect
                        x={(b.x + b.w / 2 - 0.5).toFixed(1)} y={(b.y + 6).toFixed(1)}
                        width="1" height="3" fill="#c89d54"
                      />
                    )}
                  </g>
                ))}
              </g>

              <circle cx="500" cy="176" r="210" fill="url(#lampGlow)" pointerEvents="none" />
              {/* zavesna plynova lampa */}
              <g>
                <circle cx="500" cy="4" r="13" fill="url(#brassG)" stroke="#3b2608" strokeWidth="1" />
                <circle cx="500" cy="4" r="7" fill="none" stroke="#3b2608" strokeWidth=".8" />
                <g fill="#c89d54">
                  <circle cx="513" cy="4" r="2.2" />
                  <circle cx="509" cy="13" r="2.2" />
                  <circle cx="491" cy="13" r="2.2" />
                  <circle cx="487" cy="4" r="2.2" />
                  <circle cx="500" cy="-6" r="2.2" />
                </g>
                <rect x="495" y="16" width="10" height="96" fill="url(#chainLinks)" />
                <path d="M478,112 Q500,104 522,112 L528,122 L472,122 Z" fill="url(#brassG)" stroke="#3b2608" strokeWidth="1" />
                <path d="M480,116 Q500,110 520,116" fill="none" stroke="#fff3c4" strokeWidth=".8" opacity=".6" />
                <path d="M472,118 C452,116 444,104 448,94 C452,86 462,88 460,96 C458,102 452,100 452,96" fill="none" stroke="url(#brassG)" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M528,118 C548,116 556,104 552,94 C548,86 538,88 540,96 C542,102 548,100 548,96" fill="none" stroke="url(#brassG)" strokeWidth="2.6" strokeLinecap="round" />
                <polygon points="462,122 538,122 552,200 448,200" fill="url(#glassLamp)" stroke="#c89d54" strokeWidth="1.4" />
                <g stroke="#c89d54" strokeLinecap="round">
                  <line x1="462" y1="122" x2="448" y2="200" strokeWidth="2.2" />
                  <line x1="538" y1="122" x2="552" y2="200" strokeWidth="2.2" />
                  <line x1="500" y1="122" x2="500" y2="200" strokeWidth="1.4" />
                  <line x1="481" y1="122" x2="474" y2="200" strokeWidth="1" />
                  <line x1="519" y1="122" x2="526" y2="200" strokeWidth="1" />
                </g>
                <ellipse className="flame" cx="500" cy="164" rx="16" ry="20" fill="url(#flame)" />
                <path d="M500,150 Q504,160 500,172 Q496,160 500,150 Z" fill="#fffbeb" />
                <path d="M440,200 Q500,216 560,200 L556,206 Q500,222 444,206 Z" fill="url(#brassG)" stroke="#3b2608" strokeWidth=".8" />
                <path d="M478,206 Q500,218 522,206 L520,214 Q500,224 480,214 Z" fill="#6e4d1b" />
                <ellipse cx="500" cy="224" rx="10" ry="4" fill="url(#brassG)" />
                <circle cx="500" cy="232" r="4" fill="#c89d54" stroke="#3b2608" strokeWidth=".8" />
                <g fill="#ebd09b">
                  <circle cx="458" cy="204" r="2" />
                  <circle cx="542" cy="204" r="2" />
                </g>
              </g>

              {/* Evelyn Wren: klbova postava (kliknutim sa pohne a prehovori) */}
              <g
                id="wren"
                className={wrenGesture ? "is-gesture" : ""}
                role="button"
                tabIndex={0}
                aria-label="Evelyn Wren – kliknutím ju pohnete a zobrazíte jej odkaz"
                onClick={handleWrenClick}
                onKeyDown={(e: ReactKeyboardEvent<SVGGElement>) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleWrenClick();
                  }
                }}
                onAnimationEnd={() => setWrenGesture(false)}
              >
                <rect className="wren-hit" x="390" y="180" width="220" height="270" />

                {/* lava ruka (za trupom): horna cast */}
                <g className="armL">
                  <line x1="438" y1="338" x2="422" y2="400" stroke="#2b1c14" strokeWidth="24" strokeLinecap="round" />
                  <line x1="436" y1="344" x2="426" y2="390" stroke="#3f2a1e" strokeWidth="3" strokeLinecap="round" opacity=".6" />
                </g>
                <g className="forearmL">
                  <line x1="422" y1="400" x2="414" y2="434" stroke="#2b1c14" strokeWidth="20" strokeLinecap="round" />
                  <line x1="418" y1="422" x2="410" y2="428" stroke="#f4ebd9" strokeWidth="7" />
                  <ellipse cx="412" cy="442" rx="7" ry="9" fill="url(#skin)" stroke="#b38466" strokeWidth=".6" />
                  <path d="M408,446 Q412,450 417,446" fill="none" stroke="#b38466" strokeWidth=".7" />
                  <line x1="412" y1="440" x2="386" y2="404" stroke="#22190f" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M386,404 C380,398 376,390 382,384 C390,392 392,398 386,404 Z" fill="#f1e6cc" stroke="#8a7456" strokeWidth=".6" />
                </g>

                {/* trup */}
                <g className="torso">
                  <path d="M426,340 C434,302 466,290 500,290 C534,290 566,302 574,340 L590,440 L410,440 Z" fill="url(#jacket)" stroke="#140b06" strokeWidth="2" />
                  <path d="M458,296 L474,334 L452,420 L440,380 Z" fill="#241610" stroke="#0c0604" strokeWidth="1" />
                  <path d="M542,296 L526,334 L548,420 L560,380 Z" fill="#241610" stroke="#0c0604" strokeWidth="1" />
                  <path d="M464,298 L536,298 L532,440 L468,440 Z" fill="#163c31" stroke="#c89d54" strokeWidth="1.2" />
                  <path d="M464,298 L536,298 L532,440 L468,440 Z" fill="url(#brocade)" />
                  <path d="M470,302 L530,302 L527,436 L473,436 Z" fill="none" stroke="#c89d54" strokeWidth=".6" opacity=".6" />
                  <g fill="#ebd09b" stroke="#6e4d1b" strokeWidth=".6">
                    <circle cx="500" cy="336" r="2.8" />
                    <circle cx="500" cy="366" r="2.8" />
                    <circle cx="500" cy="396" r="2.8" />
                    <circle cx="500" cy="426" r="2.8" />
                  </g>
                  <rect x="516" y="372" width="16" height="12" rx="1" fill="#0c1f19" stroke="#c89d54" strokeWidth=".8" />
                  <path d="M464,350 Q500,392 536,350" fill="none" stroke="#ebd09b" strokeWidth="1.2" strokeDasharray="2.5 1.5" />
                  <rect x="528" y="354" width="10" height="14" rx="1.5" fill="#7c2424" stroke="#ebd09b" strokeWidth=".9" />
                  <path d="M472,296 C480,286 520,286 528,296 L532,304 L500,334 L468,304 Z" fill="#f4ebd9" stroke="#8a7456" strokeWidth=".8" />
                  <g fill="#f4ebd9" stroke="#b9a27a" strokeWidth=".4">
                    <circle cx="476" cy="300" r="2" />
                    <circle cx="484" cy="296" r="2" />
                    <circle cx="492" cy="294" r="2" />
                    <circle cx="500" cy="293" r="2" />
                    <circle cx="508" cy="294" r="2" />
                    <circle cx="516" cy="296" r="2" />
                    <circle cx="524" cy="300" r="2" />
                  </g>
                  <path d="M500,326 L490,320 L494,332 Z M500,326 L510,320 L506,332 Z" fill="#1d3a2f" stroke="#0c1612" strokeWidth=".6" />
                  <ellipse cx="500" cy="344" rx="6" ry="7" fill="#7c2424" stroke="#ebd09b" strokeWidth="1.6" />
                  <path d="M497,341 Q500,338 503,342 L502,347 Q499,349 497,347 Z" fill="#f4ebd9" />
                  <path d="M490,258 L510,258 L512,298 L488,298 Z" fill="url(#skin)" />
                </g>

                {/* prava ruka: horna cast */}
                <g className="armR">
                  <line x1="562" y1="338" x2="578" y2="400" stroke="#2b1c14" strokeWidth="24" strokeLinecap="round" />
                  <line x1="566" y1="344" x2="574" y2="390" stroke="#3f2a1e" strokeWidth="3" strokeLinecap="round" opacity=".6" />
                </g>
                {/* prava ruka: predlaktie, ruka a lupa */}
                <g className="forearmR">
                  <line x1="578" y1="400" x2="588" y2="434" stroke="#2b1c14" strokeWidth="20" strokeLinecap="round" />
                  <line x1="582" y1="422" x2="592" y2="428" stroke="#f4ebd9" strokeWidth="7" />
                  <ellipse cx="592" cy="442" rx="7" ry="9" fill="url(#skin)" stroke="#b38466" strokeWidth=".6" transform="rotate(20 592 442)" />
                  <path d="M588,448 Q594,452 599,446" fill="none" stroke="#b38466" strokeWidth=".7" />
                  <line x1="596" y1="436" x2="614" y2="418" stroke="#4a2314" strokeWidth="4.5" strokeLinecap="round" />
                  <circle cx="620" cy="410" r="14" fill="#bae6fd" fillOpacity=".22" stroke="#c89d54" strokeWidth="3.5" />
                  <circle cx="620" cy="410" r="11" fill="none" stroke="#ebd09b" strokeWidth=".8" />
                  <path d="M612,402 Q616,398 622,400" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity=".7" />
                </g>

                {/* hlava */}
                <g className="head">
                  <circle cx="500" cy="186" r="17" fill="#462014" stroke="#260f08" strokeWidth="1" />
                  <path d="M490,172 Q500,166 510,172" fill="none" stroke="#6b3423" strokeWidth="1.2" />
                  <path d="M487,181 Q500,176 513,181" fill="none" stroke="#6b3423" strokeWidth="1" opacity=".7" />
                  <path d="M478,192 L522,180" stroke="#c89d54" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="522" cy="180" r="2.2" fill="#ebd09b" />
                  <path d="M466,236 C464,212 478,194 500,194 C522,194 536,212 534,236 C534,262 520,276 500,276 C480,276 466,262 466,236 Z" fill="url(#skin)" stroke="#b38466" strokeWidth="1.1" />
                  <ellipse cx="478" cy="252" rx="7" ry="4" fill="#e8a090" opacity=".35" />
                  <ellipse cx="522" cy="252" rx="7" ry="4" fill="#e8a090" opacity=".35" />
                  <path d="M464,232 C462,204 478,192 500,192 C522,192 538,204 536,232 C530,218 516,208 500,208 C486,208 472,218 464,232 Z" fill="#462014" />
                  <path d="M478,206 Q492,200 500,212" fill="none" stroke="#6b3423" strokeWidth="1" opacity=".7" />
                  <path d="M522,206 Q508,200 500,212" fill="none" stroke="#6b3423" strokeWidth="1" opacity=".7" />
                  <ellipse cx="535" cy="240" rx="4" ry="6" fill="#ecc4a6" stroke="#b38466" strokeWidth=".8" />
                  <circle cx="535" cy="249" r="2.2" fill="#ebd09b" />
                  <path d="M472,222 Q482,215 492,221" fill="none" stroke="#462014" strokeWidth="2" strokeLinecap="round" />
                  <path d="M508,221 Q518,215 528,222" fill="none" stroke="#462014" strokeWidth="2" strokeLinecap="round" />
                  <ellipse cx="484" cy="234" rx="5" ry="3.2" fill="#f8f4ec" stroke="#8a7456" strokeWidth=".6" />
                  <ellipse cx="516" cy="234" rx="5" ry="3.2" fill="#f8f4ec" stroke="#8a7456" strokeWidth=".6" />
                  <circle cx="484" cy="234" r="2.2" fill="#5a3a22" />
                  <circle cx="516" cy="234" r="2.2" fill="#5a3a22" />
                  <circle cx="484" cy="234" r="1.1" fill="#1e293b" />
                  <circle cx="516" cy="234" r="1.1" fill="#1e293b" />
                  <circle cx="484.8" cy="233.2" r=".6" fill="#ffffff" />
                  <circle cx="516.8" cy="233.2" r=".6" fill="#ffffff" />
                  <path d="M478,231 Q484,228 490,231" fill="none" stroke="#3a2212" strokeWidth="1" />
                  <path d="M510,231 Q516,228 522,231" fill="none" stroke="#3a2212" strokeWidth="1" />
                  <path d="M500,238 Q503,250 499,256 Q503,258 507,256" fill="none" stroke="#b38466" strokeWidth="1.1" strokeLinecap="round" />
                  <path d="M492,266 Q496,263 500,264 Q504,263 508,266 Q500,270 492,266 Z" fill="#9b3a3a" />
                  <path d="M492,266 Q500,272 508,266" fill="none" stroke="#6a2020" strokeWidth=".8" />
                  <circle cx="484" cy="234" r="9.5" fill="none" stroke="#ebd09b" strokeWidth="1.4" />
                  <circle cx="516" cy="234" r="9.5" fill="none" stroke="#ebd09b" strokeWidth="1.4" />
                  <path d="M493.5,232 Q500,228 506.5,232" fill="none" stroke="#ebd09b" strokeWidth="1.4" />
                  <line x1="474.5" y1="232" x2="466" y2="230" stroke="#ebd09b" strokeWidth="1.1" />
                  <line x1="525.5" y1="232" x2="534" y2="230" stroke="#ebd09b" strokeWidth="1.1" />
                  <path d="M480,262 Q500,284 520,262" fill="none" stroke="#b38466" strokeWidth=".8" opacity=".5" />
                </g>
              </g>

              {/* pisaci stol */}
              <rect x="0" y="440" width="1000" height="60" fill="url(#deskTop)" />
              <rect x="0" y="440" width="1000" height="3" fill="#c89d54" />
              <rect x="0" y="497" width="1000" height="3" fill="#6e501e" />
              <rect x="0" y="500" width="1000" height="120" fill="#1a0f08" />
              <g fill="none" stroke="#4d311c" strokeWidth="2.5">
                <rect x="40" y="520" width="170" height="80" />
                <rect x="230" y="520" width="170" height="80" />
                <rect x="600" y="520" width="170" height="80" />
                <rect x="790" y="520" width="170" height="80" />
              </g>
              <g fill="#c89d54">
                <circle cx="125" cy="560" r="3" />
                <circle cx="315" cy="560" r="3" />
                <circle cx="685" cy="560" r="3" />
                <circle cx="875" cy="560" r="3" />
              </g>

              <rect width="1000" height="620" fill="url(#vignette)" pointerEvents="none" />
            </svg>

            {/* Poznámka Evelyn Wren — zobrazí sa len po kliknutí na kurátorku */}
            {wrenOpen && (
              <div className="btm-wren-note" role="status">
                <div className="btm-wren-note-head">
                  <span>KURÁTORKA EVELYN WREN</span>
                  <button
                    type="button"
                    className="btm-wren-close"
                    aria-label="Zavrieť poznámku"
                    onClick={() => setWrenOpen(false)}
                  >
                    ×
                  </button>
                </div>
                <p>{WREN_QUOTES[wrenQuoteIdx]}</p>
              </div>
            )}

            {/* 4 akčné karty umiestnené dolu tesne pod pultom */}
            <div className="btm-counter-dock">
              <button
                type="button"
                className="btm-dock-card"
                onClick={() => {
                  if (timeline.length === 0) startTimelineRound();
                  setView("desk");
                }}
              >
                <span className="btm-dock-art">
                  <svg width="76" height="50" viewBox="0 0 110 72" aria-hidden="true">
                    <path d="M12,56 L12,18 Q34,12 55,22 Q76,12 98,18 L98,56 Q76,49 55,60 Q34,49 12,56 Z" fill="#f1e6cc" stroke="#c89d54" strokeWidth="2.4" />
                    <line x1="55" y1="22" x2="55" y2="60" stroke="#8f6d34" strokeWidth="2" />
                    <polygon points="52,60 58,60 58,70 55,66 52,70" fill="#991b1b" />
                  </svg>
                </span>
                <span className="btm-dock-text">
                  <strong>Enter the Museum</strong>
                  <em>Časová os · {ROUND_TARGET} diel</em>
                </span>
              </button>

              <button
                type="button"
                className="btm-dock-card"
                onClick={() => guideDialogRef.current?.showModal()}
              >
                <span className="btm-dock-art">
                  <svg width="76" height="50" viewBox="0 0 110 72" aria-hidden="true">
                    <rect x="24" y="12" width="62" height="48" rx="2" fill="#e4d3ae" stroke="#c89d54" strokeWidth="2.4" />
                    <line x1="34" y1="24" x2="76" y2="24" stroke="#5a4a36" strokeWidth="2" />
                    <line x1="34" y1="33" x2="68" y2="33" stroke="#5a4a36" strokeWidth="1.6" />
                    <circle cx="72" cy="46" r="9" fill="#8c2323" stroke="#ebd09b" />
                  </svg>
                </span>
                <span className="btm-dock-text">
                  <strong>Návod</strong>
                  <em>Pravidlá kurátora</em>
                </span>
              </button>

              <button
                type="button"
                className="btm-dock-card"
                onClick={() => setView("catalogue")}
              >
                <span className="btm-dock-art">
                  <svg width="76" height="50" viewBox="0 0 110 72" aria-hidden="true">
                    <rect x="18" y="10" width="74" height="54" rx="2" fill="#3a2112" stroke="#c89d54" strokeWidth="2.4" />
                    <rect x="24" y="16" width="29" height="19" fill="#26150b" stroke="#8f6d34" />
                    <rect x="57" y="16" width="29" height="19" fill="#26150b" stroke="#8f6d34" />
                    <rect x="24" y="39" width="29" height="19" fill="#26150b" stroke="#8f6d34" />
                    <rect x="57" y="39" width="29" height="19" fill="#26150b" stroke="#8f6d34" />
                  </svg>
                </span>
                <span className="btm-dock-text">
                  <strong>Kartotéka</strong>
                  <em>
                    Zbierka · {totalUnlocked} / {cards.length}
                  </em>
                </span>
              </button>

              <button
                type="button"
                className="btm-dock-card"
                onClick={() => drawerDialogRef.current?.showModal()}
              >
                <span className="btm-dock-art">
                  <svg width="76" height="50" viewBox="0 0 110 72" aria-hidden="true">
                    <rect x="14" y="18" width="82" height="38" rx="2" fill="#2e1a0e" stroke="#c89d54" strokeWidth="2.4" />
                    <path d="M44,37 Q55,44 66,37" fill="none" stroke="#ebd09b" strokeWidth="2.8" strokeLinecap="round" />
                  </svg>
                </span>
                <span className="btm-dock-text">
                  <strong>Zásuvka</strong>
                  <em>Nastavenia</em>
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          2. PRACOVNÝ STÔL (CHRONOLOGICAL TIMELINE EXPEDITION)
         ===================================================================== */}
      {view === "desk" && (
        <section className="btm-view" aria-label="Pracovný stôl – časová os">
          <div className="btm-desk">
            <div className="btm-hud">
              <span className="btm-pill">
                CHRONOLÓGIA BRITÁNIE · {timeline.length} / {ROUND_TARGET} DIEL
              </span>
              <div className="btm-hud-right">
                <span className="btm-pill">
                  SKÓRE {score} · {"◈".repeat(seals) + "◇".repeat(3 - seals)}
                </span>
                <button
                  type="button"
                  className="btm-btn-sm"
                  onClick={() => startTimelineRound()}
                >
                  Nová os ↻
                </button>
              </div>
            </div>

            <div className="btm-desk-stage">
              {activeCard ? (
                <article className="btm-paper btm-active-doc is-worn">
                  <span className="btm-pin" aria-hidden="true" />
                  <div className="btm-active-head">
                    <small>
                      Nezaradený exponát · {KINDS[activeCard.kind]?.plural ?? activeCard.kind}
                    </small>
                    <span className="btm-year-mystery">
                      {centuryHintActive
                        ? `${Math.floor(activeCard.year / 100) + 1}. storočie`
                        : "ROK: ????"}
                    </span>
                  </div>
                  <h4>{activeCard.title}</h4>
                  <p className="btm-doc-author">{getCardSubtitle(activeCard)}</p>
                  <p>{getCardNote(activeCard)}</p>

                  <div className="btm-active-actions">
                    <span className="btm-scrawl-inline">Kam na časovej osi patrí?</span>
                    {duplicatesAvailable >= 2 && !centuryHintActive && (
                      <button
                        type="button"
                        className="btm-hint-btn"
                        onClick={redeemDuplicatesForHint}
                      >
                        Vymeniť 2 duplikáty za storočie
                      </button>
                    )}
                  </div>
                </article>
              ) : (
                <div className="btm-round-done-banner">
                  <div>
                    <small>ČASOVÁ OS JE KOMPLETNÁ</small>
                    <h3>Všetky exponáty z tejto expedície sú zaradené</h3>
                  </div>
                  <button
                    type="button"
                    className="btm-btn"
                    onClick={() => setView("exhibit")}
                  >
                    Prejsť na výstavu a odmenu →
                  </button>
                </div>
              )}

              {lastFeedback && (
                <div
                  className={`btm-feedback ${lastFeedback.ok ? "is-ok" : "is-err"}`}
                  role="status"
                >
                  {lastFeedback.text}
                </div>
              )}

              <div className="btm-timeline-wrap" aria-label="Chronologická časová os">
                <div className="btm-timeline-track">
                  {activeCard && timeline.length > 0 && (
                    <button
                      type="button"
                      className="btm-tl-slot"
                      onClick={() => handlePlaceAtSlot(0)}
                      title={`Zaradiť pred rok ${timeline[0].card.year}`}
                    >
                      <span>+</span>
                      <em>Pred {timeline[0].card.year}</em>
                    </button>
                  )}

                  {timeline.map((item, idx) => {
                    const nextItem = timeline[idx + 1];
                    const spanYears = nextItem ? nextItem.card.year - item.card.year : null;

                    return (
                      <div key={item.card.id} className="btm-tl-node">
                        <article
                          className={`btm-paper btm-tl-card ${
                            item.correct ? "is-verified" : "is-misdated"
                          }`}
                          style={{
                            transform: `rotate(${idx % 2 === 0 ? -1.2 : 1.2}deg)`,
                          }}
                        >
                          <span className="btm-pin" aria-hidden="true" />
                          <div className="btm-tl-year">{item.card.year}</div>
                          <small>{KINDS[item.card.kind]?.plural ?? item.card.kind}</small>
                          <h4>{item.card.title}</h4>
                          <p>{getCardSubtitle(item.card)}</p>
                          <span className={item.correct ? "btm-stamp-ok-sm" : "btm-stamp-err-sm"}>
                            {item.correct ? "OVERENÉ" : "OPRAVENÉ"}
                          </span>
                        </article>

                        {nextItem && (
                          <div className="btm-tl-bridge">
                            {showLinkHints && spanYears !== null && (
                              <span className="btm-span-tag">+{spanYears} r.</span>
                            )}
                            {activeCard ? (
                              <button
                                type="button"
                                className="btm-tl-slot"
                                onClick={() => handlePlaceAtSlot(idx + 1)}
                                title={`Zaradiť medzi ${item.card.year} a ${nextItem.card.year}`}
                              >
                                <span>+</span>
                                <em>
                                  {item.card.year}–{nextItem.card.year}
                                </em>
                              </button>
                            ) : (
                              <span className="btm-tl-dash" aria-hidden="true" />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {activeCard && timeline.length > 0 && (
                    <button
                      type="button"
                      className="btm-tl-slot"
                      onClick={() => handlePlaceAtSlot(timeline.length)}
                      title={`Zaradiť po roku ${timeline[timeline.length - 1].card.year}`}
                    >
                      <span>+</span>
                      <em>Po {timeline[timeline.length - 1].card.year}</em>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="btm-cat-band">
              <div className="btm-drawer">
                <span>Literatúra &amp; Divadlo</span>
                <b>{literatureCount}</b>
              </div>
              <div className="btm-drawer">
                <span>Výtvarné umenie</span>
                <b>{visualArtCount}</b>
              </div>
              <div className="btm-drawer">
                <span>Hudba &amp; Film</span>
                <b>{musicFilmCount}</b>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          3. VÝSTAVA A ODMENA (EXHIBITION PLINTH + ARCHIVE REWARD)
         ===================================================================== */}
      {view === "exhibit" && (
        <section className="btm-view" aria-label="Výstava a odmena">
          <div className="btm-exhibit">
            <div className="btm-frame-wall">
              <div className="btm-plinth">
                <h2>
                  {timeline.length >= 2
                    ? `Chronológia ${timeline[0].card.year} – ${
                        timeline[timeline.length - 1].card.year
                      }`
                    : "Výstavný podstavec múzea"}
                </h2>
                <p className="btm-theme">
                  Téma: Vývoj britskej literatúry, umenia a kultúry v čase
                </p>
                <div className="btm-slots">
                  {[0, 1, 2, 3].map((slotIdx) => {
                    const entry = exhibitPreview[slotIdx];
                    return entry ? (
                      <div key={entry.card.id} className="btm-slot is-filled">
                        <article
                          className="btm-paper"
                          style={{
                            transform: `rotate(${slotIdx % 2 === 0 ? -1.5 : 1.5}deg)`,
                          }}
                        >
                          <span className="btm-pin" />
                          <small>
                            {entry.card.year} · {KINDS[entry.card.kind]?.plural ?? entry.card.kind}
                          </small>
                          <h4>{entry.card.title}</h4>
                        </article>
                      </div>
                    ) : (
                      <div key={slotIdx} className="btm-slot">
                        Voľný slot výstavy
                        <br />
                        dokončite časovú os na stole
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="btm-caption-card">
                <h3>Vysvetlenie kurátorky</h3>
                <p>
                  {timeline.length >= 2
                    ? `Vaša expozícia spája obdobie od roku ${timeline[0].card.year} (${
                        timeline[0].card.title
                      }) až po rok ${timeline[timeline.length - 1].card.year} (${
                        timeline[timeline.length - 1].card.title
                      }).`
                    : "Zatiaľ ste na pracovnom stole neuzavreli časovú os. Prejdite do dielne a zoraďte exponáty."}
                </p>
                <p>
                  Každé správne zaradené dielo rozširuje trvalú kartotéku múzea a odomyká priamy prístup k historickému záznamu.
                </p>
                <div className="btm-rubric">
                  HODNOTENIE · časová postupnosť ✓ · overené exponáty{" "}
                  {timeline.filter((t) => t.correct).length}/{timeline.length || ROUND_TARGET}
                </div>
                {!reward && (
                  <button
                    type="button"
                    className="btm-btn"
                    onClick={() => setView("desk")}
                  >
                    Pokračovať na pracovnom stole →
                  </button>
                )}
              </div>
            </div>

            {reward && (
              <div className="btm-reward" role="status" aria-label="Odmena za prípad">
                <div className="btm-art">
                  <svg viewBox="0 0 120 120" width="96" height="96" aria-hidden="true">
                    <circle cx="60" cy="60" r="46" fill="#7c2424" stroke="#ebd09b" strokeWidth="3" />
                    <circle
                      cx="60"
                      cy="60"
                      r="36"
                      fill="none"
                      stroke="#ebd09b"
                      strokeWidth="1.5"
                      strokeDasharray="5 3"
                    />
                    <circle cx="60" cy="60" r="24" fill="#991b1b" stroke="#f6e3b4" strokeWidth="2" />
                    <circle cx="60" cy="60" r="10" fill="#ebd09b" />
                  </svg>
                </div>
                <div className="btm-num">+{reward.points}</div>
                <div className="btm-tier">{reward.tierLabel}</div>
                <div className="btm-relic">{reward.relicName}</div>
                <p>{reward.summary}</p>
                <span className="btm-stamp-ok">ZBIERKA · PRIJATÉ</span>
                <div className="btm-reward-actions">
                  <button
                    type="button"
                    className="btm-btn"
                    onClick={() => {
                      startTimelineRound();
                      setView("desk");
                    }}
                  >
                    Nová časová os →
                  </button>
                  <button
                    type="button"
                    className="btm-btn-outline"
                    onClick={() => setView("catalogue")}
                  >
                    Otvoriť kartotéku
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* =====================================================================
          4. KARTOTÉKA ZBIERKY (INDEX CARDS FROM BRITAIN.TS)
         ===================================================================== */}
      {view === "catalogue" && (
        <section className="btm-view" aria-label="Kartotéka zbierky">
          <div className="btm-cat-wrap">
            <header className="btm-cat-head">
              <div>
                <h2>Kartotéka zbierky</h2>
                <p>
                  Každé dielo overené na časovej osi dostane katalógové číslo a kartu. Duplikáty môžete na pracovnom stole vymeniť za indíciu storočia.
                </p>
              </div>
              <div className="btm-cat-stats">
                <span>
                  Katalogizované
                  <b>
                    {totalUnlocked} / {cards.length}
                  </b>
                </span>
                <span>
                  Body archívu<b>{score}</b>
                </span>
                <span>
                  Duplikáty<b>{duplicatesAvailable}</b>
                </span>
              </div>
            </header>

            <div className="btm-drawer-tabs" role="group" aria-label="Zásuvky kartotéky">
              {(["all", "book", "art", "music", "stage", "film"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={drawerFilter === tab}
                  onClick={() => setDrawerFilter(tab)}
                >
                  {tab === "all" ? "Všetky" : KINDS[tab]?.plural ?? tab}
                </button>
              ))}
            </div>

            <div className="btm-cat-grid">
              {unlockedEntries.map(({ rec, card }) => (
                <article key={card.id} className="btm-icard">
                  <span className={`btm-rarity r-${rec.rarity}`}>
                    {RARITY_LABELS[rec.rarity]}
                  </span>
                  <div className="btm-no">
                    {rec.catNo} · {card.year}
                  </div>
                  <h3>{card.title}</h3>
                  <p>{getCardSubtitle(card)}</p>
                  <div className="btm-foot">
                    <a
                      href={sourceUrl(card)}
                      target="_blank"
                      rel="noreferrer"
                      className="btm-cat-link"
                    >
                      Prameň ↗
                    </a>
                    {rec.count > 1 ? (
                      <span className="btm-dup">×{rec.count} duplikát</span>
                    ) : (
                      <span>{rec.misdated ? "chybný odhad" : "overené"}</span>
                    )}
                  </div>
                </article>
              ))}

              {lockedSampleCards.map((card) => (
                <article key={card.id} className="btm-icard is-locked">
                  <div className="btm-no">MS-????-???</div>
                  <h3>Nezaradený exponát</h3>
                  <p>
                    Oddelenie: {KINDS[card.kind]?.plural ?? card.kind}. Objavíš ho na časovej osi.
                  </p>
                  <span className="btm-lock">?</span>
                </article>
              ))}
            </div>

            <aside className="btm-set-panel">
              <div>
                <h3>Postup katalogizácie</h3>
                <p>
                  Zoraďujte diela na pracovnom stole bez chyby, aby ste získali karty vyššej vzácnosti a kompletizovali archív.
                </p>
                <div className="btm-progress" aria-label="Postup zbierky">
                  <i
                    style={{
                      width: `${Math.min(100, Math.round((totalUnlocked / Math.max(1, cards.length)) * 100))}%`,
                    }}
                  />
                </div>
                <div className="btm-silhouettes" aria-label="Míľniky zbierky">
                  {[5, 15, 30, 50, 80].map((milestone) => (
                    <span
                      key={milestone}
                      className={`btm-sil${totalUnlocked >= milestone ? " is-on" : ""}`}
                    >
                      {milestone}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h3>Pravidlá archivácie</h3>
                <ul>
                  <li>Karty pribúdajú priamo z chronologických expedícií na pracovnom stole.</li>
                  <li>Vzácnosť závisí od významu diela a presnosti vášho datovania.</li>
                  <li>Opakované objavy tvoria duplikáty, ktoré na stole odhalia storočie.</li>
                  <li>Chybne zaradené dielo sa uloží ako falzifikát so správnym rokom.</li>
                </ul>
                <div className="btm-trade">
                  DUPLIKÁTY → INDÍCIE · Dostupných duplikátov: {duplicatesAvailable} (potrebné: 2)
                </div>
              </div>
            </aside>
          </div>
        </section>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------- Styles */
const STYLES = `
.btm-root {
  --walnut: #1a0f08;
  --walnut-2: #2a180d;
  --leather: #0f2a22;
  --brass: #c89d54;
  --brass-l: #ebd09b;
  --brass-d: #6e501e;
  --paper: #f1e6cc;
  --paper-2: #e4d3ae;
  --ink: #22190f;
  --ink-soft: #5a4a36;
  --crimson: #7c2424;
  --teal: #5ec4b6;

  width: 100%;
  min-height: 100dvh;
  background: #0b0603;
  color: #eee3cf;
  font-family: var(--tt-text), Georgia, serif;
  display: flex;
  flex-direction: column;
}
.btm-root *, .btm-root *::before, .btm-root *::after { box-sizing: border-box; }

/* Navigation Bar */
.btm-tabs {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  gap: 6px;
  padding: 10px 14px;
  background: rgba(10, 6, 3, 0.94);
  border-bottom: 1px solid var(--brass-d);
  flex-wrap: wrap;
}
.btm-tabs button {
  font: 500 11px var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--brass-l);
  background: transparent;
  padding: 7px 10px;
  border: 1px solid var(--brass-d);
  cursor: pointer;
}
.btm-tabs button:hover,
.btm-tabs button.is-active {
  border-color: var(--brass-l);
  background: rgba(200, 157, 84, 0.14);
}

.btm-view {
  flex: 1;
  padding: 16px;
  display: flex;
  flex-direction: column;
}

/* ---------- 1. ARCHÍVNA IZBA ---------- */
.btm-room {
  position: relative;
  width: 100%;
  flex: 1;
  min-height: 580px;
  border: 1px solid var(--brass-d);
  overflow: hidden;
  background: #120a05;
}
.btm-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

/* Poznámka Evelyn Wren — skrytá, kým sa na ňu neklikne */
.btm-wren-note {
  position: absolute;
  left: 3%;
  bottom: 132px;
  max-width: 310px;
  background: var(--paper);
  color: var(--ink);
  padding: 10px 13px;
  border: 1px solid var(--brass-d);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.7);
  transform: rotate(-1deg);
  z-index: 5;
  animation: btm-noteIn 0.2s ease-out;
}
@keyframes btm-noteIn {
  from { opacity: 0; transform: translateY(6px) rotate(-1deg); }
  to { opacity: 1; transform: translateY(0) rotate(-1deg); }
}
.btm-wren-note-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}
.btm-wren-note-head span {
  font: 500 9px var(--tt-mono), monospace;
  color: var(--crimson);
  letter-spacing: 0.1em;
}
.btm-wren-close {
  border: 0;
  background: transparent;
  color: var(--ink-soft);
  font: 700 15px/1 var(--tt-mono), monospace;
  cursor: pointer;
  padding: 0 2px;
}
.btm-wren-note p {
  margin: 0;
  font: italic 400 15.5px/1.3 var(--tt-note), Georgia, serif;
}

/* 4 karty ukotvené tesne pod pultom */
.btm-counter-dock {
  position: absolute;
  left: 2.5%;
  right: 2.5%;
  bottom: 14px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  z-index: 4;
}
.btm-dock-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: rgba(18, 11, 6, 0.92);
  border: 1.5px solid var(--brass-d);
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.72);
  color: var(--paper);
  text-align: left;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
}
.btm-dock-card:hover,
.btm-dock-card:focus-visible {
  transform: translateY(-4px);
  border-color: var(--brass-l);
  background: rgba(34, 20, 11, 0.98);
  outline: none;
}
.btm-dock-art {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 76px;
  height: 50px;
  background: rgba(10, 6, 3, 0.85);
  border: 1px solid rgba(200, 157, 84, 0.3);
}
.btm-dock-text strong {
  display: block;
  font: 700 16px/1.12 var(--tt-display), Georgia, serif;
  color: var(--paper);
}
.btm-dock-text em {
  display: block;
  font: 500 9.5px var(--tt-mono), monospace;
  font-style: normal;
  color: #b9cbc3;
  letter-spacing: 0.05em;
  margin-top: 3px;
}

/* Kĺbová Evelyn Wren a plameň lampy (1:1 z mockupu) */
#wren { cursor: pointer; }
#wren:focus { outline: none; }
#wren:focus-visible .wren-hit { stroke: var(--brass-l); stroke-width: 2; stroke-dasharray: 4 4; }
.wren-hit { fill: transparent; }
.torso { transform-origin: 500px 440px; transform-box: view-box; animation: breathe 5s ease-in-out infinite; }
.head { transform-origin: 500px 262px; transform-box: view-box; }
.armR { transform-origin: 560px 336px; transform-box: view-box; }
.forearmR { transform-origin: 578px 400px; transform-box: view-box; }
.armL { transform-origin: 440px 336px; transform-box: view-box; }
#wren.is-gesture .head { animation: wrenHead 2.4s ease-in-out; }
#wren.is-gesture .forearmR { animation: wrenArm 2.4s ease-in-out; }
@keyframes breathe { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1, 1.008); } }
@keyframes wrenHead { 0%, 100% { transform: rotate(0); } 35%, 70% { transform: rotate(-8deg); } }
@keyframes wrenArm { 0%, 100% { transform: rotate(0); } 35%, 70% { transform: rotate(-30deg); } }
.flame { transform-origin: 500px 164px; transform-box: view-box; animation: flicker 3.2s ease-in-out infinite; }
@keyframes flicker { 0%, 100% { transform: scale(1); } 30% { transform: scale(1.05, 0.96); } 60% { transform: scale(0.97, 1.04); } 80% { transform: scale(1.02, 0.98); } }

/* ---------- 2. PRACOVNÝ STÔL (TIMELINE) ---------- */
.btm-desk {
  position: relative;
  flex: 1;
  min-height: 580px;
  border: 1px solid var(--brass-d);
  padding: 20px 24px 90px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background:
    radial-gradient(ellipse at 50% 35%, rgba(94, 196, 182, 0.08), transparent 60%),
    repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.012) 0 2px, transparent 2px 6px),
    linear-gradient(#2a180d, #1a0f08);
}
.btm-desk::before {
  content: "";
  position: absolute;
  inset: 12px;
  border: 1px solid rgba(200, 157, 84, 0.32);
  pointer-events: none;
}
.btm-hud {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font: 500 11px var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  color: var(--brass-l);
  z-index: 3;
}
.btm-hud-right { display: flex; align-items: center; gap: 8px; }
.btm-pill { border: 1px solid var(--brass-d); padding: 6px 10px; background: rgba(10, 6, 3, 0.78); }
.btm-btn-sm {
  padding: 6px 11px;
  border: 1px solid var(--brass-l);
  background: linear-gradient(#e5c68b, #c29548);
  color: var(--ink);
  font: 700 10.5px var(--tt-mono), monospace;
  text-transform: uppercase;
  cursor: pointer;
}

.btm-desk-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  margin: 14px 0;
  z-index: 3;
}

.btm-paper {
  position: relative;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 12px 22px rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(110, 80, 30, 0.4);
  padding: 12px 14px;
}
.btm-paper.is-worn {
  background:
    radial-gradient(circle at 85% 15%, rgba(110, 80, 30, 0.18) 0 6px, transparent 7px),
    linear-gradient(160deg, var(--paper), var(--paper-2));
}
.btm-paper h4 { margin: 2px 0 4px; font: 700 18px/1.15 var(--tt-display), Georgia, serif; }
.btm-paper small {
  font: 500 9.5px var(--tt-mono), monospace;
  color: var(--ink-soft);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  display: block;
}
.btm-paper p { margin: 4px 0 0; font: 400 12.5px/1.4 var(--tt-text), Georgia, serif; color: var(--ink-soft); }

.btm-active-doc {
  width: min(500px, 100%);
  transform: rotate(-0.8deg);
  border: 1.5px solid var(--brass);
}
.btm-active-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.btm-year-mystery {
  font: 700 11px var(--tt-mono), monospace;
  color: var(--crimson);
  border: 1.5px solid var(--crimson);
  padding: 2px 7px;
  letter-spacing: 0.06em;
}
.btm-doc-author {
  font-weight: 700 !important;
  color: var(--ink) !important;
}
.btm-active-actions {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed rgba(110, 80, 30, 0.35);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.btm-scrawl-inline {
  font: 600 19px/1 var(--tt-hand), cursive;
  color: #1d3e8a;
}
.btm-hint-btn {
  padding: 4px 9px;
  background: var(--leather);
  color: var(--brass-l);
  border: 1px solid var(--brass);
  font: 500 10px var(--tt-mono), monospace;
  cursor: pointer;
}

.btm-round-done-banner {
  width: min(580px, 100%);
  padding: 14px 18px;
  background: rgba(15, 42, 34, 0.92);
  border: 1.5px solid var(--brass);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.btm-round-done-banner small {
  font: 500 9.5px var(--tt-mono), monospace;
  color: var(--teal);
  letter-spacing: 0.1em;
}
.btm-round-done-banner h3 {
  margin: 2px 0 0;
  font: 700 19px var(--tt-display), Georgia, serif;
  color: var(--paper);
}
.btm-round-done-banner .btm-btn { margin-top: 0; }

.btm-feedback {
  padding: 6px 12px;
  font: 500 11px var(--tt-mono), monospace;
  border: 1px solid;
}
.btm-feedback.is-ok {
  background: rgba(15, 42, 34, 0.9);
  border-color: var(--teal);
  color: var(--teal);
}
.btm-feedback.is-err {
  background: rgba(124, 36, 36, 0.25);
  border-color: #e07a7a;
  color: #f6c2c2;
}

.btm-timeline-wrap {
  width: 100%;
  overflow-x: auto;
  padding: 14px 6px 10px;
}
.btm-timeline-track {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-width: max-content;
  margin: 0 auto;
}
.btm-tl-node {
  display: flex;
  align-items: center;
  gap: 10px;
}
.btm-tl-card {
  width: 188px;
  min-height: 142px;
  padding: 12px 12px 28px;
}
.btm-tl-card h4 { font-size: 15.5px; }
.btm-tl-year {
  font: 700 20px/1 var(--tt-mono), monospace;
  color: var(--leather);
  margin-bottom: 4px;
}
.btm-stamp-ok-sm,
.btm-stamp-err-sm {
  position: absolute;
  right: 9px;
  bottom: 7px;
  font: 700 9px var(--tt-mono), monospace;
  padding: 2px 5px;
  border: 1.5px solid;
  transform: rotate(-6deg);
}
.btm-stamp-ok-sm { color: var(--leather); border-color: var(--leather); }
.btm-stamp-err-sm { color: var(--crimson); border-color: var(--crimson); }

.btm-tl-bridge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.btm-span-tag {
  font: 500 9.5px var(--tt-mono), monospace;
  color: var(--teal);
  background: #0c1612;
  border: 1px solid rgba(94, 196, 182, 0.5);
  padding: 2px 6px;
}
.btm-tl-dash {
  width: 28px;
  border-top: 2px dashed var(--teal);
}
.btm-tl-slot {
  min-width: 92px;
  min-height: 92px;
  padding: 8px;
  background: rgba(15, 42, 34, 0.55);
  border: 1.5px dashed var(--teal);
  color: var(--brass-l);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  cursor: pointer;
  transition: transform 0.14s ease, background 0.14s ease;
}
.btm-tl-slot:hover {
  transform: translateY(-3px);
  background: rgba(94, 196, 182, 0.22);
  border-style: solid;
}
.btm-tl-slot span {
  font: 700 20px/1 var(--tt-mono), monospace;
  color: var(--teal);
}
.btm-tl-slot em {
  font: 500 9.5px var(--tt-mono), monospace;
  font-style: normal;
  text-align: center;
}

.btm-pin {
  position: absolute;
  top: -7px;
  left: 50%;
  width: 14px;
  height: 14px;
  margin-left: -7px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #ffb3a6, #8c2323 70%);
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.6);
}

.btm-cat-band {
  position: absolute;
  bottom: 20px;
  left: 24px;
  right: 24px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  z-index: 3;
}
.btm-drawer {
  background: linear-gradient(#3b2214, #28160c);
  border: 1.5px solid var(--brass-d);
  padding: 9px 14px;
  font: 500 10px var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--brass-l);
  text-transform: uppercase;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.btm-drawer b { font: 700 16px var(--tt-display), Georgia, serif; color: var(--paper); }

/* ---------- 3. VÝSTAVA A ODMENA ---------- */
.btm-exhibit {
  flex: 1;
  border: 1px solid var(--brass-d);
  padding: 24px;
  background: linear-gradient(#0f2a22, #0a1a15);
}
.btm-frame-wall {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 24px;
  align-items: start;
  max-width: 980px;
  margin: 0 auto;
}
.btm-plinth {
  background: var(--walnut-2);
  border: 1px solid var(--brass-d);
  padding: 18px;
  box-shadow: inset 0 0 30px rgba(0, 0, 0, 0.6);
}
.btm-plinth h2 { margin: 0 0 6px; font: 700 28px/1.05 var(--tt-display), Georgia, serif; color: var(--paper); }
.btm-plinth .btm-theme { font: italic 400 16.5px var(--tt-note), Georgia, serif; color: #d6cec0; margin: 0 0 14px; }
.btm-slots { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.btm-slot {
  min-height: 112px;
  border: 2px dashed rgba(200, 157, 84, 0.5);
  display: grid;
  place-items: center;
  font: 500 10px var(--tt-mono), monospace;
  color: var(--brass);
  text-align: center;
  padding: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.btm-slot.is-filled { border: 0; display: block; padding: 0; }
.btm-slot.is-filled .btm-paper { width: 100%; }

.btm-caption-card {
  background: var(--paper);
  color: var(--ink);
  padding: 16px 18px;
  border: 1px solid var(--brass-d);
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.6);
}
.btm-caption-card h3 { margin: 0 0 8px; font: 700 21px var(--tt-display), Georgia, serif; }
.btm-caption-card p { margin: 0 0 8px; font: 400 13px/1.45 var(--tt-text), Georgia, serif; color: var(--ink-soft); }
.btm-rubric {
  font: 500 10px/1.6 var(--tt-mono), monospace;
  color: #5c4932;
  border-top: 1px dashed rgba(110, 80, 30, 0.4);
  padding-top: 8px;
  margin-top: 8px;
}

.btm-reward {
  max-width: 420px;
  margin: 24px auto 0;
  background: var(--paper);
  color: var(--ink);
  border: 2px solid var(--brass);
  box-shadow: 0 24px 50px rgba(0, 0, 0, 0.8);
  padding: 20px;
  text-align: center;
}
.btm-reward .btm-art {
  width: 104px;
  height: 104px;
  margin: 0 auto 8px;
  border: 2px solid var(--brass-d);
  background: #0d1915;
  display: grid;
  place-items: center;
}
.btm-reward .btm-num { font: 700 46px/1 var(--tt-mono), monospace; color: var(--leather); }
.btm-reward .btm-tier { font: 700 11px var(--tt-mono), monospace; letter-spacing: 0.14em; color: var(--leather); margin-top: 4px; }
.btm-reward .btm-relic { font: 700 23px var(--tt-display), Georgia, serif; margin: 6px 0 4px; }
.btm-reward p { margin: 0; font: 400 13px var(--tt-text), Georgia, serif; color: var(--ink-soft); }
.btm-stamp-ok {
  display: inline-block;
  margin-top: 10px;
  font: 700 10px var(--tt-mono), monospace;
  color: var(--leather);
  border: 2px solid var(--leather);
  padding: 4px 8px;
  transform: rotate(-2deg);
}
.btm-reward-actions { display: flex; gap: 10px; justify-content: center; margin-top: 14px; flex-wrap: wrap; }

.btm-btn {
  display: inline-block;
  margin-top: 12px;
  padding: 10px 15px;
  border: 1.5px solid var(--brass-l);
  background: linear-gradient(#e5c68b, #c29548);
  color: var(--ink);
  font: 700 11px var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}
.btm-reward-actions .btm-btn { margin-top: 0; }
.btm-btn-outline {
  padding: 10px 14px;
  border: 1.5px solid var(--brass-d);
  background: transparent;
  color: var(--ink);
  font: 700 11px var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}

/* ---------- 4. KARTOTÉKA ZBIERKY ---------- */
.btm-cat-wrap {
  max-width: 1040px;
  width: 100%;
  margin: 0 auto;
  background: #1a0f08;
  border: 1px solid var(--brass-d);
  padding: 22px;
  box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.6);
}
.btm-cat-head {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--brass-d);
  padding-bottom: 14px;
}
.btm-cat-head h2 { font: 700 30px/1 var(--tt-display), Georgia, serif; margin: 0 0 8px; color: var(--paper); }
.btm-cat-head p { margin: 0; color: #c9bfae; font: 400 13.5px/1.5 var(--tt-text), Georgia, serif; max-width: 54ch; }
.btm-cat-stats { display: flex; gap: 18px; }
.btm-cat-stats span {
  font: 500 10px var(--tt-mono), monospace;
  color: var(--brass);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-align: right;
}
.btm-cat-stats b {
  display: block;
  font: 700 23px var(--tt-display), Georgia, serif;
  color: var(--paper);
  text-transform: none;
  letter-spacing: 0;
}

.btm-drawer-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin: 16px 0; }
.btm-drawer-tabs button {
  font: 500 10px var(--tt-mono), monospace;
  padding: 6px 10px;
  background: #24140c;
  border: 1px solid var(--brass-d);
  color: #d9cdb5;
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.btm-drawer-tabs button[aria-pressed="true"] {
  background: var(--paper);
  color: var(--ink);
  border-color: var(--brass-l);
}

.btm-cat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
.btm-icard {
  position: relative;
  color: var(--ink);
  padding: 16px 14px 32px 36px;
  min-height: 176px;
  border: 1px solid #b9a27a;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.55);
  background-color: #efe4c8;
  background-image:
    linear-gradient(90deg, transparent 26px, #b8463f 26px, #b8463f 27px, transparent 27px),
    repeating-linear-gradient(#efe4c8 0 21px, #cbb995 21px 22px);
  background-position: 0 0, 0 14px;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.btm-icard:hover { transform: translateY(-4px) rotate(-0.4deg); box-shadow: 0 18px 30px rgba(0, 0, 0, 0.7); }
.btm-icard .btm-no { font: 500 9.5px var(--tt-mono), monospace; letter-spacing: 0.08em; color: #6b5a40; }
.btm-icard h3 { font: 700 18px/1.1 var(--tt-display), Georgia, serif; margin: 6px 0 4px; padding-right: 64px; }
.btm-icard p { margin: 0; font: 400 12.5px/1.4 var(--tt-text), Georgia, serif; color: #4d3f30; }
.btm-icard .btm-rarity {
  position: absolute;
  top: 10px;
  right: 10px;
  font: 700 9px var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border: 1.5px solid currentColor;
  padding: 3px 6px;
}
.btm-icard .btm-foot {
  position: absolute;
  left: 36px;
  right: 12px;
  bottom: 9px;
  display: flex;
  justify-content: space-between;
  font: 500 9.5px var(--tt-mono), monospace;
  color: #6b5a40;
}
.btm-cat-link {
  color: var(--leather);
  font-weight: 700;
  text-decoration: none;
}
.btm-icard .btm-dup { color: var(--crimson); font-weight: 700; }
.r-1 { color: #5c4932; }
.r-2 { color: #1d5c4b; }
.r-3 { color: #1e4268; }
.r-4 { color: #7c2424; }

.btm-icard.is-locked {
  background: #241c14;
  color: #9c8b70;
  border: 1px dashed #6e5a3e;
  box-shadow: none;
  background-image: none;
  padding-left: 16px;
}
.btm-icard.is-locked h3 { color: #a89678; }
.btm-icard.is-locked .btm-lock {
  font: 700 38px/1 var(--tt-display), Georgia, serif;
  color: #6e5a3e;
  position: absolute;
  right: 14px;
  top: 44px;
}
.btm-icard.is-locked p { color: #8c7b62; }

.btm-set-panel {
  margin-top: 22px;
  padding: 18px;
  border: 1px solid var(--brass);
  background: rgba(10, 6, 3, 0.6);
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 22px;
}
.btm-set-panel h3 { margin: 0 0 6px; font: 700 21px var(--tt-display), Georgia, serif; color: var(--paper); }
.btm-set-panel p, .btm-set-panel li { font: 400 13px/1.5 var(--tt-text), Georgia, serif; color: #cbbf9f; margin: 0; }
.btm-set-panel ul { margin: 8px 0 0; padding-left: 18px; display: grid; gap: 6px; }
.btm-progress { height: 8px; background: #0c1612; border: 1px solid var(--brass-d); margin: 10px 0 12px; }
.btm-progress i { display: block; height: 100%; background: linear-gradient(90deg, #1d5c4b, #5ec4b6); }
.btm-silhouettes { display: flex; gap: 8px; flex-wrap: wrap; }
.btm-sil {
  width: 48px;
  height: 62px;
  border: 1px dashed var(--brass-d);
  display: grid;
  place-items: center;
  color: var(--brass);
  font: 700 15px var(--tt-display), Georgia, serif;
  background: rgba(0, 0, 0, 0.25);
}
.btm-sil.is-on { background: var(--paper); color: var(--ink); border: 1px solid var(--brass-l); }
.btm-trade {
  margin-top: 10px;
  padding: 10px 12px;
  border: 1px solid var(--brass-d);
  font: 500 10.5px/1.5 var(--tt-mono), monospace;
  color: var(--brass-l);
}

/* Dialogs */
.btm-dialog {
  width: min(460px, 92vw);
  padding: 20px;
  border: 2px solid var(--brass);
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.88);
}
.btm-dialog::backdrop { background: rgba(5, 10, 8, 0.82); }
.btm-dialog h3 { margin: 0 0 10px; font: 700 24px var(--tt-display), Georgia, serif; color: var(--walnut-2); }
.btm-dialog ol { margin: 0 0 14px; padding-left: 20px; display: grid; gap: 8px; font-size: 13.5px; line-height: 1.45; }
.btm-check { display: flex; align-items: center; gap: 8px; font-size: 13.5px; margin-bottom: 12px; cursor: pointer; }
.btm-set-row { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; font-size: 13px; }
.btm-pill-group { display: flex; flex-wrap: wrap; gap: 6px; }
.btm-pill-group button {
  padding: 5px 9px;
  border: 1px solid var(--brass-d);
  background: var(--paper-2);
  color: var(--ink);
  font: 500 10px var(--tt-mono), monospace;
  cursor: pointer;
}
.btm-pill-group button.is-active { background: var(--walnut-2); color: var(--brass-l); }
.btm-dialog-foot { display: flex; justify-content: flex-end; }

@media (max-width: 860px) {
  .btm-counter-dock { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .btm-wren-note { bottom: 186px; max-width: 270px; }
  .btm-frame-wall, .btm-cat-band, .btm-set-panel { grid-template-columns: 1fr; }
  .btm-cat-band { position: relative; left: auto; right: auto; bottom: auto; margin-top: 16px; }
}
`;