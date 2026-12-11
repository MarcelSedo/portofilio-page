"use client";

// The Daily Folio: one Timeline round a day with the same cards for everyone, a leaderboard and a
// result to share. The browser sends its moves to the server, which replays them before posting a score.

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { Card } from "./data";
import { fmtNum, grantPieces, type Ctx } from "./core";
import { clampStanding } from "./standing";
import { DAILY_SECONDS, dailyDeck, folioNumber, londonDate, msToNextFolio, shareText, simulateDaily, type DailyEvent } from "./folio";
import { Timeline } from "./Timeline";
import { WrenPortrait } from "./scenes";

const LOCAL_KEY = "miss-wren-daily";

interface Local {
  playerId: string;
  nickname: string;
  last?: { date: string; points: number; marks: boolean[]; rank?: number; total?: number; posted: boolean };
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

type Phase = "lobby" | "playing" | "sending" | "result";

export function Daily({ ctx, deck, api }: { ctx: Ctx; deck: Card[]; api: string | null }) {
  const { compact } = ctx;
  const [local, setLocal] = useState<Local | null>(null);
  const [date] = useState(() => londonDate());
  const cards = useMemo(() => dailyDeck(deck, date), [deck, date]);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [board, setBoard] = useState<Board | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [practice, setPractice] = useState(false);
  const [posted, setPosted] = useState<{ points: number; marks: boolean[]; rank?: number; total?: number; streak?: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, setNow] = useState(0);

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

  const begin = async () => {
    if (!local) return;
    setError(null);
    const nick = name.trim();
    if (nick.length < 2) return setError("Please sign your name first: two letters at least.");
    const next = { ...local, nickname: nick };
    setLocal(next);
    saveLocal(next);
    if (!api) {
      setPractice(true);
      setPhase("playing");
      return;
    }
    setBusy(true);
    const r = await call<{ status: string; result?: { points: number; marks: boolean[] } }>(`${api}/start`, { playerId: local.playerId });
    setBusy(false);
    if (!r.ok) {
      setError(`${r.data.error ?? "The post office is closed."} You can still play today’s folio for practice; the score will not be posted.`);
      return;
    }
    if (r.data.status === "played" && r.data.result) {
      const last = { date, points: r.data.result.points, marks: r.data.result.marks, posted: true };
      saveLocal({ ...next, last });
      setLocal({ ...next, last });
      await refreshBoard();
      return;
    }
    if (r.data.status === "abandoned") {
      setError("This browser opened today’s folio earlier and never finished it, so today’s round is spent. A fresh folio arrives at midnight, London time.");
      const last = { date, points: 0, marks: [], posted: false };
      saveLocal({ ...next, last });
      setLocal({ ...next, last });
      return;
    }
    setPractice(false);
    setPhase("playing");
  };

  const done = async (events: DailyEvent[]) => {
    if (!local) return;
    const outcome = simulateDaily(cards, events);
    // Pieces for the Gallery, as in an ordinary Timeline round.
    ctx.finish((pr) => {
      // One piece a day, and a little standing for a careful folio (not for practice runs).
      const careful = outcome.filed >= 5 && outcome.misses * 3 <= outcome.filed;
      const standing = clampStanding(pr.standing + (careful && !practice ? 1 : 0));
      const g = grantPieces({ ...pr, expeditions: pr.expeditions + 1, score: pr.score + outcome.points, standing }, outcome.filed > 0 && !practice ? 1 : 0);
      const parts = [g.given ? "A puzzle piece for the Gallery." : "", standing > pr.standing ? "The Home's good name rises a little." : ""].filter(Boolean);
      return { pr: g.pr, result: null, note: parts.length ? parts.join(" ") : undefined };
    });
    if (practice || !api) {
      setPosted({ points: outcome.points, marks: outcome.marks });
      setPhase("result");
      return;
    }
    setPhase("sending");
    const r = await call<{ result: { points: number; marks: boolean[] }; streak: number; board: Board }>(`${api}/submit`, {
      playerId: local.playerId,
      date,
      nickname: local.nickname,
      events,
    });
    if (r.ok) {
      const b = r.data.board;
      const last = { date, points: r.data.result.points, marks: r.data.result.marks, rank: b.me?.rank, total: b.total, posted: true };
      saveLocal({ ...local, last });
      setLocal({ ...local, last });
      setBoard({ ...b, streak: r.data.streak });
      setPosted({ points: r.data.result.points, marks: r.data.result.marks, rank: b.me?.rank, total: b.total, streak: r.data.streak });
    } else {
      const last = { date, points: outcome.points, marks: outcome.marks, posted: false };
      saveLocal({ ...local, last });
      setLocal({ ...local, last });
      setError(r.data.error ?? "The score could not be posted.");
      setPosted({ points: outcome.points, marks: outcome.marks });
    }
    setPhase("result");
  };

  const share = async () => {
    const last = posted ?? local?.last;
    if (!last) return;
    const url = typeof window !== "undefined" ? window.location.href.split("#")[0] : undefined;
    const text = shareText(date, last, last.rank ?? board?.me?.rank, last.total ?? board?.total, url);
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

  if (phase === "playing")
    return <Timeline ctx={ctx} pool={cards} daily={{ number: folioNumber(date), deck: cards, onDone: (ev) => void done(ev) }} />;

  /* ------------------------------------------------------------------ lobby and result */
  const n = folioNumber(date);
  const longDate = new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const shown = posted ?? (playedToday ? local?.last : null);
  const rank = posted?.rank ?? board?.me?.rank;
  const total = posted?.total ?? board?.total;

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

  const marks = (m: boolean[]) => (
    <div className="mw-daily-marks" aria-label={`${m.filter(Boolean).length} right, ${m.filter((x) => !x).length} misfiled`}>
      {m.map((ok, i) => (
        <i key={i} className={ok ? "ok" : "miss"} />
      ))}
    </div>
  );

  const left = (
    <section className="mw-reg-page mw-reg-left">
      <header className="mw-reg-head">
        <WrenPortrait size={compact ? 52 : 70} />
        <div>
          <div className="mw-reg-kicker">{longDate}</div>
          <h2>{phase === "sending" ? "Posting your folio…" : shown ? "Today’s folio is filed" : "One folio, one evening, everyone"}</h2>
        </div>
      </header>
      {phase === "sending" ? (
        <p>Miss Wren is sealing the envelope. The post office checks every move before your name goes into the register.</p>
      ) : shown ? (
        <>
          <div className="mw-daily-score">
            <b>{fmtNum(shown.points)}</b>
            <span>points{rank && total ? ` · ${rank} of ${fmtNum(total)}` : ""}</span>
          </div>
          {shown.marks.length > 0 && marks(shown.marks)}
          {(posted?.streak ?? board?.streak) ? (
            <p className="mw-reg-streak">
              <b>{posted?.streak ?? board?.streak}</b> {(posted?.streak ?? board?.streak) === 1 ? "evening" : "evenings in a row"} at the register
            </p>
          ) : null}
          {error && <p className="mw-daily-error">{error}</p>}
          {practice && <p className="mw-reg-quiet">A practice round: the score was not posted.</p>}
          <div className="mw-daily-actions">
            {shown.marks.length > 0 && (
              <button type="button" className="mw-btn" onClick={() => void share()}>
                {copied ? "Copied ✓" : "Share the result"}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <ul className="mw-daily-rules">
            <li>The same cards for every keeper today, dealt in the same order.</li>
            <li>{DAILY_SECONDS} seconds of lamplight. A misfiled card costs 5 seconds; three in a row double the points.</li>
            <li>One attempt a day. The clock does not stop, even if you look away.</li>
            <li>No perks and no ledger: a fair race for everyone.</li>
          </ul>
          <label className="mw-daily-name">
            <span>Sign the register</span>
            <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="nickname" />
          </label>
          {error && <p className="mw-daily-error">{error}</p>}
          <div className="mw-daily-actions">
            {!playedToday && (
              <button type="button" className="mw-btn" disabled={busy} onClick={() => void begin()}>
                {busy ? "Lighting the lamp…" : "Light the lamp →"}
              </button>
            )}
            {error && error.includes("practice") && (
              <button
                type="button"
                className="mw-btn-ghost"
                onClick={() => {
                  setError(null);
                  setPractice(true);
                  setPhase("playing");
                }}
              >
                Play for practice
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );

  const watch = (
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

  const book = (
    <div className="mw-reg">
      <div className="mw-reg-book">
        <div className="mw-reg-plate">
          <span>THE DAILY FOLIO</span>
          <b>No. {n}</b>
        </div>
        {left}
        {boardView}
        <span className="mw-reg-ribbon" aria-hidden="true" />
      </div>
      {watch}
    </div>
  );

  if (compact) return <div className="mw-c-page mw-c-daily">{book}</div>;
  return (
    <>
      <div className="mw-board mw-reg-desk" />
      {book}
    </>
  );
}
