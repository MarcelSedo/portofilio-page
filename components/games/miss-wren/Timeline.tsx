"use client";

// Expedition I: the Timeline. File as many works as you can before the lamp burns down.
// Also hosts the first lesson, where Miss Wren walks a new player through the desk step by step.

import { noteFiling } from "./voice";
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { KIND_INFO, LEDGER, type Card, type PerkId } from "./data";
import {
  HINT_COST,
  HINT_WAIT_MS,
  HINTS_PER_ROUND,
  LAMP_SECONDS,
  LEDGER_SECONDS,
  LOUPE_COST,
  MISS_LINES,
  STREAK_LINES,
  fmtNum,
  fmtTime,
  fmtYear,
  grantPieces,
  milestoneCurio,
  multiplier,
  shuffle,
  type Ctx,
  type LedgerState,
  type Progress,
  type TlEntry,
  type TlRound,
} from "./core";
import { useTicker } from "./hooks";
import { clampStanding, timelineDelta } from "./standing";
import { Bubble, DeskHeader, Medallion, StatusBar, focusOnMount } from "./kit";
import { CardFace, Icon, centuryOf } from "./parts";
import { DeskScene } from "./scenes";
import { Coach, LESSON_CARDS, LESSON_GIFT, lessonText, type LessonStep } from "./lesson";
import { DAILY_HINT, DAILY_LOUPE, DAILY_MISS, DAILY_SECONDS, type DailyEvent } from "./folio";

/** The Daily Folio plays the Timeline with a fixed deck, no perks, no ledger and a clock that never pauses. */
export interface DailyRun {
  number: number;
  deck: Card[];
  onDone: (events: DailyEvent[]) => void;
}

const NO_PERKS = new Set<PerkId>();

export function Timeline({ ctx, pool, lesson, onLessonEnd, daily }: { ctx: Ctx; pool: Card[]; lesson?: boolean; onLessonEnd?: (next: "play" | "study") => void; daily?: DailyRun }) {
  const { compact, settings, flash, say, drag } = ctx;
  // Perks from restored paintings do not apply to the Daily Folio: everyone plays the same round.
  const perks = daily ? NO_PERKS : ctx.perks;

  /* Daily Folio bookkeeping: every move is recorded with its time, for the server to replay. */
  const dailyStart = useRef(0);
  const dailySpent = useRef(0);
  const dailyEvents = useRef<DailyEvent[]>([]);
  const dailyIndex = useRef(2);
  const record = (e: { type: "place"; slot: number } | { type: "hint" } | { type: "loupe" }) => {
    if (!daily) return;
    dailyEvents.current.push({ ...e, t: Math.round(performance.now() - dailyStart.current) } as DailyEvent);
  };

  /* ------------------------------------------------------------------ the deck */
  const byId = useCallback((id: string) => pool.find((c) => c.id === id) ?? null, [pool]);
  const lessonQueue = useRef<string[]>([]);

  const drawCard = useCallback(
    (used: string[], wantLedger: boolean): Card | null => {
      if (lesson && lessonQueue.current.length) return byId(lessonQueue.current.shift()!);
      if (daily) return daily.deck[dailyIndex.current++] ?? null;
      const u = new Set(used);
      let free = pool.filter((c) => !u.has(c.id));
      if (!free.length) free = pool;
      if (wantLedger) {
        const withLedger = free.filter((c) => LEDGER[c.id]);
        if (withLedger.length && Math.random() < 0.75) return withLedger[Math.floor(Math.random() * withLedger.length)];
      }
      return free[Math.floor(Math.random() * free.length)] ?? null;
    },
    [pool, lesson, byId]
  );

  const newRound = useCallback((): TlRound => {
    if (lesson) lessonQueue.current = [...LESSON_CARDS];
    const anchor = daily ? daily.deck[0] : drawCard([], false);
    const first = daily ? daily.deck[1] : anchor ? drawCard([anchor.id], false) : null;
    const total = LAMP_SECONDS + (perks.has("lamp10") ? 10 : 0);
    return {
      line: anchor ? [{ card: anchor, ok: true, gilt: false }] : [],
      active: first,
      used: [anchor?.id ?? "", first?.id ?? ""],
      time: total,
      total,
      points: 0,
      pieces: 0,
      filed: 0,
      misses: 0,
      streak: 0,
      bestStreak: 0,
      sinceLedger: 0,
      century: false,
      freeLoupe: perks.has("freeLoupe"),
      penalty: 0,
      lastPlaced: anchor?.id ?? null,
      over: false,
      resolved: false,
    };
    // A round is dealt once, when the room opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [tl, setTl] = useState<TlRound>(newRound);
  const [ledger, setLedger] = useState<LedgerState | null>(null);
  const [loupe, setLoupe] = useState<{ x: number; y: number } | null>(null);
  const [loupeBox, setLoupeBox] = useState({ w: 640, h: 700 });
  const loupeCardRef = useRef<HTMLDivElement | null>(null);
  const [step, setStep] = useState<LessonStep>("intro");
  /** id of a misfiled card still standing where it was put */
  const [settling, setSettling] = useState<string | null>(null);
  const flip = useRef<{ id: string; x: number; y: number } | null>(null);

  useEffect(() => {
    if (!settling) return;
    const id = window.setTimeout(() => {
      const el = document.getElementById(`mw-tl-${settling}`);
      const r = el?.getBoundingClientRect();
      if (r) flip.current = { id: settling, x: r.left, y: r.top };
      setTl((t) => {
        const line = t.line.filter((e) => e.card.id !== settling);
        const moved = t.line.find((e) => e.card.id === settling);
        if (!moved) return t;
        let at = line.findIndex((e) => moved.card.year < e.card.year);
        if (at === -1) at = line.length;
        line.splice(at, 0, moved);
        return { ...t, line };
      });
      setSettling(null);
    }, 750);
    return () => window.clearTimeout(id);
  }, [settling]);

  // Slide the corrected card from where it stood to its true place.
  useLayoutEffect(() => {
    const f = flip.current;
    if (!f) return;
    flip.current = null;
    const el = document.getElementById(`mw-tl-${f.id}`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const scale = el.offsetWidth ? r.width / el.offsetWidth : 1;
    const dx = (f.x - r.left) / (scale || 1);
    const dy = (f.y - r.top) / (scale || 1);
    if (!dx && !dy) return;
    const base = el.style.transform;
    el.style.transition = "none";
    el.style.transform = `translate(${dx}px, ${dy}px) ${base}`;
    el.style.zIndex = "5";
    void el.offsetWidth;
    el.style.transition = "transform .6s cubic-bezier(.3,.8,.3,1)";
    el.style.transform = base;
    window.setTimeout(() => {
      el.style.transition = "";
      el.style.zIndex = "";
    }, 650);
    el.scrollIntoView?.({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [tl.line]);
  const [lastOk, setLastOk] = useState(true);

  /* ------------------------------------------------------------------ the clock */
  useEffect(() => {
    dailyStart.current = performance.now();
  }, []);
  // The daily clock is real time: switching rooms or opening a dialog does not stop it.
  useTicker(
    !!daily && !tl.over,
    () => {
      const left = Math.ceil(DAILY_SECONDS - (performance.now() - dailyStart.current) / 1000 - dailySpent.current);
      setTl((t) => (t.over ? t : { ...t, time: Math.max(0, left), over: left <= 0, active: left <= 0 ? null : t.active }));
    },
    250
  );
  useTicker(ctx.active && !lesson && !daily && !tl.over, () => {
    if (ledger) setLedger((l) => (l && !l.done ? { ...l, time: l.time - 1, done: l.time - 1 <= 0 } : l));
    else setTl((t) => (t.over ? t : { ...t, time: t.time - 1, over: t.time - 1 <= 0, active: t.time - 1 <= 0 ? null : t.active }));
  });

  /* ------------------------------------------------------------------ ledger */
  const openLedger = useCallback(
    (card: Card) => {
      const entry = LEDGER[card.id];
      if (!entry) return;
      const order = entry.q.map((qq) => {
        let idx = [0, 1, 2, 3];
        if (perks.has("ledgerEasy")) {
          const wrong = shuffle(idx.filter((i) => i !== qq.answer));
          idx = idx.filter((i) => i !== wrong[0]);
        }
        return shuffle(idx);
      });
      setLedger({ card, order, picks: [null, null, null, null], time: LEDGER_SECONDS, done: false, points: 0 });
    },
    [perks]
  );

  const pickLedger = (qi: number, oi: number) => {
    if (!ledger || ledger.done || ledger.picks[qi] !== null) return;
    const right = LEDGER[ledger.card.id].q[qi].answer === oi;
    ctx.sound(right ? "right" : "wrong");
    const picks = [...ledger.picks];
    picks[qi] = oi;
    setLedger({ ...ledger, picks, done: picks.every((p) => p !== null), points: ledger.points + (right ? 30 : 0) });
  };

  const closeLedger = () => {
    if (!ledger) return;
    const entry = LEDGER[ledger.card.id];
    const allRight = ledger.picks.every((p, i) => p === entry.q[i].answer);
    const bonus = allRight ? 60 : 0;
    setTl((t) => ({
      ...t,
      points: t.points + ledger.points + bonus,
      pieces: t.pieces + (allRight ? 2 : 0),
      line: t.line.map((e) => (e.card.id === ledger.card.id ? { ...e, gilt: allRight } : e)),
    }));
    if (ledger.points > 0) flash(true, `Ledger blotted: +${ledger.points + bonus}${allRight ? ", a gilt edge and two pieces" : ""}.`);
    if (allRight) ctx.sound("chime");
    setLedger(null);
    if (lesson && step === "ledger") setStep("done");
  };

  /* ------------------------------------------------------------------ filing a card */
  const placeAt = (slot: number) => {
    if (!tl.active || tl.over || settling) return;
    if (lesson && step !== "place" && step !== "place2") return;
    const card = tl.active;
    const prev = slot > 0 ? tl.line[slot - 1]?.card : undefined;
    const next = slot < tl.line.length ? tl.line[slot]?.card : undefined;
    const ok = (!prev || prev.year <= card.year) && (!next || card.year <= next.year);
    let at = tl.line.findIndex((e) => card.year < e.card.year);
    if (at === -1) at = tl.line.length;
    const line = [...tl.line];
    line.splice(at, 0, { card, ok, gilt: false });
    const streak = ok ? tl.streak + 1 : 0;
    const mult = multiplier(streak);
    const gained = ok ? 100 * mult : 0;
    const penalty = lesson ? 0 : perks.has("softMistakes") ? 3 : 5;
    const time = ok ? tl.time : Math.max(0, tl.time - penalty);
    const forceLedger = lesson && step === "place2";
    const ledgerNow = !daily && (forceLedger || (ok && !!LEDGER[card.id] && tl.sinceLedger >= 2));
    record({ type: "place", slot });
    if (daily && !ok) dailySpent.current += DAILY_MISS;
    // A misfiled card first lands where it was put, then slides to its true place.
    if (!ok) {
      line.splice(at, 1);
      line.splice(slot, 0, { card, ok, gilt: false });
      setSettling(card.id);
    }
    const sinceLedger = ledgerNow ? 0 : tl.sinceLedger + (ok ? 1 : 0);
    const used = [...tl.used];
    const nextCard = drawCard(used, sinceLedger >= 2);
    if (nextCard) used.push(nextCard.id);
    setTl({
      ...tl,
      line,
      used,
      active: time > 0 && !(lesson && step === "place2") ? nextCard : null,
      time,
      points: tl.points + gained,
      // a piece for every second work filed true
      pieces: tl.pieces + (ok && (tl.filed + 1) % 2 === 0 ? 1 : 0),
      filed: tl.filed + (ok ? 1 : 0),
      misses: tl.misses + (ok ? 0 : 1),
      streak,
      bestStreak: Math.max(tl.bestStreak, streak),
      sinceLedger,
      century: false,
      penalty: ok || lesson ? tl.penalty : tl.penalty + 1,
      lastPlaced: card.id,
      lastGain: gained,
      over: time <= 0,
    });
    ctx.sound(ok ? "place" : "wrong");
    if (!lesson) noteFiling(card.year, ok);
    if (ok) {
      flash(true, `${card.title}, ${fmtYear(card.year)}. +${gained}${mult > 1 ? ` (×${mult})` : ""}`);
      if (!lesson && STREAK_LINES[streak]) say(STREAK_LINES[streak]);
    } else {
      flash(false, lesson ? `Not quite: ${card.title} dates to ${fmtYear(card.year)}.` : `Misfiled: ${card.title} dates to ${fmtYear(card.year)}. −${penalty} s of lamplight.`);
      if (!lesson && tl.misses % 2 === 1) say(MISS_LINES[Math.floor(Math.random() * MISS_LINES.length)]);
    }
    setLastOk(ok);
    if (lesson) setStep(step === "place" ? "placed" : "ledgerIntro");
    else if (ledgerNow) openLedger(card);
  };

  /* ------------------------------------------------------------------ the loupe */
  const openLoupe = () => {
    if (!tl.active) return;
    if (lesson && step !== "loupe") return say("All in good time, dear. Follow the lesson.");
    record({ type: "loupe" });
    if (daily) dailySpent.current += DAILY_LOUPE;
    if (lesson) setTl({ ...tl });
    else if (tl.freeLoupe) setTl({ ...tl, freeLoupe: false });
    else setTl({ ...tl, time: Math.max(1, tl.time - LOUPE_COST) });
    ctx.sound("page");
    setLoupe({ x: 250, y: 430 });
  };
  const closeLoupe = () => {
    setLoupe(null);
    if (lesson && step === "loupe") setStep("hint");
  };

  /* Aim the loupe at the small print when it is picked up. */
  const loupeOpen = !!loupe;
  useEffect(() => {
    if (!loupeOpen) return;
    const card = loupeCardRef.current;
    const small = card?.querySelector(".mw-face .mw-small");
    if (!card || !small) return;
    const k = card.getBoundingClientRect().width / card.offsetWidth || 1;
    const cr = card.getBoundingClientRect();
    const sr = small.getBoundingClientRect();
    setLoupeBox({ w: card.offsetWidth, h: card.offsetHeight });
    setLoupe({ x: (sr.left - cr.left) / k + Math.min(130, card.offsetWidth / 3), y: (sr.top - cr.top + sr.height / 2) / k });
  }, [loupeOpen]);

  const moveLoupe = (clientX: number, clientY: number) => {
    const card = loupeCardRef.current;
    if (!card) return;
    const r = card.getBoundingClientRect();
    const k = card.offsetWidth / r.width;
    setLoupe({ x: (clientX - r.left) * k, y: (clientY - r.top) * k });
  };

  // Escape puts the loupe down
  useEffect(() => {
    if (!loupe) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLoupe();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loupe !== null]);

  /* ------------------------------------------------------------------ Miss Wren's hint */
  // She names the century only a few times an evening, and only once you have looked at the card a while.
  const [hintsUsed, setHintsUsed] = useState(0);
  const shownAt = useRef(Date.now());
  useEffect(() => {
    shownAt.current = Date.now();
  }, [tl.active?.id]);
  const askWren = () => {
    if (!tl.active || tl.over) return say("The lamp is out, dear. Nothing left to file.");
    if (lesson && step !== "hint") return say("All in good time, dear. Follow the lesson.");
    if (tl.century) return say("I have told you all I may, dear: look at the century on the card.");
    if (!lesson && hintsUsed >= HINTS_PER_ROUND) return say("That's three, dear, and three is generous. The rest is up to you.");
    if (!lesson && Date.now() - shownAt.current < HINT_WAIT_MS) return say("Give it a moment's thought first, dear. Look at the maker, then ask me again.");
    if (!lesson) setHintsUsed((n) => n + 1);
    record({ type: "hint" });
    if (daily) dailySpent.current += DAILY_HINT;
    setTl({ ...tl, century: true, time: lesson ? tl.time : Math.max(1, tl.time - HINT_COST.timeline) });
    say(`Hmm. I should say it belongs to the ${centuryOf(tl.active.year)}.`);
    if (lesson) setStep("place2");
  };

  /* ------------------------------------------------------------------ the end */
  const { finish, bank } = ctx;
  // Pieces go to the Gallery the moment they are earned, so leaving the round early keeps them.
  const banked = useRef(0);
  useEffect(() => {
    if (lesson || daily) return;
    const more = tl.pieces - banked.current;
    if (more <= 0) return;
    banked.current = tl.pieces;
    bank((pr) => grantPieces(pr, more).pr);
  }, [tl.pieces, lesson, daily, bank]);
  useEffect(() => {
    if (lesson || !tl.over || tl.resolved || ledger) return;
    if (daily) {
      setTl((t) => ({ ...t, resolved: true }));
      setLoupe(null);
      daily.onDone(dailyEvents.current);
      return;
    }
    setTl((t) => ({ ...t, resolved: true }));
    setLoupe(null);
    const round = tl;
    finish((progress) => {
      const record = round.points > progress.best.timeline;
      let pr: Progress = {
        ...progress,
        score: progress.score + round.points,
        expeditions: progress.expeditions + 1,
        filed: { ...progress.filed },
        best: { ...progress.best, timeline: Math.max(progress.best.timeline, round.points) },
        standing: clampStanding(progress.standing + timelineDelta(round.filed, round.misses)),
      };
      for (const e of round.line) {
        const prevRec = pr.filed[e.card.id];
        pr.filed[e.card.id] = { count: (prevRec?.count ?? 0) + 1, gilt: (prevRec?.gilt ?? false) || e.gilt, misdated: (prevRec?.misdated ?? false) || !e.ok };
      }
      const m = milestoneCurio(pr);
      pr = m.pr;
      return {
        pr,
        result: {
          kicker: "EXPEDITION I · THE TIMELINE",
          title: record ? "A new record for the Home!" : "The lamp has burned down",
          tier: round.filed >= 20 ? "FIRST FOLIO HONOURS" : round.filed >= 12 ? "SENIOR ARCHIVIST" : round.filed >= 6 ? "ARCHIVIST" : "APPRENTICE KEEPER",
          points: round.points,
          pieces: round.pieces,
          lines: [
            `${round.filed} filed true, ${round.misses} misfiled`,
            `Longest run: ${round.bestStreak}`,
            `${round.line.filter((e) => e.gilt).length} full ledger cards`,
            `Your record: ${fmtNum(Math.max(progress.best.timeline, round.points))} points`,
          ],
          curio: m.curio,
          record,
          standing: { from: progress.standing, to: pr.standing },
        },
      };
    });
  }, [tl, ledger, lesson, finish, daily]);

  /* The lesson ends with a small gift of puzzle pieces. */
  const endLesson = (next: "play" | "study") => {
    finish((progress) => {
      const first = !progress.seen.includes("lesson");
      let pr: Progress = { ...progress, seen: [...progress.seen.filter((s) => s !== "lesson"), "lesson"] };
      let given = 0;
      if (first) {
        const g = grantPieces(pr, LESSON_GIFT);
        pr = g.pr;
        given = g.given;
      }
      return { pr, result: null, note: given ? `Miss Wren slips you ${given} puzzle pieces for the Gallery.` : undefined };
    });
    onLessonEnd?.(next);
  };

  /* Keep the newest card on the shelf in view. */
  useEffect(() => {
    if (!tl.lastPlaced) return;
    document.getElementById(`mw-tl-${tl.lastPlaced}`)?.scrollIntoView?.({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [tl.lastPlaced]);

  /* Open the ledger when the lesson says so. */
  const beginLessonLedger = () => {
    const last = tl.line.find((e) => e.card.id === tl.lastPlaced);
    if (last) openLedger(last.card);
    setStep("ledger");
  };

  /* ================================================================== views */

  const light = tl.time / tl.total;
  const isLifted = drag.dragging === "tl-active";

  const slotLabel = (i: number) => {
    if (i === 0) return `Before ${fmtYear(tl.line[0].card.year)}`;
    if (i === tl.line.length) return `After ${fmtYear(tl.line[tl.line.length - 1].card.year)}`;
    return `Between ${fmtYear(tl.line[i - 1].card.year)} and ${fmtYear(tl.line[i].card.year)}`;
  };
  const slot = (i: number) => {
    const label = slotLabel(i);
    return (
      <button
        key={`slot-${i}`}
        type="button"
        data-drop={`slot:${i}`}
        className={`mw-slot${drag.over === `slot:${i}` ? " is-over" : ""}${lesson && (step === "place" || step === "place2") ? " is-lesson" : ""}`}
        onClick={() => !drag.justDropped() && placeAt(i)}
        aria-label={label}
      >
        <span aria-hidden="true">+</span>
        {compact && <em>{label}</em>}
      </button>
    );
  };
  const shelfCard = (e: TlEntry, i: number) => (
    <div id={`mw-tl-${e.card.id}`} role="listitem" className={`mw-tl-card${e.card.id === tl.lastPlaced ? " is-new" : ""}${e.card.id === settling ? " is-misfiled" : ""}`} style={compact ? undefined : { transform: `rotate(${i % 2 ? 1 : -1}deg)` }}>
      <div className="y">{fmtYear(e.card.year)}</div>
      <div className="t">{e.card.title}</div>
      <div className="c">{e.card.creator}</div>
      <span className={`mw-stamp ${e.gilt ? "gilt" : e.ok ? "ok" : "err"}`}>{e.gilt ? "GILT" : e.ok ? "VERIFIED" : "CORRECTED"}</span>
      {e.card.id === tl.lastPlaced && e.ok && (tl.lastGain ?? 0) > 0 && (
        <span key={tl.used.length} className="mw-gain" aria-hidden="true">
          +{tl.lastGain}
        </span>
      )}
    </div>
  );
  const shelfItems = (
    <>
      {tl.active && tl.line.length > 0 && slot(0)}
      {tl.line.map((e, i) => {
        const next = tl.line[i + 1];
        return (
          <React.Fragment key={e.card.id}>
            {shelfCard(e, i)}
            {next && (
              <div className="mw-gap">
                {settings.showGaps && <span className="mw-gap-tag">+{next.card.year - e.card.year} yrs</span>}
                {tl.active ? slot(i + 1) : <span className="mw-gap-dash" />}
              </div>
            )}
          </React.Fragment>
        );
      })}
      {tl.active && tl.line.length > 0 && slot(tl.line.length)}
    </>
  );

  const chips = (
    <>
      <div key={tl.points} className={`mw-chip${tl.points > 0 ? " mw-bump" : ""}`}>
        {fmtNum(tl.points)} <small>PTS</small>
      </div>
      <div className={`mw-chip mw-streak${tl.streak >= 3 ? " is-hot" : ""}`} aria-label={`Streak ${tl.streak}, multiplier ${multiplier(tl.streak)}`}>
        {tl.streak} <small>IN A ROW · ×{multiplier(tl.streak)}</small>
      </div>
    </>
  );
  const medallion = <Medallion cost={lesson ? 0 : HINT_COST.timeline} left={lesson ? undefined : HINTS_PER_ROUND - hintsUsed} compact={compact} onAsk={askWren} />;

  const activeCard = tl.active ? (
    <article
      className={`mw-active${isLifted ? " is-lifted" : ""}`}
      onPointerDown={(e) => drag.start(e, "tl-active", tl.active!.title, (target) => target.startsWith("slot:") && placeAt(Number(target.slice(5))))}
      aria-label={`Unfiled specimen: ${tl.active.title}`}
    >
      <span className="mw-pin" />
      <CardFace card={tl.active} thumb={compact ? 64 : 96} smallPrint century={tl.century} />
      <div className="mw-active-foot">
        <span>{compact ? "Tap a + on the shelf below" : "Drag me onto the shelf, or click a +"}</span>
      </div>
    </article>
  ) : (
    <div className="mw-active" style={{ cursor: "default", textAlign: "center" }}>
      <div className="mw-kicker" style={{ color: "#5a4a36" }}>
        {lesson ? "THE LESSON IS OVER" : "THE LAMP HAS BURNED DOWN"}
      </div>
      <h2 style={{ margin: "8px 0", font: "700 26px var(--display)" }}>{lesson ? "Well filed, dear" : "Expedition sealed"}</h2>
    </div>
  );

  const lamp = (
    <div className="mw-lampbox" role="timer" aria-label={lesson ? "Lamplight paused for the lesson" : `Lamplight ${fmtTime(tl.time)}`}>
      <div className="mw-kicker">{lesson ? "LAMPLIGHT · PAUSED" : "LAMPLIGHT"}</div>
      <b>{fmtTime(tl.time)}</b>
      <div className="mw-bar">
        <i style={{ width: `${Math.max(0, light) * 100}%` }} />
      </div>
      {tl.penalty > 0 && (
        <span key={tl.penalty} className="mw-minus">
          −{perks.has("softMistakes") ? 3 : 5}s
        </span>
      )}
    </div>
  );

  const coach = lesson && !(step === "ledger" && ledger) && (
    <Coach
      step={step}
      text={lessonText(step, { ok: lastOk, card: tl.active, last: tl.line.find((e) => e.card.id === tl.lastPlaced)?.card ?? null })}
      onNext={step === "intro" ? () => setStep("place") : step === "placed" ? () => setStep("loupe") : step === "ledgerIntro" ? beginLessonLedger : undefined}
      onEnd={step === "done" ? endLesson : undefined}
      onSkip={step !== "done" ? () => endLesson("study") : undefined}
    />
  );

  const loupeView =
    loupe && tl.active
      ? (() => {
          const Z = compact ? 2.2 : 2.4;
          const size = compact ? 190 : 300;
          const rim = compact ? 10 : 14;
          const c = size / 2 - rim;
          const { x, y } = loupe;
          const card = tl.active;
          return (
            <div className="mw-overlay mw-loupe-wrap" role="dialog" aria-label="Magnified card" onKeyDown={(e) => e.key === "Escape" && closeLoupe()}>
              <div className="mw-loupe-top">
                <span className="mw-hint">THE LOUPE · MOVE IT OVER THE CARD{lesson ? "" : " · THE LAMP KEEPS BURNING"}</span>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  {!lesson && <div className="mw-chip">{fmtTime(tl.time)}</div>}
                  <button type="button" className="mw-btn" ref={focusOnMount} onClick={closeLoupe}>
                    Set the loupe down
                  </button>
                </div>
              </div>
              <div className="mw-loupe-card" ref={loupeCardRef} onPointerMove={(e) => moveLoupe(e.clientX, e.clientY)} onPointerDown={(e) => moveLoupe(e.clientX, e.clientY)}>
                <CardFace card={card} thumb={compact ? 120 : 230} smallPrint century={tl.century} />
                <div className="mw-lens" style={{ left: x - size / 2, top: y - size / 2, width: size, height: size, borderWidth: rim }}>
                  <div className="mw-lens-inner" style={{ left: c - x * Z, top: c - y * Z, width: loupeBox.w, height: loupeBox.h, transform: `scale(${Z})` }}>
                    <CardFace card={card} thumb={compact ? 120 : 230} smallPrint century={tl.century} />
                  </div>
                  <div className="mw-lens-shine" />
                </div>
              </div>
              {!compact && (
                <div className="mw-side" style={{ left: 1080, top: 220 }}>
                  <div className="mw-scrawl" style={{ fontSize: 26, transform: "rotate(2deg)" }}>
                    The loupe never shows the year.
                  </div>
                  <p>It reveals what an archivist would notice on the label: a source, a donor, a studio or theatre, a publisher’s mark. Clues, never answers.</p>
                </div>
              )}
            </div>
          );
        })()
      : null;

  const ledgerView = ledger
    ? (() => {
        const entry = LEDGER[ledger.card.id];
        const allRight = ledger.picks.every((p, i) => p === entry.q[i].answer);
        return (
          <div className="mw-overlay mw-ledger-wrap">
            <div className="mw-ledger-top">
              <span className="mw-hint" style={{ color: "#fff3c4", borderColor: "#c89d54" }}>
                THE LEDGER CARD · THE LAMP WAITS FOR YOU
              </span>
              <div className="mw-chip" role="timer">
                {lesson ? "NO HURRY" : fmtTime(ledger.time)} <small>FOR ALL FOUR</small>
              </div>
            </div>
            <article className="mw-ledger" aria-label={`Ledger card for ${ledger.card.title}`}>
              <span className="mw-pin" style={{ width: 20, height: 20, marginLeft: -10, top: -10 }} />
              <header className="mw-ledger-head">
                <div>
                  <div style={{ font: "700 12px var(--mono)", letterSpacing: ".12em", color: "#8c2323" }}>INDEX CARD · {KIND_INFO[ledger.card.kind].label.toUpperCase()}</div>
                  <h2>{ledger.card.title}</h2>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ font: "700 15px var(--text)", color: "#120c06" }}>{ledger.card.creator}</div>
                  <div style={{ marginTop: 4, display: "inline-block", font: "700 13px var(--mono)", color: "#fbf6e8", background: "#0f3a2a", padding: "3px 10px" }}>FILED {fmtYear(ledger.card.year)}</div>
                </div>
              </header>
              <div className="mw-ledger-rows">
                {entry.q.map((qq, qi) => {
                  const pick = ledger.picks[qi];
                  return (
                    <div key={qi} className="mw-ledger-row" role="group" aria-label={qq.label}>
                      <span>
                        {qi + 1} · {qq.label}
                      </span>
                      <div className="mw-opts">
                        {ledger.order[qi].map((oi) => {
                          const answered = pick !== null || ledger.done;
                          let cls = "mw-opt";
                          if (pick === oi) cls += oi === qq.answer ? " is-right" : " is-wrong";
                          else if (answered && oi === qq.answer) cls += " is-answer";
                          else if (answered) cls += " is-dim";
                          return (
                            <button key={oi} type="button" className={cls} disabled={answered} aria-pressed={pick === oi} onClick={() => pickLedger(qi, oi)}>
                              {pick === oi ? (oi === qq.answer ? "✓ " : "✗ ") : ""}
                              {qq.options[oi]}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mw-scorebox">
                <span>RIGHT +30 EACH · ALL FOUR +60, GILT EDGE &amp; 2 PIECES</span>
                <span>
                  SO FAR <span style={{ fontSize: 20, color: "#0f3a2a" }}>+{ledger.points + (ledger.done && allRight ? 60 : 0)}</span>
                </span>
              </div>
              <footer className="mw-ledger-foot">
                <button type="button" className="mw-btn-paper" onClick={closeLedger}>
                  {ledger.done ? "BACK TO THE DESK" : "SKIP"}
                </button>
                <button type="button" className="mw-btn-ink" disabled={!ledger.done} onClick={closeLedger} style={{ opacity: ledger.done ? 1 : 0.4 }}>
                  BLOT &amp; FILE THE CARD →
                </button>
              </footer>
            </article>
          </div>
        );
      })()
    : null;

  if (compact)
    return (
      <div className="mw-c-page mw-c-desk">
        <StatusBar>
          {lamp}
          {chips}
        </StatusBar>
        <Bubble text={ctx.wrenSays} />
        {activeCard}
        <div className="mw-c-tools">
          <button type="button" className={`mw-btn-ghost${lesson && step === "loupe" ? " is-lesson" : ""}`} onClick={openLoupe} disabled={!tl.active}>
            Loupe {lesson ? "" : tl.freeLoupe ? "(free)" : `−${LOUPE_COST}s`}
          </button>
          <span className={lesson && step === "hint" ? "mw-lesson-ring" : undefined}>{medallion}</span>
        </div>
        <div className="mw-c-shelf" role="list" aria-label="The timeline shelf, oldest first">
          {shelfItems}
        </div>
        {loupeView}
        {ledgerView}
        {coach}
      </div>
    );

  return (
    <>
      <DeskScene light={light} tools />
      <DeskHeader kicker={daily ? `THE DAILY FOLIO · No. ${daily.number}` : lesson ? "A FIRST LESSON · THE TIMELINE" : "EXPEDITION I · THE TIMELINE"}>
        {chips}
        <span className={lesson && step === "hint" ? "mw-lesson-ring" : undefined}>{medallion}</span>
      </DeskHeader>
      {!lesson && <Bubble text={ctx.wrenSays} />}
      <div className="mw-abs" style={{ left: 400, top: 446, zIndex: 8 }}>
        <span className="mw-hint" style={{ fontWeight: 700 }}>
          THE FOLIO NEVER ENDS
        </span>
      </div>
      {activeCard}
      {lamp}
      {!lesson && (
        <div className="mw-abs mw-scrawl" style={{ left: 44, top: 520, width: 250, transform: "rotate(-3deg)", zIndex: 8 }}>
          A misfiled card costs 5 seconds of oil
        </div>
      )}
      <button
        type="button"
        className={`mw-tool${lesson && step === "loupe" ? " is-lesson" : ""}`}
        style={{ left: 916, top: 332, width: 152, height: 152, borderRadius: "50%" }}
        onClick={openLoupe}
        disabled={!tl.active}
        aria-label={tl.freeLoupe ? "Pick up the loupe (free this round)" : `Pick up the loupe (costs ${LOUPE_COST} seconds of lamplight)`}
      />
      <div className="mw-abs mw-scrawl" style={{ left: 900, top: 236, width: 190, transform: "rotate(3deg)", zIndex: 8 }}>
        {lesson ? "The loupe" : tl.freeLoupe ? "Your first look is free this round" : `Pick up the loupe to read the small print (−${LOUPE_COST}s)`}
      </div>
      <button
        type="button"
        className="mw-tool"
        style={{ left: 1160, top: 108, width: 280, height: 300 }}
        onClick={() => say("The ledger opens by itself every few cards, dear. Answer quickly and the card gets a gilt edge.")}
        aria-label="The ledger"
      />
      <div className="mw-abs mw-scrawl" style={{ left: 1166, top: 504, width: 210, transform: "rotate(-2deg)", zIndex: 8 }}>
        Every few cards, the ledger asks four questions
      </div>
      <div className="mw-rail">
        <button type="button" className="mw-arrow" aria-label="Scroll the shelf left" onClick={() => document.getElementById("mw-rail")?.scrollBy({ left: -420 })}>
          <Icon name="left" />
        </button>
        <div className="mw-rail-scroll" id="mw-rail" role="list" aria-label="The timeline shelf">
          <div className="mw-rail-inner">{shelfItems}</div>
        </div>
        <button type="button" className="mw-arrow" aria-label="Scroll the shelf right" onClick={() => document.getElementById("mw-rail")?.scrollBy({ left: 420 })}>
          <Icon name="right" />
        </button>
      </div>
      <div className="mw-desk-foot">
        <span className="mw-hint">3 IN A ROW = ×2 · 6 IN A ROW = ×3 · YOUR RECORD {fmtNum(ctx.progress.best.timeline)}</span>
        <span className="mw-scrawl">The shelf scrolls to every new card</span>
      </div>
      {loupeView}
      {ledgerView}
      {coach}
    </>
  );
}
