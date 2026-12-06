"use client";

import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { CLASSIC_FAME, KINDS, cards, sourceUrl, type CultureCard, type Kind } from "@/content/games/britain";
import { cardArt } from "./cardArt";
import type { Motif } from "./poster";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--tt-display", display: "swap" });
const reading = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--tt-text", display: "swap" });

type Card = CultureCard;
type Mode = "daily" | "endless" | "paradox" | "challenge";
type Screen = "menu" | "play" | "over";
type DeckKind = "mixed" | Kind;
type Mood = "calm" | "happy" | "worried";

const STORAGE_KEY = "time-traveller-dive-v1";
const BY_ID = new Map(cards.map((c) => [c.id, c]));
const CLASSICS = cards.filter((c) => c.fame >= CLASSIC_FAME);
const KIND_ORDER: Kind[] = ["book", "art", "music", "stage", "film"];

/* --------------------------------------------------------------------------- deterministický seed pre Denný ponor */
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

/* --------------------------------------------------------------------------- výpočet hĺbky a odmeny za risk */
/**
 * Čím užší rozsah rokov (medzi hornou a dolnou kotvou) si hráč zvolí,
 * tým väčší násobiteľ metrov dostane.
 */
function calcDiveReward(lowYear: number, highYear: number, streak: number) {
  const span = Math.max(1, highYear - lowYear);
  let multiplier = 1;
  let label = "Bezpečný ponor (1×)";
  if (span <= 15) {
    multiplier = 4;
    label = "Chirurgický ponor (4×)";
  } else if (span <= 50) {
    multiplier = 2.5;
    label = "Odvážny ponor (2.5×)";
  } else if (span <= 150) {
    multiplier = 1.5;
    label = "Stredný ponor (1.5×)";
  }
  const baseMeters = 40;
  const streakBonus = Math.min(streak * 10, 50);
  const meters = Math.round((baseMeters + streakBonus) * multiplier);
  return { meters, multiplier, label, span };
}

/* --------------------------------------------------------------------------- Pixel Art náhľad */
const Art = memo(function Art({ id, kind, motif }: { id: string; kind: Kind; motif?: Motif }) {
  const rects = useMemo(() => cardArt(id, kind, motif), [id, kind, motif]);
  return (
    <svg viewBox="0 0 48 30" aria-hidden="true" focusable="false" shapeRendering="crispEdges" preserveAspectRatio="xMidYMid slice">
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
    </svg>
  );
});

/* --------------------------------------------------------------------------- Hlavný komponent */
export function TimeTraveller() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [mode, setMode] = useState<Mode>("daily");
  const [deckKind, setDeckKind] = useState<DeckKind>("mixed");
  const [classicsOnly, setClassicsOnly] = useState(true);

  // Stav ponoru
  const [anchors, setAnchors] = useState<Card[]>([]); // zoradené od najnovšieho (hore) po najstaršie (dole)
  const [queue, setQueue] = useState<Card[]>([]);
  const [currentCard, setCurrentCard] = useState<Card | null>(null);

  // Výber intervalu ("Ako presne si trúfaš"): indexy v poli `anchors`, medzi ktorými hráč tipuje
  // `rangeStart` je horná kotva (novší rok), `rangeEnd` je dolná kotva (starší rok)
  const [rangeStart, setRangeStart] = useState<number>(0);
  const [rangeEnd, setRangeEnd] = useState<number>(1);

  // Metriky ponoru
  const [depth, setDepth] = useState(0); // v metroch
  const [oxygen, setOxygen] = useState(3); // 3 pokusy / stabilita
  const [streak, setStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);
  const [wrenText, setWrenText] = useState(
    "Vitaj v batyskafe dejín. Čím užšie okno v čase si trúfneš vybrať, tým hlbšie sa ponoríme."
  );
  const [wrenMood, setWrenMood] = useState<Mood>("calm");
  const [lastCardLink, setLastCardLink] = useState<Card | null>(null);

  // Lokálne rekordy (pripravené na synchronizáciu s backendom)
  const [bestDepth, setBestDepth] = useState<Record<string, number>>({});
  const [dailyDone, setDailyDone] = useState(false);

  const shaftRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (raw.bestDepth) setBestDepth(raw.bestDepth);
      if (raw.lastDaily === todayKey()) setDailyDone(true);
    } catch {
      /* ignore */
    }
  }, []);

  // Dynamická hĺbková atmosféra podľa aktuálnych metrov
  const depthZone = useMemo(() => {
    if (depth < 250) return { name: "Svetelná zóna · Povrch súčasnosti", bg: "radial-gradient(120% 90% at 50% 0%, #1e3a5f 0%, #0b162c 65%, #060b19 100%)", accent: "#5ec4b6" };
    if (depth < 600) return { name: "Zóna súmraku · Priemyselný vek", bg: "radial-gradient(120% 90% at 50% 0%, #2a244d 0%, #110e26 65%, #070514 100%)", accent: "#d9a441" };
    if (depth < 1100) return { name: "Polnočná zóna · Renesancia a baroko", bg: "radial-gradient(120% 90% at 50% 0%, #16302b 0%, #091716 65%, #040a0a 100%)", accent: "#7ae582" };
    return { name: "Priepasť dejín · Korene kultúry", bg: "radial-gradient(120% 90% at 50% 0%, #361525 0%, #140710 65%, #080206 100%)", accent: "#ff9e7d" };
  }, [depth]);

  /* --------------------------------------------------------------------------- Štart expedície */
  const startDive = (selectedMode: Mode) => {
    const pool = cards.filter(
      (c) => (deckKind === "mixed" || c.kind === deckKind) && (!classicsOnly || c.fame >= CLASSIC_FAME)
    );
    const rnd = selectedMode === "daily" ? seededRng(`britain-dive-${todayKey()}`) : Math.random;
    const shuffled = shuffleWith(pool, rnd);

    // Dve počiatočné kotvy (najnovšia hore, najstaršia dole), aby mal hráč hneď mantinely
    const seedTwo = [shuffled[0], shuffled[1]].sort((a, b) => b.year - a.year);
    const deckCards = selectedMode === "daily" ? shuffled.slice(2, 12) : shuffled.slice(2);

    setMode(selectedMode);
    setAnchors(seedTwo);
    setCurrentCard(deckCards[0] ?? null);
    setQueue(deckCards.slice(1));
    setRangeStart(0);
    setRangeEnd(1);
    setDepth(0);
    setOxygen(3);
    setStreak(0);
    setHits(0);
    setLastPlacedId(null);
    setLastCardLink(null);
    setWrenMood("calm");
    setWrenText(
      selectedMode === "daily"
        ? `Denný ponor (${todayKey()}): 10 diel pre všetkých hráčov. Nastav hĺbkový interval a potvrď ponor!`
        : "Voľný ponor: zúž interval medzi kotvami pre vyšší násobiteľ hĺbky."
    );
    setScreen("play");
  };

  /* --------------------------------------------------------------------------- Ovládanie intervalu (Ako presne si trúfaš) */
  // Horná hranica (novší rok) a dolná hranica (starší rok)
  // Virtuálna horná hranica nad prvou kotvou = 2026, virtuálna dolná pod poslednou = 1100
  const getBounds = (s: number, e: number) => {
    const topYear = s === 0 ? 2026 : anchors[s - 1].year;
    const bottomYear = e === anchors.length ? 1100 : anchors[e].year;
    return { topYear, bottomYear };
  };

  // Počet slotov = anchors.length + 1 (0 = nad najnovšou, anchors.length = pod najstaršou)
  const slotCount = anchors.length + 1;

  const selectSingleSlot = (slotIdx: number) => {
    setRangeStart(slotIdx);
    setRangeEnd(slotIdx);
  };

  const widenRange = () => {
    setRangeStart((s) => Math.max(0, s - 1));
    setRangeEnd((e) => Math.min(slotCount - 1, e + 1));
  };

  const narrowRange = () => {
    if (rangeEnd - rangeStart >= 2) {
      setRangeStart((s) => s + 1);
      setRangeEnd((e) => e - 1);
    } else if (rangeEnd > rangeStart) {
      setRangeEnd((e) => e - 1);
    }
  };

  /* --------------------------------------------------------------------------- Potvrdenie ponoru karty */
  const commitDive = () => {
    if (!currentCard) return;
    const { topYear, bottomYear } = getBounds(rangeStart, rangeEnd);
    const isHit = currentCard.year <= topYear && currentCard.year >= bottomYear;

    // Vložíme kartu na jej skutočné chronologické miesto (zostupne podľa roku)
    const nextAnchors = [...anchors, currentCard].sort((a, b) => b.year - a.year);
    const insertedIdx = nextAnchors.findIndex((c) => c.id === currentCard.id);

    setAnchors(nextAnchors);
    setLastPlacedId(currentCard.id);
    setLastCardLink(currentCard);

    let nextDepth = depth;
    let nextOxygen = oxygen;
    let nextStreak = streak;

    if (isHit) {
      const reward = calcDiveReward(bottomYear, topYear, streak);
      nextDepth = depth + reward.meters;
      nextStreak = streak + 1;
      setDepth(nextDepth);
      setStreak(nextStreak);
      setHits((h) => h + 1);
      setWrenMood("happy");
      setWrenText(
        `Zásah! ${currentCard.title} (${currentCard.year}) zapadlo do okna ${bottomYear}–${topYear}. ${reward.label} → +${reward.meters} m!`
      );
    } else {
      nextStreak = 0;
      nextOxygen = oxygen - 1;
      setStreak(0);
      setOxygen(nextOxygen);
      setWrenMood("worried");
      setWrenText(
        `Minul si! ${currentCard.title} pochádza z roku ${currentCard.year} (mimo tvojho okna ${bottomYear}–${topYear}). Prichádzaš o 1 kyslíkovú bombu.`
      );
    }

    // Ďalšia karta alebo koniec kola
    const [nextCard, ...restQueue] = queue;
    if (nextOxygen <= 0 || !nextCard) {
      finishRun(nextDepth, nextOxygen <= 0);
      return;
    }

    setCurrentCard(nextCard);
    setQueue(restQueue);

    // Prednastavíme rozumný stredný interval okolo miesta posledného ponoru
    const newSlotCount = nextAnchors.length + 1;
    const mid = Math.min(newSlotCount - 1, Math.max(0, insertedIdx));
    setRangeStart(Math.max(0, mid - 1));
    setRangeEnd(Math.min(newSlotCount - 1, mid + 1));

    // Plynulý scroll k novému artefaktu v šachte
    requestAnimationFrame(() => {
      const el = shaftRef.current?.querySelector(`[data-anchor="${currentCard.id}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  const finishRun = (finalDepth: number, outOfOxygen: boolean) => {
    const key = mode;
    const prevBest = bestDepth[key] ?? 0;
    const updatedBest = { ...bestDepth, [key]: Math.max(prevBest, finalDepth) };
    setBestDepth(updatedBest);
    if (mode === "daily") setDailyDone(true);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          bestDepth: updatedBest,
          lastDaily: mode === "daily" ? todayKey() : undefined,
        })
      );
    } catch {
      /* ignore */
    }

    setWrenText(
      outOfOxygen
        ? `Došiel nám kyslík v hĺbke ${finalDepth} m! Čas vynoriť sa na hladinu.`
        : `Expedícia dokončená! Dosiahol si hĺbku ${finalDepth} m.`
    );
    setScreen("over");
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (screen !== "play") return;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setRangeStart((s) => Math.max(0, s - 1));
      setRangeEnd((eEnd) => Math.max(0, eEnd - 1));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setRangeStart((s) => Math.min(slotCount - 1, s + 1));
      setRangeEnd((eEnd) => Math.min(slotCount - 1, eEnd + 1));
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      widenRange();
    } else if (e.key === "-") {
      e.preventDefault();
      narrowRange();
    } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      commitDive();
    }
  };

  const { topYear, bottomYear } = screen === "play" ? getBounds(rangeStart, rangeEnd) : { topYear: 2026, bottomYear: 1100 };
  const previewReward = calcDiveReward(bottomYear, topYear, streak);

  return (
    <div
      className={`ttd ${display.variable} ${reading.variable}`}
      style={{ background: screen === "play" ? depthZone.bg : undefined }}
      onKeyDown={onKeyDown}
    >
      <style>{DIVE_STYLES}</style>

      {/* Pixelové svetielka / bubliny v pozadí ponoru */}
      <div className="ttd-particles" aria-hidden="true" />

      {/* Horná lišta batyskafu */}
      <header className="ttd-bar">
        <div className="ttd-brand">
          <span className="ttd-logo">⚓ TIME TRAVELLER</span>
          <span className="ttd-sub">Ponor do britských dejín</span>
        </div>

        {screen === "play" && (
          <dl className="ttd-hud">
            <div className="ttd-stat">
              <dt>Hĺbka</dt>
              <dd style={{ color: depthZone.accent }}>{depth} m</dd>
            </div>
            <div className="ttd-stat">
              <dt>Séria</dt>
              <dd>{streak}×</dd>
            </div>
            <div className="ttd-stat">
              <dt>Kyslík</dt>
              <dd className="ttd-o2" aria-label={`${oxygen} z 3`}>
                {"●".repeat(oxygen) + "○".repeat(3 - oxygen)}
              </dd>
            </div>
            {mode === "daily" && (
              <div className="ttd-stat">
                <dt>Zostáva</dt>
                <dd>{queue.length + 1}</dd>
              </div>
            )}
          </dl>
        )}

        {screen !== "menu" && (
          <button type="button" className="ttd-btn ttd-btn-ghost" onClick={() => setScreen("menu")}>
            Prístav (Menu)
          </button>
        )}
      </header>

      {/* Sprievodca Wren */}
      <section className="ttd-wren" aria-label="Wren, kapitán batyskafu">
        <div className={`ttd-avatar is-${wrenMood}`} aria-hidden="true">
          🤿
        </div>
        <div className="ttd-bubble">
          <p aria-live="polite">
            <strong>Wren:</strong> {wrenText}{" "}
            {lastCardLink && (
              <a href={sourceUrl(lastCardLink)} target="_blank" rel="noreferrer">
                Wikidata ({lastCardLink.title}) ↗
              </a>
            )}
          </p>
        </div>
      </section>

      {/* 1. ÚVODNÁ OBRAZOVKA – VÝBER EXPEDÍCIE */}
      {screen === "menu" && (
        <main className="ttd-menu">
          <div className="ttd-hero">
            <h1>Ponor sa cez 900 rokov britskej kultúry</h1>
            <p>
              Namiesto obyčajného ukladania kartičiek nastavuješ <strong>presnosť svojho odhadu</strong>. Čím užšie
              časové okno si trúfneš označiť, tým hlbšie klesneš.
            </p>
          </div>

          {/* Výber balíčka */}
          <div className="ttd-filters">
            <div className="ttd-pills" role="radiogroup" aria-label="Kategória diel">
              {(["mixed", ...KIND_ORDER] as DeckKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={deckKind === k}
                  className={`ttd-pill${deckKind === k ? " is-active" : ""}`}
                  onClick={() => setDeckKind(k)}
                >
                  {k === "mixed" ? "Všetko (603)" : KINDS[k].plural}
                </button>
              ))}
            </div>
            <label className="ttd-toggle">
              <input type="checkbox" checked={classicsOnly} onChange={(e) => setClassicsOnly(e.target.checked)} />
              <span>Len najznámejšie klasiky</span>
            </label>
          </div>

          {/* Karty herných módov */}
          <div className="ttd-modes">
            <article className="ttd-mode-card is-featured">
              <span className="ttd-tag">Globálna výzva · {todayKey()}</span>
              <h2>Denný ponor</h2>
              <p>
                10 rovnakých diel pre všetkých hráčov na svete v dnešný deň. Porovnaj svoju hĺbku v dennej lige.
              </p>
              <div className="ttd-mode-footer">
                <button type="button" className="ttd-btn" onClick={() => startDive("daily")}>
                  {dailyDone ? "Zopakovať dnešný ponor ▶" : "Začať denný ponor ▶"}
                </button>
                <span className="ttd-record">Rekord: {bestDepth.daily ?? 0} m</span>
              </div>
            </article>

            <article className="ttd-mode-card">
              <span className="ttd-tag">Expedícia bez dna</span>
              <h2>Voľný ponor</h2>
              <p>
                Klesaj do čoraz temnejších vrstiev dejín, kým máš kyslík. Ideálne na tréning odhadu a prekonávanie
                osobných rekordov.
              </p>
              <div className="ttd-mode-footer">
                <button type="button" className="ttd-btn" onClick={() => startDive("endless")}>
                  Ponoriť sa ▶
                </button>
                <span className="ttd-record">Rekord: {bestDepth.endless ?? 0} m</span>
              </div>
            </article>

            <article className="ttd-mode-card">
              <span className="ttd-tag">Pripravuje sa pre Ligu</span>
              <h2>Rebríčky &amp; Slepé miesta</h2>
              <p>
                Po každom ponore uvidíš, pri ktorom diele sa utopilo najviac hráčov (napr. <em>„81 % hráčov netušilo, kedy vyšiel Hobbit“</em>).
              </p>
              <div className="ttd-mode-footer">
                <span className="ttd-muted">Pripravené na napojenie na PostgreSQL / Prisma</span>
              </div>
            </article>
          </div>
        </main>
      )}

      {/* 2. HRACIA PLOCHA – VERTIKÁLNA ŠACHTA PONORU */}
      {screen === "play" && currentCard && (
        <main className="ttd-play">
          {/* Ľavý / horný panel: Aktuálne lovený artefakt + ovládanie presnosti */}
          <aside className="ttd-cockpit" aria-label="Ovládanie ponoru">
            <div className="ttd-target-card">
              <span className="ttd-kind-badge">{KINDS[currentCard.kind].label}</span>
              <div className="ttd-target-art">
                <Art id={currentCard.id} kind={currentCard.kind} motif={currentCard.motif} />
              </div>
              <h2 className="ttd-target-title">{currentCard.title}</h2>
              <p className="ttd-target-author">{currentCard.creator}</p>
            </div>

            <div className="ttd-wager-box">
              <div className="ttd-wager-header">
                <span>Tvoj odhadovaný interval:</span>
                <strong>
                  {bottomYear} – {topYear}
                </strong>
              </div>
              <p className="ttd-wager-reward" style={{ color: depthZone.accent }}>
                {previewReward.label} → <strong>+{previewReward.meters} m</strong>
              </p>

              <div className="ttd-wager-controls">
                <button
                  type="button"
                  className="ttd-btn ttd-btn-ghost"
                  onClick={narrowRange}
                  disabled={rangeStart === rangeEnd}
                  title="Zúžiť interval pre vyšší zisk metrov (-)"
                >
                  Zúžiť okno (+)
                </button>
                <button
                  type="button"
                  className="ttd-btn ttd-btn-ghost"
                  onClick={widenRange}
                  disabled={rangeStart === 0 && rangeEnd === slotCount - 1}
                  title="Rozšíriť interval pre bezpečnejší zásah (+)"
                >
                  Rozšíriť okno (−)
                </button>
              </div>

              <button type="button" className="ttd-btn ttd-btn-dive" onClick={commitDive}>
                Spustiť kotvu sem ({bottomYear}–{topYear}) ▼
              </button>
            </div>
          </aside>

          {/* Pravá strana: Vertikálna stratigrafická šachta s kotvami */}
          <section className="ttd-shaft" ref={shaftRef} aria-label="Časová šachta od súčasnosti do hĺbky">
            <div className="ttd-zone-banner">
              <span>{depthZone.name}</span>
              <span>Hladina: 2026</span>
            </div>

            <div className="ttd-line">
              {Array.from({ length: slotCount }).map((_, slotIdx) => {
                const isSelected = slotIdx >= rangeStart && slotIdx <= rangeEnd;
                const isTopEdge = slotIdx === rangeStart;
                const isBottomEdge = slotIdx === rangeEnd;
                const anchorBelow = anchors[slotIdx];
                const { topYear: sTop, bottomYear: sBot } = getBounds(slotIdx, slotIdx);

                return (
                  <div key={slotIdx} className="ttd-segment">
                    {/* Klikateľná zóna medzi kotvami */}
                    <button
                      type="button"
                      className={`ttd-zone-slot${isSelected ? " is-selected" : ""}${isTopEdge ? " is-top" : ""}${isBottomEdge ? " is-bottom" : ""}`}
                      onClick={() => selectSingleSlot(slotIdx)}
                      aria-pressed={isSelected}
                      aria-label={`Zacieliť presne medzi roky ${sBot} a ${sTop}`}
                    >
                      <span className="ttd-zone-label">
                        {isSelected
                          ? isTopEdge && isBottomEdge
                            ? `🎯 Presné okno: ${sBot} – ${sTop}`
                            : isTopEdge
                              ? `▼ Horná hranica (${sTop})`
                              : isBottomEdge
                                ? `▲ Dolná hranica (${sBot})`
                                : `║ Vnútri intervalu`
                          : `Zacieliť sem (${sBot}–${sTop})`}
                      </span>
                    </button>

                    {/* Kotva (už objavené dielo) */}
                    {anchorBelow && (
                      <div
                        data-anchor={anchorBelow.id}
                        className={`ttd-anchor${lastPlacedId === anchorBelow.id ? " is-just-placed" : ""}`}
                      >
                        <span className="ttd-anchor-year">{anchorBelow.year}</span>
                        <div className="ttd-anchor-thumb">
                          <Art id={anchorBelow.id} kind={anchorBelow.kind} motif={anchorBelow.motif} />
                        </div>
                        <div className="ttd-anchor-info">
                          <strong>{anchorBelow.title}</strong>
                          <span>
                            {anchorBelow.creator} · {KINDS[anchorBelow.kind].label}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="ttd-bedrock">Dno archívu · 1100 n. l.</div>
            </div>
          </section>
        </main>
      )}

      {/* 3. VYNORENIE / VÝSLEDKY */}
      {screen === "over" && (
        <section className="ttd-over">
          <h2>Vynorenie na hladinu</h2>
          <div className="ttd-over-stats">
            <div>
              <span>Dosiahnutá hĺbka</span>
              <strong>{depth} m</strong>
            </div>
            <div>
              <span>Úspešné ponory</span>
              <strong>{hits}</strong>
            </div>
            <div>
              <span>Osobný rekord</span>
              <strong>{bestDepth[mode] ?? depth} m</strong>
            </div>
          </div>
          <div className="ttd-actions">
            <button type="button" className="ttd-btn" onClick={() => startDive(mode)}>
              Nový ponor ▶
            </button>
            <button type="button" className="ttd-btn ttd-btn-ghost" onClick={() => setScreen("menu")}>
              Späť do prístavu
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------- Štýly hĺbkového batyskafu */
const DIVE_STYLES = `
.ttd {
  --brass: #d9a441;
  --brass-l: #ffe2a0;
  --teal: #5ec4b6;
  --paper: #f6ead0;
  --ink: #16130e;
  font-family: var(--tt-text), system-ui, sans-serif;
  color: #f3eee2;
  background: radial-gradient(120% 90% at 50% 0%, #1c2e4a 0%, #0a1224 70%, #050914 100%);
  border-radius: 18px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 680px;
  position: relative;
  overflow: hidden;
  transition: background 0.8s ease;
  box-shadow: 0 0 0 2px #7a5212, 0 20px 50px rgba(0, 0, 0, 0.65);
}
.ttd * { box-sizing: border-box; }
.ttd-particles {
  position: absolute; inset: 0; pointer-events: none; opacity: 0.25;
  background-image: radial-gradient(#ffffff 1px, transparent 1px), radial-gradient(#5ec4b6 1px, transparent 1px);
  background-size: 48px 48px, 73px 73px;
  background-position: 0 0, 24px 36px;
}
.ttd-bar {
  position: relative; z-index: 2;
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
  padding: 10px 14px; border-radius: 12px;
  background: rgba(10, 16, 32, 0.75); backdrop-filter: blur(8px);
  border: 1px solid rgba(217, 164, 65, 0.35);
}
.ttd-brand { display: flex; flex-direction: column; }
.ttd-logo { font: 800 18px/1.1 var(--tt-display), sans-serif; color: var(--brass-l); letter-spacing: 0.04em; }
.ttd-sub { font-size: 12px; color: #9fb0cc; }
.ttd-hud { display: flex; gap: 18px; margin: 0; }
.ttd-stat dt { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #9fb0cc; }
.ttd-stat dd { margin: 0; font: 800 18px/1.2 var(--tt-display), sans-serif; font-variant-numeric: tabular-nums; }
.ttd-o2 { color: var(--teal); letter-spacing: 2px; }

.ttd-wren {
  position: relative; z-index: 2;
  display: flex; align-items: center; gap: 12px;
}
.ttd-avatar {
  width: 48px; height: 48px; border-radius: 50%; flex: none;
  display: grid; place-items: center; font-size: 24px;
  background: #172744; border: 2px solid var(--brass);
}
.ttd-bubble {
  flex: 1; padding: 10px 14px; border-radius: 12px;
  background: var(--paper); color: var(--ink); font-size: 14.5px;
  box-shadow: 0 4px 0 rgba(0,0,0,0.3);
}
.ttd-bubble p { margin: 0; }
.ttd-bubble a { color: #164e87; font-weight: 700; }

/* Menu */
.ttd-menu { position: relative; z-index: 2; display: flex; flex-direction: column; gap: 16px; padding: 8px 4px; }
.ttd-hero h1 { margin: 0 0 6px; font: 800 clamp(22px, 3vw, 30px)/1.15 var(--tt-display), sans-serif; color: var(--brass-l); }
.ttd-hero p { margin: 0; color: #cbd5e1; max-width: 65ch; }
.ttd-filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
.ttd-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.ttd-pill {
  padding: 6px 12px; border-radius: 99px; border: 1px solid rgba(255,255,255,0.2);
  background: rgba(15, 23, 42, 0.7); color: #e2e8f0; cursor: pointer; font-size: 13px; font-weight: 700;
}
.ttd-pill.is-active { background: var(--brass); color: var(--ink); border-color: var(--brass-l); }
.ttd-toggle { display: flex; align-items: center; gap: 8px; font-size: 14px; cursor: pointer; }
.ttd-modes { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 14px; }
.ttd-mode-card {
  display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 14px;
  background: rgba(15, 23, 42, 0.8); border: 1px solid rgba(255,255,255,0.12);
}
.ttd-mode-card.is-featured { border-color: var(--brass); box-shadow: 0 0 25px rgba(217, 164, 65, 0.15); }
.ttd-mode-card h2 { margin: 0; font: 800 20px/1.2 var(--tt-display), sans-serif; color: var(--brass-l); }
.ttd-mode-card p { margin: 0; font-size: 14.5px; color: #cbd5e1; flex: 1; }
.ttd-tag { align-self: flex-start; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--teal); }
.ttd-mode-footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; }
.ttd-record { font-size: 13px; font-weight: 700; color: var(--brass-l); }
.ttd-muted { font-size: 12.5px; color: #94a3b8; }

/* Buttons */
.ttd-btn {
  padding: 10px 16px; border-radius: 10px; border: 0; cursor: pointer;
  font: 700 14.5px/1 var(--tt-display), sans-serif; color: var(--ink);
  background: linear-gradient(#ffe7ad, #d9a441); box-shadow: 0 3px 0 #7a5212;
}
.ttd-btn:hover:not(:disabled) { filter: brightness(1.06); }
.ttd-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.ttd-btn-ghost { background: rgba(30, 41, 59, 0.85); color: #f8fafc; box-shadow: inset 0 0 0 1px rgba(255,255,255,0.2); }
.ttd-btn-dive { width: 100%; padding: 14px; font-size: 16px; background: linear-gradient(#8ef0e2, #45b3a4); box-shadow: 0 4px 0 #1f635a; }

/* Play layout */
.ttd-play {
  position: relative; z-index: 2;
  display: grid; grid-template-columns: 300px 1fr; gap: 14px; flex: 1; min-height: 0;
}
@media (max-width: 760px) { .ttd-play { grid-template-columns: 1fr; } }

.ttd-cockpit { display: flex; flex-direction: column; gap: 12px; }
.ttd-target-card {
  padding: 12px; border-radius: 14px; background: var(--paper); color: var(--ink);
  box-shadow: 0 0 0 2px var(--brass), 0 10px 24px rgba(0,0,0,0.45);
  display: flex; flex-direction: column; gap: 8px;
}
.ttd-kind-badge {
  align-self: flex-start; padding: 2px 8px; border-radius: 4px;
  font-size: 11px; font-weight: 800; text-transform: uppercase; background: #1e293b; color: #fff;
}
.ttd-target-art { border-radius: 8px; overflow: hidden; border: 2px solid #7a5212; }
.ttd-target-art svg { display: block; width: 100%; height: auto; image-rendering: pixelated; }
.ttd-target-title { margin: 0; font: 800 18px/1.2 var(--tt-display), sans-serif; }
.ttd-target-author { margin: 0; font-size: 13.5px; color: #574836; }

.ttd-wager-box {
  padding: 12px; border-radius: 14px; background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(94, 196, 182, 0.4); display: flex; flex-direction: column; gap: 10px;
}
.ttd-wager-header { display: flex; justify-content: space-between; align-items: baseline; font-size: 13.5px; }
.ttd-wager-header strong { font: 800 17px var(--tt-display), sans-serif; color: var(--brass-l); }
.ttd-wager-reward { margin: 0; font-size: 14px; }
.ttd-wager-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }

/* Vertikálna šachta */
.ttd-shaft {
  border-radius: 14px; background: rgba(6, 11, 24, 0.65);
  border: 1px solid rgba(255,255,255,0.12);
  overflow-y: auto; max-height: 540px; padding: 12px;
  display: flex; flex-direction: column; gap: 10px;
}
.ttd-zone-banner {
  display: flex; justify-content: space-between; font-size: 12px; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8;
  padding-bottom: 6px; border-bottom: 1px dashed rgba(255,255,255,0.15);
}
.ttd-line { position: relative; display: flex; flex-direction: column; padding-left: 18px; }
.ttd-line::before {
  content: ""; position: absolute; left: 6px; top: 0; bottom: 0; width: 3px;
  background: linear-gradient(180deg, var(--teal), var(--brass), #7a5212);
}
.ttd-segment { display: flex; flex-direction: column; }

.ttd-zone-slot {
  margin: 4px 0; padding: 8px 12px; border-radius: 8px; text-align: left; cursor: pointer;
  border: 1px dashed rgba(255,255,255,0.2); background: rgba(255,255,255,0.03);
  color: #94a3b8; font-size: 13px; transition: all 0.15s ease;
}
.ttd-zone-slot:hover { border-color: var(--teal); color: #fff; background: rgba(94, 196, 182, 0.12); }
.ttd-zone-slot.is-selected {
  border: 2px solid var(--teal); background: rgba(94, 196, 182, 0.22);
  color: #fff; font-weight: 700;
}

.ttd-anchor {
  display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px;
  background: rgba(246, 234, 208, 0.95); color: var(--ink);
  box-shadow: 0 3px 0 #5a3c0d;
}
.ttd-anchor.is-just-placed { box-shadow: 0 0 0 3px var(--teal), 0 6px 16px rgba(94,196,182,0.5); }
.ttd-anchor-year {
  font: 800 15px/1 var(--tt-display), sans-serif; padding: 5px 8px; border-radius: 6px;
  background: #e3c47a; color: #3b2404; flex: none;
}
.ttd-anchor-thumb { width: 54px; border-radius: 4px; overflow: hidden; flex: none; border: 1px solid #7a5212; }
.ttd-anchor-thumb svg { display: block; width: 100%; height: auto; image-rendering: pixelated; }
.ttd-anchor-info { display: flex; flex-direction: column; min-width: 0; }
.ttd-anchor-info strong { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ttd-anchor-info span { font-size: 12px; color: #574836; }
.ttd-bedrock { margin-top: 8px; font-size: 12px; color: #94a3b8; font-style: italic; }

/* Over */
.ttd-over { position: relative; z-index: 2; padding: 24px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 16px; }
.ttd-over h2 { margin: 0; font: 800 28px var(--tt-display), sans-serif; color: var(--brass-l); }
.ttd-over-stats { display: flex; gap: 16px; flex-wrap: wrap; justify-content: center; }
.ttd-over-stats div { padding: 14px 22px; border-radius: 12px; background: rgba(15,23,42,0.85); border: 1px solid var(--brass); display: flex; flex-direction: column; }
.ttd-over-stats span { font-size: 12px; color: #94a3b8; text-transform: uppercase; }
.ttd-over-stats strong { font: 800 26px var(--tt-display), sans-serif; color: var(--teal); }
.ttd-actions { display: flex; gap: 12px; }
`;