"use client";

// The Daily Folio: one wrapped parcel a day, the same for everyone. Guess the work inside from Miss
// Wren's "warmer, colder" notes, then choose which reading of it a patron should accept. The browser
// sends its guesses to the server, which replays them before posting a score.

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KIND_INFO, type Card } from "./data";
import { fmtNum, grantPieces, type Ctx } from "./core";
import { clampStanding } from "./standing";
import { folioNumber, londonDate, msToNextFolio } from "./folio";
import { MAX_GUESSES, READING_POINTS, WARM_YEARS, clues, deduced, feedback, guessable, mysteryFor, scoreMystery, shareMystery, type Feedback, type MysteryOutcome } from "./mystery";
import { WorkArt } from "./art";
import { Bubble } from "./kit";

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
    return scored.sort((a, b) => b.s - a.s || b.c.fame - a.c.fame).slice(0, 7).map((x) => x.c);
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
      const g = grantPieces({ ...pr, expeditions: pr.expeditions + 1, score: pr.score + outcome.points, standing }, practice ? 0 : outcome.solved ? 3 : 1);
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

  const share = async () => {
    const last = posted ?? local?.last;
    if (!last?.rows) return;
    const url = typeof window !== "undefined" ? window.location.href.split("#")[0] : undefined;
    const text = shareMystery(date, { points: last.points, solved: !!last.solved, tries: last.tries ?? 0, readingRight: last.readingRight ?? null, rows: last.rows }, last.rank ?? board?.me?.rank, last.total ?? board?.total, url);
    try {
      if (navigator.share && compact) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* the player closed the share sheet */
    }
  };

  /* ================================================================== views */
  const n = folioNumber(date);
  const longDate = new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const shown = posted ?? (playedToday ? local?.last : null);
  const opened = phase === "reading" || phase === "sending" || (phase === "result" && !!shown) || (phase === "lobby" && !!shown);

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
  /** the parcel, or the work once it is unwrapped */
  const parcel = (
    <section className={`mw-fol-parcel${opened ? " is-open" : ""}`} aria-label={opened ? `Today's work: ${target.title}` : "Today's parcel, still wrapped"}>
      {opened ? (
        <div className="mw-fol-work">
          <WorkArt title={target.title} creator={target.creator} kind={target.kind} className="mw-fol-art" />
          <div className="mw-kicker">{KIND_INFO[target.kind].label.toUpperCase()} · {target.year}</div>
          <h3>{target.title}</h3>
          <p>{target.creator}</p>
        </div>
      ) : (
        <>
          <svg className="mw-fol-wrap" viewBox="0 0 300 220" aria-hidden="true">
            <defs>
              <pattern id="mw-kraft" width="6" height="6" patternUnits="userSpaceOnUse">
                <rect width="6" height="6" fill="#b48a58" />
                <path d="M0 6 L6 0" stroke="#a57b4a" strokeWidth=".8" />
              </pattern>
            </defs>
            <rect x="14" y="22" width="272" height="180" rx="6" fill="#00000055" transform="translate(4 6)" />
            <rect x="14" y="22" width="272" height="180" rx="6" fill="url(#mw-kraft)" stroke="#7d5a32" strokeWidth="2" />
            <path d="M14 70 L150 22 L286 70" fill="none" stroke="#8d6638" strokeWidth="1.5" opacity=".6" />
            <path d="M150 22 V202 M14 112 H286" stroke="#e8dcc0" strokeWidth="5" />
            <path d="M150 22 V202 M14 112 H286" stroke="#a89878" strokeWidth="1" strokeDasharray="3 3" />
            <path d="M150 112 C120 80 104 96 128 112 C104 128 120 144 150 112 C180 80 196 96 172 112 C196 128 180 144 150 112" fill="none" stroke="#e8dcc0" strokeWidth="4" />
            <circle cx="150" cy="112" r="15" fill="#8c2323" stroke="#5e1515" strokeWidth="2" />
            <text x="150" y="117" textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="Georgia, serif" fill="#f2d58a">
              W
            </text>
          </svg>
          <div className="mw-fol-stamp">No. {n}</div>
        </>
      )}
      <dl className="mw-fol-notes" aria-label="What you know so far">
        <div>
          <dt>KIND</dt>
          <dd>{shownKnown.kind ? KIND_INFO[shownKnown.kind].label : shownKnown.notKinds.size ? `not ${[...shownKnown.notKinds].map((k) => KIND_INFO[k].label).join(", not ")}` : "?"}</dd>
        </div>
        <div>
          <dt>YEAR</dt>
          <dd>{yearText(shownKnown.lo, shownKnown.hi)}</dd>
        </div>
        {slipped.map((c) => (
          <div key={c.label} className="is-clue">
            <dt>{c.label}</dt>
            <dd>{c.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );

  const tile = (label: string, heat: Feedback["kind"], text: string, aria: string) => (
    <span className={`mw-fol-tile is-${heat}`} aria-label={`${label}: ${aria}`}>
      <small>{label}</small>
      <b>{text}</b>
    </span>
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
        const arrow = f.dir === "later" ? "↑" : f.dir === "earlier" ? "↓" : "";
        return (
          <li key={i} className={f.hit ? "is-hit" : undefined}>
            <span className="mw-fol-num">{i + 1}</span>
            <span className="mw-fol-guess">
              <b>{g.title}</b>
              <i>{g.creator}</i>
            </span>
            {tile("KIND", f.kind, f.kind === "hit" ? "✓" : "✗", HEAT_WORD[f.kind])}
            {tile("YEAR", f.year, `${g.year}${arrow}`, `${g.year}, ${f.dir === "same" ? "exact" : `the work is ${f.dir}`}, ${HEAT_WORD[f.year]}`)}
            {tile("MAKER", f.maker, f.maker === "hit" ? "✓" : "✗", HEAT_WORD[f.maker])}
          </li>
        );
      })}
    </ol>
  );

  const search = (
    <div className="mw-fol-search">
      <label htmlFor="mw-fol-q" className="mw-kicker">
        YOUR GUESS · {MAX_GUESSES - guesses.length} LEFT
      </label>
      <input
        id="mw-fol-q"
        ref={inputRef}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={onKey}
        placeholder="A title or a maker: Ophelia, Dickens…"
        autoComplete="off"
        role="combobox"
        aria-expanded={matches.length > 0}
        aria-controls="mw-fol-list"
        aria-activedescendant={matches[active] ? `mw-fol-o-${matches[active].id}` : undefined}
      />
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
    <section className="mw-fol-reading" aria-labelledby="mw-fol-rq">
      <div className="mw-kicker">A PATRON WRITES · +{READING_POINTS} FOR THE RIGHT ONE</div>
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
        <button type="button" className="mw-btn" onClick={() => void post()}>
          {practice || !api ? "Close the parcel →" : "Sign the register →"}
        </button>
      )}
    </section>
  );

  const resultCard = shown && (
    <section className="mw-fol-result">
      <div className="mw-kicker">{longDate.toUpperCase()}</div>
      <h2>{phase === "sending" ? "Posting your folio…" : shown.solved ? `Unwrapped in ${shown.tries}` : shown.rows ? "The parcel kept its secret" : "Today’s folio is filed"}</h2>
      <div className="mw-daily-score">
        <b>{fmtNum(shown.points)}</b>
        <span>points{(shown.rank ?? board?.me?.rank) && (shown.total ?? board?.total) ? ` · ${shown.rank ?? board?.me?.rank} of ${fmtNum(shown.total ?? board?.total ?? 0)}` : ""}</span>
      </div>
      {shown.rows && (
        <div className="mw-fol-share-grid" aria-hidden="true">
          {shown.rows.map((r, i) => (
            <span key={i}>
              <i className={`is-${r.kind}`} />
              <i className={`is-${r.year}`} />
              <i className={`is-${r.maker}`} />
            </span>
          ))}
        </div>
      )}
      {shown.readingRight !== undefined && shown.readingRight !== null && <p className="mw-reg-quiet">The reading: {shown.readingRight ? "accepted ✓" : "not the one ✗"}</p>}
      {(posted?.streak ?? board?.streak) ? (
        <p className="mw-reg-streak">
          <b>{posted?.streak ?? board?.streak}</b> {(posted?.streak ?? board?.streak) === 1 ? "evening" : "evenings in a row"} at the register
        </p>
      ) : null}
      {error && <p className="mw-daily-error">{error}</p>}
      {practice && <p className="mw-reg-quiet">A practice parcel: the score was not posted.</p>}
      {shown.rows && (
        <button type="button" className="mw-btn" onClick={() => void share()}>
          {copied ? "Copied ✓" : "Share the result"}
        </button>
      )}
    </section>
  );

  const lobby = (
    <section className="mw-fol-lobby">
      <div className="mw-kicker">{longDate.toUpperCase()}</div>
      <h2>A parcel has come for the Home</h2>
      <ul className="mw-daily-rules">
        <li>Inside is one famous British work, the same for everyone today. Guess it in {MAX_GUESSES} tries.</li>
        <li>After each guess Miss Wren says if you have the right kind, the right maker, and whether the year is later or earlier (warm within {WARM_YEARS} years).</li>
        <li>Then a patron asks which reading of the work she should accept. No clock: take your time.</li>
      </ul>
      <label className="mw-daily-name">
        <span>Sign the register</span>
        <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="nickname" />
      </label>
      {error && <p className="mw-daily-error">{error}</p>}
      <div className="mw-daily-actions">
        <button type="button" className="mw-btn" disabled={busy} onClick={() => void begin()}>
          {busy ? "Fetching the scissors…" : halfDone ? "Carry on unwrapping →" : "Untie the string →"}
        </button>
        {error && error.includes("practice") && (
          <button
            type="button"
            className="mw-btn-ghost"
            onClick={() => {
              setError(null);
              setPractice(true);
              setGuesses(local?.open?.date === date ? local.open.guesses : []);
              setPhase("guessing");
            }}
          >
            Open it for practice
          </button>
        )}
      </div>
    </section>
  );

  const watchEl = (
    <div className="mw-reg-watch" role="note" aria-label={`The next folio arrives in ${countdown(msToNextFolio())}`}>
      <svg viewBox="0 0 80 96" aria-hidden="true">
        <path d="M40 2 a6 6 0 0 1 6 6 v4 h-12 v-4 a6 6 0 0 1 6 -6z" fill="none" stroke="#c89d54" strokeWidth="3" />
        <circle cx="40" cy="54" r="38" fill="#c89d54" />
        <circle cx="40" cy="54" r="33" fill="#f6efdc" stroke="#7a5520" strokeWidth="1.5" />
        {Array.from({ length: 12 }, (_, k) => {
          const a = (k / 12) * Math.PI * 2;
          return <path key={k} d={`M${40 + Math.sin(a) * 27} ${54 - Math.cos(a) * 27} L${40 + Math.sin(a) * 31} ${54 - Math.cos(a) * 31}`} stroke="#1a120a" strokeWidth={k % 3 ? 1 : 2.2} />;
        })}
        {(() => {
          const left = msToNextFolio();
          const hours = 24 - left / 3600000;
          const ha = (hours / 12) * Math.PI * 2;
          const ma = ((hours % 1) * Math.PI * 2);
          return (
            <>
              <path d={`M40 54 L${40 + Math.sin(ha) * 16} ${54 - Math.cos(ha) * 16}`} stroke="#1a120a" strokeWidth="3" strokeLinecap="round" />
              <path d={`M40 54 L${40 + Math.sin(ma) * 25} ${54 - Math.cos(ma) * 25}`} stroke="#1a120a" strokeWidth="1.8" strokeLinecap="round" />
            </>
          );
        })()}
        <circle cx="40" cy="54" r="2.5" fill="#8c2323" />
      </svg>
      <span>
        Next folio in
        <b>{countdown(msToNextFolio())}</b>
      </span>
    </div>
  );


  const register = (
    <section className="mw-fol-register" aria-label="Today’s register">
      <h3>The Register of Keepers</h3>
      <div className="mw-reg-sub">
        Folio No. {n}
        {board ? ` · ${fmtNum(board.total)} signed` : ""}
      </div>
      {!api ? (
        <p className="mw-reg-quiet">The register is kept on the website. Here the parcel is for practice.</p>
      ) : !board ? (
        <p className="mw-reg-quiet">Sending for the register…</p>
      ) : board.top.length === 0 ? (
        <p className="mw-reg-quiet">The page is still blank. The first name today could be yours.</p>
      ) : (
        <ol className="mw-reg-list">
          {board.top.slice(0, compact ? 5 : 10).map((r) => (
            <li key={r.rank} className={r.me ? "is-me" : undefined}>
              {medal(r.rank)}
              <span className="n">{r.name}</span>
              <span className="dots" aria-hidden="true" />
              <span className="p">{fmtNum(r.points)}</span>
            </li>
          ))}
          {board.me && board.me.rank > (compact ? 5 : 10) && (
            <li className="is-me is-gap">
              {medal(board.me.rank)}
              <span className="n">{local?.nickname || "You"}</span>
              <span className="dots" aria-hidden="true" />
              <span className="p">{fmtNum(board.me.points)}</span>
            </li>
          )}
        </ol>
      )}
      {watchEl}
    </section>
  );

  const middle =
    phase === "lobby" ? (playedToday ? resultCard : lobby) : phase === "guessing" ? (
      <>
        {search}
        {guessRows}
      </>
    ) : phase === "reading" ? (
      readingCard
    ) : (
      resultCard
    );

  return (
    <>
      {!compact && <div className="mw-board mw-reg-desk" />}
      <div className={`${compact ? "mw-c-page mw-fol is-compact" : "mw-fol"}${phase === "guessing" || phase === "reading" ? " is-playing" : ""}`}>
        <div className="mw-fol-plate">
          <span>THE DAILY FOLIO</span>
          <b>No. {n}</b>
        </div>
        {compact && <Bubble text={ctx.wrenSays} />}
        {parcel}
        <div className="mw-fol-mid">{middle}</div>
        {register}
      </div>
      {!compact && <Bubble text={ctx.wrenSays} />}
    </>
  );
}
