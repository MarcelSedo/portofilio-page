"use client";

// Expedition II: the Map of Connections. One movement at a time: two of its makers and two works by each
// belong beneath it. The papers lie in a drawer together with a few that only look as if they belong.

import React, { useEffect, useRef, useState } from "react";
import { KIND_INFO, type Kind } from "./data";
import { generateBranch, type GenBranch } from "./generate";
import { fmtTime, grantPieces, milestoneCurio, shuffle, type Ctx, type Progress } from "./core";
import { useTicker } from "./hooks";
import { clampStanding } from "./standing";
import { Bubble, DeskHeader, Medallion, StatusBar } from "./kit";
import { WorkArt } from "./art";
import { RoomIntro } from "./lesson";

/** seconds of lamplight for the evening, and what a solved map gives back */
const MAP_SECONDS = 150;
const SOLVED_BONUS = 20;
const PIECES_PER_MAP = 3;
const MAKER_SLOTS = 2;
const WORKS_PER_MAKER = 2;

interface Paper {
  id: number;
  rank: "maker" | "work";
  name: string;
  /** for works: the kind and who made it */
  kind?: Kind;
  by?: string;
  /** for makers: belongs to this movement */
  belongs: boolean;
}

interface Branch {
  gen: GenBranch;
  papers: Paper[];
  /** paper ids in the drawer, in the order they are shown */
  drawer: number[];
  makers: (number | null)[];
  works: (number | null)[];
  /** slots checked and found right: locked */
  pinMaker: boolean[];
  pinWork: boolean[];
  checks: number;
}

interface MapEvening {
  branch: Branch;
  solved: number;
  firstTry: number;
  recent: string[];
  time: number;
  points: number;
  pieces: number;
  standing: number;
  /** a solved map stays on the desk for a moment before the next one */
  solving: boolean;
  over: boolean;
  resolved: boolean;
}

function deal(solved: number, recent: string[]): Branch {
  const gen = generateBranch(solved, recent);
  const papers: Paper[] = [];
  gen.makers.forEach((mk) => papers.push({ id: papers.length, rank: "maker", name: mk.name, belongs: true }));
  gen.decoyMakers.forEach((name) => papers.push({ id: papers.length, rank: "maker", name, belongs: false }));
  gen.makers.forEach((mk) => mk.works.forEach((w) => papers.push({ id: papers.length, rank: "work", name: w.title, kind: w.kind, by: mk.name, belongs: true })));
  gen.decoyWorks.forEach((w) => papers.push({ id: papers.length, rank: "work", name: w.title, kind: w.kind, by: w.maker, belongs: false }));
  const makers = shuffle(papers.filter((p) => p.rank === "maker").map((p) => p.id));
  const works = shuffle(papers.filter((p) => p.rank === "work").map((p) => p.id));
  return {
    gen,
    papers,
    drawer: [...makers, ...works],
    makers: Array(MAKER_SLOTS).fill(null),
    works: Array(MAKER_SLOTS * WORKS_PER_MAKER).fill(null),
    pinMaker: Array(MAKER_SLOTS).fill(false),
    pinWork: Array(MAKER_SLOTS * WORKS_PER_MAKER).fill(false),
    checks: 0,
  };
}

/** Which filled places are right: a maker must belong to the movement, a work to the maker above it. */
function verdict(b: Branch) {
  const maker = b.makers.map((id) => id !== null && b.papers[id].belongs);
  const work = b.works.map((id, j) => {
    const above = b.makers[Math.floor(j / WORKS_PER_MAKER)];
    return id !== null && above !== null && maker[Math.floor(j / WORKS_PER_MAKER)] && b.papers[id].by === b.papers[above].name;
  });
  return { maker, work, all: maker.every(Boolean) && work.every(Boolean) };
}

type Slot = { rank: "maker" | "work"; i: number };
const slotKey = (s: Slot) => `slot:${s.rank}:${s.i}`;

export function MapMode({ ctx }: { ctx: Ctx }) {
  const { compact, perks, flash, say, drag, bank } = ctx;
  const checkCost = perks.has("extraCheck") ? 5 : 10;
  const [ev, setEv] = useState<MapEvening>(() => ({
    branch: deal(0, []),
    solved: 0,
    firstTry: 0,
    recent: [],
    time: MAP_SECONDS + (perks.has("mapTime") ? 40 : 0) + (perks.has("lamp10") ? 10 : 0),
    points: 0,
    pieces: 0,
    standing: 0,
    solving: false,
    over: false,
    resolved: false,
  }));
  const [sel, setSel] = useState<number | null>(null);
  const [intro, setIntro] = useState(!ctx.progress.seen.includes("intro-map2"));
  const b = ev.branch;

  useTicker(ctx.active && !intro && !ev.over && !ev.solving, () => setEv((e) => (e.over ? e : { ...e, time: e.time - 1, over: e.time - 1 <= 0 })));

  /* ------------------------------------------------------------------ moving papers */

  const placedIn = (id: number): Slot | null => {
    const m = b.makers.indexOf(id);
    if (m >= 0) return { rank: "maker", i: m };
    const w = b.works.indexOf(id);
    return w >= 0 ? { rank: "work", i: w } : null;
  };
  const isPinned = (s: Slot) => (s.rank === "maker" ? b.pinMaker[s.i] : b.pinWork[s.i]);

  const update = (fn: (br: Branch) => void) => {
    const br: Branch = { ...b, drawer: [...b.drawer], makers: [...b.makers], works: [...b.works] };
    fn(br);
    setEv({ ...ev, branch: br });
  };

  /** puts paper `id` into `slot`; whatever was there goes back to the drawer (or swaps places with it) */
  const place = (id: number, slot: Slot) => {
    if (ev.over || ev.solving) return;
    const paper = b.papers[id];
    if (paper.rank !== slot.rank) {
      say(paper.rank === "maker" ? "A maker goes in a maker's place, dear: the row beneath the movement." : "Works go in the small places beneath a maker.");
      return;
    }
    if (isPinned(slot)) return;
    const from = placedIn(id);
    if (from && isPinned(from)) return;
    update((br) => {
      const arr = slot.rank === "maker" ? br.makers : br.works;
      const prev = arr[slot.i];
      if (from) {
        const fromArr = from.rank === "maker" ? br.makers : br.works;
        fromArr[from.i] = prev;
      } else {
        br.drawer = br.drawer.filter((x) => x !== id);
        if (prev !== null) br.drawer.push(prev);
      }
      arr[slot.i] = id;
    });
    ctx.sound("place");
    setSel(null);
  };

  /** returns a placed paper to the drawer */
  const unplace = (id: number) => {
    const from = placedIn(id);
    if (!from || isPinned(from) || ev.over || ev.solving) return;
    update((br) => {
      (from.rank === "maker" ? br.makers : br.works)[from.i] = null;
      br.drawer.push(id);
    });
    ctx.sound("page");
    setSel(null);
  };

  const clickPaper = (id: number) => {
    if (drag.justDropped() || ev.over || ev.solving) return;
    const at = placedIn(id);
    if (at && isPinned(at)) return;
    if (sel === null) return at ? unplace(id) : setSel(id);
    if (sel === id) return setSel(null);
    // clicking a placed paper while holding another of the same rank puts the held one there
    if (at && b.papers[sel].rank === at.rank) return place(sel, at);
    setSel(id);
  };
  const clickSlot = (slot: Slot) => {
    if (drag.justDropped() || ev.over || ev.solving) return;
    const here = (slot.rank === "maker" ? b.makers : b.works)[slot.i];
    if (sel !== null) return place(sel, slot);
    if (here !== null) unplace(here);
  };

  /* ------------------------------------------------------------------ checking */

  const check = () => {
    if (ev.over || ev.solving) return;
    if (b.makers.includes(null) || b.works.includes(null)) {
      say("Fill every place first, dear. A map with holes in it tells us nothing.");
      return;
    }
    const v = verdict(b);
    if (v.all) {
      ctx.sound("chime");
      const first = b.checks === 0;
      const points = first ? 250 : Math.max(100, 250 - b.checks * 50);
      const pieces = PIECES_PER_MAP + (first && perks.has("doublePieces") ? PIECES_PER_MAP : 0);
      const standing = first ? 2 : 1;
      // pieces and good name are banked at once: leaving the evening early never loses them
      bank((pr) => grantPieces({ ...pr, standing: clampStanding(pr.standing + standing), mapLevel: pr.mapLevel + 1 }, pieces).pr);
      flash(true, `${b.gen.movement.name}: every thread runs true. +${points}, ${pieces} pieces${first ? ", first time" : ""}.`);
      setEv({
        ...ev,
        branch: { ...b, pinMaker: v.maker, pinWork: v.work, checks: b.checks + 1 },
        solved: ev.solved + 1,
        firstTry: ev.firstTry + (first ? 1 : 0),
        points: ev.points + points,
        pieces: ev.pieces + pieces,
        standing: ev.standing + standing,
        time: ev.time + SOLVED_BONUS,
        solving: true,
      });
      return;
    }
    ctx.sound("wrong");
    // wrong papers go back to the drawer; right ones are pinned in brass
    const back: number[] = [];
    const makers = b.makers.map((id, i) => (v.maker[i] ? id : (id !== null && back.push(id), null)));
    const works = b.works.map((id, j) => (v.work[j] ? id : (id !== null && back.push(id), null)));
    const time = Math.max(0, ev.time - checkCost);
    flash(false, `${back.length} paper${back.length === 1 ? "" : "s"} went back to the drawer. The right ones are pinned. −${checkCost} s`);
    setSel(null);
    setEv({ ...ev, time, over: time <= 0, branch: { ...b, makers, works, drawer: [...b.drawer, ...back], pinMaker: v.maker, pinWork: v.work, checks: b.checks + 1 } });
  };

  // after a solved map, the next box comes down from the attic
  useEffect(() => {
    if (!ev.solving) return;
    const t = window.setTimeout(() => {
      setEv((e) => {
        const recent = [...e.recent, e.branch.gen.movement.id].slice(-12);
        return { ...e, recent, branch: deal(e.solved, recent), solving: false, over: e.time <= 0 };
      });
      ctx.sound("page");
    }, 1400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ev.solving]);

  // Miss Wren explains how the map works; she will not choose for you.
  const adviceIdx = useRef(0);
  const askWren = () => {
    const lines = [
      "The movement is at the top, dear, with a line about it. Beneath it go two of its makers, and beneath each maker two of their works.",
      "Click a paper in the drawer, then click its place. Or drag it there. Click a placed paper to send it back to the drawer.",
      "Not everything in the drawer belongs. Some makers are from a neighbouring movement, and some works are by someone else entirely.",
      "When every place is filled, press “Check the map”. Right papers are pinned in brass, wrong ones go back to the drawer, and it costs a little lamplight.",
      "Each map you solve gives back twenty seconds of lamplight, and the next box is a little more tangled.",
    ];
    say(lines[adviceIdx.current++ % lines.length]);
  };

  /* ------------------------------------------------------------------ the end */
  const { finish } = ctx;
  useEffect(() => {
    if (!ev.over || ev.resolved || ev.solving) return;
    setEv((e) => ({ ...e, resolved: true }));
    const e = ev;
    finish((progress) => {
      let pr: Progress = { ...progress, score: progress.score + e.points, expeditions: progress.expeditions + 1 };
      const mc = milestoneCurio(pr);
      pr = mc.pr;
      return {
        pr,
        result: {
          kicker: "EXPEDITION II · MAP OF CONNECTIONS",
          title: e.solved === 0 ? "The lamp has burned down" : e.solved >= 4 ? "Every box from the attic, sorted" : "The lamp has burned down",
          tier: e.solved >= 5 ? "MASTER CARTOGRAPHER" : e.solved >= 2 ? "CARTOGRAPHER" : "APPRENTICE CARTOGRAPHER",
          points: e.points,
          pieces: e.pieces,
          lines: [
            `${e.solved} map${e.solved === 1 ? "" : "s"} put right, ${e.firstTry} at the first check`,
            e.solved ? "Each map's pieces went to the Gallery as soon as it was solved" : "A map only counts when every thread runs true",
            e.standing ? `The Home's good name rose by ${e.standing}` : "The Home's good name is unchanged",
          ],
          curio: mc.curio,
          record: false,
          standing: { from: progress.standing - e.standing, to: progress.standing },
        },
      };
    });
  }, [ev, finish]);

  /* ================================================================== views */

  const v = verdict(b);
  const paperLabel = (p: Paper) => (p.rank === "maker" ? `Maker: ${p.name}` : `Work: ${p.name}`);
  const paperProps = (p: Paper) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-pressed": sel === p.id,
    "aria-label": paperLabel(p),
    onPointerDown: (e: React.PointerEvent) =>
      !ev.over &&
      !ev.solving &&
      drag.start(e, `paper:${p.id}`, p.name, (target) => {
        if (target === "drawer") return unplace(p.id);
        const [kind, rank, i] = target.split(":");
        if (kind === "slot") place(p.id, { rank: rank as Slot["rank"], i: Number(i) });
      }),
    onClick: () => clickPaper(p.id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        clickPaper(p.id);
      }
    },
  });
  const paperCls = (p: Paper, pinned: boolean, extra = "") =>
    `mw-mpaper${extra}${sel === p.id ? " is-sel" : ""}${pinned ? " is-pinned" : ""}${drag.dragging === `paper:${p.id}` ? " is-dragging" : ""}`;

  const renderPaper = (id: number, pinned = false) => {
    const p = b.papers[id];
    if (p.rank === "maker")
      return (
        <div key={id} className={paperCls(p, pinned, " is-maker")} {...paperProps(p)}>
          {pinned && <span className="mw-pin is-brass" />}
          <span className="k">MAKER{pinned ? " · PINNED" : ""}</span>
          <span className="n">{p.name}</span>
        </div>
      );
    return (
      <div key={id} className={paperCls(p, pinned, " is-work")} {...paperProps(p)}>
        {pinned && <span className="mw-pin is-brass" />}
        <WorkArt variant="tile" title={p.name} creator={p.by ?? ""} kind={p.kind ?? "book"} className="mw-kind-art" />
        <span>
          <span className="k">
            {KIND_INFO[p.kind ?? "book"].label}
            {pinned ? " · PINNED" : ""}
          </span>
          <span className="n">{p.name}</span>
        </span>
      </div>
    );
  };

  const slotView = (slot: Slot) => {
    const id = (slot.rank === "maker" ? b.makers : b.works)[slot.i];
    const pinned = isPinned(slot) && (slot.rank === "maker" ? v.maker[slot.i] : v.work[slot.i]);
    const hot = drag.over === slotKey(slot) || (sel !== null && b.papers[sel].rank === slot.rank && !pinned);
    return (
      <div
        key={slotKey(slot)}
        className={`mw-mslot is-${slot.rank}${id === null ? " is-empty" : ""}${hot ? " is-hot" : ""}`}
        data-drop={slotKey(slot)}
        onClick={id === null ? () => clickSlot(slot) : undefined}
        role={id === null ? "button" : undefined}
        tabIndex={id === null ? 0 : undefined}
        aria-label={id === null ? `Empty place for a ${slot.rank === "maker" ? "maker" : "work"}` : undefined}
        onKeyDown={
          id === null
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  clickSlot(slot);
                }
              }
            : undefined
        }
      >
        {id === null ? <span className="mw-mslot-label">{slot.rank === "maker" ? "A MAKER" : "A WORK"}</span> : renderPaper(id, pinned)}
      </div>
    );
  };

  const checkBtn = (
    <button type="button" className="mw-btn" onClick={check} disabled={ev.over || ev.solving}>
      Check the map ✓
    </button>
  );
  const stats = (
    <>
      <div className="mw-chip" role="timer">
        {fmtTime(ev.time)}
      </div>
      <div className="mw-chip">
        {ev.solved} SOLVED · {ev.points} PTS
      </div>
    </>
  );
  const medallion = <Medallion cost={0} advice compact={compact} onAsk={askWren} />;
  const introView = intro && (
    <RoomIntro
      title="The Map of Connections"
      lines={[
        "A box has come down from the attic, dear. On the lid is the name of a movement, and inside, a muddle of papers.",
        "Beneath the movement go two of its makers, and beneath each maker two of their works. Click a paper in the drawer and then its place, or drag it there.",
        "Not every paper belongs: some makers are from a neighbouring movement, some works are by someone else. Press “Check the map” when it is full. Right papers are pinned; wrong ones go back to the drawer for ten seconds of lamplight. Each solved map brings pieces for the Gallery, twenty seconds more, and the next box.",
      ]}
      onBegin={() => {
        setIntro(false);
        ctx.markSeen("intro-map2");
      }}
    />
  );
  const movement = (
    <div className={`mw-mmov${ev.solving ? " is-solved" : ""}`}>
      <span className="k">MOVEMENT · BOX {ev.solved + 1}</span>
      <span className="n">{b.gen.movement.name}</span>
      <span className="t">{b.gen.movement.thesis}</span>
    </div>
  );
  const drawer = (
    <section className="mw-mdrawer" data-drop="drawer" aria-label="The drawer of papers">
      <div className="mw-kicker">THE DRAWER · {b.drawer.length} PAPERS</div>
      <div className="mw-mdrawer-grid">{b.drawer.map((id) => renderPaper(id))}</div>
      {b.drawer.length === 0 && <p className="mw-mdrawer-empty">Empty. Check the map, dear.</p>}
    </section>
  );
  const selName = sel !== null ? b.papers[sel].name : null;

  if (compact) {
    return (
      <div className="mw-c-page mw-c-board mw-mmap is-compact">
        <StatusBar>
          {stats}
          {checkBtn}
        </StatusBar>
        <Bubble text={ctx.wrenSays} />
        <div className="mw-c-title">
          <div className="mw-kicker">EXPEDITION II · MAP OF CONNECTIONS</div>
          <div className="mw-c-tools">{medallion}</div>
        </div>
        {movement}
        {selName && (
          <div className="mw-c-selbar" role="status">
            <span>
              Selected: <b>{selName}</b>. Tap a place for it.
            </span>
            <button type="button" onClick={() => setSel(null)} aria-label="Cancel selection">
              ×
            </button>
          </div>
        )}
        {Array.from({ length: MAKER_SLOTS }, (_, k) => (
          <section key={k} className="mw-mbranch">
            {slotView({ rank: "maker", i: k })}
            <div className="mw-mworks">{Array.from({ length: WORKS_PER_MAKER }, (_, w) => slotView({ rank: "work", i: k * WORKS_PER_MAKER + w }))}</div>
          </section>
        ))}
        {drawer}
        {introView}
      </div>
    );
  }

  return (
    <>
      <div className="mw-board" />
      <DeskHeader kicker="EXPEDITION II · MAP OF CONNECTIONS">
        {stats}
        {medallion}
      </DeskHeader>
      <Bubble text={ctx.wrenSays} />
      <div className="mw-abs mw-map-check" style={{ left: 410, top: 640, zIndex: 6 }}>
        {checkBtn}
      </div>
      <div className="mw-mmap">
        <svg className="mw-mlines" viewBox="0 0 900 640" aria-hidden="true">
          <g fill="none" strokeWidth="2.5">
            {[0, 1].map((k) => {
              const x = 225 + k * 450;
              const ok = b.pinMaker[k] && v.maker[k];
              return <path key={k} d={`M450 128 C450 170 ${x} 170 ${x} 210`} stroke={ok ? "#5ec4b6" : "#c89d54"} strokeDasharray={ok ? undefined : "6 5"} opacity={ok ? 1 : 0.6} />;
            })}
            {[0, 1, 2, 3].map((j) => {
              const k = Math.floor(j / 2);
              const x = 225 + k * 450;
              const wx = 115 + k * 450 + (j % 2) * 220;
              const ok = b.pinWork[j] && v.work[j];
              return <path key={j} d={`M${x} 282 C${x} 310 ${wx} 310 ${wx} 340`} stroke={ok ? "#5ec4b6" : "#c89d54"} strokeDasharray={ok ? undefined : "6 5"} opacity={ok ? 1 : 0.6} />;
            })}
          </g>
        </svg>
        {movement}
        {[0, 1].map((k) => (
          <div key={k} className="mw-mcol" style={{ left: k * 450 }}>
            {slotView({ rank: "maker", i: k })}
            <div className="mw-mworks">{[0, 1].map((w) => slotView({ rank: "work", i: k * WORKS_PER_MAKER + w }))}</div>
          </div>
        ))}
      </div>
      {drawer}
      <div className="mw-desk-foot" style={{ top: 800, left: 40, right: 560 }}>
        <span className="mw-hint">CLICK A PAPER, THEN ITS PLACE · OR DRAG IT · CLICK A PLACED PAPER TO PUT IT BACK</span>
      </div>
      {introView}
    </>
  );
}
