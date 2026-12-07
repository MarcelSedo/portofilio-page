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
  type PointerEvent as ReactPointerEvent,
} from "react";
import { CLASSIC_FAME, KINDS, cards, sourceUrl, type CultureCard, type Kind } from "@/content/games/britain";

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

interface DeskDocument {
  id: string;
  catNo: string;
  tag: string;
  title: string;
  body: string;
  drawer: "Technika" | "Každodenný život" | "Obchod";
  year: number;
  x: number; // %
  y: number; // %
  rot: number; // deg
  worn?: boolean;
  hasPhoto?: boolean;
  stamp?: string;
  scrawl?: string;
  rarity: RarityTier;
  collection: string;
  isRelevant: boolean;
  sourceCard?: CultureCard;
}

interface CatalogueEntry {
  id: string;
  catNo: string;
  title: string;
  description: string;
  drawer: string;
  rarity: RarityTier;
  collection: string;
  count: number;
  unlocked: boolean;
  stars: number;
}

const RARITY_LABELS: Record<RarityTier, string> = {
  1: "Falzifikát",
  2: "Bežný",
  3: "Výnimočný",
  4: "Unikátny",
};

const STORAGE_KEY = "british-time-museum-v1";

/* --------------------------------------------------------------------------- Seeded Bookshelf Generator */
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

/* --------------------------------------------------------------------------- Initial Case & Archive Data */
function buildInitialCase(): DeskDocument[] {
  const classics = cards.filter((c) => c.fame >= CLASSIC_FAME);
  const sampleA = classics[0];
  const sampleB = classics[1];

  return [
    {
      id: "doc-ledger",
      catNo: "MS-1868-014",
      tag: "Predmet č. 1 · neznámy",
      title: "Účtovná kniha",
      body: "Riadky s iniciálami. Rok chýba. Na zadnej strane pečiatka z Lancashire.",
      drawer: "Obchod",
      year: 1868,
      x: 31,
      y: 22,
      rot: -2,
      worn: true,
      stamp: "?",
      rarity: 3,
      collection: "Mill Lane",
      isRelevant: true,
      sourceCard: sampleA,
    },
    {
      id: "doc-flyer",
      catNo: "MS-1868-007",
      tag: "Reklamný leták · tlač",
      title: "Tkáčovňa Harrow & Sons",
      body: "„Najlepšie vlny z Lancashire.“ Adresa: Mill Lane 14.",
      drawer: "Obchod",
      year: 1867,
      x: 7,
      y: 14,
      rot: 3,
      rarity: 2,
      collection: "Mill Lane",
      isRelevant: true,
    },
    {
      id: "doc-photo",
      catNo: "MS-1868-019",
      tag: "Fotografia · areál",
      title: "Továrenský komín",
      body: "Tehly, komín, brána. Na rube ceruzou: „Mill Lane, 1868“.",
      drawer: "Technika",
      year: 1868,
      x: 58,
      y: 12,
      rot: -3,
      hasPhoto: true,
      rarity: 3,
      collection: "Mill Lane",
      isRelevant: true,
    },
    {
      id: "doc-contract",
      catNo: "MS-1868-025",
      tag: "Pracovná zmluva",
      title: "Zmluva tkáča",
      body: "Podpis kurátorke nič nehovorí. Mzda: 14 šilingov týždenne.",
      drawer: "Každodenný život",
      year: 1868,
      x: 13,
      y: 47,
      rot: -1,
      scrawl: "dobre",
      rarity: 2,
      collection: "Mill Lane",
      isRelevant: true,
    },
    {
      id: "doc-letter",
      catNo: "MS-1868-021",
      tag: "Osobný list · rukopis",
      title: "„Drahá Mary,“",
      body: "Píšem z Mill Lane. Kniha zostáva u nás, kým sa vráti otec…",
      drawer: "Každodenný život",
      year: 1868,
      x: 69,
      y: 43,
      rot: 4,
      rarity: 4,
      collection: "Mill Lane",
      isRelevant: true,
      sourceCard: sampleB,
    },
  ];
}

const INITIAL_CATALOGUE: CatalogueEntry[] = [
  {
    id: "cat-1",
    catNo: "MS-1868-014",
    title: "Účtovná kniha",
    description: "Tkáčovňa Harrow & Sons, Mill Lane. Autentická, tri indície.",
    drawer: "Obchod",
    rarity: 3,
    collection: "Mill Lane",
    count: 1,
    unlocked: true,
    stars: 3,
  },
  {
    id: "cat-2",
    catNo: "MS-1868-007",
    title: "Reklamný leták",
    description: "Harrow & Sons, „Najlepšie vlny z Lancashire“.",
    drawer: "Obchod",
    rarity: 2,
    collection: "Mill Lane",
    count: 2,
    unlocked: true,
    stars: 2,
  },
  {
    id: "cat-3",
    catNo: "MS-1868-021",
    title: "Osobný list „Drahá Mary“",
    description: "Rukopis, jediný exemplár v archíve. Stav poškodený vodou.",
    drawer: "Každodenný život",
    rarity: 4,
    collection: "Mill Lane",
    count: 1,
    unlocked: true,
    stars: 4,
  },
  {
    id: "cat-4",
    catNo: "MS-1868-033",
    title: "Tlačený list z roku 1871",
    description: "Označený ako falzifikát. Zostáva v zbierke ako varovanie.",
    drawer: "Každodenný život",
    rarity: 1,
    collection: "—",
    count: 1,
    unlocked: true,
    stars: 0,
  },
  {
    id: "cat-5",
    catNo: "MS-1868-???",
    title: "Nezaradený predmet",
    description: "Chýba v zbierke. Nájdeš ho po dokončení výstavy.",
    drawer: "Technika",
    rarity: 3,
    collection: "Mill Lane",
    count: 0,
    unlocked: false,
    stars: 0,
  },
  {
    id: "cat-6",
    catNo: "MS-1868-???",
    title: "Pracovný rozvrh",
    description: "Chýba v kolekcii Mill Lane. Odomkne sa po výstave.",
    drawer: "Technika",
    rarity: 2,
    collection: "Mill Lane",
    count: 0,
    unlocked: false,
    stars: 0,
  },
];

/* --------------------------------------------------------------------------- Main Component */
export function TimeTraveller() {
  const [view, setView] = useState<ViewLayer>("room");

  // Room & Wren state
  const [wrenGesture, setWrenGesture] = useState(false);
  const [wrenWhisper, setWrenWhisper] = useState(
    "„Nový prípad čaká na stole. Dvaja svedkovia, jedna kniha, žiadny podpis.“"
  );
  const guideDialogRef = useRef<HTMLDialogElement>(null);
  const drawerDialogRef = useRef<HTMLDialogElement>(null);

  // Settings
  const [soundHints, setSoundHints] = useState(true);
  const [selectedKind, setSelectedKind] = useState<"all" | Kind>("all");

  // Desk documents & dragging
  const [docs, setDocs] = useState<DeskDocument[]>(() => buildInitialCase());
  const [selectedDocId, setSelectedDocId] = useState<string>("doc-ledger");
  const [linkedIds, setLinkedIds] = useState<[string, string]>(["doc-ledger", "doc-letter"]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const deskRef = useRef<HTMLDivElement>(null);

  // Exhibit slots (4 slots) & reward status
  const [exhibitSlots, setExhibitSlots] = useState<(DeskDocument | null)[]>([
    buildInitialCase()[0],
    buildInitialCase()[4],
    buildInitialCase()[3],
    null,
  ]);
  const [exhibitVerified, setExhibitVerified] = useState(false);

  // Catalogue
  const [catalogue, setCatalogue] = useState<CatalogueEntry[]>(INITIAL_CATALOGUE);
  const [drawerFilter, setDrawerFilter] = useState<string>("Všetky");
  const [score, setScore] = useState(40);
  const [seals, setSeals] = useState(3);

  const books = useMemo(() => generateBookshelf(), []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (typeof saved.score === "number") setScore(saved.score);
      if (Array.isArray(saved.catalogue)) setCatalogue(saved.catalogue);
    } catch {
      /* ignore */
    }
  }, []);

  const triggerWren = () => {
    setWrenGesture(false);
    requestAnimationFrame(() => setWrenGesture(true));
    setWrenWhisper(
      "„Pozrite sa na adresu na letáku a porovnajte ju s rukopisom v liste pre Mary.“"
    );
  };

  /* --------------------------------------------------------------------------- Dragging Papers on Desk */
  const onPaperPointerDown = (e: ReactPointerEvent<HTMLElement>, doc: DeskDocument) => {
    setSelectedDocId(doc.id);
    if (!deskRef.current) return;
    const rect = deskRef.current.getBoundingClientRect();
    const curX = (doc.x / 100) * rect.width;
    const curY = (doc.y / 100) * rect.height;
    dragOffsetRef.current = { dx: e.clientX - rect.left - curX, dy: e.clientY - rect.top - curY };
    setDraggingId(doc.id);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPaperPointerMove = (e: ReactPointerEvent<HTMLElement>, docId: string) => {
    if (draggingId !== docId || !deskRef.current) return;
    const rect = deskRef.current.getBoundingClientRect();
    const nx = Math.max(2, Math.min(76, ((e.clientX - rect.left - dragOffsetRef.current.dx) / rect.width) * 100));
    const ny = Math.max(10, Math.min(68, ((e.clientY - rect.top - dragOffsetRef.current.dy) / rect.height) * 100));
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, x: nx, y: ny } : d)));
  };

  const onPaperPointerUp = () => {
    setDraggingId(null);
  };

  const fileSelectedIntoDrawer = (drawerName: DeskDocument["drawer"]) => {
    const doc = docs.find((d) => d.id === selectedDocId);
    if (!doc) return;
    const correct = doc.drawer === drawerName;
    if (correct) {
      setScore((s) => s + 15);
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      const next = docs.find((d) => d.id !== doc.id);
      if (next) setSelectedDocId(next.id);
    } else {
      setSeals((sl) => Math.max(1, sl - 1));
    }
  };

  /* --------------------------------------------------------------------------- Exhibit Slot Filling */
  const fillEmptyExhibitSlot = () => {
    const missingDoc = buildInitialCase()[1]; // Tkáčovňa Harrow & Sons
    setExhibitSlots((prev) => prev.map((slot, idx) => (idx === 3 ? missingDoc : slot)));
  };

  const verifyExhibit = () => {
    if (exhibitVerified) return;
    const nextScore = score + 85;
    const nextCatalogue = catalogue.map((item) =>
      item.id === "cat-5"
        ? {
            ...item,
            catNo: "MS-1868-009",
            title: "Továrenský komín (Mill Lane)",
            description: "Dobová fotografia areálu z roku 1868. Získaná z výstavy.",
            unlocked: true,
            count: 1,
            stars: 3,
          }
        : item
    );
    setScore(nextScore);
    setCatalogue(nextCatalogue);
    setExhibitVerified(true);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ score: nextScore, catalogue: nextCatalogue }));
    } catch {
      /* ignore */
    }
  };

  const startNextCase = () => {
    const fresh = buildInitialCase();
    setDocs(fresh);
    setSelectedDocId(fresh[0].id);
    setExhibitSlots([fresh[0], fresh[4], fresh[3], null]);
    setExhibitVerified(false);
    setView("desk");
  };

  /* --------------------------------------------------------------------------- Dynamic SVG Link Coordinates */
  const docA = docs.find((d) => d.id === linkedIds[0]) ?? docs[0];
  const docB = docs.find((d) => d.id === linkedIds[1]) ?? docs[1];
  const x1 = docA ? (docA.x + 10) * 10 : 330;
  const y1 = docA ? (docA.y + 8) * 6 : 190;
  const x2 = docB ? (docB.x + 10) * 10 : 720;
  const y2 = docB ? (docB.y + 8) * 6 : 250;
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2 + 45;

  const drawerCounts = {
    Technika: 5 - docs.filter((d) => d.drawer === "Technika").length - 1,
    "Každodenný život": 5 - docs.filter((d) => d.drawer === "Každodenný život").length - 2,
    Obchod: 5 - docs.filter((d) => d.drawer === "Obchod").length - 2,
  };

  const filteredCatalogue =
    drawerFilter === "Všetky" ? catalogue : catalogue.filter((c) => c.drawer === drawerFilter);
  const unlockedCount = catalogue.filter((c) => c.unlocked).length;
  const duplicatesCount = catalogue.reduce((acc, c) => acc + Math.max(0, c.count - 1), 0);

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
          4 · Kartotéka ({unlockedCount}/{catalogue.length})
        </button>
      </nav>

      {/* Dialog: Návod kurátora */}
      <dialog ref={guideDialogRef} className="btm-dialog" aria-labelledby="btm-guide-title">
        <h3 id="btm-guide-title">Pravidlá kurátora</h3>
        <ol>
          <li>
            <strong>Preskúmaj stôl:</strong> Presúvaj dokumenty, čítaj pečiatky a hľadaj spoločné mená, adresy a roky.
          </li>
          <li>
            <strong>Zaraď predmety:</strong> Vyber dokument na stole a ulož ho do správnej zásuvky alebo na výstavný podstavec.
          </li>
          <li>
            <strong>Zostav výstavu:</strong> Doplň chýbajúci dôkaz do výstavy, over hypotézu a získaj katalogizované karty.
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
          <input type="checkbox" checked={soundHints} onChange={(e) => setSoundHints(e.target.checked)} />
          <span>Zobrazovať indície a poznámky kurátorky na stole</span>
        </label>
        <div className="btm-set-row">
          <span>Oddelenie archívu:</span>
          <div className="btm-pill-group">
            {(["all", "book", "art", "music", "stage", "film"] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={selectedKind === k ? "is-active" : ""}
                onClick={() => setSelectedKind(k)}
              >
                {k === "all" ? "Všetky" : KINDS[k].plural}
              </button>
            ))}
          </div>
        </div>
        <form method="dialog" className="btm-dialog-foot">
          <button className="btm-btn">Uložiť</button>
        </form>
      </dialog>

      {/* =====================================================================
          1. ARCHÍVNA IZBA (STRANGE HORTICULTURE LIVING SCENE)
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
                <pattern id="btm-damask" width="56" height="64" patternUnits="userSpaceOnUse">
                  <rect width="56" height="64" fill="#1a2f25" />
                  <path d="M28,6 L40,22 L28,38 L16,22 Z" fill="none" stroke="#2f4f41" strokeWidth="1.2" />
                  <path d="M28,22 C34,30 34,40 28,50 C22,40 22,30 28,22 Z" fill="#23402f" opacity=".9" />
                  <circle cx="0" cy="32" r="5" fill="#2f4f41" />
                  <circle cx="56" cy="32" r="5" fill="#2f4f41" />
                  <circle cx="28" cy="60" r="2" fill="#c89d54" opacity=".35" />
                </pattern>
                <pattern id="btm-hatchInk" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
                  <line x1="0" y1="0" x2="0" y2="4" stroke="#140d07" strokeWidth="0.9" />
                </pattern>
                <pattern id="btm-hatchBrass" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
                  <line x1="0" y1="0" x2="0" y2="5" stroke="#c89d54" strokeWidth="0.7" opacity=".35" />
                </pattern>
                <pattern id="btm-brocade" width="12" height="12" patternUnits="userSpaceOnUse">
                  <path d="M6,1 L11,6 L6,11 L1,6 Z" fill="none" stroke="#c89d54" strokeWidth=".6" opacity=".55" />
                  <circle cx="6" cy="6" r=".9" fill="#c89d54" opacity=".6" />
                </pattern>
                <pattern id="btm-chainLinks" width="10" height="12" patternUnits="userSpaceOnUse">
                  <ellipse cx="5" cy="3" rx="2.4" ry="3.2" fill="none" stroke="#c89d54" strokeWidth="1.1" />
                  <ellipse cx="5" cy="9" rx="2.4" ry="3.2" fill="none" stroke="#8f6d34" strokeWidth="1.1" />
                </pattern>
                <linearGradient id="btm-woodDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#3a2214" />
                  <stop offset="1" stopColor="#1a0f08" />
                </linearGradient>
                <linearGradient id="btm-deskTop" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#16372d" />
                  <stop offset="1" stopColor="#0b1f19" />
                </linearGradient>
                <linearGradient id="btm-glass" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#2a4c52" />
                  <stop offset="1" stopColor="#0f2226" />
                </linearGradient>
                <linearGradient id="btm-velvet" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#2e0c10" />
                  <stop offset=".45" stopColor="#6b1d24" />
                  <stop offset="1" stopColor="#2e0c10" />
                </linearGradient>
                <linearGradient id="btm-brassG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f6e3b4" />
                  <stop offset=".5" stopColor="#c89d54" />
                  <stop offset="1" stopColor="#6e4d1b" />
                </linearGradient>
                <linearGradient id="btm-jacket" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#3f2a1e" />
                  <stop offset="1" stopColor="#24160f" />
                </linearGradient>
                <linearGradient id="btm-glassLamp" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fef3c7" stopOpacity=".55" />
                  <stop offset=".6" stopColor="#fde68a" stopOpacity=".18" />
                  <stop offset="1" stopColor="#78350f" stopOpacity=".35" />
                </linearGradient>
                <linearGradient id="btm-paintingGlass" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity=".12" />
                  <stop offset=".5" stopColor="#fff" stopOpacity="0" />
                  <stop offset="1" stopColor="#fff" stopOpacity=".05" />
                </linearGradient>
                <radialGradient id="btm-lampGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="#fde68a" stopOpacity=".5" />
                  <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="btm-flame" cx="50%" cy="60%" r="55%">
                  <stop offset="0" stopColor="#fffbeb" />
                  <stop offset=".4" stopColor="#fde68a" />
                  <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="btm-vignette" cx="50%" cy="42%" r="72%">
                  <stop offset=".5" stopColor="#000" stopOpacity="0" />
                  <stop offset="1" stopColor="#000" stopOpacity=".8" />
                </radialGradient>
                <linearGradient id="btm-skin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f3d2b8" />
                  <stop offset="1" stopColor="#e2b898" />
                </linearGradient>
              </defs>

              {/* Damask wallpaper */}
              <rect width="1000" height="620" fill="url(#btm-damask)" />
              <rect width="1000" height="400" fill="#000" opacity=".15" />

              {/* Wainscoting */}
              <rect x="0" y="398" width="1000" height="222" fill="url(#btm-woodDark)" />
              <g fill="none" stroke="#4d311c" strokeWidth="3">
                <rect x="24" y="420" width="200" height="170" />
                <rect x="256" y="420" width="200" height="170" />
                <rect x="488" y="420" width="200" height="170" />
              </g>
              <rect x="0" y="396" width="1000" height="5" fill="#6e501e" />

              {/* Rainy Window with Velvet Drapes */}
              <rect x="66" y="64" width="232" height="300" fill="url(#btm-glass)" stroke="#2c190e" strokeWidth="12" />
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
              <path d="M36,44 C58,130 46,260 70,372 L34,372 Z" fill="url(#btm-velvet)" />
              <path d="M328,44 C306,130 318,260 292,372 L330,372 Z" fill="url(#btm-velvet)" />

              {/* Passive Framed Engraving */}
              <rect x="322" y="88" width="112" height="150" fill="#0d0805" stroke="#5a4426" strokeWidth="3" />
              <rect x="331" y="97" width="94" height="132" fill="#3b2f20" />
              <rect x="331" y="97" width="94" height="132" fill="url(#btm-hatchInk)" opacity=".75" />
              <circle cx="378" cy="150" r="36" fill="none" stroke="#120b06" strokeWidth="1.6" />
              <circle cx="378" cy="150" r="22" fill="none" stroke="#120b06" strokeWidth="1.2" />
              <line x1="378" y1="150" x2="378" y2="114" stroke="#120b06" strokeWidth="1.6" />
              <line x1="378" y1="150" x2="402" y2="164" stroke="#120b06" strokeWidth="2" />
              <rect x="331" y="97" width="94" height="132" fill="url(#btm-paintingGlass)" />
              <rect x="331" y="97" width="94" height="132" fill="#000" opacity=".3" />
              <text
                x="378"
                y="222"
                textAnchor="middle"
                fontFamily="IM Fell English,Georgia,serif"
                fontStyle="italic"
                fontSize="10"
                fill="#8a7656"
              >
                An Orrery, engraved 1868
              </text>

              {/* Right Bookcase */}
              <rect x="628" y="26" width="344" height="18" fill="#3a2214" stroke="#6e501e" strokeWidth="2" />
              <rect x="640" y="44" width="320" height="356" fill="#120a05" />
              <rect x="640" y="44" width="320" height="356" fill="url(#btm-hatchBrass)" opacity=".3" />
              <g fill="#4d311c">
                <rect x="652" y="128" width="296" height="8" />
                <rect x="652" y="208" width="296" height="8" />
                <rect x="652" y="288" width="296" height="8" />
                <rect x="652" y="368" width="296" height="8" />
                <rect x="640" y="392" width="320" height="8" />
              </g>
              <g>
                {books.map((b, i) => (
                  <g key={i}>
                    <rect
                      x={b.x.toFixed(1)}
                      y={b.y.toFixed(1)}
                      width={b.w.toFixed(1)}
                      height={b.h.toFixed(1)}
                      fill={b.c}
                      stroke="#0f0804"
                      strokeWidth="0.8"
                    />
                    {b.mark && (
                      <rect
                        x={(b.x + b.w / 2 - 0.5).toFixed(1)}
                        y={(b.y + 6).toFixed(1)}
                        width="1"
                        height="3"
                        fill="#c89d54"
                      />
                    )}
                  </g>
                ))}
              </g>

              {/* Hanging Gas Lamp */}
              <circle cx="500" cy="176" r="210" fill="url(#btm-lampGlow)" pointerEvents="none" />
              <g>
                <circle cx="500" cy="4" r="13" fill="url(#btm-brassG)" stroke="#3b2608" strokeWidth="1" />
                <rect x="495" y="16" width="10" height="96" fill="url(#btm-chainLinks)" />
                <path d="M478,112 Q500,104 522,112 L528,122 L472,122 Z" fill="url(#btm-brassG)" stroke="#3b2608" strokeWidth="1" />
                <polygon points="462,122 538,122 552,200 448,200" fill="url(#btm-glassLamp)" stroke="#c89d54" strokeWidth="1.4" />
                <ellipse className="btm-flame" cx="500" cy="164" rx="16" ry="20" fill="url(#btm-flame)" />
                <path d="M500,150 Q504,160 500,172 Q496,160 500,150 Z" fill="#fffbeb" />
                <path d="M440,200 Q500,216 560,200 L556,206 Q500,222 444,206 Z" fill="url(#btm-brassG)" stroke="#3b2608" strokeWidth=".8" />
                <circle cx="500" cy="232" r="4" fill="#c89d54" stroke="#3b2608" strokeWidth=".8" />
              </g>

              {/* Articulated Evelyn Wren (Click to Gesture) */}
              <g
                id="btm-wren"
                className={wrenGesture ? "is-gesture" : ""}
                role="button"
                tabIndex={0}
                aria-label="Evelyn Wren – kliknutím ju pohnete"
                onClick={triggerWren}
                onKeyDown={(e: ReactKeyboardEvent<SVGGElement>) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    triggerWren();
                  }
                }}
                onAnimationEnd={() => setWrenGesture(false)}
              >
                <rect className="btm-wren-hit" x="390" y="180" width="220" height="270" />

                {/* Left Arm & Quill */}
                <g className="btm-armL">
                  <line x1="438" y1="338" x2="422" y2="400" stroke="#2b1c14" strokeWidth="24" strokeLinecap="round" />
                </g>
                <g className="btm-forearmL">
                  <line x1="422" y1="400" x2="414" y2="434" stroke="#2b1c14" strokeWidth="20" strokeLinecap="round" />
                  <line x1="418" y1="422" x2="410" y2="428" stroke="#f4ebd9" strokeWidth="7" />
                  <ellipse cx="412" cy="442" rx="7" ry="9" fill="url(#btm-skin)" stroke="#b38466" strokeWidth=".6" />
                  <line x1="412" y1="440" x2="386" y2="404" stroke="#22190f" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M386,404 C380,398 376,390 382,384 C390,392 392,398 386,404 Z" fill="#f1e6cc" stroke="#8a7456" strokeWidth=".6" />
                </g>

                {/* Torso */}
                <g className="btm-torso">
                  <path d="M426,340 C434,302 466,290 500,290 C534,290 566,302 574,340 L590,440 L410,440 Z" fill="url(#btm-jacket)" stroke="#140b06" strokeWidth="2" />
                  <path d="M464,298 L536,298 L532,440 L468,440 Z" fill="#163c31" stroke="#c89d54" strokeWidth="1.2" />
                  <path d="M464,298 L536,298 L532,440 L468,440 Z" fill="url(#btm-brocade)" />
                  <g fill="#ebd09b" stroke="#6e4d1b" strokeWidth=".6">
                    <circle cx="500" cy="336" r="2.8" />
                    <circle cx="500" cy="366" r="2.8" />
                    <circle cx="500" cy="396" r="2.8" />
                    <circle cx="500" cy="426" r="2.8" />
                  </g>
                  <path d="M464,350 Q500,392 536,350" fill="none" stroke="#ebd09b" strokeWidth="1.2" strokeDasharray="2.5 1.5" />
                  <path d="M472,296 C480,286 520,286 528,296 L532,304 L500,334 L468,304 Z" fill="#f4ebd9" stroke="#8a7456" strokeWidth=".8" />
                  <ellipse cx="500" cy="344" rx="6" ry="7" fill="#7c2424" stroke="#ebd09b" strokeWidth="1.6" />
                  <path d="M490,258 L510,258 L512,298 L488,298 Z" fill="url(#btm-skin)" />
                </g>

                {/* Right Arm & Magnifying Glass */}
                <g className="btm-armR">
                  <line x1="562" y1="338" x2="578" y2="400" stroke="#2b1c14" strokeWidth="24" strokeLinecap="round" />
                </g>
                <g className="btm-forearmR">
                  <line x1="578" y1="400" x2="588" y2="434" stroke="#2b1c14" strokeWidth="20" strokeLinecap="round" />
                  <line x1="582" y1="422" x2="592" y2="428" stroke="#f4ebd9" strokeWidth="7" />
                  <ellipse cx="592" cy="442" rx="7" ry="9" fill="url(#btm-skin)" stroke="#b38466" strokeWidth=".6" transform="rotate(20 592 442)" />
                  <line x1="596" y1="436" x2="614" y2="418" stroke="#4a2314" strokeWidth="4.5" strokeLinecap="round" />
                  <circle cx="620" cy="410" r="14" fill="#bae6fd" fillOpacity=".22" stroke="#c89d54" strokeWidth="3.5" />
                  <circle cx="620" cy="410" r="11" fill="none" stroke="#ebd09b" strokeWidth=".8" />
                </g>

                {/* Head */}
                <g className="btm-head">
                  <circle cx="500" cy="186" r="17" fill="#462014" stroke="#260f08" strokeWidth="1" />
                  <path d="M478,192 L522,180" stroke="#c89d54" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="522" cy="180" r="2.2" fill="#ebd09b" />
                  <path d="M466,236 C464,212 478,194 500,194 C522,194 536,212 534,236 C534,262 520,276 500,276 C480,276 466,262 466,236 Z" fill="url(#btm-skin)" stroke="#b38466" strokeWidth="1.1" />
                  <path d="M464,232 C462,204 478,192 500,192 C522,192 538,204 536,232 C530,218 516,208 500,208 C486,208 472,218 464,232 Z" fill="#462014" />
                  <ellipse cx="484" cy="234" rx="5" ry="3.2" fill="#f8f4ec" stroke="#8a7456" strokeWidth=".6" />
                  <ellipse cx="516" cy="234" rx="5" ry="3.2" fill="#f8f4ec" stroke="#8a7456" strokeWidth=".6" />
                  <circle cx="484" cy="234" r="2.2" fill="#5a3a22" />
                  <circle cx="516" cy="234" r="2.2" fill="#5a3a22" />
                  <path d="M492,266 Q496,263 500,264 Q504,263 508,266 Q500,270 492,266 Z" fill="#9b3a3a" />
                  <circle cx="484" cy="234" r="9.5" fill="none" stroke="#ebd09b" strokeWidth="1.4" />
                  <circle cx="516" cy="234" r="9.5" fill="none" stroke="#ebd09b" strokeWidth="1.4" />
                  <path d="M493.5,232 Q500,228 506.5,232" fill="none" stroke="#ebd09b" strokeWidth="1.4" />
                </g>
              </g>

              {/* Writing Desk */}
              <rect x="0" y="440" width="1000" height="60" fill="url(#btm-deskTop)" />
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

              <rect width="1000" height="620" fill="url(#btm-vignette)" pointerEvents="none" />
            </svg>

            {/* Title Plaque */}
            <header className="btm-room-plaque">
              <span>THE BRITISH TIME MUSEUM · EST. 1889</span>
              <h1>Time Traveller</h1>
            </header>

            {/* Interactive Objects in the Room */}
            <button type="button" className="btm-item btm-item-book" onClick={() => setView("desk")}>
              <span className="btm-art">
                <svg width="110" height="72" viewBox="0 0 110 72" aria-hidden="true">
                  <path d="M12,56 L12,18 Q34,12 55,22 Q76,12 98,18 L98,56 Q76,49 55,60 Q34,49 12,56 Z" fill="#f1e6cc" stroke="#c89d54" strokeWidth="2" />
                  <line x1="55" y1="22" x2="55" y2="60" stroke="#8f6d34" strokeWidth="2" />
                  <polygon points="52,60 58,60 58,70 55,66 52,70" fill="#991b1b" />
                </svg>
              </span>
              <span className="btm-item-label">
                <strong>Enter the Museum</strong>
                <em>Nový prípad · 15–20 min</em>
              </span>
            </button>

            <button
              type="button"
              className="btm-item btm-item-guide"
              onClick={() => guideDialogRef.current?.showModal()}
            >
              <span className="btm-art">
                <svg width="110" height="72" viewBox="0 0 110 72" aria-hidden="true">
                  <rect x="24" y="12" width="62" height="48" rx="2" fill="#e4d3ae" stroke="#c89d54" strokeWidth="2" />
                  <line x1="34" y1="24" x2="76" y2="24" stroke="#5a4a36" strokeWidth="1.8" />
                  <line x1="34" y1="33" x2="68" y2="33" stroke="#5a4a36" />
                  <circle cx="72" cy="46" r="9" fill="#8c2323" stroke="#ebd09b" />
                </svg>
              </span>
              <span className="btm-item-label">
                <strong>Návod</strong>
                <em>Pravidlá kurátora</em>
              </span>
            </button>

            <button type="button" className="btm-item btm-item-cabinet" onClick={() => setView("catalogue")}>
              <span className="btm-art">
                <svg width="110" height="72" viewBox="0 0 110 72" aria-hidden="true">
                  <rect x="18" y="10" width="74" height="54" rx="2" fill="#3a2112" stroke="#c89d54" strokeWidth="2" />
                  <rect x="24" y="16" width="29" height="19" fill="#26150b" stroke="#8f6d34" />
                  <rect x="57" y="16" width="29" height="19" fill="#26150b" stroke="#8f6d34" />
                  <rect x="24" y="39" width="29" height="19" fill="#26150b" stroke="#8f6d34" />
                  <rect x="57" y="39" width="29" height="19" fill="#26150b" stroke="#8f6d34" />
                </svg>
              </span>
              <span className="btm-item-label">
                <strong>Kartotéka</strong>
                <em>
                  Zbierka · {unlockedCount} / {catalogue.length}
                </em>
              </span>
            </button>

            <button
              type="button"
              className="btm-item btm-item-drawer"
              onClick={() => drawerDialogRef.current?.showModal()}
            >
              <span className="btm-art">
                <svg width="110" height="72" viewBox="0 0 110 72" aria-hidden="true">
                  <rect x="14" y="18" width="82" height="38" rx="2" fill="#2e1a0e" stroke="#c89d54" strokeWidth="2" />
                  <path d="M44,37 Q55,44 66,37" fill="none" stroke="#ebd09b" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </span>
              <span className="btm-item-label">
                <strong>Zásuvka</strong>
                <em>Nastavenia</em>
              </span>
            </button>

            <div className="btm-wren-note">
              <span>KURÁTORKA EVELYN WREN</span>
              {wrenWhisper}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          2. PRACOVNÝ STÔL (TACTILE INVESTIGATION DESK)
         ===================================================================== */}
      {view === "desk" && (
        <section className="btm-view" aria-label="Pracovný stôl">
          <div ref={deskRef} className="btm-desk">
            <div className="btm-hud">
              <span className="btm-pill">PRÍPAD 01 · PRIEMYSELNÉ ANGLICKO</span>
              <div className="btm-hud-right">
                <span className="btm-pill">
                  SKÓRE {score} · {"◈".repeat(seals) + "◇".repeat(3 - seals)}
                </span>
                <button type="button" className="btm-btn-sm" onClick={() => setView("exhibit")}>
                  Prejsť na výstavu →
                </button>
              </div>
            </div>

            <div className="btm-case-label">
              <small>Zadanie kurátorky</small>
              Komu patrila účtovná kniha?
            </div>

            {/* Dashed Clue Connection Lines */}
            {soundHints && docA && docB && (
              <>
                <svg className="btm-link-line" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    d={`M${x1},${y1} Q${midX},${midY} ${x2},${y2}`}
                    fill="none"
                    stroke="#5ec4b6"
                    strokeWidth="2.2"
                    strokeDasharray="6 5"
                    opacity=".85"
                  />
                </svg>
                <div
                  className="btm-link-note"
                  style={{ left: `${Math.min(72, Math.max(20, midX / 10))}%`, top: `${Math.min(62, Math.max(25, midY / 6))}%` }}
                >
                  rovnaká adresa · Mill Lane?
                </div>
              </>
            )}

            {/* Draggable Physical Documents on the Desk */}
            {docs.map((doc) => {
              const isSelected = doc.id === selectedDocId;
              return (
                <article
                  key={doc.id}
                  className={`btm-paper${doc.worn ? " is-worn" : ""}${isSelected ? " is-selected" : ""}`}
                  style={{
                    left: `${doc.x}%`,
                    top: `${doc.y}%`,
                    width: "225px",
                    transform: `rotate(${doc.rot}deg)`,
                  }}
                  onPointerDown={(e) => onPaperPointerDown(e, doc)}
                  onPointerMove={(e) => onPaperPointerMove(e, doc.id)}
                  onPointerUp={onPaperPointerUp}
                >
                  <span className="btm-pin" aria-hidden="true" />
                  {doc.hasPhoto && <div className="btm-photo" aria-hidden="true" />}
                  <small>{doc.tag}</small>
                  <h4>{doc.title}</h4>
                  <p>{doc.body}</p>
                  {doc.stamp && <span className="btm-stamp">{doc.stamp}</span>}
                  {doc.scrawl && (
                    <span className="btm-scrawl" style={{ right: "12px", top: "54px" }}>
                      {doc.scrawl}
                    </span>
                  )}
                  {doc.sourceCard && (
                    <a
                      className="btm-doc-link"
                      href={sourceUrl(doc.sourceCard)}
                      target="_blank"
                      rel="noreferrer"
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      Archívny záznam ↗
                    </a>
                  )}
                </article>
              );
            })}

            <div className="btm-dc-count">
              {docs.length} z 5 predmetov na stole · klikni na predmet a ulož ho do zásuvky
            </div>

            {/* Bottom Sorting Drawers */}
            <div className="btm-cat-band">
              {(["Technika", "Každodenný život", "Obchod"] as const).map((drawerName) => (
                <button
                  key={drawerName}
                  type="button"
                  className="btm-drawer"
                  onClick={() => fileSelectedIntoDrawer(drawerName)}
                  title={`Uložiť vybraný predmet do zásuvky ${drawerName}`}
                >
                  <span>{drawerName}</span>
                  <b>{Math.max(0, drawerCounts[drawerName])}</b>
                </button>
              ))}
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
                <h2>Mill Lane, 1868</h2>
                <p className="btm-theme">Téma: Ako priemysel zmenil každodenný život rodín</p>
                <div className="btm-slots">
                  {exhibitSlots.map((slot, idx) =>
                    slot ? (
                      <div key={slot.id} className="btm-slot is-filled">
                        <article
                          className="btm-paper"
                          style={{ transform: `rotate(${idx % 2 === 0 ? -1.5 : 1.5}deg)` }}
                        >
                          <span className="btm-pin" />
                          <small>{slot.title}</small>
                          <h4>{slot.body.slice(0, 34)}…</h4>
                        </article>
                      </div>
                    ) : (
                      <button
                        key={idx}
                        type="button"
                        className="btm-slot btm-slot-btn"
                        onClick={fillEmptyExhibitSlot}
                      >
                        Voľný slot — kliknutím doplň leták z Mill Lane
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="btm-caption-card">
                <h3>Vysvetlenie kurátorky</h3>
                <p>
                  Kniha patrila tkáčovni, ktorá zamestnávala celé rodiny. Mary písala z Mill Lane o odchode knihy. Zmluva ukazuje, čo rodina zarobila.
                </p>
                <p>
                  Táto expozícia zdôrazňuje sociálne dôsledky. Iné riešenie – technologický optimizmus – by vyžadovalo iné predmety.
                </p>
                <div className="btm-rubric">
                  HODNOTENIE · pokrytá téma ✓ · predmet zaradený {exhibitSlots[3] ? "✓" : "✗"} · dôkazy{" "}
                  {exhibitSlots.filter(Boolean).length}/4
                </div>
                {!exhibitVerified && (
                  <button type="button" className="btm-btn" onClick={verifyExhibit}>
                    Overiť výstavu a pripísať odmenu →
                  </button>
                )}
              </div>
            </div>

            {exhibitVerified && (
              <div className="btm-reward" role="status" aria-label="Odmena za prípad">
                <div className="btm-art">
                  <svg viewBox="0 0 120 120" width="96" height="96" aria-hidden="true">
                    <circle cx="60" cy="60" r="46" fill="#7c2424" stroke="#ebd09b" strokeWidth="3" />
                    <circle cx="60" cy="60" r="36" fill="none" stroke="#ebd09b" strokeWidth="1.5" strokeDasharray="5 3" />
                    <circle cx="60" cy="60" r="24" fill="#991b1b" stroke="#f6e3b4" strokeWidth="2" />
                    <circle cx="60" cy="60" r="10" fill="#ebd09b" />
                  </svg>
                </div>
                <div className="btm-num">+85</div>
                <div className="btm-tier">EXTRAORDINARY · VERIFIED</div>
                <div className="btm-relic">Royal Wax Seal</div>
                <p>Prípad zaradený do zbierky. Dôkazy sú v archíve a výstava zodpovedá zadaniu.</p>
                <span className="btm-stamp-ok">ZBIERKA · PRIJATÉ</span>
                <div className="btm-reward-actions">
                  <button type="button" className="btm-btn" onClick={startNextCase}>
                    Ďalší prípad →
                  </button>
                  <button type="button" className="btm-btn-outline" onClick={() => setView("catalogue")}>
                    Otvoriť kartotéku
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* =====================================================================
          4. KARTOTÉKA ZBIERKY (INDEX CARDS & COLLECTION PROGRESS)
         ===================================================================== */}
      {view === "catalogue" && (
        <section className="btm-view" aria-label="Kartotéka zbierky">
          <div className="btm-cat-wrap">
            <header className="btm-cat-head">
              <div>
                <h2>Kartotéka zbierky</h2>
                <p>
                  Každý predmet z prípadu dostane katalógové číslo a kartu. Zbierka rastie cez prípady, nie cez odmeny za body.
                </p>
              </div>
              <div className="btm-cat-stats">
                <span>
                  Katalogizované
                  <b>
                    {unlockedCount} / {catalogue.length}
                  </b>
                </span>
                <span>
                  Kolekcie<b>2 / 9</b>
                </span>
                <span>
                  Duplikáty<b>{duplicatesCount}</b>
                </span>
              </div>
            </header>

            <div className="btm-drawer-tabs" role="group" aria-label="Zásuvky kartotéky">
              {["Všetky", "Technika", "Každodenný život", "Obchod"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={drawerFilter === tab}
                  onClick={() => setDrawerFilter(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="btm-cat-grid">
              {filteredCatalogue.map((item) =>
                item.unlocked ? (
                  <article key={item.id} className="btm-icard">
                    <span className={`btm-rarity r-${item.rarity}`}>{RARITY_LABELS[item.rarity]}</span>
                    <div className="btm-no">{item.catNo}</div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    <div className="btm-foot">
                      <span>Kolekcia: {item.collection}</span>
                      {item.count > 1 ? (
                        <span className="btm-dup">×{item.count} duplikát</span>
                      ) : item.stars > 0 ? (
                        <span>{"★".repeat(item.stars) + "☆".repeat(4 - item.stars)}</span>
                      ) : (
                        <span>odhalený</span>
                      )}
                    </div>
                  </article>
                ) : (
                  <article key={item.id} className="btm-icard is-locked">
                    <div className="btm-no">{item.catNo}</div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    <span className="btm-lock">?</span>
                  </article>
                )
              )}
            </div>

            <aside className="btm-set-panel">
              <div>
                <h3>Kolekcia: Mill Lane</h3>
                <p>Päť predmetov tvorí jednu tému. Keď ich máš všetky, výstava dostane bonus a odomkne sa nová zásuvka.</p>
                <div className="btm-progress" aria-label="Dokončenie kolekcie">
                  <i style={{ width: `${Math.min(100, unlockedCount * 20)}%` }} />
                </div>
                <div className="btm-silhouettes" aria-label="Predmety v kolekcii">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <span key={num} className={`btm-sil${num <= unlockedCount ? " is-on" : ""}`}>
                      {num}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h3>Ako sa zbiera</h3>
                <ul>
                  <li>Predmety sa zbierajú iba z prípadov. Niektoré sa dajú získať len v konkrétnom prípade.</li>
                  <li>Vzácnosť súvisí s náročnosťou: čím ťažšie sa predmet zaradí, tým vyššia kategória.</li>
                  <li>Duplikáty sa nevyhadzujú. Menia sa na indície pre ďalšie prípady.</li>
                  <li>Falzifikáty sa zbierajú tiež. Odhalený falzifikát je rovnako cenný ako originál.</li>
                </ul>
                <div className="btm-trade">DUPLIKÁTY → INDÍCIE · 2 × duplikát = 1 indícia do prípadu 02</div>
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
  min-height: 540px;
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
.btm-room-plaque {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
  padding: 8px 18px;
  background: rgba(14, 9, 5, 0.84);
  border: 1px solid var(--brass-d);
  z-index: 3;
}
.btm-room-plaque span {
  display: block;
  font: 500 9px var(--tt-mono), monospace;
  letter-spacing: 0.12em;
  color: var(--brass);
}
.btm-room-plaque h1 {
  margin: 2px 0 0;
  font: 900 clamp(24px, 3vw, 34px)/1 var(--tt-display), Georgia, serif;
  color: var(--paper);
}

.btm-item {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  background: none;
  border: 0;
  color: var(--paper);
  font: inherit;
  padding: 0;
  text-align: center;
  transform: translate(-50%, 0);
  z-index: 3;
}
.btm-item .btm-art {
  background: rgba(14, 9, 5, 0.9);
  border: 1.5px solid var(--brass-d);
  box-shadow: 0 14px 26px rgba(0, 0, 0, 0.75);
  width: 142px;
  height: 96px;
  display: grid;
  place-items: center;
  transition: transform 0.18s ease, border-color 0.18s ease;
}
.btm-item:hover .btm-art,
.btm-item:focus-visible .btm-art {
  transform: translateY(-5px);
  border-color: var(--brass-l);
  outline: none;
}
.btm-item-label {
  padding: 4px 9px;
  background: rgba(14, 9, 5, 0.86);
  border: 1px solid rgba(200, 157, 84, 0.35);
}
.btm-item-label strong {
  display: block;
  font: 700 17px/1.1 var(--tt-display), Georgia, serif;
}
.btm-item-label em {
  display: block;
  font: 500 9.5px var(--tt-mono), monospace;
  font-style: normal;
  color: #b9cbc3;
  letter-spacing: 0.06em;
  margin-top: 2px;
}

.btm-item-book { left: 14%; top: 48%; }
.btm-item-guide { left: 32%; top: 48%; }
.btm-item-cabinet { left: 74%; top: 15%; }
.btm-item-drawer { left: 86%; top: 48%; }

.btm-wren-note {
  position: absolute;
  left: 3%;
  bottom: 18px;
  max-width: 310px;
  background: var(--paper);
  color: var(--ink);
  padding: 10px 13px;
  font: italic 400 15.5px/1.3 var(--tt-note), Georgia, serif;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.65);
  transform: rotate(-1deg);
  z-index: 3;
}
.btm-wren-note span {
  display: block;
  font: 500 9px var(--tt-mono), monospace;
  font-style: normal;
  color: var(--crimson);
  letter-spacing: 0.1em;
  margin-bottom: 4px;
}

/* Articulated Evelyn Wren & Flickering Gas Lamp */
#btm-wren { cursor: pointer; }
#btm-wren:focus { outline: none; }
.btm-wren-hit { fill: transparent; }
.btm-torso { transform-origin: 500px 440px; transform-box: view-box; animation: btm-breathe 5s ease-in-out infinite; }
.btm-head { transform-origin: 500px 262px; transform-box: view-box; }
.btm-armR { transform-origin: 560px 336px; transform-box: view-box; }
.btm-forearmR { transform-origin: 578px 400px; transform-box: view-box; }
#btm-wren.is-gesture .btm-head { animation: btm-wrenHead 2.4s ease-in-out; }
#btm-wren.is-gesture .btm-forearmR { animation: btm-wrenArm 2.4s ease-in-out; }
@keyframes btm-breathe { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1, 1.008); } }
@keyframes btm-wrenHead { 0%, 100% { transform: rotate(0); } 35%, 70% { transform: rotate(-8deg); } }
@keyframes btm-wrenArm { 0%, 100% { transform: rotate(0); } 35%, 70% { transform: rotate(-30deg); } }
.btm-flame { transform-origin: 500px 164px; transform-box: view-box; animation: btm-flicker 3.2s ease-in-out infinite; }
@keyframes btm-flicker { 0%, 100% { transform: scale(1); } 30% { transform: scale(1.05, 0.96); } 60% { transform: scale(0.97, 1.04); } }

/* ---------- 2. PRACOVNÝ STÔL ---------- */
.btm-desk {
  position: relative;
  flex: 1;
  min-height: 560px;
  border: 1px solid var(--brass-d);
  overflow: hidden;
  user-select: none;
  background:
    radial-gradient(ellipse at 50% 35%, rgba(94, 196, 182, 0.08), transparent 60%),
    repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.012) 0 2px, transparent 2px 6px),
    linear-gradient(#2a180d, #1a0f08);
}
.btm-desk::before {
  content: "";
  position: absolute;
  inset: 14px;
  border: 1px solid rgba(200, 157, 84, 0.35);
  pointer-events: none;
}
.btm-hud {
  position: absolute;
  left: 24px;
  right: 24px;
  top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font: 500 11px var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  color: var(--brass-l);
  z-index: 4;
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

.btm-case-label {
  position: absolute;
  left: 24px;
  top: 62px;
  font: 700 22px var(--tt-display), Georgia, serif;
  color: var(--paper);
  z-index: 3;
}
.btm-case-label small {
  display: block;
  font: 500 10px var(--tt-mono), monospace;
  color: var(--brass);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.btm-paper {
  position: absolute;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 12px 22px rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(110, 80, 30, 0.35);
  padding: 10px 12px;
  transition: box-shadow 0.15s ease;
  cursor: grab;
  z-index: 2;
}
.btm-paper:hover { box-shadow: 0 22px 36px rgba(0, 0, 0, 0.75); z-index: 5; }
.btm-paper.is-selected {
  outline: 2px solid var(--brass-l);
  box-shadow: 0 20px 38px rgba(0, 0, 0, 0.82);
  z-index: 4;
}
.btm-paper.is-worn {
  background:
    radial-gradient(circle at 80% 15%, rgba(110, 80, 30, 0.18) 0 6px, transparent 7px),
    linear-gradient(160deg, var(--paper), var(--paper-2));
}
.btm-paper h4 { margin: 0 0 4px; font: 700 17px/1.1 var(--tt-display), Georgia, serif; }
.btm-paper small {
  font: 500 9.5px var(--tt-mono), monospace;
  color: var(--ink-soft);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  display: block;
}
.btm-paper p { margin: 4px 0 0; font: 400 12px/1.35 var(--tt-text), Georgia, serif; color: var(--ink-soft); }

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
.btm-stamp {
  position: absolute;
  right: 10px;
  bottom: 8px;
  font: 700 10px var(--tt-mono), monospace;
  color: var(--crimson);
  border: 2px solid var(--crimson);
  padding: 2px 6px;
  transform: rotate(-8deg);
  opacity: 0.85;
}
.btm-scrawl {
  font: 600 20px/1 var(--tt-hand), cursive;
  color: #1d3e8a;
  position: absolute;
  transform: rotate(-4deg);
}
.btm-photo {
  width: 100%;
  height: 62px;
  background: linear-gradient(160deg, #5d5a52, #2d2b27 60%, #1f1d1a);
  position: relative;
  margin-bottom: 6px;
  border: 1px solid #111;
}
.btm-photo::after {
  content: "photograph · Mill Lane 1868";
  position: absolute;
  left: 6px;
  bottom: 4px;
  font: 500 8.5px var(--tt-mono), monospace;
  color: #cbbf9f;
}
.btm-doc-link {
  display: inline-block;
  margin-top: 6px;
  font: 700 9.5px var(--tt-mono), monospace;
  color: var(--crimson);
  text-decoration: none;
}

.btm-link-line { position: absolute; inset: 0; pointer-events: none; z-index: 1; }
.btm-link-note {
  position: absolute;
  background: #0c1612;
  color: var(--teal);
  border: 1px solid var(--teal);
  font: 500 10px var(--tt-mono), monospace;
  padding: 4px 7px;
  transform: rotate(3deg);
  z-index: 3;
}
.btm-dc-count {
  position: absolute;
  right: 24px;
  bottom: 86px;
  font: 500 10px var(--tt-mono), monospace;
  color: #9eb3aa;
  z-index: 3;
}

.btm-cat-band {
  position: absolute;
  bottom: 24px;
  left: 24px;
  right: 24px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  z-index: 4;
}
.btm-drawer {
  background: linear-gradient(#3b2214, #28160c);
  border: 1.5px solid var(--brass-d);
  padding: 10px 14px;
  font: 500 10px var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--brass-l);
  text-transform: uppercase;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
}
.btm-drawer:hover { border-color: var(--brass-l); transform: translateY(-2px); }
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
  min-height: 118px;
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
.btm-slot-btn { background: rgba(0, 0, 0, 0.2); cursor: pointer; }
.btm-slot-btn:hover { border-color: var(--brass-l); color: var(--brass-l); }
.btm-slot.is-filled { border: 0; display: block; padding: 0; }
.btm-slot.is-filled .btm-paper { position: relative; width: 100%; cursor: default; }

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
  padding: 16px 14px 30px 36px;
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
.btm-icard h3 { font: 700 18px/1.1 var(--tt-display), Georgia, serif; margin: 6px 0 4px; padding-right: 58px; }
.btm-icard p { margin: 0; font: 400 12.5px/1.4 var(--tt-text), Georgia, serif; color: #4d3f30; }
.btm-icard .btm-rarity {
  position: absolute;
  top: 10px;
  right: 10px;
  font: 700 9px var(--tt-mono), monospace;
  letter-spacing: 0.1em;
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
  font: 700 17px var(--tt-display), Georgia, serif;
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

@media (max-width: 780px) {
  .btm-item .btm-art { width: 100px; height: 70px; }
  .btm-item-label strong { font-size: 14px; }
  .btm-item-label em { display: none; }
  .btm-frame-wall, .btm-cat-band, .btm-set-panel { grid-template-columns: 1fr; }
  .btm-desk .btm-paper { position: relative !important; left: auto !important; top: auto !important; transform: none !important; margin: 12px 16px; width: auto !important; }
  .btm-cat-band { position: relative; left: auto; right: auto; bottom: auto; padding: 16px; }
}
`;