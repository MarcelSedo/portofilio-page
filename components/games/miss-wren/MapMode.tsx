"use client";

// Expedition II: the Map of Connections. Movements, makers and works arrive tangled;
// swap papers of the same rank until every thread runs true.

import React, { useEffect, useState } from "react";
import { KIND_INFO } from "./data";
import { generateMap } from "./generate";
import { HINT_COST, fmtTime, grantPieces, mapCorrect, milestoneCurio, shuffle, type Ctx, type MapRef, type MapRound, type MapWork, type Progress } from "./core";
import { useTicker } from "./hooks";
import { clampStanding } from "./standing";
import { Bubble, DeskHeader, Medallion, StatusBar } from "./kit";
import { WorkArt } from "./art";
import { RoomIntro } from "./lesson";

/** Moves the values at a random `share` of positions one step round, so each of them leaves its place. */
function scramble(values: number[], share: number): number[] {
  const out = [...values];
  const n = Math.min(values.length, Math.max(2, Math.round(values.length * share)));
  const idx = shuffle(values.map((_, i) => i)).slice(0, n);
  idx.forEach((at, k) => (out[at] = values[idx[(k + 1) % n]]));
  return out;
}

function deal(level: number, checkCost: number, extraSeconds: number): MapRound {
  const gen = generateMap(level);
  const K = gen.movements[0].makers.length;
  const W = gen.movements[0].makers[0].works.length;
  const makers: { name: string; mov: number }[] = [];
  const works: MapWork[] = [];
  gen.movements.forEach((mv, mi) =>
    mv.makers.forEach((mk) => {
      const gi = makers.length;
      makers.push({ name: mk.name, mov: mi });
      mk.works.forEach((wk) => works.push({ title: wk.title, kind: wk.kind, maker: gi }));
    })
  );
  gen.strays.forEach((s) => works.push({ title: s.title, kind: s.kind, maker: -1 }));
  const mapWorkCount = makers.length * W;
  const total = makers.length + mapWorkCount;
  const target = Math.round(total * gen.presorted);

  let best: { mov: number[]; mk: number[]; wk: number[] } | null = null;
  let bestScore = Infinity;
  for (let t = 0; t < 40; t++) {
    const mov = gen.presorted > 0 ? gen.movements.map((_, i) => i) : shuffle(gen.movements.map((_, i) => i));
    const mk = gen.presorted > 0 ? scramble(makers.map((_, i) => i), 1 - gen.presorted) : shuffle(makers.map((_, i) => i));
    const wk = gen.presorted > 0 ? scramble(works.map((_, i) => i), 1 - gen.presorted) : shuffle(works.map((_, i) => i));
    let right = 0;
    mk.forEach((g, s) => makers[g].mov === mov[Math.floor(s / K)] && right++);
    wk.slice(0, mapWorkCount).forEach((id, j) => works[id].maker === mk[Math.floor(j / W)] && right++);
    const score = Math.abs(right - target);
    if (score < bestScore && right < total) {
      bestScore = score;
      best = { mov, mk, wk };
    }
  }
  const b = best!;
  return {
    gen,
    K,
    W,
    makers,
    works,
    movSlots: b.mov,
    makerSlots: b.mk,
    workSlots: b.wk.slice(0, mapWorkCount),
    tray: b.wk.slice(mapWorkCount),
    pinMaker: makers.map(() => false),
    pinWork: Array.from({ length: mapWorkCount }, () => false),
    pinTray: gen.strays.map(() => false),
    hint: null,
    checks: 0,
    checkCost,
    time: gen.seconds + extraSeconds,
    over: false,
    won: false,
    resolved: false,
  };
}

const sameRef = (a: MapRef | null, b: MapRef) => !!a && a.rank === b.rank && a.where === b.where && a.i === b.i;
const keyOf = (r: MapRef) => `map:${r.rank}:${r.where}:${r.i}`;

export function MapMode({ ctx }: { ctx: Ctx }) {
  const { compact, perks, flash, say, drag } = ctx;
  const [map, setMap] = useState<MapRound>(() =>
    deal(ctx.progress.mapLevel, perks.has("extraCheck") ? 8 : 15, (perks.has("mapTime") ? 40 : 0) + (perks.has("lamp10") ? 10 : 0))
  );
  const [sel, setSel] = useState<MapRef | null>(null);
  const [intro, setIntro] = useState(!ctx.progress.seen.includes("intro-map"));

  useTicker(ctx.active && !intro && !map.over, () => setMap((m) => (m.over ? m : { ...m, time: m.time - 1, over: m.time - 1 <= 0 })));

  const swap = (a: MapRef, b: MapRef) => {
    if (map.over || a.rank !== b.rank || (a.where === b.where && a.i === b.i)) return;
    const m: MapRound = {
      ...map,
      movSlots: [...map.movSlots],
      makerSlots: [...map.makerSlots],
      workSlots: [...map.workSlots],
      tray: [...map.tray],
      pinMaker: [...map.pinMaker],
      pinWork: [...map.pinWork],
      pinTray: [...map.pinTray],
      hint: null,
    };
    if (a.rank === "mov") {
      [m.movSlots[a.i], m.movSlots[b.i]] = [m.movSlots[b.i], m.movSlots[a.i]];
      m.pinMaker = m.pinMaker.map(() => false);
      m.pinWork = m.pinWork.map(() => false);
    } else if (a.rank === "maker") {
      [m.makerSlots[a.i], m.makerSlots[b.i]] = [m.makerSlots[b.i], m.makerSlots[a.i]];
      m.pinMaker[a.i] = m.pinMaker[b.i] = false;
      for (const s of [a.i, b.i]) for (let k = 0; k < m.W; k++) m.pinWork[s * m.W + k] = false;
    } else {
      const arr = (r: MapRef) => (r.where === "map" ? m.workSlots : m.tray);
      const pins = (r: MapRef) => (r.where === "map" ? m.pinWork : m.pinTray);
      const av = arr(a)[a.i];
      arr(a)[a.i] = arr(b)[b.i];
      arr(b)[b.i] = av;
      pins(a)[a.i] = false;
      pins(b)[b.i] = false;
    }
    ctx.sound("page");
    setMap(m);
    setSel(null);
  };

  const click = (r: MapRef) => {
    if (drag.justDropped() || map.over) return;
    if (!sel || sel.rank !== r.rank) return setSel(r);
    if (sameRef(sel, r)) return setSel(null);
    swap(sel, r);
  };

  const check = () => {
    if (map.over) return;
    const c = mapCorrect(map);
    if (c.all) {
      ctx.sound("chime");
      setMap({ ...map, pinMaker: c.maker, pinWork: c.work, pinTray: c.tray, checks: map.checks + 1, over: true, won: true });
      return;
    }
    ctx.sound("wrong");
    const wrong = c.maker.filter((x) => !x).length + c.work.filter((x) => !x).length + c.tray.filter((x) => !x).length;
    const time = Math.max(0, map.time - map.checkCost);
    flash(false, `${wrong} papers still misfiled. The right ones are pinned in brass. −${map.checkCost} s`);
    setMap({ ...map, pinMaker: c.maker, pinWork: c.work, pinTray: c.tray, checks: map.checks + 1, time, over: time <= 0, hint: null });
  };

  const askWren = () => {
    if (map.over) return say("The map is sealed, dear.");
    const c = mapCorrect(map);
    const wrongMakers = c.maker.map((ok, i) => (ok ? -1 : i)).filter((i) => i >= 0);
    const wrongWorks = c.work.map((ok, i) => (ok ? -1 : i)).filter((i) => i >= 0);
    let hint: MapRef | null = null;
    let text = "";
    if (wrongMakers.length) {
      const i = wrongMakers[Math.floor(Math.random() * wrongMakers.length)];
      const mk = map.makers[map.makerSlots[i]];
      hint = { rank: "maker", where: "map", i };
      text = `${mk.name} belongs on the ${map.gen.movements[mk.mov].name} branch, dear.`;
    } else if (wrongWorks.length) {
      const j = wrongWorks[Math.floor(Math.random() * wrongWorks.length)];
      const wk = map.works[map.workSlots[j]];
      hint = { rank: "work", where: "map", i: j };
      text = wk.maker < 0 ? `${wk.title} does not belong on this map at all.` : `${wk.title} is by ${map.makers[wk.maker].name}.`;
    }
    if (!hint) return say("Everything looks in order to me. Do check the map.");
    setMap({ ...map, hint, time: Math.max(1, map.time - HINT_COST.map) });
    say(text);
  };

  /* ------------------------------------------------------------------ the end */
  const { finish } = ctx;
  useEffect(() => {
    if (!map.over || map.resolved) return;
    setMap((m) => ({ ...m, resolved: true }));
    const m = map;
    finish((progress) => {
      const c = mapCorrect(m);
      const right = c.maker.filter(Boolean).length + c.work.filter(Boolean).length;
      // All or nothing: a half-untangled map earns nothing.
      const points = m.won ? 300 + right * 25 + m.time * 2 : 0;
      const pieceCount = m.won ? 4 + m.gen.level : 0;
      // a clean map mends the Home's name a little
      let pr: Progress = { ...progress, score: progress.score + points, expeditions: progress.expeditions + 1, mapLevel: m.won ? progress.mapLevel + 1 : progress.mapLevel, standing: clampStanding(progress.standing + (m.won ? (m.checks <= 1 ? 3 : 2) : 0)) };
      const g = grantPieces(pr, pieceCount);
      pr = g.pr;
      const mc = milestoneCurio(pr);
      pr = mc.pr;
      return {
        pr,
        result: {
          kicker: `EXPEDITION II · MAP OF CONNECTIONS · LEVEL ${m.gen.level}`,
          title: m.won ? "Every thread runs true" : "The lamp has burned down",
          tier: m.won ? (m.checks <= 1 ? "MASTER CARTOGRAPHER" : "CARTOGRAPHER") : "APPRENTICE CARTOGRAPHER",
          points,
          pieces: g.given,
          lines: [
            `${right} of ${m.makers.length + m.workSlots.length} papers in their right place`,
            m.won ? `Solved with ${fmtTime(m.time)} to spare, ${m.checks === 1 ? "first time" : `after ${m.checks} checks`}` : "A map only counts when every thread runs true. The papers go back in the drawer",
            m.won ? "The next box from the attic is larger" : "The next box will hold different papers",
          ],
          curio: mc.curio,
          record: false,
          standing: { from: progress.standing, to: pr.standing },
        },
      };
    });
  }, [map, finish]);

  /* ================================================================== views */

  const c = mapCorrect(map);
  const paperProps = (r: MapRef, label: string) => ({
    "data-drop": keyOf(r),
    role: "button" as const,
    tabIndex: 0,
    "aria-pressed": sameRef(sel, r),
    onPointerDown: (e: React.PointerEvent) =>
      !map.over &&
      drag.start(e, keyOf(r), label, (target) => {
        const [kind, rank, where, i] = target.split(":");
        if (kind === "map") swap(r, { rank: rank as MapRef["rank"], where: where as MapRef["where"], i: Number(i) });
      }),
    onClick: () => click(r),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        click(r);
      }
    },
  });
  const cls = (r: MapRef, pinned: boolean, extra = "") =>
    `mw-paper${extra}${sameRef(sel, r) ? " is-sel" : ""}${drag.over === keyOf(r) ? " is-over" : ""}${pinned ? " is-pinned" : ""}${sameRef(map.hint, r) ? " is-hinted" : ""}${drag.dragging === keyOf(r) ? " is-dragging" : ""}`;
  const workTile = (id: number, r: MapRef, pinned: boolean, style?: React.CSSProperties) => {
    const wk = map.works[id];
    return (
      <div key={keyOf(r)} className={cls(r, pinned, " mw-tile")} style={style} {...paperProps(r, wk.title)} aria-label={`Work: ${wk.title}`}>
        <WorkArt variant="tile" title={wk.title} creator={map.makers[wk.maker]?.name ?? ""} kind={wk.kind} className="mw-kind-art" />
        <span>
          <span className="k" style={{ display: "block" }}>
            {KIND_INFO[wk.kind].label}
            {pinned ? " · PINNED" : ""}
          </span>
          <span className="n">{wk.title}</span>
        </span>
      </div>
    );
  };
  const movPinned = (col: number) => map.pinMaker.slice(col * map.K, col * map.K + map.K).every(Boolean) && c.maker.slice(col * map.K, col * map.K + map.K).every(Boolean);
  const checkBtn = (
    <button type="button" className="mw-btn" onClick={check} disabled={map.over}>
      Check the map ✓
    </button>
  );
  const stats = (
    <>
      <div className="mw-chip" role="timer">
        {fmtTime(map.time)}
      </div>
      <div className="mw-chip" style={{ fontSize: 13 }}>
        CHECK −{map.checkCost} s
      </div>
    </>
  );
  const medallion = <Medallion cost={HINT_COST.map} compact={compact} onAsk={askWren} />;
  const title = `${map.gen.title}: ${map.gen.movements.length} movements · ${map.makers.length} makers · ${map.workSlots.length} works · ${map.tray.length} strays`;
  const introView = intro && (
    <RoomIntro
      title="The Map of Connections"
      lines={[
        "A box has come down from the attic, dear, and its papers are in a frightful tangle.",
        "Each movement at the top should sit above its own makers, and each maker above their own works. Drag a paper onto another of the same rank to swap them, or click one and then the other.",
        "Some works do not belong on the map at all: they wait in the tray of stray papers. When you think it is right, press “Check the map”. Correct papers are pinned in brass. A check that finds a mistake costs fifteen seconds of lamplight, and only a fully untangled map earns anything.",
      ]}
      onBegin={() => {
        setIntro(false);
        ctx.markSeen("intro-map");
      }}
    />
  );

  if (compact) {
    return (
      <div className="mw-c-page mw-c-board">
        <StatusBar>
          {stats}
          {checkBtn}
        </StatusBar>
        <Bubble text={ctx.wrenSays} />
        <div className="mw-c-title">
          <div className="mw-kicker">EXPEDITION II · LEVEL {map.gen.level}</div>
          <b>{title}</b>
          <div className="mw-c-tools">{medallion}</div>
        </div>
        {sel && (
          <div className="mw-c-selbar" role="status">
            <span>
              Selected:{" "}
              <b>{sel.rank === "mov" ? map.gen.movements[map.movSlots[sel.i]].name : sel.rank === "maker" ? map.makers[map.makerSlots[sel.i]].name : map.works[(sel.where === "map" ? map.workSlots : map.tray)[sel.i]].title}</b>. Tap another{" "}
              {sel.rank === "mov" ? "movement" : sel.rank === "maker" ? "maker" : "work"} to swap.
            </span>
            <button type="button" onClick={() => setSel(null)} aria-label="Cancel selection">
              ×
            </button>
          </div>
        )}
        {map.movSlots.map((mi, col) => (
          <section key={col} className="mw-c-branch">
            <div className={cls({ rank: "mov", where: "map", i: col }, movPinned(col), " mw-mov")} {...paperProps({ rank: "mov", where: "map", i: col }, map.gen.movements[mi].name)}>
              <span className="k">MOVEMENT{movPinned(col) ? " · SECURED" : ""}</span>
              <span className="n">{map.gen.movements[mi].name}</span>
            </div>
            {Array.from({ length: map.K }, (_, k) => {
              const s = col * map.K + k;
              const r: MapRef = { rank: "maker", where: "map", i: s };
              return (
                <div key={s} className="mw-c-maker">
                  <div className={cls(r, map.pinMaker[s] && c.maker[s])} {...paperProps(r, map.makers[map.makerSlots[s]].name)}>
                    <span className="k">MAKER</span>
                    <span className="n">{map.makers[map.makerSlots[s]].name}</span>
                  </div>
                  <div className="mw-c-works">
                    {Array.from({ length: map.W }, (_, w) => {
                      const j = s * map.W + w;
                      return workTile(map.workSlots[j], { rank: "work", where: "map", i: j }, map.pinWork[j] && c.work[j]);
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        ))}
        <section className="mw-c-branch mw-c-tray">
          <div className="mw-kicker">STRAY PAPERS · some belong on the map, some belong nowhere</div>
          <div className="mw-c-works">{map.tray.map((id, t) => workTile(id, { rank: "work", where: "tray", i: t }, map.pinTray[t] && c.tray[t]))}</div>
        </section>
        {introView}
      </div>
    );
  }

  const cols = map.makers.length;
  const colW = (1360 - (cols - 1) * 12) / cols;
  const mx = (s: number) => 40 + s * (colW + 12);
  const MOV_Y = 150;
  const MK_Y = 250;
  const WK_Y = 350;
  const TILE_H = 54;
  return (
    <>
      <div className="mw-board" />
      <DeskHeader kicker={`EXPEDITION II · MAP OF CONNECTIONS · LEVEL ${map.gen.level}`}>
        {stats}
        {medallion}
      </DeskHeader>
      <Bubble text={ctx.wrenSays} />
      <div className="mw-abs" style={{ left: 40, top: 102, zIndex: 4, font: "700 22px var(--display)", color: "#f1e6cc" }}>
        {title}
      </div>
      <div className="mw-abs mw-map-check" style={{ right: 40, top: 92, zIndex: 6 }}>
        {checkBtn}
      </div>
      <svg className="mw-scene" viewBox="0 0 1440 900" aria-hidden="true" style={{ zIndex: 1 }}>
        <g fill="none" strokeWidth="2.5">
          {map.makerSlots.map((_, s) => {
            const col = Math.floor(s / map.K);
            const movCx = mx(col * map.K) + (map.K * colW + (map.K - 1) * 12) / 2;
            const kx = mx(s) + colW / 2;
            const ok = c.maker[s] && map.pinMaker[s];
            return <path key={s} d={`M${movCx} ${MOV_Y + 60} C${movCx} ${MOV_Y + 90} ${kx} ${MK_Y - 30} ${kx} ${MK_Y}`} stroke={ok ? "#5ec4b6" : "#c89d54"} strokeDasharray={ok ? undefined : "6 5"} opacity={ok ? 1 : 0.6} />;
          })}
          {map.makerSlots.map((_, s) => {
            const x = mx(s) + 10;
            return (
              <g key={`sp-${s}`}>
                <path d={`M${x} ${MK_Y + 62} V${WK_Y + (map.W - 1) * (TILE_H + 8) + TILE_H / 2}`} stroke="#c89d54" opacity=".6" />
                {Array.from({ length: map.W }, (_, k) => {
                  const j = s * map.W + k;
                  const ok = c.work[j] && map.pinWork[j];
                  const y = WK_Y + k * (TILE_H + 8) + TILE_H / 2;
                  return <path key={k} d={`M${x} ${y} H${x + 12}`} stroke={ok ? "#5ec4b6" : "#c89d54"} opacity={ok ? 1 : 0.6} />;
                })}
              </g>
            );
          })}
        </g>
      </svg>
      {map.movSlots.map((mi, col) => {
        const r: MapRef = { rank: "mov", where: "map", i: col };
        const pinned = movPinned(col);
        return (
          <div key={keyOf(r)} className={cls(r, pinned, " mw-mov")} style={{ left: mx(col * map.K) + 20, top: MOV_Y, width: map.K * colW + (map.K - 1) * 12 - 40, height: 60 }} {...paperProps(r, map.gen.movements[mi].name)}>
            {pinned && <span className="mw-pin is-brass" />}
            <span className="k">MOVEMENT{pinned ? " · SECURED" : ""}</span>
            <span className="n">{map.gen.movements[mi].name}</span>
          </div>
        );
      })}
      {map.makerSlots.map((g, s) => {
        const r: MapRef = { rank: "maker", where: "map", i: s };
        const pinned = map.pinMaker[s] && c.maker[s];
        return (
          <div key={keyOf(r)} className={cls(r, pinned)} style={{ left: mx(s), top: MK_Y, width: colW, height: 62 }} {...paperProps(r, map.makers[g].name)}>
            {pinned && <span className="mw-pin is-brass" />}
            <span className="k" style={{ display: "block" }}>
              MAKER{pinned ? " · PINNED" : ""}
            </span>
            <span className="n">{map.makers[g].name}</span>
          </div>
        );
      })}
      {map.workSlots.map((id, j) =>
        workTile(id, { rank: "work", where: "map", i: j }, map.pinWork[j] && c.work[j], {
          position: "absolute",
          left: mx(Math.floor(j / map.W)) + 22,
          top: WK_Y + (j % map.W) * (TILE_H + 8),
          width: colW - 22,
        })
      )}
      <section className="mw-tray" aria-label="Stray papers" style={{ top: 600 }}>
        <div className="mw-tray-label">
          <div className="mw-kicker">STRAY PAPERS</div>
          <p>Swap papers between the tray and the map too. Some works on the map belong nowhere; some strays belong on it.</p>
        </div>
        <div className="mw-tray-slots">
          {map.tray.map((id, t) => workTile(id, { rank: "work", where: "tray", i: t }, map.pinTray[t] && c.tray[t], { position: "absolute", left: t * 214, top: 48, width: 200 }))}
        </div>
      </section>
      <div className="mw-desk-foot" style={{ top: 800 }}>
        <span className="mw-hint">DRAG A PAPER ONTO ANOTHER OF THE SAME RANK TO SWAP · OR CLICK TWO</span>
        <span className="mw-scrawl" style={{ marginLeft: "auto", marginRight: 24 }}>
          Teal thread = branch secured
        </span>
        
      </div>
      {introView}
    </>
  );
}
