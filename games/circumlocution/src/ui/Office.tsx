"use client";

/**
 * The Circumlocution Office: the shell and every room.
 * Laid out like Miss Wren's Home: a fixed 1440 x 900 stage scaled to the window, seen from
 * above the desk; below 760 px wide the same pieces stack into a column for phones.
 *
 *   left    the counter window: whoever is at the desk, and what they say
 *   middle  the green blotter: their papers, and whatever you dig up
 *   right   the rack: the Records, the lens, Mr Pancks, and the rubber stamps
 *   bottom  the bench: who is still waiting
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DISMISS_AT, HOUSE, PANCKS_DAYS } from "../content/days";
import type { Case, Choice, Doc, DocLine, Sig } from "../content/types";
import "../styles/circumlocution.css";
import { Corkboard } from "./Board";
import { Cameo, Figure, type Mood } from "./Figure";
import { ClockFace, Counter, HomeScene, Icon, OfficeScene, StampHandle } from "./scenes";
import { Sheet } from "./Sheet";
import { setSound, sfx } from "./sound";
import {
  LAST_DAY,
  allMet,
  auditMoves,
  auditor,
  backToDesk,
  billsFor,
  board,
  byId,
  canPancks,
  choiceViews,
  clearGame,
  clock,
  closeDay,
  dayInfo,
  decide,
  ending,
  ellenTalk,
  epilogue,
  homeMorning,
  extrasFor,
  goTo,
  goToBed,
  homeLine,
  loadGame,
  loadSound,
  lookAtBoard,
  moodOf,
  newGame,
  nextDay,
  noteSignatures,
  openCase,
  openCost,
  resolveAudit,
  retryDay,
  saveGame,
  saveSound,
  searchRecords,
  toggleMark,
  MARKS,
  sendToPancks,
  wage,
  type Bills,
  type ChoiceView,
  type Game,
  type Judge,
} from "../engine/state";

/* ------------------------------------------------------------------ */
/* stage                                                               */
/* ------------------------------------------------------------------ */

const STAGE_W = 1440;
const STAGE_H = 900;
const COMPACT_BELOW = 760;

/** Scales the fixed stage into its box, or switches to the narrow layout (as in Miss Wren's Home). */
function useFit(full: boolean) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [fit, setFit] = useState({ scale: 1, x: 0, y: 0, compact: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const compact = w < COMPACT_BELOW;
      const h = compact ? 0 : full ? el.clientHeight || window.innerHeight : Math.min(window.innerHeight, w * (STAGE_H / STAGE_W));
      const scale = Math.min(w / STAGE_W, (h || 1) / STAGE_H);
      setFit({ scale, x: (w - STAGE_W * scale) / 2, y: full && !compact ? Math.max(0, (h - STAGE_H * scale) / 2) : 0, compact });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [full]);
  return { ref, fit };
}

/* ------------------------------------------------------------------ */
/* Barnacle Junior's tips: said once, when they're needed               */
/* ------------------------------------------------------------------ */

const TIPS_KEY = "circumlocution-tips";
type TipId = "bench" | "case" | "blank" | "stamped" | "evening";
const TIPS: Record<TipId, string> = {
  bench: "Pick someone off the bench below. Calling them in takes an hour, and we close at five. Whatever's left at five just… stays on the bench. Lovely.",
  case: "Read their papers first, you know. Click a line to circle what looks wrong; you only get two pencil marks a case. The Records are downstairs, an hour to search. Mr Pancks checks one case a day for a shilling and brings it back tomorrow. He snorts. Don't mind him.",
  blank: "A blank stamp? That's a decision you haven't the grounds for yet. Find them and it inks itself. Or don't. Nobody will know.",
  stamped: "Oh, and your wages depend on how my father feels about you. Six shillings when he's pleased, less when he isn't. Ten black marks, roughly, and you're out. Nobody counts.",
  evening: "Everyone you meet goes up on the Board, with string. Help one, and see who else it pulls. It's up there, by the menu.",
};
function loadTips(): TipId[] {
  try {
    return JSON.parse(localStorage.getItem(TIPS_KEY) ?? "[]") as TipId[];
  } catch {
    return [];
  }
}
function saveTips(t: TipId[]) {
  try {
    localStorage.setItem(TIPS_KEY, JSON.stringify(t));
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/* small pieces                                                        */
/* ------------------------------------------------------------------ */

const RED = ["REFUSED", "NO FORM", "REPORTED", "CLOSED", "LEFT IN THE PILE", "DISMISSED"];
const GREY = ["REFERRED", "FILED", "PENDING", "MISFILED", "DIVIDED", "PASSED ON", "FORWARDED"];
const toneOf = (s: string): "red" | "grey" | "blue" => (RED.includes(s) ? "red" : GREY.includes(s) ? "grey" : "blue");
const stampWord = (s: string) => (s === "—" ? "OFF THE BOOKS" : s);

function Stamp({ word, big = false }: { word: string; big?: boolean }) {
  return <span className={`co-stamp is-${toneOf(word)}${big ? " is-big" : ""}`}>{stampWord(word)}</span>;
}

function Signature({ sig, signer, big = false }: { sig: Sig; signer?: string; big?: boolean }) {
  return (
    <span className={`co-sig-wrap${big ? " is-big" : ""}`}>
      <span className={`co-sig${sig.flourish ? " has-flourish" : ""}`} style={{ transform: `skewX(${-sig.slant}deg)` }} aria-label={`Signed: ${sig.text}`}>
        {sig.text}
      </span>
      {signer && <span className="co-signer">{signer}</span>}
    </span>
  );
}

type Marking = { circled: Set<string>; left: number; onMark: (docId: string, line: number) => void };

function Line({ l, mark }: { l: DocLine; mark?: { on: boolean; click: () => void } }) {
  const props = mark
    ? {
        role: "button" as const,
        tabIndex: 0,
        "aria-pressed": mark.on,
        onClick: mark.click,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") (e.preventDefault(), mark.click());
        },
      }
    : {};
  const cls = mark ? ` is-pencil${mark.on ? " is-circled" : ""}` : "";
  if (typeof l === "string")
    return (
      <p className={`co-doc-p${cls}`} {...props}>
        {l}
      </p>
    );
  return (
    <div className={`co-field${cls}`} {...props}>
      <dt>{l[0]}</dt>
      <dd>{l[1]}</dd>
    </div>
  );
}

function Paper({ doc, stamp, tilt = 0, fresh = false, marking }: { doc: Doc; stamp?: string; tilt?: number; fresh?: boolean; marking?: Marking }) {
  const rows = doc.lines.map((l, i) => ({ l, i }));
  const fields = rows.filter((r) => typeof r.l !== "string");
  const notes = rows.filter((r) => typeof r.l === "string");
  const mk = (i: number) => {
    if (!marking) return undefined;
    const key = `${doc.id}:${i}`;
    const on = marking.circled.has(key);
    return { on, click: () => marking.onMark(doc.id, i) };
  };
  return (
    <article className={`co-doc is-${doc.kind}${fresh ? " is-fresh" : ""}`} style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>
      <header>
        <h4 className="co-doc-title">{doc.title}</h4>
        {doc.ref && <p className="co-doc-ref">{doc.ref}</p>}
      </header>
      {fields.length > 0 && (
        <dl className="co-fields">
          {fields.map((r) => (
            <Line key={r.i} l={r.l} mark={mk(r.i)} />
          ))}
        </dl>
      )}
      {notes.map((r) => (
        <Line key={`n${r.i}`} l={r.l} mark={mk(r.i)} />
      ))}
      {doc.sig && <Signature sig={doc.sig} signer={doc.signer} />}
      {stamp && (
        <span className="co-doc-stamp" aria-label={`Stamped ${stampWord(stamp)}`}>
          <Stamp word={stamp} big />
        </span>
      )}
    </article>
  );
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

function Chips({ g }: { g: Game }) {
  const c = clock(g);
  return (
    <ul className="co-chips" aria-label="Your standing">
      <li className="co-chip is-clock">
        <ClockFace left={c.left} total={c.total} />
        <span>
          <b>{c.label}</b>
          <small>{c.left === 0 ? "CLOSING TIME" : `${c.left} ${c.left === 1 ? "HOUR" : "HOURS"} LEFT`}</small>
        </span>
      </li>
      <li className={`co-chip${g.meters.favour <= DISMISS_AT + 4 ? " is-danger" : ""}`} title="How the Barnacles upstairs feel about you. At −10 you are dismissed.">
        <Icon name="favour" />
        <span>
          <b>{signed(g.meters.favour)}</b>
          <small>FAVOUR</small>
        </span>
      </li>
      <li className="co-chip" title="Good done for the people who came to your desk">
        <Icon name="good" />
        <span>
          <b>{signed(g.meters.good)}</b>
          <small>GOOD</small>
        </span>
      </li>
      <li className="co-chip" title="What is left in the Relief Fund. It doesn't refill.">
        <Icon name="fund" />
        <span>
          <b>{g.meters.money}s</b>
          <small>FUND</small>
        </span>
      </li>
      <li className="co-chip" title="Your own purse, in shillings">
        <Icon name="purse" />
        <span>
          <b>{g.purse}s</b>
          <small>PURSE</small>
        </span>
      </li>
    </ul>
  );
}

function Plate({ kicker, title = "The Circumlocution Office" }: { kicker: string; title?: string }) {
  return (
    <div className="co-plate">
      <div className="co-kicker">{kicker}</div>
      <div className="co-plate-title">{title}</div>
    </div>
  );
}

/** Barnacle Junior leans over with a word of advice */
function Tip({ text, onDone }: { text: string; onDone: () => void }) {
  return (
    <div className="co-tip" role="status">
      <Cameo id="junior" size={44} mood="pleased" />
      <div>
        <p className="co-speech-who">Barnacle Junior, leaning over</p>
        <p>{text}</p>
        <button type="button" className="co-btn-ghost is-small" onClick={onDone}>
          Right you are
        </button>
      </div>
    </div>
  );
}

/** a speech slip under the counter window */
function Speech({ who, face, mood = "cool", children }: { who: string; face?: string; mood?: Mood; children: React.ReactNode }) {
  return (
    <div className="co-speech">
      {face && <Cameo id={face} size={40} mood={mood} />}
      <div>
        <p className="co-speech-who">{who}</p>
        <div className="co-speech-text">{children}</div>
      </div>
    </div>
  );
}

function EffectChips({ e, purse }: { e: { favour?: number; good?: number; money?: number }; purse?: number }) {
  const bits: { k: string; t: string; up: boolean }[] = [];
  if (e.favour) bits.push({ k: "f", t: `Favour ${signed(e.favour)}`, up: e.favour > 0 });
  if (e.good) bits.push({ k: "g", t: `Good ${signed(e.good)}`, up: e.good > 0 });
  if (e.money) bits.push({ k: "m", t: `Fund ${e.money > 0 ? "+" : "−"}${Math.abs(e.money)}s`, up: e.money > 0 });
  if (purse) bits.push({ k: "p", t: `Purse ${purse > 0 ? "+" : "−"}${Math.abs(purse)}s`, up: purse > 0 });
  if (!bits.length) return <p className="co-effects is-none">Nothing changes. Upstairs, nobody notices.</p>;
  return (
    <p className="co-effects">
      {bits.map((b, i) => (
        <span key={b.k} className={b.up ? "is-up" : "is-down"} style={{ animationDelay: `${i * 0.12}s` }}>
          {b.t}
        </span>
      ))}
    </p>
  );
}

/** what a stamp visibly costs: money, your purse, and whether it's irregular */
function Costs({ ch }: { ch: Choice }) {
  const bits: string[] = [];
  if (ch.effect.money) bits.push(ch.effect.money < 0 ? `−${-ch.effect.money}s from the Fund` : `+${ch.effect.money}s to the Fund`);
  if (ch.purse) bits.push(ch.purse < 0 ? `−${-ch.purse}s from your purse` : `+${ch.purse}s to your purse`);
  if (ch.cost) bits.push(`${ch.cost} more ${ch.cost === 1 ? "hour" : "hours"}`);
  return (
    <>
      {bits.length > 0 && <span className="co-costs">{bits.join(" · ")}</span>}
      {ch.risky && <span className="co-irregular">Irregular: Mr Rugg the auditor may ask to see your grounds.</span>}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* the game                                                             */
/* ------------------------------------------------------------------ */

type SheetName = null | "help" | "compare" | "close" | "menu" | "restart" | "board";

export type OfficeProps = {
  /** where "Leave the Office" goes (the host site) */
  exitHref?: string;
  exitLabel?: string;
};

export function Office({ exitHref = "/", exitLabel = "Back to the site" }: OfficeProps) {
  const [g, setG] = useState<Game | null>(null);
  const [saved, setSaved] = useState<Game | null>(null);
  const [sound, setSoundState] = useState(true);
  const [sheet, setSheet] = useState<SheetName>(null);
  const [announce, setAnnounce] = useState("");
  const [tipsSeen, setTipsSeen] = useState<TipId[]>(["bench", "case", "blank", "stamped", "evening"]);
  const [full, setFull] = useState(false);
  const nativeFull = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { ref: fitRef, fit } = useFit(full);
  const compact = fit.compact;

  // read the save after mount only (no hydration mismatch)
  useEffect(() => {
    setSaved(loadGame());
    const s = loadSound();
    setSoundState(s);
    setSound(s);
    setTipsSeen(loadTips());
  }, []);

  useEffect(() => {
    if (g && g.screen !== "menu") saveGame(g);
  }, [g]);

  // move focus to the new screen's heading
  const screenKey = g ? `${g.screen}-${g.day}-${g.current ?? ""}-${g.result ? 1 : 0}` : "menu";
  useEffect(() => {
    requestAnimationFrame(() => {
      const root = rootRef.current;
      root?.querySelector<HTMLElement>("[data-focus]")?.focus({ preventScroll: true });
      // on a phone, bring the top of the new screen (the person at the counter) into view
      if (compact) (root?.querySelector<HTMLElement>(".co-left, .co-title, .co-gazette, .co-home, .co-file") ?? root)?.scrollIntoView({ block: "start" });
    });
  }, [screenKey, compact]);

  const act = useCallback((next: Game) => setG(next), []);
  const seeTip = (t: TipId) => {
    const next = [...tipsSeen, t];
    setTipsSeen(next);
    saveTips(next);
  };

  const toggleSound = () => {
    const v = !sound;
    setSoundState(v);
    setSound(v);
    saveSound(v);
    if (v) sfx("bell");
  };

  /* full screen: the browser's own where it exists, otherwise the game simply covers the window */
  const toggleFull = async () => {
    const next = !full;
    setFull(next);
    try {
      const root = rootRef.current;
      if (next && root?.requestFullscreen && !document.fullscreenElement) {
        await root.requestFullscreen({ navigationUI: "hide" });
        nativeFull.current = true;
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      nativeFull.current = false;
    }
  };
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement && nativeFull.current) {
        nativeFull.current = false;
        setFull(false);
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const startWeek = () => {
    clearGame();
    sfx("bell");
    setG(newGame());
  };

  /* --------------------------- the rooms --------------------------- */
  let room: React.ReactNode;
  let scene: React.ReactNode = <OfficeScene />;

  if (!g || g.screen === "menu") {
    scene = <OfficeScene desk={false} />;
    room = (
      <TitleRoom
        saved={saved}
        exitHref={exitHref}
        exitLabel={exitLabel}
        onContinue={() => saved && setG(saved)}
        onStart={() => (saved && saved.screen !== "file" ? setSheet("restart") : startWeek())}
        onHelp={() => setSheet("help")}
      />
    );
  } else if (g.screen === "gazette") {
    scene = <OfficeScene desk={false} />;
    room = <GazetteRoom g={g} onGo={() => (sfx("paper"), act(goTo(g, "morning")))} />;
  } else if (g.screen === "morning") {
    room = <MorningRoom g={g} act={act} />;
  } else if (g.screen === "desk" || g.screen === "case") {
    room = (
      <DeskRoom
        g={g}
        act={act}
        compact={compact}
        tipsSeen={tipsSeen}
        onTip={seeTip}
        onCompare={() => setSheet("compare")}
        onClose={() => (g.pile.length ? setSheet("close") : (sfx("chime"), act(closeDay(g))))}
        announce={setAnnounce}
      />
    );
  } else if (g.screen === "evening") {
    room = <EveningRoom g={g} act={act} tipsSeen={tipsSeen} onTip={seeTip} onBoard={() => setSheet("board")} />;
    scene = null; // the evening room paints its own scenes
  } else if (g.screen === "night" && g.night) {
    scene = <HomeScene fire={g.home.cold ? 0.08 : 1} />;
    room = <NightRoom g={g} onMorning={() => (sfx("bell"), act(nextDay(g)))} />;
  } else if (g.screen === "over" && g.over) {
    scene = <OfficeScene desk={false} />;
    room = (
      <OverRoom
        g={g}
        onRetry={() => {
          const r = retryDay(g);
          if (r) {
            sfx("bell");
            setG(r);
          }
        }}
        onNew={startWeek}
      />
    );
  } else {
    scene = <OfficeScene desk={false} />;
    room = <FileRoom g={g} exitHref={exitHref} exitLabel={exitLabel} onNew={startWeek} />;
  }

  const inGame = !!g && g.screen !== "menu";
  const freshCount = g ? board(g).fresh : 0;
  const info = g ? dayInfo(g.day) : null;
  const current = g?.current ? byId[g.current] : null;

  const header = inGame && g && info && (
    <header className="co-head">
      <Plate kicker={`${info.name} · day ${g.day} of ${LAST_DAY} · wage ${wage(g)}s`} />
      <Chips g={g} />
    </header>
  );

  const nav = (
    <nav className="co-nav" aria-label="Game menu">
      {inGame && (
        <button type="button" className="co-nav-btn" onClick={() => setSheet("board")}>
          <Icon name="board" />
          BOARD
          {freshCount > 0 && (
            <span className="co-badge">
              {freshCount}
              <span className="co-sr"> new</span>
            </span>
          )}
        </button>
      )}
      <button type="button" className="co-nav-btn" onClick={() => setSheet("help")}>
        <Icon name="guide" />
        GUIDE
      </button>
      {inGame && (
        <button type="button" className="co-nav-btn" onClick={() => setSheet("menu")}>
          <Icon name="menu" />
          MENU
        </button>
      )}
      <span className="co-nav-sep" />
      {!compact && (
        <button type="button" className="co-icon-btn" aria-label={full ? "Leave full screen" : "Full screen"} aria-pressed={full} onClick={() => void toggleFull()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            {full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
          </svg>
        </button>
      )}
      <button type="button" className="co-icon-btn" aria-label={sound ? "Turn sound off" : "Turn sound on"} aria-pressed={sound} onClick={toggleSound}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" fillOpacity=".15" />
          {sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" />}
        </svg>
      </button>
    </nav>
  );

  const closeBoard = () => {
    setSheet(null);
    if (g) act(lookAtBoard(g));
  };

  const sheets = (
    <>
      <HelpSheet open={sheet === "help"} onClose={() => setSheet(null)} />
      <Sheet open={sheet === "restart"} onClose={() => setSheet(null)} labelledBy="co-restart-h">
        <h2 id="co-restart-h" className="co-h2">Start again from Monday?</h2>
        <p>Your saved week will be thrown away.</p>
        <div className="co-row">
          <button
            type="button"
            className="co-btn"
            data-autofocus
            onClick={() => {
              setSheet(null);
              startWeek();
            }}
          >
            Yes, a new week
          </button>
          <button type="button" className="co-btn-ghost" onClick={() => setSheet(null)}>
            Keep my week
          </button>
        </div>
      </Sheet>
      {g && (
        <>
          <Sheet open={sheet === "board"} onClose={closeBoard} labelledBy="co-board-h" wide>
            <h2 id="co-board-h" className="co-h2">The Board</h2>
            <p className="co-muted">Everyone you&apos;ve met, and the strings between them. Pick a card to follow its strings.</p>
            <Corkboard g={g} />
            <div className="co-row">
              <button type="button" className="co-btn" data-autofocus onClick={closeBoard}>
                Back to the desk
              </button>
            </div>
          </Sheet>
          <Sheet open={sheet === "menu"} onClose={() => setSheet(null)} labelledBy="co-menu-h">
            <h2 id="co-menu-h" className="co-h2">Menu</h2>
            <p>Your week is saved after every stamp.</p>
            <div className="co-row">
              <button type="button" className="co-btn" data-autofocus onClick={() => setSheet(null)}>
                Back to the desk
              </button>
              <button
                type="button"
                className="co-btn-ghost"
                onClick={() => {
                  setSheet(null);
                  setSaved(g);
                  setG(null);
                }}
              >
                Title screen
              </button>
              <a className="co-btn-ghost" href={exitHref}>
                Leave the Office
              </a>
            </div>
          </Sheet>
          <Sheet open={sheet === "close"} onClose={() => setSheet(null)} labelledBy="co-close-h">
            <h2 id="co-close-h" className="co-h2">Close for the day?</h2>
            <p>
              {g.pile.length} {g.pile.length === 1 ? "person is" : "people are"} still on the bench. Whatever is left at five o&apos;clock stays in the pile, and
              they go home without an answer.
            </p>
            <div className="co-row">
              <button
                type="button"
                className="co-btn"
                data-autofocus
                onClick={() => {
                  setSheet(null);
                  sfx("chime");
                  act(closeDay(g));
                }}
              >
                Close the doors
              </button>
              <button type="button" className="co-btn-ghost" onClick={() => setSheet(null)}>
                Keep working
              </button>
            </div>
          </Sheet>
          {current && (
            <CompareSheet
              open={sheet === "compare"}
              onClose={() => setSheet(null)}
              g={g}
              c={current}
              onJudge={(j) => {
                sfx("paper");
                act(noteSignatures(g, j));
                setAnnounce(j === "match" ? "Noted: the hands match." : "Noted: the hands differ.");
              }}
            />
          )}
        </>
      )}
    </>
  );

  const content = (
    <>
      {scene}
      {header}
      {room}
      {nav}
      <p className="co-sr" aria-live="polite">
        {announce}
      </p>
    </>
  );

  return (
    <div ref={rootRef} className={`co-root${compact ? " co-compact" : ""}${full ? " is-full" : ""}`}>
      <div className="co-fit" ref={fitRef} style={compact || full ? undefined : { height: STAGE_H * fit.scale }}>
        {compact ? (
          <div className="co-c">{content}</div>
        ) : (
          <div className="co-stage" style={{ transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})` }}>
            {content}
          </div>
        )}
      </div>
      {sheets}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* title                                                                */
/* ------------------------------------------------------------------ */

const QUEUE = ["flite", "micawber", "jo", "heep", "scrooge", "flora", "bumble"];

function TitleRoom({
  saved,
  exitHref,
  exitLabel,
  onContinue,
  onStart,
  onHelp,
}: {
  saved: Game | null;
  exitHref: string;
  exitLabel: string;
  onContinue: () => void;
  onStart: () => void;
  onHelp: () => void;
}) {
  const canContinue = !!saved && saved.screen !== "file";
  return (
    <section className="co-title" aria-labelledby="co-title-h">
      <div className="co-plaque">
        <div className="co-kicker">A desk game after Charles Dickens</div>
        <h1 id="co-title-h" tabIndex={-1} data-focus>
          The Circumlocution Office
        </h1>
        <div>Five days at the desk of How Not To Do It</div>
      </div>
      <div className="co-queue" aria-hidden="true">
        {QUEUE.map((id, i) => (
          <span key={id} className="co-queue-fig" style={{ animationDelay: `${i * 0.6}s` }}>
            <Figure id={id} />
          </span>
        ))}
        <span className="co-queue-ledge" />
      </div>
      <div className="co-intro">
        <p>
          London, November 1855. You are a clerk at the Circumlocution Office, whose motto is <i>How Not To Do It</i>. At home, Ellen, Polly and little Tom
          live on your wage, and the wage is exactly the rent, the bread and the coal. At the office, Dickens&apos;s people bring their papers to your desk,
          and your stamp decides who gets the little that is in the Relief Fund. There is not enough for everyone, and every shilling you give away is one
          fewer on the supper table.
        </p>
        <p>Read the papers. Circle what does not add up. Stamp. Go home and see what it cost.</p>
        <p className="co-muted">About 15 minutes. You can lose. Saved after every stamp; no timers, the clock only moves when you act.</p>
      </div>
      <div className="co-dock">
        {canContinue && (
          <button type="button" className="co-dock-card" onClick={onContinue}>
            <Icon name="clock" size={30} />
            <span>
              <b>Continue</b>
              <i>{dayInfo(saved!.day).name}, where you left it</i>
            </span>
          </button>
        )}
        <button type="button" className="co-dock-card" onClick={onStart}>
          <Icon name="bench" size={30} />
          <span>
            <b>{canContinue ? "A new week" : "Start the week"}</b>
            <i>Monday morning, nine o&apos;clock</i>
          </span>
        </button>
        <button type="button" className="co-dock-card" onClick={onHelp}>
          <Icon name="guide" size={30} />
          <span>
            <b>How to play</b>
            <i>The rules of the Office</i>
          </span>
        </button>
        <a className="co-dock-card" href={exitHref}>
          <Icon name="home" size={30} />
          <span>
            <b>Leave</b>
            <i>{exitLabel}</i>
          </span>
        </a>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* the morning paper                                                    */
/* ------------------------------------------------------------------ */

/** small print for the bottom of a thin paper */
const ADS: [string, string][] = [
  ["Wanted", "A junior clerk who does not ask questions. Apply in person at the Circumlocution Office. Then apply again."],
  ["Merdle's Bank", "As safe as the Bank of England, and a great deal more fashionable."],
  ["Lost, in Chancery Lane", "A lawsuit, answering to the name of Jarndyce. Of no value to anyone but the lawyers."],
  ["Turveydrop's Academy", "Deportment taught, Newman Street. Elbows in, gentlemen. Ladies, the same."],
  ["Doyce and Clennam", "Engineers, Bleeding Heart Yard. Patent pending. Pending. Pending."],
  ["Sleary's Horse-Riding", "Now at Coketown. People must be amused."],
];

function GazetteRoom({ g, onGo }: { g: Game; onGo: () => void }) {
  const info = dayInfo(g.day);
  const room = g.gazette.length <= 3 ? 6 : 3;
  const ads = [...ADS.slice((g.day * 2) % ADS.length), ...ADS].slice(0, room);
  return (
    <>
      <section className="co-gazette" aria-labelledby="co-gz-h">
        <p className="co-gz-mast">The Gazette</p>
        <p className="co-gz-date">
          London · {info.name} morning, November 1855 · Price one penny
        </p>
        <h2 id="co-gz-h" className="co-gz-h" tabIndex={-1} data-focus>
          {g.gazette[0] ?? "A quiet day in the capital."}
        </h2>
        <ul className="co-gz-list">
          {g.gazette.slice(1).map((h) => (
            <li key={h} className={h.startsWith("Our Man at Whitehall") ? "is-column" : ""}>
              {h}
            </li>
          ))}
          {g.gazette.length <= 1 && <li>Nothing else of note. The Circumlocution Office reports that nothing has been done, as usual.</li>}
        </ul>
        {ads.length > 0 && (
          <ul className="co-gz-ads" aria-label="Advertisements">
            {ads.map(([head, body]) => (
              <li key={head}>
                <b>{head}</b>
                {body}
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="co-action">
        <p className="co-hint">Everything you stamped yesterday is in here somehow.</p>
        <button type="button" className="co-btn is-big" onClick={onGo}>
          Go in to the Office
        </button>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* morning at the Office                                                */
/* ------------------------------------------------------------------ */

function MorningRoom({ g, act }: { g: Game; act: (g: Game) => void }) {
  const info = dayInfo(g.day);
  const homeNews = homeMorning(g);
  const rugg = !!g.audit;
  return (
    <>
      <section className="co-left" aria-label="At the counter">
        <div className="co-counter">
          <Counter who={rugg && g.audit?.pending ? auditor.face : "junior"} mood={rugg && g.audit && !g.audit.ok ? "cool" : "pleased"} label={rugg && g.audit?.pending ? auditor.name : "Barnacle Junior"} />
        </div>
        <Speech who="Barnacle Junior" face="junior" mood="pleased">
          {info.morning.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </Speech>
      </section>

      <section className="co-blotter" aria-labelledby="co-morning-h">
        <h2 id="co-morning-h" className="co-blotter-h" tabIndex={-1} data-focus>
          {info.name} morning
        </h2>
        <div className="co-papers">
          {g.audit && (
            <article className={`co-doc is-audit${g.audit.ok ? "" : " is-bad"}`} style={{ "--tilt": "-0.6deg" } as React.CSSProperties}>
              <header>
                <h4 className="co-doc-title">Report of the Auditor</h4>
                <p className="co-doc-ref">{auditor.name}</p>
              </header>
              <p className="co-doc-p">{g.audit.text}</p>
              {g.audit.pending && (
                <div className="co-audit">
                  <p className="co-doc-label">What do you say to him?</p>
                  {auditMoves(g).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className="co-choice"
                      disabled={!m.enabled}
                      onClick={() => (sfx(m.id === "accept" ? "stamp" : "paper"), act(resolveAudit(g, m.id)))}
                    >
                      <b>{m.label}</b>
                      <span>{m.detail}</span>
                    </button>
                  ))}
                </div>
              )}
            </article>
          )}
          {g.arrived.length > 0 && (
            <article className="co-doc is-pancks" style={{ "--tilt": "0.8deg" } as React.CSSProperties}>
              <p className="co-doc-p">
                Back. Snort. Reports on your desk: {g.arrived.map((id) => byId[id].who).join(", ")}. Look at them before anything else.
              </p>
              <p className="co-hand-sig">Pancks</p>
            </article>
          )}
          {info.memo && <Paper doc={info.memo} tilt={-1} />}
          {homeNews.length > 0 && (
            <article className="co-doc is-note" style={{ "--tilt": "1.2deg" } as React.CSSProperties}>
              <p className="co-kicker">From home</p>
              {homeNews.map((t) => (
                <p key={t} className="co-doc-p">
                  {t}
                </p>
              ))}
            </article>
          )}
          {!g.audit && !g.arrived.length && !info.memo && !homeNews.length && <p className="co-blotter-empty">Nothing on the desk yet. The bench is filling up.</p>}
        </div>
      </section>

      <section className="co-rack" aria-label="The day">
        <div className="co-rack-card">
          <p className="co-kicker">Today</p>
          <p className="co-rack-big">{info.name}</p>
          <ul className="co-facts">
            <li>
              <b>{clock(g).total}</b> hours, nine till five
            </li>
            <li>
              <b>{g.pile.length}</b> {g.pile.length === 1 ? "person" : "people"} on the bench
            </li>
            <li>{PANCKS_DAYS.includes(g.day) ? "Mr Pancks is free to check one case" : "Mr Pancks is away"}</li>
            {info.audit && <li>Mr Rugg the auditor is in the building</li>}
          </ul>
        </div>
        <button type="button" className="co-btn is-big" disabled={!!g.audit?.pending} onClick={() => (sfx("bell"), act(goTo(g, "desk")))}>
          {g.audit?.pending ? "Answer Mr Rugg first" : "Open the doors"}
        </button>
      </section>

      <Bench g={g} preview />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* the desk                                                             */
/* ------------------------------------------------------------------ */

function DeskRoom({
  g,
  act,
  compact,
  tipsSeen,
  onTip,
  onCompare,
  onClose,
  announce,
}: {
  g: Game;
  act: (g: Game) => void;
  compact: boolean;
  tipsSeen: TipId[];
  onTip: (t: TipId) => void;
  onCompare: () => void;
  onClose: () => void;
  announce: (s: string) => void;
}) {
  const c = g.current ? byId[g.current] : null;
  const res = c && g.result?.caseId === c.id ? c.choices.find((x) => x.id === g.result!.choiceId) : undefined;
  const w = (c && g.work[c.id]) ?? {};
  const [picked, setPicked] = useState<string | null>(null);
  const papersRef = useRef<HTMLDivElement>(null);
  const lastFinds = useRef(0);
  useEffect(() => setPicked(null), [g.current, g.result]);

  const views = useMemo(() => (c ? choiceViews(g, c).filter((v) => v.lack !== "contradicted") : []), [g, c]);
  const hasBlank = views.some((v) => v.lack === "records" || v.lack === "pancks" || v.lack === "lens" || v.lack === "spot");

  // new findings slide onto the blotter: scroll them into view
  const finds = (w.searched ? 1 : 0) + (w.pancks ? 1 : 0) + (w.compared ? 1 : 0);
  useEffect(() => {
    if (finds > lastFinds.current) {
      const el = papersRef.current?.querySelector<HTMLElement>(".co-doc.is-fresh:last-of-type, .co-doc.is-fresh");
      el?.scrollIntoView({ behavior: "smooth", block: compact ? "center" : "nearest" });
    }
    lastFinds.current = finds;
  }, [finds, compact]);

  // pencil marks: lines you circled, plus the lines the Records pointed to
  const circled = new Set<string>(w.marks ?? []);
  if (c && w.searched) for (const f of c.flaws ?? []) for (const [d, i] of f.where) circled.add(`${d}:${i}`);
  const marksLeft = Math.max(0, MARKS - (w.marks?.length ?? 0));
  const marking: Marking = { circled, left: marksLeft, onMark: (d, i) => (sfx("paper"), act(toggleMark(g, d, i))) };

  // Junior's tip for this moment, if he hasn't said it yet
  let tip: TipId | null = null;
  if (g.day === 1 || tipsSeen.length < 2) {
    if (!c && !tipsSeen.includes("bench")) tip = "bench";
    else if (c && !res && !tipsSeen.includes("case")) tip = "case";
    else if (c && !res && hasBlank && !tipsSeen.includes("blank")) tip = "blank";
    else if (res && !tipsSeen.includes("stamped")) tip = "stamped";
  }

  const open = (id: string) => {
    if (id === g.current && !res) return;
    sfx("paper");
    act(openCase(backToDesk(g), id));
  };

  const today = g.decisions.filter((d) => d.day === g.day);
  const pancksAway = Object.keys(g.deferred).filter((id) => g.deferred[id] === g.day + 1);
  const mood: Mood = res ? moodOf(res) : "cool";

  /* ---- left: the counter */
  const left = (
    <section className="co-left" aria-label="At the counter">
      <div className="co-counter">
        <Counter who={c ? c.face : null} mood={mood} label={c ? `${c.who}, looking ${mood}` : undefined} />
        {c && (
          <div className="co-nameplate">
            <b>{c.who}</b>
            <span>{c.from}</span>
          </div>
        )}
        {res && <EffectChips e={res.effect} purse={res.purse} />}
      </div>
      {tip && <Tip text={TIPS[tip]} onDone={() => onTip(tip!)} />}
      {c ? (
        <Speech who={c.who}>
          <p>{res ? res.reply || "…" : c.opening}</p>
        </Speech>
      ) : (
        <Speech who="Barnacle Junior" face="junior" mood="pleased">
          <p>
            {g.pile.length === 0
              ? "The bench is empty. Look at it. Like a death in the family. You may as well close for the day, you know."
              : g.hours === 0
                ? "Five o'clock! Doors, doors. Whatever's left can wait. It's very good at waiting."
                : "Next, please. Pick someone off the bench, you know. Any of them. They all want something."}
          </p>
        </Speech>
      )}
    </section>
  );

  /* ---- middle: the blotter */
  const docs = c ? c.docs.filter((d) => allMet(g, d.requires)) : [];
  const middle = (
    <section className="co-blotter" aria-labelledby="co-desk-h">
      <h2 id="co-desk-h" className="co-blotter-h" tabIndex={-1} data-focus>
        {c ? (res ? `Stamped: ${c.who}` : `${c.who}’s papers`) : `The desk, ${dayInfo(g.day).name}`}
      </h2>
      <div className="co-papers" ref={papersRef}>
        {!c && (
          <article className="co-doc is-ledger" style={{ "--tilt": "-0.5deg" } as React.CSSProperties}>
            <header>
              <h4 className="co-doc-title">Out-tray, {dayInfo(g.day).name}</h4>
            </header>
            {today.length === 0 ? (
              <p className="co-doc-p">Nothing stamped yet today.</p>
            ) : (
              <ul className="co-out">
                {today.map((d) => (
                  <li key={d.caseId}>
                    <Stamp word={d.stamp} />
                    <span>{byId[d.caseId].who}</span>
                  </li>
                ))}
              </ul>
            )}
            {pancksAway.length > 0 && <p className="co-doc-p co-muted">Mr Pancks is out checking on {pancksAway.map((id) => byId[id].who).join(", ")}. Back tomorrow.</p>}
          </article>
        )}
        {c &&
          docs.map((d, i) => (
            <Paper key={d.id} doc={d} tilt={i % 2 ? 0.8 : -0.6} stamp={i === 0 && res ? res.stamp : undefined} marking={res ? undefined : marking} />
          ))}
        {c && !res && (
          <p className="co-pencil-hint" aria-live="polite">
            ✎ Circle what looks wrong: click a line. {marksLeft} {marksLeft === 1 ? "pencil mark" : "pencil marks"} left.
          </p>
        )}
        {c && w.searched && (
          <>
            <article className="co-doc is-records is-fresh" style={{ "--tilt": "0.5deg" } as React.CSSProperties}>
              <header>
                <h4 className="co-doc-title">From the Records</h4>
                <p className="co-doc-ref">Archive card · basement</p>
              </header>
              {c.records ? (
                <ul className="co-rec-lines">
                  {c.records.lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              ) : (
                <p className="co-doc-p">No previous file. The archivist looked rather pleased about it.</p>
              )}
            </article>
            {c.records?.doc && <Paper doc={c.records.doc} tilt={-0.7} fresh />}
          </>
        )}
        {c && w.pancks && c.pancks && (
          <article className="co-doc is-pancks is-fresh" style={{ "--tilt": "-0.9deg" } as React.CSSProperties}>
            <header>
              <h4 className="co-doc-title">Mr Pancks’s report</h4>
            </header>
            {c.pancks.lines.map((l) => (
              <p key={l} className="co-doc-p">
                {l}
              </p>
            ))}
            <p className="co-hand-sig">Pancks</p>
          </article>
        )}
        {c && w.compared && (
          <article className="co-doc is-note is-fresh" style={{ "--tilt": "1.4deg" } as React.CSSProperties}>
            <p className="co-doc-p">
              <b>Your note:</b> {w.compared === "match" ? "the hands match." : "the hands differ."}
            </p>
          </article>
        )}
      </div>
    </section>
  );

  /* ---- right: tools and stamps, or what the stamp did */
  let right: React.ReactNode;
  if (c && res) {
    right = (
      <section className="co-rack" aria-label="Your stamp">
        <div className="co-rack-card is-result">
          <p className="co-kicker">Stamped</p>
          <Stamp word={res.stamp} big />
          <p className="co-rack-label">{res.label}</p>
          {res.junior && (
            <div className="co-junior-says">
              <Cameo id="junior" size={36} />
              <p>{res.junior}</p>
            </div>
          )}
          {g.over === "dismissed" && <p className="co-bad">Barnacle Junior is hovering by the door with a letter. It has your name on it.</p>}
          {!g.over && g.meters.favour <= DISMISS_AT + 4 && (
            <p className="co-bad">Barnacle Junior, quietly: &quot;My father said your name at lunch. Twice. At {DISMISS_AT} you&apos;re out, you know.&quot;</p>
          )}
        </div>
        <button type="button" className="co-btn is-big" onClick={() => act(backToDesk(g))} data-next>
          Next, please
        </button>
      </section>
    );
  } else if (c) {
    const sigCount = c.docs.filter((d) => d.sig && allMet(g, d.requires)).length + (w.searched && c.records?.doc?.sig ? 1 : 0);
    const canCompare = !!c.compare && (!c.compare.needsRecords || w.searched) && sigCount >= 2;
    const pick = views.find((v) => v.choice.id === picked);
    right = (
      <section className="co-rack" aria-label="Look into it, then stamp it">
        <h3 className="co-rack-h">Look into it</h3>
        <div className="co-tools">
          <button type="button" className="co-tool" disabled={!!w.searched || g.hours < 1} onClick={() => (sfx("paper"), act(searchRecords(g)))}>
            <Icon name="records" size={26} />
            <span>
              <b>Search the Records</b>
              <small>{w.searched ? "Done" : g.hours < 1 ? "No time left" : "1 hour"}</small>
            </span>
          </button>
          <button type="button" className="co-tool" disabled={!canCompare} onClick={onCompare}>
            <Icon name="lens" size={26} />
            <span>
              <b>Signature lens</b>
              <small>{w.compared ? "Noted" : canCompare ? "Free" : c.compare?.needsRecords && !w.searched ? "Nothing to compare yet" : "Nothing to compare"}</small>
            </span>
          </button>
          {c.pancks && (
            <button
              type="button"
              className="co-tool"
              disabled={!!w.pancks || !canPancks(g, c)}
              onClick={() => (sfx("pancks"), announce(`${c.who} sent to Mr Pancks. Back tomorrow.`), act(sendToPancks(g)))}
            >
              <Icon name="pancks" size={26} />
              <span>
                <b>Send to Mr Pancks</b>
                <small>
                  {w.pancks
                    ? "Report on the desk"
                    : !PANCKS_DAYS.includes(g.day)
                      ? "Away today"
                      : g.pancksDay === g.day
                        ? "Busy today"
                        : g.purse < HOUSE.pancks
                          ? "You haven't a shilling"
                          : `${HOUSE.pancks}s · they come back tomorrow`}
                </small>
              </span>
            </button>
          )}
        </div>
        <h3 className="co-rack-h">Stamp it</h3>
        <ul className="co-stamps">
          {views.map((v) => (
            <StampButton key={v.choice.id} v={v} picked={picked === v.choice.id} onPick={() => (sfx("paper"), setPicked(picked === v.choice.id ? null : v.choice.id))} />
          ))}
        </ul>
        {pick && (
          <div className="co-inkpad" role="group" aria-label="The stamp in your hand">
            <Stamp word={pick.choice.stamp} big />
            <p className="co-rack-label">{pick.choice.label}</p>
            <Costs ch={pick.choice} />
            <div className="co-row">
              <button
                type="button"
                className="co-btn"
                autoFocus
                onClick={() => {
                  sfx("stamp");
                  act(decide(g, pick.choice.id));
                }}
              >
                Press the stamp
              </button>
              <button type="button" className="co-btn-ghost" onClick={() => setPicked(null)}>
                Put it back
              </button>
            </div>
          </div>
        )}
      </section>
    );
  } else {
    right = (
      <section className="co-rack" aria-label="The day">
        <div className="co-rack-card">
          <p className="co-kicker">{dayInfo(g.day).name}</p>
          <ul className="co-facts">
            <li>
              <b>{g.pile.length}</b> on the bench, <b>{g.hours}</b> {g.hours === 1 ? "hour" : "hours"} left
            </li>
            <li>
              <b>{today.length}</b> stamped today
            </li>
            <li>
              {PANCKS_DAYS.includes(g.day) ? (g.pancksDay === g.day ? "Mr Pancks is out on your errand" : "Mr Pancks is free for one case today") : "Mr Pancks is away today"}
            </li>
          </ul>
        </div>
      </section>
    );
  }

  return (
    <>
      {left}
      {middle}
      {right}
      <Bench g={g} onOpen={open} onClose={onClose} />
    </>
  );
}

function StampButton({ v, picked, onPick }: { v: ChoiceView; picked: boolean; onPick: () => void }) {
  const blank = v.lack === "records" || v.lack === "pancks" || v.lack === "lens" || v.lack === "spot";
  const tone = blank ? "blank" : toneOf(v.choice.stamp);
  const id = `why-${v.choice.id}`;
  return (
    <li>
      <button
        type="button"
        className={`co-stampbtn is-${tone}${picked ? " is-picked" : ""}`}
        aria-pressed={v.enabled ? picked : undefined}
        aria-disabled={!v.enabled || undefined}
        aria-describedby={v.why ? id : undefined}
        onClick={() => v.enabled && onPick()}
      >
        <StampHandle tone={tone} />
        <span className="co-stampbtn-text">
          <span className="co-stampbtn-word">{blank ? "· · ·" : stampWord(v.choice.stamp)}</span>
          <span className="co-stampbtn-label">{blank ? "A stamp you haven't earned" : v.choice.label}</span>
          {v.why && (
            <span id={id} className="co-stampbtn-why">
              {v.why}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

/** who is waiting: the bench along the bottom of the desk */
function Bench({ g, preview = false, onOpen, onClose }: { g: Game; preview?: boolean; onOpen?: (id: string) => void; onClose?: () => void }) {
  return (
    <section className="co-bench" aria-label="The bench">
      <div className="co-bench-label">
        <span className="co-kicker">The bench</span>
        <b>{g.pile.length} waiting</b>
      </div>
      <ul className="co-tickets">
        {g.pile.length === 0 && <li className="co-ticket-empty">Nobody. The bench is bare.</li>}
        {g.pile.map((id) => {
          const c = byId[id];
          const w = g.work[id];
          const cost = openCost(g, id);
          const late = cost > g.hours;
          const on = g.current === id;
          return (
            <li key={id}>
              <button type="button" className={`co-ticket${on ? " is-on" : ""}`} disabled={preview || late} aria-current={on ? "true" : undefined} onClick={() => onOpen?.(id)}>
                <Cameo id={c.face} size={40} />
                <span>
                  <b>{c.who}</b>
                  <small>
                    {w?.pancks ? "Pancks’s report · " : c.thread ? "Returns · " : ""}
                    {late ? "No time left" : cost === 0 ? (w?.opened ? "Already called" : "Quick") : "1 hour"}
                  </small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {!preview && (
        <button type="button" className={`co-btn${g.pile.length && g.hours > 0 ? "-ghost" : ""} co-bench-close`} onClick={onClose}>
          {g.hours === 0 ? "Five o’clock: close the doors" : "Close for the day"}
        </button>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* five o'clock, and home                                               */
/* ------------------------------------------------------------------ */

function eveningLine(g: Game) {
  const today = g.decisions.filter((d) => d.day === g.day);
  const left = today.filter((d) => d.ignored).length;
  const refs = today.filter((d) => d.stamp === "REFERRED" || d.stamp === "FILED").length;
  if (left >= 2) return "Lovely pile left over. Lovely. Nothing done is nothing wrong, my father says.";
  if (refs >= 2) return "Referred, filed, referred. You're getting the hang of it, you know. Father will be pleased.";
  if (g.meters.favour < -3) return "Look here, I don't want to worry you, but my father asked your name today. He never asks anyone's name.";
  return "Not bad, you know. Bit quick. Bit… helpful. People will notice.";
}

function EveningRoom({ g, act, tipsSeen, onTip, onBoard }: { g: Game; act: (g: Game) => void; tipsSeen: TipId[]; onTip: (t: TipId) => void; onBoard: () => void }) {
  const [home, setHome] = useState(false);
  const info = dayInfo(g.day);
  const today = g.decisions.filter((d) => d.day === g.day);
  const fresh = board(g).fresh;
  if (home) return <HomeBills g={g} onBed={(b) => (sfx("paper"), act(goToBed(g, b)))} />;
  return (
    <>
      <OfficeScene />
      <section className="co-left" aria-label="At the counter">
        <div className="co-counter">
          <Counter who="junior" mood={g.meters.favour < -3 ? "appalled" : "pleased"} label="Barnacle Junior" />
        </div>
        {fresh > 0 && !tipsSeen.includes("evening") ? (
          <Tip text={TIPS.evening} onDone={() => onTip("evening")} />
        ) : (
          <Speech who="Barnacle Junior" face="junior" mood="pleased">
            <p>{eveningLine(g)}</p>
          </Speech>
        )}
      </section>
      <section className="co-blotter" aria-labelledby="co-eve-h">
        <h2 id="co-eve-h" className="co-blotter-h" tabIndex={-1} data-focus>
          Five o’clock, {info.name}
        </h2>
        <div className="co-papers">
          <article className="co-doc is-ledger" style={{ "--tilt": "-0.4deg" } as React.CSSProperties}>
            <header>
              <h4 className="co-doc-title">Day book, {info.name}</h4>
              <p className="co-doc-ref">Every stamp, and every person left on the bench</p>
            </header>
            <ul className="co-log">
              {today.map((d) => (
                <li key={d.caseId} className={d.ignored ? "is-ignored" : ""}>
                  <Stamp word={d.stamp} />
                  <span>{d.log}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>
      <section className="co-rack" aria-label="Before you go">
        {fresh > 0 && (
          <button type="button" className="co-rack-card is-button" onClick={onBoard}>
            <p className="co-kicker">The Board</p>
            <p className="co-rack-big">
              {fresh} new {fresh === 1 ? "string" : "strings"}
            </p>
            <p className="co-muted">What you learned today ties people together.</p>
          </button>
        )}
        <div className="co-rack-card">
          <p className="co-kicker">Home, Clerkenwell</p>
          <p>
            Today&apos;s wage: <b>{wage(g)}s</b>
            {wage(g) < 6 && <span className="co-bad"> (docked: the Barnacles are displeased)</span>}
          </p>
          <p className="co-muted">Rent, food and coal to pay tonight{g.home.ill ? `, and medicine for ${g.home.ill}` : ""}.</p>
        </div>
        <button type="button" className="co-btn is-big" onClick={() => (sfx("paper"), setHome(true))}>
          Walk home
        </button>
      </section>
    </>
  );
}

function HomeBills({ g, onBed }: { g: Game; onBed: (b: Bills) => void }) {
  const bills = billsFor(g);
  const extras = extrasFor(g);
  const earned = wage(g);
  const [pay, setPay] = useState<Bills>({ rent: true, food: true, coal: true, medicine: true, copying: false, pawn: false, lend: false, boots: false, horse: false, shawl: false });
  const total = bills.reduce((s, b) => s + (pay[b.key] ? b.cost : 0), 0);
  const have = g.purse + earned + extras.reduce((s, x) => s + (pay[x.key] ? x.amount : 0), 0);
  const over = total > have;
  const left = have - total;
  const info = dayInfo(g.day);
  const harshDay = g.decisions.some((d) => d.day === g.day && !d.ignored && ["REFUSED", "REPORTED", "CLOSED", "NO FORM", "MISFILED", "PUBLIC RECORD"].includes(d.stamp));
  useEffect(() => {
    requestAnimationFrame(() => document.getElementById("co-home-h")?.focus({ preventScroll: true }));
  }, []);
  return (
    <>
      <HomeScene fire={pay.coal ? 1 : 0.08} />
      <section className="co-home-left" aria-label={HOUSE.wife}>
        <span className="co-home-fig">
          <Figure id="ellen" mood={over ? "appalled" : harshDay || !(pay.food && pay.coal && pay.rent) ? "cool" : "pleased"} />
        </span>
        <span className="co-home-kid is-polly">
          <Figure id="polly" mood={g.flags.includes("boots_skipped") || g.home.ill === HOUSE.kids[0] ? "cool" : "pleased"} />
        </span>
        <span className="co-home-kid is-tom">
          <Figure id="tom" mood={g.home.ill === HOUSE.kids[1] ? "appalled" : "pleased"} />
        </span>
      </section>
      <section className="co-home" aria-labelledby="co-home-h">
        <h2 id="co-home-h" className="co-home-h" tabIndex={-1}>
          {info.name} evening, at home
        </h2>
        <p className="co-home-purse">
          Your purse tonight: <b>{have}s</b> <span className="co-muted">(with today&apos;s wage of {earned}s)</span>
        </p>
        <p className="co-home-talk">{ellenTalk(g)}</p>
        <p className="co-kicker">What will you pay for? Tap a bill.</p>
        <ul className="co-bills">
          {bills.map((b) => (
            <li key={b.key}>
              <button type="button" className={`co-bill${pay[b.key] ? " is-paid" : ""}`} aria-pressed={!!pay[b.key]} onClick={() => (sfx("paper"), setPay({ ...pay, [b.key]: !pay[b.key] }))}>
                <span className="co-bill-name">{b.label}</span>
                <span className="co-bill-cost">{b.cost}s</span>
                <span className="co-bill-note">{b.note}</span>
                <span className="co-bill-mark" aria-hidden="true">
                  {pay[b.key] ? "PAID" : "UNPAID"}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {extras.length > 0 && (
          <>
            <p className="co-kicker">Anything else tonight?</p>
            <ul className="co-bills is-extras">
              {extras.map((x) => (
                <li key={x.key}>
                  <button type="button" className={`co-bill is-extra${pay[x.key] ? " is-paid" : ""}`} aria-pressed={!!pay[x.key]} onClick={() => (sfx("paper"), setPay({ ...pay, [x.key]: !pay[x.key] }))}>
                    <span className="co-bill-name">{x.label}</span>
                    <span className="co-bill-cost">{x.amount > 0 ? `+${x.amount}s` : `${x.amount}s`}</span>
                    <span className="co-bill-note">{x.note}</span>
                    <span className="co-bill-mark" aria-hidden="true">
                      {pay[x.key] ? "YES" : "NO"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="co-coins" aria-live="polite">
          <span className="co-coin-row" aria-hidden="true">
            {Array.from({ length: Math.min(Math.max(left, 0), 24) }, (_, i) => (
              <i key={i} />
            ))}
          </span>
          <span className={over ? "co-bad" : ""}>{over ? `That's ${total}s, and you have ${have}s. Something will have to wait.` : `${total}s paid, ${left}s left over.`}</span>
        </div>
        <button type="button" className="co-btn is-big" disabled={over} onClick={() => onBed(pay)}>
          Pay, and go to bed
        </button>
      </section>
    </>
  );
}

function NightRoom({ g, onMorning }: { g: Game; onMorning: () => void }) {
  const info = dayInfo(g.day);
  const bad = g.home.hungry || g.home.cold || g.home.arrears || g.home.ill;
  return (
    <>
      <section className="co-home-left" aria-label={HOUSE.wife}>
        <span className="co-home-fig">
          <Figure id="ellen" mood={g.home.ill ? "appalled" : bad ? "cool" : "pleased"} />
        </span>
      </section>
      <section className="co-home" aria-labelledby="co-night-h">
        <h2 id="co-night-h" className="co-home-h" tabIndex={-1} data-focus>
          {info.name} night
        </h2>
        <article className="co-doc is-letter" style={{ "--tilt": "-0.8deg" } as React.CSSProperties}>
          {g.night!.notes.map((n) => (
            <p key={n} className="co-doc-p">
              {n}
            </p>
          ))}
          <p className="co-hand-sig">{HOUSE.wife}</p>
        </article>
        <p className="co-home-purse">
          Wages {g.night!.wage}s · spent {g.night!.spent}s · left in your purse <b>{g.purse}s</b>
        </p>
        <button type="button" className="co-btn is-big" onClick={onMorning}>
          {g.day >= LAST_DAY ? "Open your personal file" : "Morning"}
        </button>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* the end of the week                                                  */
/* ------------------------------------------------------------------ */

const ENDS = {
  dismissed: {
    title: "Dismissed",
    face: "tite",
    who: "Mr Tite Barnacle",
    text: "The Department has no further need of you. Papers moved. People were helped. It cannot go on. Collect your hat.",
    lesson: "Every kindness against the rules costs favour upstairs. Pick your fights: the Records, Mr Pancks and the signature lens make an exception defensible.",
  },
  evicted: {
    title: "Put out on the street",
    face: "ellen",
    who: HOUSE.wife,
    text: "Two nights without rent. The landlord's men carried our bed into the street while the children watched. We'll go to my sister's, if she'll have us.",
    lesson: "Your wages shrink when the Barnacles are displeased, and every shilling you give away is one your family doesn't have.",
  },
  alone: {
    title: "An empty house",
    face: "ellen",
    who: HOUSE.wife,
    text: "I've taken the children to my mother's in Kent. There's a doctor there, and a fire. You can come when you can pay for one. I'm sorry.",
    lesson: "Illness at home needs medicine the next night. Hunger and cold two nights running bring it on.",
  },
} as const;

function OverRoom({ g, onRetry, onNew }: { g: Game; onRetry: () => void; onNew: () => void }) {
  const end = ENDS[g.over!];
  const info = dayInfo(g.day);
  return (
    <>
      <section className="co-end-fig" aria-hidden="true">
        <Figure id={end.face} mood={end.face === "tite" ? "cool" : "appalled"} />
      </section>
      <section className="co-file is-over" aria-labelledby="co-over-h">
        <p className="co-kicker">{info.name} · The week is over</p>
        <h2 id="co-over-h" className="co-file-h" tabIndex={-1} data-focus>
          {end.title}
        </h2>
        <p className="co-file-quote">
          “{end.text}” <span>— {end.who}</span>
        </p>
        {g.night && g.over !== "dismissed" && (
          <ul className="co-log">
            {g.night.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
        <p className="co-lesson">{end.lesson}</p>
        <div className="co-row">
          {g.snapshot && (
            <button type="button" className="co-btn" onClick={onRetry}>
              Try {info.name} again
            </button>
          )}
          <button type="button" className="co-btn-ghost" onClick={onNew}>
            A new week
          </button>
        </div>
      </section>
    </>
  );
}

function FileRoom({ g, exitHref, exitLabel, onNew }: { g: Game; exitHref: string; exitLabel: string; onNew: () => void }) {
  const t = ending(g);
  return (
    <>
      <section className="co-end-fig" aria-hidden="true">
        <Figure id="tite" mood={g.meters.favour >= 0 ? "pleased" : "cool"} />
      </section>
      <section className="co-file" aria-labelledby="co-file-h">
        <span className="co-file-confidential" aria-hidden="true">
          CONFIDENTIAL
        </span>
        <p className="co-kicker">Personal file · the new clerk</p>
        <h2 id="co-file-h" className="co-file-h" tabIndex={-1} data-focus>
          {t.title}
        </h2>
        <p className="co-file-quote">
          “{t.note}” <span>— Mr Tite Barnacle</span>
        </p>
        <Chips g={g} />
        <p className="co-lesson">
          {homeLine(g)} You end the week with {g.purse}s in your purse.
        </p>
        <h3 className="co-h3">What became of them</h3>
        <ul className="co-epilogue">
          {epilogue(g).map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
        <details className="co-details">
          <summary>Every stamp you made this week</summary>
          {Array.from({ length: LAST_DAY }, (_, i) => i + 1).map((d) => (
            <div key={d}>
              <h4 className="co-h4">{dayInfo(d).name}</h4>
              <ul className="co-log">
                {g.decisions
                  .filter((x) => x.day === d)
                  .map((x) => (
                    <li key={x.caseId} className={x.ignored ? "is-ignored" : ""}>
                      <Stamp word={x.stamp} />
                      <span>{x.log}</span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </details>
        <p className="co-muted">There are other weeks to have: different stamps open different endings. Try the Records, Mr Pancks and the signature lens.</p>
        <div className="co-row">
          <button type="button" className="co-btn" onClick={onNew}>
            Another week
          </button>
          <a className="co-btn-ghost" href={exitHref}>
            {exitLabel}
          </a>
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* dialogs                                                              */
/* ------------------------------------------------------------------ */

function CompareSheet({ open, onClose, g, c, onJudge }: { open: boolean; onClose: () => void; g: Game; c: Case; onJudge: (j: Judge) => void }) {
  const w = g.work[c.id] ?? {};
  const docs: Doc[] = [...c.docs.filter((d) => d.sig && allMet(g, d.requires)), ...(w.searched && c.records?.doc?.sig ? [c.records.doc] : [])];
  return (
    <Sheet open={open} onClose={onClose} labelledBy="co-cmp-h" wide>
      <h2 id="co-cmp-h" className="co-h2">The signature lens</h2>
      <p>{c.compare?.question}</p>
      <ul className="co-sigs">
        {docs.map((d) => (
          <li key={d.id}>
            <p className="co-kicker">{d.title}</p>
            <Signature sig={d.sig!} signer={d.signer} big />
          </li>
        ))}
      </ul>
      {w.compared ? (
        <p className="co-note">You noted: {w.compared === "match" ? "the hands match." : "the hands differ."} A clerk does not change his notes.</p>
      ) : (
        <p className="co-muted">Look at the spelling, the slope and the flourish. You can only note it once.</p>
      )}
      <div className="co-row">
        {!w.compared && (
          <>
            <button type="button" className="co-btn" data-autofocus onClick={() => (onJudge("match"), onClose())}>
              The hands match
            </button>
            <button type="button" className="co-btn" onClick={() => (onJudge("differ"), onClose())}>
              The hands differ
            </button>
          </>
        )}
        <button type="button" className="co-btn-ghost" data-autofocus={w.compared ? true : undefined} onClick={onClose}>
          Put the lens down
        </button>
      </div>
    </Sheet>
  );
}

function HelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} labelledBy="co-help-h">
      <h2 id="co-help-h" className="co-h2">How to play</h2>
      <ol className="co-help">
        <li>
          <b>Five days, eight hours each.</b> Your wage is exactly the rent, the bread and the coal; Ellen, Polly and Tom depend on it. Calling someone off the bench takes an hour. At five o&apos;clock everyone left on the bench goes home unanswered.
        </li>
        <li>
          <b>Read the papers.</b> Click a line to circle it with your pencil (two marks a case). Some catches are in plain sight: a ledger, a date, a name. Circle the right line and a new stamp inks itself; circle the wrong ones and you have wasted your pencil. Everything is in shillings.
        </li>
        <li>
          <b>Look into it.</b> Search the Records (1 hour) for earlier files. Use the signature lens when there are two hands to compare. Mr Pancks checks one
          case a day for a shilling and brings it back tomorrow.
        </li>
        <li>
          <b>Blank stamps</b> are decisions you haven&apos;t the grounds for yet. Find the grounds and they ink themselves.
        </li>
        <li>
          <b>Pick up a stamp, then press it.</b> Its cost to the Fund and your purse is written on it. Irregular stamps may be checked by Mr Rugg the auditor on
          Wednesday and Friday: evidence on file saves you.
        </li>
        <li>
          <b>Four things are watched:</b> Favour (the Barnacles upstairs), Good (the people at your desk), the Relief Fund (small, and it doesn&apos;t refill) and
          your own purse. They rarely agree.
        </li>
        <li>
          <b>You can lose.</b> At −10 favour you are dismissed. Your wage drops when favour is low, and every evening you pay rent, food and coal. Skip rent twice
          and you&apos;re evicted; leave a fever without medicine and your family leaves.
        </li>
        <li>
          <b>The Board</b> pins up everyone you meet. <b>The Gazette</b> each morning reports what your stamps did. Some people come back.
        </li>
      </ol>
      <div className="co-row">
        <button type="button" className="co-btn" data-autofocus onClick={onClose}>
          To the desk
        </button>
      </div>
    </Sheet>
  );
}
