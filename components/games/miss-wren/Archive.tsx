"use client";

// The Archive: no clock and no way to lose. A parcel comes to the table, its label is read through the glass, the
// title is looked up in the catalogue, and the work goes home: into the drawer of its maker's surname, into their
// folder, in order of year. Miss Wren sits by; ask her, and now and then she tells you how the world got here.

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Card } from "./data";
import { grantPieces, shuffle, type Ctx, type Progress } from "./core";
import { clampStanding } from "./standing";
import { WorkArt } from "./art";
import { WrenPortrait } from "./scenes";
import { focusOnMount } from "./kit";
import { fileUnder } from "./filing";
import { ARCHIVE_TALK, WORLD_FINDS, WORLD_STORY } from "./world";

const CRATE = 6;
const POINTS = { clean: 100, filed: 60, stray: 50 };
const PIECES = { clean: 2, filed: 1, stray: 2 };
const THING: Record<string, string> = { book: "Bound volume", art: "Work of art", music: "Music", stage: "Playbill", film: "Film or programme", architecture: "Drawing of a building" };
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
/** the first crate anyone unpacks: names that everybody has heard of */
const FIRST: [string, string][] = [
  ["Mrs Dalloway", "Virginia Woolf"],
  ["Wuthering Heights", "Kate Bush"],
  ["The Tale of Peter Rabbit", "Beatrix Potter"],
  ["Abbey Road", "The Beatles"],
  ["Rebecca", "Daphne du Maurier"],
  ["Hamlet", "William Shakespeare"],
];

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^(the|a|an) /i, "").replace(/^[^a-z0-9]+/i, "").toLowerCase();
const tabOf = (c: Card) => {
  const l = plain(c.title)[0]?.toUpperCase() ?? "#";
  return /[A-Z]/.test(l) ? l : "#";
};

/** The cabinet: every work under its maker, and the catalogue of titles. */
function buildCabinet(deck: Card[]) {
  const all = deck.filter((c) => c.kind !== "history" && c.creator.toLowerCase() !== "traditional");
  const byMaker = new Map<string, Card[]>();
  for (const c of [...all].sort((a, b) => a.year - b.year || a.title.localeCompare(b.title))) byMaker.set(c.creator, [...(byMaker.get(c.creator) ?? []), c]);
  const under = new Map([...byMaker.keys()].map((m) => [m, fileUnder(m)]));
  const index = [...all].sort((a, b) => plain(a.title).localeCompare(plain(b.title)) || a.year - b.year);
  return { all, byMaker, under, index };
}
type Cabinet = ReturnType<typeof buildCabinet>;

/** Mostly works whose maker already has a folder, and two that need a thin one or a new one. */
function packCrate(cab: Cabinet, done: Set<string>, first: boolean): Card[] {
  if (first) {
    const known = FIRST.map(([t, m]) => cab.all.find((c) => c.title === t && c.creator === m)).filter((c): c is Card => !!c);
    if (known.length === CRATE) return known;
  }
  const good = cab.all.filter((c) => c.fame >= 50);
  const left = good.filter((c) => !done.has(c.id));
  const pool = shuffle(left.length > 60 ? left : good);
  const pick: Card[] = [];
  const size = (c: Card) => cab.byMaker.get(c.creator)!.length;
  const take = (n: number, ok: (c: Card) => boolean) => {
    for (const c of pool) if (pick.length < n && ok(c) && !pick.some((p) => p.creator === c.creator)) pick.push(c);
  };
  take(CRATE - 2, (c) => size(c) >= 3);
  take(CRATE, (c) => size(c) < 3);
  take(CRATE, () => true);
  return shuffle(pick);
}

/* --------------------------------------------------------------------------- the parcel and the glass */

/** What the wrapping gives away: a record is square, a film comes in a tin, a plan in a tube. y is the height of the label. */
const SHAPE: Record<string, { d: string; y: number; extra?: React.ReactNode; str: string }> = {
  book: { d: "M64 12 H172 Q178 12 178 18 V182 Q178 188 172 188 H64Z", y: 156, str: "M96 12 V188 M64 62 H178", extra: <><path d="M64 12 V188 H56 Q50 188 50 180 V22 Q50 12 58 12Z" fill="#8d6536" /><path d="M64 12 V188" stroke="#6e4c25" strokeWidth="1.4" /></> },
  music: { d: "M34 14 H206 V186 H34Z", y: 154, str: "M84 14 V186 M34 64 H206", extra: <circle cx="120" cy="100" r="66" fill="none" stroke="#6e4c25" strokeOpacity=".28" strokeWidth="2" /> },
  art: { d: "M10 30 H230 V174 H10Z", y: 146, str: "M70 30 V174 M10 78 H230", extra: <g fill="#7d5830"><path d="M10 30 H44 L10 64Z M230 30 V64 L196 30Z M10 174 V140 L44 174Z M230 174 H196 L230 140Z" /></g> },
  film: { d: "M120 12 A88 88 0 1 1 119.9 12Z", y: 146, str: "M82 14 V186 M32 72 H208", extra: <circle cx="120" cy="100" r="79" fill="none" stroke="#6e4c25" strokeOpacity=".4" strokeWidth="2" /> },
  stage: { d: "M20 38 H220 V178 H20Z", y: 152, str: "", extra: <><path d="M20 38 L120 112 L220 38" fill="#b9905c" stroke="#6e4c25" strokeWidth="1.4" /><circle cx="120" cy="106" r="13" fill="#8c2323" /><circle cx="120" cy="106" r="8.5" fill="none" stroke="#c25a4c" strokeWidth="1.4" /></> },
  architecture: { d: "M22 62 H218 V142 H22Z", y: 102, str: "M52 62 V142 M188 62 V142", extra: <><ellipse cx="22" cy="102" rx="11" ry="40" fill="#8d6536" stroke="#6e4c25" /><ellipse cx="218" cy="102" rx="11" ry="40" fill="#c9a06a" stroke="#6e4c25" /><ellipse cx="218" cy="102" rx="6" ry="27" fill="#6e4c25" /></> },
};

function Parcel({ work }: { work: Pick<Card, "kind" | "title"> }) {
  const s = SHAPE[work.kind] ?? SHAPE.book;
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  // the title in up to four short lines
  const long = Math.max(13, Math.ceil(work.title.length / 3.4));
  const lines = work.title.split(" ").reduce<string[]>((a, w) => {
    const last = a[a.length - 1];
    if (last !== undefined && `${last} ${w}`.length <= long) a[a.length - 1] = `${last} ${w}`;
    else a.push(w);
    return a;
  }, []);
  const size = Math.min(7.2, 58 / (Math.max(...lines.map((l) => l.length)) * 0.47), 25 / lines.length);
  return (
    <svg className="mw-ar-parcel" viewBox="0 0 240 200" aria-hidden="true">
      <defs>
        <linearGradient id={`k${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c39a66" /><stop offset=".55" stopColor="#ad824e" /><stop offset="1" stopColor="#966d3d" /></linearGradient>
        <clipPath id={`c${id}`}><path d={s.d} /></clipPath>
      </defs>
      <path d={s.d} fill={`url(#k${id})`} />
      <g clipPath={`url(#c${id})`} fill="none">
        <path d="M40 0 L120 90 L30 200 M240 20 L150 96 L230 190" stroke="#7a5630" strokeOpacity=".4" />
        <path d="M42 0 L122 90 L32 200 M238 20 L148 96 L228 190" stroke="#f0d6a6" strokeOpacity=".3" />
      </g>
      {s.extra}
      {s.str && <><path d={s.str} stroke="#5e421f" strokeOpacity=".45" strokeWidth="3" transform="translate(1 1.5)" /><path d={s.str} stroke="#efe3c6" strokeWidth="2.4" /></>}
      <g transform={`translate(120 ${s.y})`}>
        <rect x="-33" y="-20" width="66" height="40" fill="#f3e8cb" stroke="#8a6a3a" strokeWidth=".7" />
        <rect x="-31" y="-18" width="62" height="36" fill="none" stroke="#b1905a" strokeWidth=".35" />
        {lines.map((l, i) => (
          <text key={i} y={-4 + (i - (lines.length - 1) / 2) * size * 1.06 + size * 0.34} textAnchor="middle" fontSize={size} fill="#3a2a1a" style={{ fontFamily: "var(--note)" }}>{l}</text>
        ))}
        <text y="15" textAnchor="middle" fontSize="3.6" fill="#6d5638" style={{ fontFamily: "var(--text)" }}>{THING[work.kind]}</text>
      </g>
    </svg>
  );
}

/** Move the glass over the parcel, or simply click it, and the label can be read. */
function Lens({ work, onRead }: { work: Card; onRead: () => void }) {
  const box = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState<{ x: number; y: number; lift: number; w: number; h: number } | null>(null);
  const label = (SHAPE[work.kind] ?? SHAPE.book).y / 200;
  const size = () => ({ w: box.current!.offsetWidth, h: box.current!.offsetHeight });
  const move = (e: React.PointerEvent) => {
    const { w, h } = size();
    const r = box.current!.getBoundingClientRect(); // the desktop stage is scaled, so measure in its own pixels
    const x = ((e.clientX - r.left) * w) / r.width;
    const y = ((e.clientY - r.top) * h) / r.height;
    setAt({ x, y, lift: e.pointerType === "touch" ? 60 : 0, w, h });
    if (Math.abs(x - w / 2) < w * 0.16 && Math.abs(y - h * label) < h * 0.1) onRead();
  };
  const toLabel = () => {
    const { w, h } = size();
    setAt({ x: w / 2, y: h * label, lift: w < 200 ? 26 : 0, w, h });
    onRead();
  };
  const z = at && at.w < 200 ? 3.3 : 2.4;
  return (
    <button
      type="button"
      className="mw-ar-lensbox"
      ref={box}
      onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons > 0) && move(e)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
      onClick={toLabel}
      aria-label="Read the label with the magnifying glass"
    >
      <Parcel work={work} />
      {at ? (
        <span className="mw-ar-lens" style={{ left: at.x, top: at.y - at.lift }}>
          <span style={{ width: at.w, height: at.h, transform: `translate(calc(var(--r) - ${at.x * z}px), calc(var(--r) - ${at.y * z}px)) scale(${z})` }}>
            <Parcel work={work} />
          </span>
        </span>
      ) : (
        <svg className="mw-ar-glass" viewBox="0 0 48 48" aria-hidden="true">
          <path d="M29 29 L43 43" stroke="#3b2010" strokeWidth="8" strokeLinecap="round" />
          <path d="M29 29 L43 43" stroke="#7a4a26" strokeWidth="5" strokeLinecap="round" />
          <circle cx="19" cy="19" r="13" fill="#d8ebee" fillOpacity=".5" stroke="#d3a95f" strokeWidth="4" />
        </svg>
      )}
    </button>
  );
}

/** The picture of the Archive on the desk: a wrapped record and an open drawer. */
export function ArchivePicture() {
  return (
    <svg viewBox="0 0 240 180" aria-hidden="true">
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <g key={`${r}${c}`} transform={`translate(${18 + c * 70} ${12 + r * 52})`}>
            <rect width="64" height="46" fill={r === 1 && c === 1 ? "#1a0d06" : "#7c4d2a"} stroke="#27150a" />
            {!(r === 1 && c === 1) && <><rect x="3" y="3" width="58" height="40" fill="none" stroke="#5a351b" /><rect x="19" y="9" width="26" height="15" fill="#f1e6cc" stroke="#d3a95f" strokeWidth="2" /><text x="32" y="21" textAnchor="middle" fontSize="13" fontWeight="700" fill="#2b1d12" style={{ fontFamily: "var(--display)" }}>{"ABCDEFGHI"[r * 3 + c]}</text><circle cx="32" cy="34" r="4" fill="#d9b25e" /></>}
          </g>
        ))
      )}
      <g transform="translate(76 58)">
        <path d="M12 18 H88 V66 H12Z" fill="#190d06" />
        <path d="M16 8 H50 L54 18 H84 V66 H16Z" fill="#e3cd98" /><path d="M24 24 H80 M24 32 H80 M24 40 H70" stroke="#a98f5c" strokeWidth="2" />
        <rect x="30" y="0" width="46" height="34" fill="#fffaf0" stroke="#c9b68a" transform="rotate(-5 53 17)" /><path d="M36 10 H66 M36 17 H60" stroke="#8c2323" strokeWidth="2" transform="rotate(-5 53 17)" />
        <rect x="0" y="50" width="100" height="58" fill="#8a5831" stroke="#27150a" strokeWidth="1.5" /><rect x="5" y="55" width="90" height="48" fill="none" stroke="#5a351b" strokeWidth="1.5" />
        <rect x="32" y="60" width="36" height="22" fill="#f1e6cc" stroke="#d3a95f" strokeWidth="2.5" /><text x="50" y="77" textAnchor="middle" fontSize="19" fontWeight="700" fill="#2b1d12" style={{ fontFamily: "var(--display)" }}>E</text><circle cx="50" cy="93" r="5" fill="#d9b25e" />
      </g>
    </svg>
  );
}

/** The thumb index down the edge of the book: tap a letter, or run a thumb along it. */
function Thumb({ tab, onTab }: { tab: string; onTab: (l: string) => void }) {
  const all = ["#", ...LETTERS];
  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointermove" && !e.buttons) return;
    const r = e.currentTarget.getBoundingClientRect();
    onTab(all[Math.max(0, Math.min(all.length - 1, Math.floor(((e.clientY - r.top) / r.height) * all.length)))]);
  };
  return (
    <div className="mw-ar-thumb" onPointerDown={scrub} onPointerMove={scrub}>
      {all.map((l) => (
        <button type="button" key={l} aria-pressed={tab === l} aria-label={`Titles under ${l}`} onClick={() => onTab(l)}>{l}</button>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------- the room */

const STEP_HELP = {
  parcel: "Read the label through the glass, dear. Click the parcel, or move the glass over it.",
  book: "Now look it up in the catalogue. The letters down the side are the first letters of titles; we ignore “The”.",
  cabinet: "That's the one, and there is the maker. Open the drawer with the first letter of their surname. Bands go under their name.",
  drawer: "Find their folder and slip it in where the year belongs. If they have no folder yet, write a new tab.",
  home: "Home at last. Bring the next one when you are ready.",
};

export function Archive({ ctx, deck, onNext, onGallery, onStudy }: { ctx: Ctx; deck: Card[]; onNext: () => void; onGallery: () => void; onStudy: () => void }) {
  const { bank, finish, sound } = ctx;
  const cab = useMemo(() => buildCabinet(deck), [deck]);
  const [before] = useState(() => ctx.progress.archive ?? { filed: [], heard: 0, crates: 0 });
  const [crate] = useState<Card[]>(() => packCrate(cab, new Set(before.filed), before.crates === 0 && before.filed.length === 0));
  const [n, setN] = useState(0);
  const [seen, setSeen] = useState(false);
  const [slip, setSlip] = useState<Card | null>(null);
  const [tab, setTab] = useState("A");
  const [drawer, setDrawer] = useState<string | null>(null);
  const [folder, setFolder] = useState<string | null>(null);
  /** where the card did not fit, and what was said about it */
  const [out, setOut] = useState<{ key: string; text: string } | null>(null);
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);
  const [home, setHome] = useState(false);
  const [slips, setSlips] = useState(0);
  const [gain, setGain] = useState({ points: 0, pieces: 0 });
  const [last, setLast] = useState({ points: 0, pieces: 0 });
  const [cleanCount, setCleanCount] = useState(0);
  const [bubble, setBubble] = useState<string | null>(null);
  const [heard, setHeard] = useState<string[]>([]);
  const [found, setFound] = useState<"no" | "there" | "open" | "kept">("no");
  const [strayHome, setStrayHome] = useState(false);
  const [end, setEnd] = useState(false);
  const talk = useRef(Math.floor(Math.random() * ARCHIVE_TALK.length));

  const work = crate[n];
  const step = home ? "home" : drawer ? "drawer" : slip ? "cabinet" : seen ? "book" : "parcel";
  const under = (maker: string) => cab.under.get(maker)!;
  const find = before.crates < WORLD_FINDS.length ? WORLD_FINDS[before.crates] : null;
  const waiting = useMemo(() => new Set(crate.slice(n + (home ? 1 : 0)).map((c) => c.id)), [crate, n, home]);

  // One card in the cabinet is in somebody else's folder. It is always one that the player will pass.
  const stray = useMemo(() => {
    const host = crate.find((c, i) => i >= 2 && cab.byMaker.get(c.creator)!.length >= 3);
    const guest = host && shuffle(cab.all).find((c) => c.kind === host.kind && c.fame > 60 && c.creator !== host.creator && cab.byMaker.get(c.creator)!.length > 2 && !crate.some((x) => x.creator === c.creator));
    return host && guest ? { host: host.creator, card: guest } : null;
  }, [crate, cab]);

  const inFolder = (maker: string) => {
    const lost = stray && !strayHome ? stray.card.id : null;
    const own = cab.byMaker.get(maker)!.filter((c) => !waiting.has(c.id) && c.id !== lost);
    return lost && stray!.host === maker ? [...own, stray!.card].sort((a, b) => a.year - b.year) : own;
  };
  const folders = useMemo(
    () => (drawer ? [...cab.byMaker.keys()].filter((m) => cab.under.get(m)!.letter === drawer && cab.byMaker.get(m)!.some((c) => !waiting.has(c.id))).sort((a, b) => cab.under.get(a)!.key.localeCompare(cab.under.get(b)!.key)) : []),
    [drawer, waiting, cab]
  );

  /* ---------- Miss Wren: ask her, and she tells the next piece of the story, or helps, or simply talks */
  const story = ctx.progress.archive?.heard ?? 0;
  const filedEver = ctx.progress.archive?.filed.length ?? 0;
  const newStory = story < Math.min(WORLD_STORY.length, Math.ceil(filedEver / 2));
  const asked = useRef(0);
  const ask = () => {
    sound("page");
    if (newStory) {
      const line = WORLD_STORY[story];
      setBubble(line);
      setHeard((h) => [...h, line]);
      bank((pr) => ({ ...pr, archive: { ...(pr.archive ?? before), heard: story + 1 } }));
      return;
    }
    // first a word on the work in hand, then small talk
    setBubble(asked.current++ % 2 === 0 ? STEP_HELP[step] : ARCHIVE_TALK[talk.current++ % ARCHIVE_TALK.length]);
  };
  // On the very first parcel she explains each step as it comes.
  const novice = before.filed.length === 0 && n === 0;
  useEffect(() => {
    if (novice) setBubble(STEP_HELP[step]);
  }, [novice, step]);

  /* ---------- the work */
  const read = useCallback(() => setSeen(true), []);
  const wrong = () => {
    setSlips((s) => s + 1);
    sound("wrong");
  };
  // Only the right entry is copied to the slip. A wrong one is answered on the spot, in the row itself.
  const copy = (c: Card) => {
    if (home || slip) return;
    if (c.id === work.id) {
      setSlip(c);
      setSeen(true);
      setNote(null);
      sound("right");
      return;
    }
    if (seen) wrong();
    setNote({
      id: c.id,
      text: !seen
        ? "Read the label on the parcel first, dear."
        : c.title.toLowerCase() !== work.title.toLowerCase()
          ? `The label says “${work.title}”.`
          : c.kind !== work.kind
            ? `The right title, but the wrong thing. You are holding: ${THING[work.kind].toLowerCase()}.`
            : "The right title, but another one of that name. Keep looking.",
    });
  };
  // Points and pieces are saved the moment they are earned, so leaving early costs nothing.
  const pay = (points: number, pieces: number, filed?: string) => {
    setGain((g) => ({ points: g.points + points, pieces: g.pieces + pieces }));
    bank((pr) => {
      const a = pr.archive ?? { filed: [], heard: 0, crates: 0 };
      return grantPieces({ ...pr, score: pr.score + points, archive: filed && !a.filed.includes(filed) ? { ...a, filed: [...a.filed, filed] } : a }, pieces).pr;
    });
  };
  const settle = () => {
    const clean = slips === 0;
    const got = { points: clean ? POINTS.clean : POINTS.filed, pieces: clean ? PIECES.clean : PIECES.filed };
    setHome(true);
    setOut(null);
    setLast(got);
    if (clean) setCleanCount((x) => x + 1);
    pay(got.points, got.pieces, work.id);
    sound("seal");
    const all = cab.byMaker.get(work.creator)!;
    setBubble(all.length === 1 ? `A new folder: ${under(work.creator).tab}. Somebody has to be first.` : null);
    if (n === 2 && find) setFound("there");
  };
  const place = (maker: string, gap: number) => {
    if (home) return;
    const key = `${maker}${gap}`;
    if (!slip) return setOut({ key, text: "What is it, dear? The catalogue first." });
    if (maker !== work.creator) {
      wrong();
      return setOut({ key, text: "Somebody else’s folder, I think." });
    }
    const list = inFolder(maker);
    const prev = list[gap - 1];
    const next = list[gap];
    if ((!prev || prev.year <= work.year) && (!next || next.year >= work.year)) return settle();
    wrong();
    setOut({ key, text: "It does not sit flat there. Look at the years." });
  };
  const newFolder = () => {
    if (home) return;
    if (!slip) return setOut({ key: "new", text: "For whom, dear? The catalogue first." });
    if (under(work.creator).letter === drawer && !folders.includes(work.creator)) return settle();
    wrong();
    setOut({ key: "new", text: folders.includes(work.creator) ? "There is a folder for them already. Look again, dear." : "Not in this drawer, I think." });
  };
  const rescue = () => {
    setStrayHome(true);
    pay(POINTS.stray, PIECES.stray);
    sound("treasure");
    setBubble(`Well, I never. ${stray!.card.title}. I have been looking for that one since before the quiet.`);
  };
  const openDrawer = (l: string | null) => {
    setDrawer(l);
    setFolder(null);
    setOut(null);
    sound(l ? "books" : "page");
  };
  const next = () => {
    if (n + 1 >= crate.length) {
      setEnd(true);
      finish((pr) => ({
        pr: { ...pr, expeditions: pr.expeditions + 1, standing: clampStanding(pr.standing + (cleanCount >= 4 ? 2 : 1)), archive: { ...(pr.archive ?? before), crates: (pr.archive ?? before).crates + 1 } } as Progress,
        result: null,
      }));
      sound("chime");
      return;
    }
    setN(n + 1);
    setHome(false);
    setSeen(false);
    setSlip(null);
    setFolder(null);
    setDrawer(null);
    setOut(null);
    setNote(null);
    setSlips(0);
    setBubble(null);
    if (found === "there") setFound("no");
    sound("place");
  };

  const rows = useMemo(() => cab.index.filter((c) => tabOf(c) === tab), [cab, tab]);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.scrollTo(0, 0);
  }, [tab]);

  if (end)
    return (
      <div className="mw-ar is-end">
        <div className="mw-ar-paper">
          <div className="mw-kicker">THE ARCHIVE</div>
          <h2 ref={focusOnMount} tabIndex={-1}>The crate is empty</h2>
          <p>
            {crate.length} works are where they belong{strayHome ? ", and one more that had been lost for years" : ""}.
          </p>
          <p className="mw-ar-sum">
            <b>+{gain.points}</b> points <i /> <b>{gain.pieces}</b> puzzle pieces for the Gallery
          </p>
          <ul className="mw-ar-homes">
            {crate.map((c) => (
              <li key={c.id}>
                <WorkArt kind={c.kind} title={c.title} creator={c.creator} year={c.year} genre={c.genre} />
                <span>{under(c.creator).tab}</span>
              </li>
            ))}
          </ul>
          {heard.length > 0 && (
            <div className="mw-ar-heard">
              <h3>Overheard today</h3>
              {heard.map((h) => <p key={h}>{h}</p>)}
            </div>
          )}
          <div className="mw-ar-go">
            <button type="button" className="mw-btn" onClick={onNext}>Bring the next crate</button>
            <button type="button" className="mw-btn-ghost" onClick={onGallery}>Place pieces in the Gallery</button>
            <button type="button" className="mw-btn-ghost" onClick={onStudy}>Back to the Study</button>
          </div>
        </div>
      </div>
    );

  return (
    <div className="mw-ar" data-step={step}>
      <section className="mw-ar-cabinet" aria-label="The cabinet">
        <div className="mw-ar-cornice">
          <h2>The Archive</h2>
          <div className="mw-ar-count" role="img" aria-label={`Work ${n + 1} of ${crate.length}`}>
            {crate.map((c, i) => <i key={c.id} className={i < n || (i === n && home) ? "in" : i === n ? "now" : ""} />)}
          </div>
        </div>
        <div className="mw-ar-fronts">
          {LETTERS.map((l) => (
            <button type="button" key={l} aria-pressed={drawer === l} disabled={home} onClick={() => openDrawer(drawer === l ? null : l)} aria-label={`Drawer ${l}`}>
              <span>{l}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mw-ar-desk" aria-label="On the desk">
        <div className="mw-ar-thing">
          {home ? (
            <div className="mw-ar-reveal" key={work.id}>
              <WorkArt kind={work.kind} title={work.title} creator={work.creator} year={work.year} genre={work.genre} />
            </div>
          ) : (
            <Lens key={work.id} work={work} onRead={read} />
          )}
        </div>
        <div className={`mw-ar-slip${home ? " is-home" : ""}`}>
          <p>{home || seen ? work.title : <em>Read the label</em>}</p>
          <p>{home || slip ? work.creator : seen ? <em>Look it up in the book</em> : ""}</p>
          <p className="y">
            <span>{home || slip ? work.year : ""}</span>
            <small>{home ? `+${last.points} · ${last.pieces} piece${last.pieces === 1 ? "" : "s"}` : seen ? THING[work.kind] : ""}</small>
          </p>
          {home && <div className="mw-ar-filed">Filed</div>}
          {home && (
            <button type="button" className="mw-ar-next" onClick={next}>
              {n + 1 < crate.length ? "The next one" : "The crate is empty"}
            </button>
          )}
        </div>
      </section>

      <section className="mw-ar-book" aria-label="The catalogue" aria-hidden={!!drawer} inert={!!drawer}>
        <div className="mw-ar-page">
          <div className="mw-ar-pagehead">
            <h3>Catalogue of titles</h3>
            <b>{tab}</b>
          </div>
          <ul ref={list} key={tab}>
            {rows.map((c) => (
              <li key={c.id}>
                <button type="button" className={slip?.id === c.id ? "on" : note?.id === c.id ? "no" : ""} onClick={() => copy(c)}>
                  <WorkArt variant="tile" kind={c.kind} title={c.title} creator={c.creator} genre={c.genre} />
                  <b>{c.title}</b>
                  <i />
                  <span>{c.creator}</span>
                  <u>{c.year}</u>
                  {note?.id === c.id && <em role="status">{note.text}</em>}
                </button>
              </li>
            ))}
            {rows.length === 0 && <li className="none">Nothing under that letter.</li>}
          </ul>
        </div>
        <Thumb tab={tab} onTab={setTab} />
      </section>

      {drawer && (
        <section className="mw-ar-drawer" key={drawer} aria-label={`Drawer ${drawer}`}>
          <div className="mw-ar-inside">
            {found === "there" && find && (
              <button type="button" className="mw-ar-found" onClick={() => { setFound("open"); setHeard((h) => [...h, `${find.what}: ${find.text}`]); sound("page"); }}>
                Something has slipped between the folders
              </button>
            )}
            {found === "open" && find && (
              <div className="mw-ar-letter">
                <small>{find.what}</small>
                <p>{find.text}</p>
                <button type="button" onClick={() => setFound("kept")}>Put it back</button>
              </div>
            )}
            {folders.length === 0 && <p className="mw-ar-bare">An empty drawer. For now.</p>}
            {folders.map((m, k) => {
              const open = folder === m;
              const cards = open ? inFolder(m) : [];
              const gap = (i: number) => {
                const is = out?.key === `${m}${i}`;
                return (
                  <button type="button" key={`g${i}`} className={`mw-ar-gap${is ? " is-out" : ""}`} onClick={() => place(m, i)} aria-label={`Put it here${cards[i - 1] ? `, after ${cards[i - 1].title} (${cards[i - 1].year})` : ", first"}`}>
                    <span>{is ? out!.text : "put it here"}</span>
                  </button>
                );
              };
              return (
                <div key={m} className={`mw-ar-folder p${k % 3}${open ? " open" : ""}`}>
                  <button type="button" className="mw-ar-tab" aria-expanded={open} onClick={() => { setFolder(open ? null : m); setOut(null); }}>
                    <span>{under(m).tab}</span>
                  </button>
                  {open && (
                    <div className="mw-ar-cards">
                      {!home && gap(0)}
                      {cards.map((c, i) => (
                        <React.Fragment key={c.id}>
                          {stray && !strayHome && c.id === stray.card.id && m === stray.host ? (
                            <button type="button" className="mw-ar-card stray" onClick={rescue}>
                              <b>{c.year}</b>
                              <span>{c.title}<em>{c.creator}</em></span>
                            </button>
                          ) : (
                            <div className={`mw-ar-card${home && c.id === work.id ? " just" : ""}`}>
                              <b>{c.year}</b>
                              <span>{c.title}</span>
                            </div>
                          )}
                          {!home && gap(i + 1)}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {!home && (
              <button type="button" className={`mw-ar-new${out?.key === "new" ? " is-out" : ""}`} onClick={newFolder}>
                {out?.key === "new" ? out.text : "No folder for them? Write a new tab"}
              </button>
            )}
          </div>
          <div className="mw-ar-front">
            <button type="button" onClick={() => openDrawer(null)} disabled={home}>Close the drawer</button>
            <b>{drawer}</b>
            <i />
          </div>
        </section>
      )}

      <div className={`mw-ar-wren${newStory ? " has-news" : ""}`}>
        <button type="button" className="mw-ar-face" onClick={ask} aria-label={newStory ? "Miss Wren has something to tell you" : "Ask Miss Wren"}>
          <WrenPortrait size={ctx.compact ? 46 : 96} />
          {newStory && <span aria-hidden="true">…</span>}
        </button>
        <div className="mw-ar-says" role="status">
          {bubble ? (
            <p key={bubble} onClick={() => setBubble(null)}>{bubble}</p>
          ) : (
            <small key="hint">{newStory ? "Miss Wren has something to tell you" : "Ask Miss Wren"}</small>
          )}
        </div>
      </div>
    </div>
  );
}
