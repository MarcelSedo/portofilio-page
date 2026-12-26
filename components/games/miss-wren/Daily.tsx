"use client";

// The Daily Folio: one wrapped parcel a day, the same for everyone. Guess the work inside from Miss
// Wren's "warmer, colder" notes, then choose which reading of it a patron should accept. The browser
// sends its guesses to the server, which replays them before posting a score.

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KIND_INFO, type Card } from "./data";
import { fmtNum, grantPieces, type Ctx } from "./core";
import { clampStanding } from "./standing";
import { folioNumber, londonDate, msToNextFolio } from "./folio";
import { MAX_GUESSES, READING_POINTS, WARM_YEARS, betterThan, clues, deduced, feedback, guessable, mysteryFor, scoreMystery, shareMystery, type Feedback, type MysteryOutcome } from "./mystery";
import { sharePng, type ShareFacts } from "./share";
import { WrenPortrait } from "./scenes";
import { WorkArt } from "./art";

const LOCAL_KEY = "miss-wren-daily";

interface Last {
  date: string;
  points: number;
  solved?: boolean;
  tries?: number;
  readingRight?: boolean | null;
  rows?: Feedback[];
  rank?: number;
  total?: number;
  posted: boolean;
}
interface Local {
  playerId: string;
  nickname: string;
  last?: Last;
  /** an unfinished parcel: the guesses so far */
  open?: { date: string; guesses: string[] };
}
interface BoardRow {
  rank: number;
  name: string;
  points: number;
  me: boolean;
}
interface Board {
  date: string;
  number: number;
  total: number;
  top: BoardRow[];
  me: { rank: number; points: number } | null;
  streak?: number;
}

function loadLocal(): Local {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const v = JSON.parse(raw) as Local;
      if (v.playerId) return v;
    }
  } catch {
    /* storage unavailable */
  }
  const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return { playerId: id, nickname: "" };
}
function saveLocal(v: Local) {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}

async function call<T>(url: string, body?: unknown): Promise<{ ok: boolean; status: number; data: T & { error?: string; field?: string } }> {
  try {
    const res = await fetch(url, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "The post office is closed tonight." } as T & { error?: string } };
  }
}

function countdown(ms: number) {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h} h ${String(m).padStart(2, "0")} min`;
}

type Phase = "lobby" | "guessing" | "reading" | "sending" | "result";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const HEAT_WORD = { hit: "right", warm: "close", cold: "no" } as const;

export function Daily({ ctx, deck, api }: { ctx: Ctx; deck: Card[]; api: string | null }) {
  const { compact, say } = ctx;
  const [local, setLocal] = useState<Local | null>(null);
  const [date] = useState(() => londonDate());
  const today = useMemo(() => mysteryFor(deck, date), [deck, date]);
  const target = today.card;
  const catalogue = useMemo(() => guessable(deck), [deck]);
  const byId = useMemo(() => new Map(catalogue.map((c) => [c.id, c])), [catalogue]);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [board, setBoard] = useState<Board | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [practice, setPractice] = useState(false);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [reading, setReading] = useState<number | null>(null);
  const [posted, setPosted] = useState<(Last & { streak?: number }) | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, setNow] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const l = loadLocal();
    saveLocal(l);
    setLocal(l);
    setName(l.nickname);
  }, []);
  useEffect(() => {
    const id = window.setInterval(() => setNow((n) => n + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  const refreshBoard = useCallback(async () => {
    if (!api || !local) return;
    const r = await call<Board>(`${api}/board?date=${date}&playerId=${encodeURIComponent(local.playerId)}`);
    if (r.ok) setBoard(r.data);
  }, [api, local, date]);
  useEffect(() => {
    void refreshBoard();
  }, [refreshBoard]);

  const playedToday = !!local?.last && local.last.date === date;
  const halfDone = !!local?.open && local.open.date === date && local.open.guesses.length > 0 && !playedToday;

  const keep = (next: Local) => {
    saveLocal(next);
    setLocal(next);
  };

  /* ------------------------------------------------------------------ opening the parcel */

  const begin = async () => {
    if (!local) return;
    setError(null);
    const nick = name.trim();
    if (nick.length < 2) return setError("Please sign your name first: two letters at least.");
    const next = { ...local, nickname: nick };
    keep(next);
    const resume = next.open?.date === date ? next.open.guesses.filter((id) => byId.has(id)) : [];
    if (!api) {
      setPractice(true);
      setGuesses(resume);
      setPhase("guessing");
      return;
    }
    setBusy(true);
    const r = await call<{ status: string; result?: Last }>(`${api}/start`, { playerId: local.playerId });
    setBusy(false);
    if (!r.ok) {
      setError(`${r.data.error ?? "The post office is closed."} You can still open today’s parcel for practice; the score will not be posted.`);
      return;
    }
    if (r.data.status === "played" && r.data.result) {
      keep({ ...next, last: { ...r.data.result, date, posted: true }, open: undefined });
      await refreshBoard();
      return;
    }
    setPractice(false);
    setGuesses(resume);
    const solvedOrSpent = resume.includes(target.id) || resume.length >= MAX_GUESSES;
    setPhase(solvedOrSpent ? "reading" : "guessing");
  };

  /* ------------------------------------------------------------------ guessing */

  const guessed = guesses.map((id) => byId.get(id)).filter((c): c is Card => !!c);
  const rows = guessed.map((g) => feedback(g, target));
  const solved = rows.some((r) => r.hit);
  const wrong = rows.filter((r) => !r.hit).length;
  const known = deduced(target, guessed);
  const slipped = clues(target, wrong);

  const matches = useMemo(() => {
    const q = norm(query);
    if (q.length < 2) return [];
    const taken = new Set(guesses);
    const scored: { c: Card; s: number }[] = [];
    for (const c of catalogue) {
      if (taken.has(c.id)) continue;
      const t = norm(c.title);
      const m = norm(c.creator);
      const s = t.startsWith(q) ? 3 : t.includes(q) ? 2 : m.includes(q) ? 1 : 0;
      if (s) scored.push({ c, s });
    }
    return scored.sort((a, b) => b.s - a.s || b.c.fame - a.c.fame).slice(0, 12).map((x) => x.c);
  }, [query, catalogue, guesses]);

  const guess = (c: Card) => {
    if (phase !== "guessing") return;
    const next = [...guesses, c.id];
    setGuesses(next);
    setQuery("");
    setActive(0);
    if (local) keep({ ...local, open: { date, guesses: next } });
    const f = feedback(c, target);
    if (f.hit) {
      ctx.sound("chime");
      say(next.length === 1 ? "At the first guess! I shall have to wrap them more tightly." : `${c.title}. There it is, dear: the string comes off.`);
      setPhase("reading");
      return;
    }
    ctx.sound(f.year === "warm" || f.kind === "hit" ? "right" : "wrong");
    if (next.length >= MAX_GUESSES) {
      say(`Out of guesses. It was ${target.title}, dear. Never mind: the patron still wants your opinion.`);
      setPhase("reading");
      return;
    }
    const yearLine = f.year === "warm" ? `Warm: ${f.dir}, but within ${WARM_YEARS} years.` : `Cold: much ${f.dir}.`;
    const kindLine = f.kind === "hit" ? `Right kind, too.` : `And not ${KIND_INFO[c.kind].label.toLowerCase()}.`;
    const makerLine = f.maker === "hit" ? " Right maker! Wrong work." : "";
    say(`${yearLine} ${kindLine}${makerLine}`);
    inputRef.current?.focus({ preventScroll: true });
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(matches.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && matches[active]) {
      e.preventDefault();
      guess(matches[active]);
    } else if (e.key === "Escape") setQuery("");
  };

  /* ------------------------------------------------------------------ the reading, and posting */

  const choose = (i: number) => {
    if (reading !== null) return;
    setReading(i);
    const ok = i === today.right;
    ctx.sound(ok ? "clink" : "page");
    say(ok ? "Exactly what she hoped to hear. She will tell all her friends." : "Not that one, dear. The one in green is what most of the critics would say.");
  };

  const post = async () => {
    if (!local || reading === null) return;
    const outcome: MysteryOutcome = scoreMystery(deck, date, { guesses, reading });
    ctx.finish((pr) => {
      const standing = clampStanding(pr.standing + (outcome.solved && !practice ? 2 : 0));
      const g = grantPieces({ ...pr, expeditions: pr.expeditions + 1, score: pr.score + outcome.points, standing }, practice ? 0 : outcome.solved ? 10 : 4);
      const parts = [g.given ? `${g.given} puzzle piece${g.given > 1 ? "s" : ""} for the Gallery.` : "", standing > pr.standing ? "The Home's good name rises a little." : ""].filter(Boolean);
      return { pr: g.pr, result: null, note: parts.length ? parts.join(" ") : undefined };
    });
    const mine: Last = { date, points: outcome.points, solved: outcome.solved, tries: outcome.tries, readingRight: outcome.readingRight, rows: outcome.rows, posted: false };
    if (practice || !api) {
      setPosted(mine);
      setPhase("result");
      return;
    }
    setPhase("sending");
    const r = await call<{ result: Last; streak: number; board: Board }>(`${api}/submit`, { playerId: local.playerId, date, nickname: local.nickname, moves: { guesses, reading } });
    if (r.ok) {
      const b = r.data.board;
      const last: Last = { ...mine, points: r.data.result.points, rank: b.me?.rank, total: b.total, posted: true };
      keep({ ...local, last, open: undefined });
      setBoard({ ...b, streak: r.data.streak });
      setPosted({ ...last, streak: r.data.streak });
    } else {
      keep({ ...local, last: mine, open: undefined });
      setError(r.data.error ?? "The score could not be posted.");
      setPosted(mine);
    }
    setPhase("result");
  };

  /* ------------------------------------------------------------------ sharing: a picture and a line of squares */
  const shareFacts = () => {
    const last = posted ?? local?.last;
    if (!last?.rows) return null;
    const rank = last.rank ?? board?.me?.rank;
    const total = last.total ?? board?.total;
    const better = betterThan(rank, total);
    const url = typeof window !== "undefined" ? window.location.href.split("#")[0] : undefined;
    const text = shareMystery(date, { points: last.points, solved: !!last.solved, tries: last.tries ?? 0, rows: last.rows }, better, url);
    const facts: ShareFacts = { number: folioNumber(date), tries: last.tries ?? 0, solved: !!last.solved, max: MAX_GUESSES, points: last.points, better, rows: last.rows };
    return { text, facts };
  };
  const [sharing, setSharing] = useState(false);
  const share = async () => {
    const f = shareFacts();
    if (!f) return;
    setSharing(true);
    try {
      const png = await sharePng(f.facts);
      const file = png ? new File([png], `miss-wren-folio-${f.facts.number}.png`, { type: "image/png" }) : null;
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: f.text });
      } else if (navigator.share && compact) {
        await navigator.share({ text: f.text });
      } else {
        await navigator.clipboard.writeText(f.text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2400);
      }
    } catch {
      /* the player closed the share sheet */
    } finally {
      setSharing(false);
    }
  };
  const savePicture = async () => {
    const f = shareFacts();
    if (!f) return;
    const png = await sharePng(f.facts);
    if (!png) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(png);
    a.download = `miss-wren-folio-${f.facts.number}.png`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  /* ================================================================== views */
  const n = folioNumber(date);
  const longDate = new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const shown = posted ?? (playedToday ? local?.last : null);
  const opened = phase === "reading" || phase === "sending" || (phase === "result" && !!shown) || (phase === "lobby" && !!shown);
  const streak = posted?.streak ?? board?.streak;

  const medal = (rank: number) =>
    rank <= 3 ? (
      <svg className="mw-reg-medal" viewBox="0 0 24 30" aria-label={["Gold", "Silver", "Bronze"][rank - 1]}>
        <path d="M6 0 L10 12 L14 12 L18 0 Z" fill={["#8c2323", "#1f3a5c", "#2f5a3a"][rank - 1]} />
        <path d="M10 0 H14 L13 12 H11 Z" fill="#f4ead2" opacity=".7" />
        <circle cx="12" cy="19" r="9" fill={["#e9c46a", "#d4d8dc", "#c98a4a"][rank - 1]} stroke={["#8a6225", "#7d858c", "#7a4a1e"][rank - 1]} strokeWidth="1.5" />
        <text x="12" y="23" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="Georgia, serif" fill="#1a120a">
          {rank}
        </text>
      </svg>
    ) : (
      <span className="mw-reg-rank">{rank}.</span>
    );

  const boardView = (
    <section className="mw-reg-page mw-reg-right" aria-label="Today’s leaderboard">
      <h3>The Register of Keepers</h3>
      <div className="mw-reg-sub">
        Folio No. {n}
        {board ? ` · ${fmtNum(board.total)} ${board.total === 1 ? "keeper has" : "keepers have"} signed` : ""}
      </div>
      {!api ? (
        <p className="mw-reg-quiet">The register is kept on the website. Here the folio is for practice.</p>
      ) : !board ? (
        <p className="mw-reg-quiet">Sending for the register…</p>
      ) : board.top.length === 0 ? (
        <p className="mw-reg-quiet">The page is still blank. The first name in today’s register could be yours.</p>
      ) : (
        <ol className="mw-reg-list">
          {board.top.map((r) => (
            <li key={r.rank} className={r.me ? "is-me" : undefined}>
              {medal(r.rank)}
              <span className="n">{r.name}</span>
              <span className="dots" aria-hidden="true" />
              <span className="p">{fmtNum(r.points)}</span>
            </li>
          ))}
          {board.me && board.me.rank > board.top.length && (
            <li className="is-me is-gap">
              {medal(board.me.rank)}
              <span className="n">{local?.nickname || "You"}</span>
              <span className="dots" aria-hidden="true" />
              <span className="p">{fmtNum(board.me.points)}</span>
            </li>
          )}
        </ol>
      )}
      <div className="mw-reg-folio" aria-hidden="true">
        — {n * 2} —
      </div>
    </section>
  );


  const yearText = (lo: number, hi: number) =>
    lo === hi ? String(lo) : lo === -Infinity && hi === Infinity ? "?" : lo === -Infinity ? `before ${hi}` : hi === Infinity ? `after ${lo}` : `${lo} – ${hi}`;
  const shownKnown = opened ? deduced(target, [target]) : known;
  const wrongNow = opened ? 99 : wrong;
  const kindText = shownKnown.kind ? KIND_INFO[shownKnown.kind].label : shownKnown.notKinds.size ? `not ${[...shownKnown.notKinds].map((k) => KIND_INFO[k].label).join(", ")}` : "?";
  const chips: { label: string; value: string; tone: "hit" | "plain" | "clue" | "wait" }[] = [
    { label: "KIND", value: kindText, tone: shownKnown.kind ? "hit" : "plain" },
    { label: "YEARS", value: yearText(shownKnown.lo, shownKnown.hi), tone: "plain" },
    { label: "THE DECADE", value: wrongNow >= 2 ? `${Math.floor(target.year / 10) * 10}s` : "after 2 tries", tone: wrongNow >= 2 ? "clue" : "wait" },
    { label: "INITIALS", value: wrongNow >= 4 ? (slipped.find((c) => c.label.includes("INITIALS"))?.value ?? clues(target, 4)[1]?.value ?? "") : "after 4 tries", tone: wrongNow >= 4 ? "clue" : "wait" },
  ];
  const knownCard = (
    <section className="mw-fol-known" aria-label="What you know so far">
      <h3>WHAT YOU KNOW SO FAR</h3>
      <dl>
        {chips.map((c) => (
          <div key={c.label}>
            <dt>{c.label}</dt>
            <dd className={`is-${c.tone}`}>{c.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
  const parcelArt = (
    <svg className="mw-fol-parcel-art" viewBox="0 0 300 210" role="img" aria-label="Today's parcel, wrapped in brown paper and string, sealed with Miss Wren's W">
      <defs>
        <pattern id="mw-kraft" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#b48a58" />
          <path d="M0 6L6 0" stroke="#a37848" strokeWidth=".8" />
        </pattern>
      </defs>
      <rect x="10" y="14" width="280" height="184" rx="6" fill="url(#mw-kraft)" stroke="#6e4d24" strokeWidth="2" />
      <path d="M10 62L150 14L290 62" fill="none" stroke="#7d5a32" strokeWidth="1.4" opacity=".55" />
      <path d="M150 14V198M10 106H290" stroke="#efe4c8" strokeWidth="6" />
      <path d="M150 14V198M10 106H290" stroke="#a89878" strokeWidth="1" strokeDasharray="3 3" />
      <path d="M150 106C118 72 100 90 126 106C100 122 118 140 150 106C182 72 200 90 174 106C200 122 182 140 150 106" fill="none" stroke="#efe4c8" strokeWidth="4.5" />
      <circle cx="150" cy="106" r="17" fill="#8c2323" stroke="#5e1515" strokeWidth="2" />
      <text x="150" y="112" textAnchor="middle" fontSize="16" fontWeight="700" fontFamily="Georgia, serif" fill="#f2d58a">
        W
      </text>
      <g transform="rotate(9 246 44)">
        <rect x="212" y="30" width="70" height="28" fill="none" stroke="#8c2323" strokeWidth="2.5" />
        <text x="247" y="50" textAnchor="middle" fontSize="17" fontWeight="700" fontFamily="Georgia, serif" fill="#8c2323">
          No. {n}
        </text>
      </g>
    </svg>
  );
  const parcel = opened ? (
    <div className="mw-fol-work">
      <WorkArt title={target.title} creator={target.creator} kind={target.kind} press className="mw-fol-art" />
      <div className="mw-kicker">
        {KIND_INFO[target.kind].label.toUpperCase()} · {target.year}
      </div>
      <h3>{target.title}</h3>
      <p>{target.creator}</p>
    </div>
  ) : (
    parcelArt
  );

  const wrenLine = (
    <div className="mw-fol-wren" role="status">
      <WrenPortrait size={compact ? 38 : 46} />
      <p>{ctx.wrenSays ?? (phase === "lobby" ? "It came this morning, dear. I haven’t peeked. Much." : phase === "guessing" ? "Type a title or a maker. I shall say if you are warm." : "")}</p>
    </div>
  );

  const tile = (label: string, heat: Feedback["kind"], text: React.ReactNode, aria: string) => (
    <span className={`mw-fol-tile is-${heat}`} aria-label={`${label}: ${aria}`}>
      <small>{label}</small>
      <b>{text}</b>
    </span>
  );
  const ICON_OK = (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  const ICON_NO = (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M3 3l8 8M11 3l-8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
  const guessRows = (
    <ol className="mw-fol-rows" aria-label="Your guesses">
      {Array.from({ length: MAX_GUESSES }, (_, i) => {
        const g = guessed[i];
        const f = rows[i];
        if (!g || !f)
          return (
            <li key={i} className="is-empty">
              <span className="mw-fol-num">{i + 1}</span>
            </li>
          );
        const arrow = f.dir === "later" ? " ↑" : f.dir === "earlier" ? " ↓" : "";
        return (
          <li key={i} className={f.hit ? "is-hit" : undefined}>
            <span className="mw-fol-num">{i + 1}</span>
            <span className="mw-fol-guess">
              <b>{g.title}</b>
              <i>{g.creator}</i>
            </span>
            {tile("KIND", f.kind, f.kind === "hit" ? ICON_OK : ICON_NO, HEAT_WORD[f.kind])}
            {tile("YEAR", f.year, `${g.year}${arrow}`, `${g.year}, ${f.dir === "same" ? "exact" : `the work is ${f.dir}`}, ${HEAT_WORD[f.year]}`)}
            {tile("MAKER", f.maker, f.maker === "hit" ? ICON_OK : ICON_NO, HEAT_WORD[f.maker])}
          </li>
        );
      })}
    </ol>
  );
  const legend = (
    <p className="mw-fol-legend" aria-hidden="true">
      <span>
        <i className="is-hit" /> RIGHT
      </span>
      <span>
        <i className="is-warm" /> WITHIN {WARM_YEARS} YEARS
      </span>
      <span>
        <i className="is-cold" /> NO
      </span>
      <span>↑ LATER · ↓ EARLIER</span>
    </p>
  );

  const search = (
    <div className="mw-fol-search">
      <div className="mw-fol-search-top">
        <label htmlFor="mw-fol-q">YOUR GUESS</label>
        <span>
          {MAX_GUESSES - guesses.length} OF {MAX_GUESSES} {compact ? "LEFT" : "TRIES LEFT"}
        </span>
      </div>
      <div className="mw-fol-search-row">
        <div className="mw-fol-field">
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <circle cx="9.5" cy="9.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M14.5 14.5l5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <input
            id="mw-fol-q"
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKey}
            placeholder={compact ? "Title or maker…" : "A title or a maker: Ophelia, Dickens…"}
            autoComplete="off"
            role="combobox"
            aria-expanded={matches.length > 0}
            aria-controls="mw-fol-list"
            aria-activedescendant={matches[active] ? `mw-fol-o-${matches[active].id}` : undefined}
          />
        </div>
        <button type="button" className="mw-fol-go" disabled={!matches[active]} onClick={() => matches[active] && guess(matches[active])}>
          GUESS
        </button>
      </div>
      {matches.length > 0 && (
        <ul id="mw-fol-list" role="listbox" className="mw-fol-list">
          {matches.map((c, i) => (
            <li
              key={c.id}
              id={`mw-fol-o-${c.id}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? "is-active" : undefined}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                guess(c);
              }}
            >
              <b>{c.title}</b>
              <i>
                {c.creator} · {KIND_INFO[c.kind].label}
              </i>
            </li>
          ))}
        </ul>
      )}
      {query.trim().length >= 2 && matches.length === 0 && <p className="mw-fol-none">Nothing by that name in the catalogue, dear.</p>}
    </div>
  );

  const readingCard = (
    <section className="mw-fol-card mw-fol-reading" aria-labelledby="mw-fol-rq">
      <div className="mw-fol-label">A PATRON WRITES · +{READING_POINTS} FOR THE RIGHT ONE</div>
      <h3 id="mw-fol-rq">“I am told {target.title} is about something. Which reading should I accept?”</h3>
      <div className="mw-fol-opts">
        {today.readings.map((text, i) => {
          const state = reading === null ? "" : i === today.right ? " is-right" : i === reading ? " is-wrong" : " is-dim";
          return (
            <button key={i} type="button" className={`mw-fol-opt${state}`} onClick={() => choose(i)} aria-disabled={reading !== null}>
              {text}
            </button>
          );
        })}
      </div>
      {reading !== null && (
        <button type="button" className="mw-fol-go is-wide" onClick={() => void post()}>
          {practice || !api ? "CLOSE THE PARCEL →" : "SIGN THE REGISTER →"}
        </button>
      )}
    </section>
  );

  const better = shown ? betterThan(shown.rank ?? board?.me?.rank, shown.total ?? board?.total) : null;
  const resultCard = shown && (
    <section className="mw-fol-card mw-fol-result">
      <div className="mw-fol-label">{longDate.toUpperCase()}</div>
      {phase === "sending" ? (
        <h2>Posting your folio…</h2>
      ) : (
        <>
          <div className="mw-fol-score">
            <b>
              {shown.solved ? shown.tries : "X"}
              <small>/{MAX_GUESSES}</small>
            </b>
            {shown.rows && (
              <span className="mw-fol-share-grid" aria-hidden="true">
                {shown.rows.map((r, i) => (
                  <span key={i}>
                    <i className={`is-${r.kind}`} />
                    <i className={`is-${r.year}`} />
                    <i className={`is-${r.maker}`} />
                  </span>
                ))}
              </span>
            )}
          </div>
          <p className="mw-fol-what">
            {shown.solved ? "Unwrapped: " : "It was "}
            <b>{target.title}</b>, {target.creator}
          </p>
          <p className="mw-fol-points">
            {fmtNum(shown.points)} points
            {better !== null && <span className="mw-fol-better">BETTER THAN {better}% OF KEEPERS</span>}
          </p>
          {shown.readingRight !== undefined && shown.readingRight !== null && <p className="mw-fol-quiet">The patron’s reading: {shown.readingRight ? "accepted ✓" : "not the one ✗"}</p>}
          {error && <p className="mw-daily-error">{error}</p>}
          {practice && <p className="mw-fol-quiet">A practice parcel: the score was not posted.</p>}
          {shown.rows && (
            <div className="mw-fol-actions">
              <button type="button" className="mw-fol-go" onClick={() => void share()} disabled={sharing}>
                {copied ? "COPIED ✓" : sharing ? "WRAPPING…" : "SHARE"}
              </button>
              <button type="button" className="mw-fol-ghost" onClick={() => void savePicture()}>
                SAVE PICTURE
              </button>
            </div>
          )}
          <p className="mw-fol-quiet">
            Next parcel in {countdown(msToNextFolio())}
            {streak ? ` · streak ${streak} ${streak === 1 ? "evening" : "evenings"}` : ""}
          </p>
        </>
      )}
    </section>
  );

  const steps = [
    ["Guess the work", `One famous British work is wrapped inside. Type a title or a maker: ${MAX_GUESSES} tries.`],
    ["Follow the colours", "Each guess says if the kind and the maker are right, and whether the year is later or earlier."],
    ["Answer the patron", `Once it is open, choose which reading of it she should accept. +${READING_POINTS} points.`],
  ];
  const lobby = (
    <section className="mw-fol-card mw-fol-lobby" aria-labelledby="mw-fol-lobby-h">
      <h2 id="mw-fol-lobby-h">A parcel has come for the Home</h2>
      <ol className="mw-fol-steps">
        {steps.map(([t, d], i) => (
          <li key={t}>
            <span className="mw-fol-step-n">{i + 1}</span>
            <span>
              <b>{t}</b>
              {!compact && <i>{d}</i>}
            </span>
          </li>
        ))}
      </ol>
      <div className="mw-fol-name">
        <label htmlFor="mw-fol-nick">YOUR NAME FOR TODAY’S KEEPERS</label>
        <div className="mw-fol-search-row">
          <input id="mw-fol-nick" className="mw-fol-input" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="nickname" onKeyDown={(e) => e.key === "Enter" && void begin()} />
          <button type="button" className="mw-fol-go" disabled={busy} onClick={() => void begin()}>
            {busy ? "FETCHING THE SCISSORS…" : halfDone ? "CARRY ON →" : "UNTIE THE STRING →"}
          </button>
        </div>
        <p className="mw-fol-quiet">2 to 20 letters. Shown on today’s list; no account, no email.</p>
      </div>
      {error && <p className="mw-daily-error">{error}</p>}
      {error && error.includes("practice") && (
        <button
          type="button"
          className="mw-fol-ghost"
          onClick={() => {
            setError(null);
            setPractice(true);
            setGuesses(local?.open?.date === date ? local.open.guesses : []);
            setPhase("guessing");
          }}
        >
          OPEN IT FOR PRACTICE
        </button>
      )}
    </section>
  );

  const keepers = (
    <section className="mw-fol-card mw-fol-keepers" aria-label="Today’s keepers">
      <h3>Today’s keepers</h3>
      <p className="mw-fol-quiet">{!api ? "The list is kept on the website; here the parcel is for practice." : !board ? "Sending for the list…" : board.total ? `${fmtNum(board.total)} have opened the parcel` : "Nobody yet. The first name today could be yours."}</p>
      {board && board.top.length > 0 && (
        <ol>
          {board.top.slice(0, compact ? 5 : 9).map((r) => (
            <li key={r.rank} className={r.me ? "is-me" : undefined}>
              {medal(r.rank)}
              <span className="n">{r.name}</span>
              <span className="p">{fmtNum(r.points)}</span>
            </li>
          ))}
          {board.me && board.me.rank > (compact ? 5 : 9) && (
            <li className="is-me is-gap">
              {medal(board.me.rank)}
              <span className="n">{local?.nickname || "You"} (you)</span>
              <span className="p">{fmtNum(board.me.points)}</span>
            </li>
          )}
        </ol>
      )}
    </section>
  );

  const middle =
    phase === "lobby" ? (
      playedToday ? (
        resultCard
      ) : (
        lobby
      )
    ) : phase === "guessing" ? (
      <>
        {search}
        {legend}
        {guessRows}
      </>
    ) : phase === "reading" ? (
      readingCard
    ) : (
      resultCard
    );

  return (
    <div className={`mw-fol${compact ? " is-compact mw-c-page" : ""} is-${phase}`}>
      <header className="mw-fol-head">
        <div className="mw-fol-plate">
          <span>THE DAILY FOLIO</span>
          <b>No. {n}</b>
        </div>
        {!compact && <span className="mw-fol-date">{longDate} · the same parcel for everyone</span>}
        <span className="mw-fol-spacer" />
        {streak ? (
          <span className="mw-fol-chip">
            STREAK <b>{streak}</b>
          </span>
        ) : null}
        {!compact && <span className="mw-fol-chip">NEXT PARCEL IN {countdown(msToNextFolio()).toUpperCase()}</span>}
      </header>
      <div className="mw-fol-grid">
        <aside className="mw-fol-left">
          {(!compact || phase === "lobby" || opened) && <div className="mw-fol-parcel">{parcel}</div>}
          {(phase !== "lobby" || opened) && knownCard}
        </aside>
        <main className="mw-fol-mid">
          {wrenLine}
          {middle}
        </main>
        <aside className="mw-fol-right">{keepers}</aside>
      </div>
    </div>
  );
}
