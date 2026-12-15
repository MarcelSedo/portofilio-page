"use client";

// The Study: Miss Wren at her desk, the restored paintings on the wall and the three expeditions.

import React, { useEffect, useMemo, useRef, useState } from "react";
import { LETTERS, PAINTINGS, WREN_LINES, paintingUrl, type Painting } from "./data";
import { folioNumber, londonDate } from "./folio";
import { fmtNum, isRestored, isUnlocked, piecesOwed, totalPieces, type Mode, type Progress } from "./core";
import { POST_STOPS, patronRankFor, tierOf } from "./standing";
import { patronByName } from "./patrons";
import { DESK_ORDER, DeskIcon, StudyScene, type WallPicture } from "./scenes";
import { DESK_LABEL, deskLine, wrenQuip, type DeskItem } from "./voice";
import type { Card } from "./data";
import { StudioLogo } from "./credits";

export function Study(props: {
  compact: boolean;
  progress: Progress;
  /** every card, for the index drawer's facts */
  deck: Card[];
  failedImages: Record<string, boolean>;
  onStart: (m: Mode) => void;
  onTutorial: () => void;
  onCredits: () => void;
}) {
  const { compact, progress, deck, failedImages, onStart, onTutorial, onCredits } = props;
  const [gesture, setGesture] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const lineIdx = useRef(0);
  const clicks = useRef(0);
  const deskSeed = useRef<Record<string, number>>({});

  const wall: [WallPicture | null, WallPicture | null] = useMemo(() => {
    const restored = PAINTINGS.filter((p) => isRestored(progress, p));
    const current = PAINTINGS.find((p, i) => isUnlocked(progress, i) && !isRestored(progress, p));
    const pic = (p: Painting, label: string): WallPicture => ({ href: failedImages[p.id] ? null : paintingUrl(p, 400), tint: p.tint, label });
    const first = restored[0] ? pic(restored[0], "RESTORED") : current ? { ...pic(current, `${progress.placed[current.id]?.length ?? 0} / ${totalPieces(current)} PIECES`), href: null } : null;
    return [first, restored[1] ? pic(restored[1], "RESTORED") : null];
  }, [progress, failedImages]);

  const lettersWaiting = LETTERS.filter((l) => !progress.letters.includes(l.id) && patronByName(l.patron).rank <= patronRankFor(progress.standing)).length;
  const looseTotal = PAINTINGS.reduce((n, p) => n + (progress.loose[p.id]?.length ?? 0), 0);
  const firstVisit = progress.expeditions === 0;
  const today = londonDate();
  const [dailyDone, setDailyDone] = useState(false);
  useEffect(() => {
    try {
      const v = JSON.parse(window.localStorage.getItem("miss-wren-daily") ?? "{}") as { last?: { date: string } };
      setDailyDone(v.last?.date === today);
    } catch {
      setDailyDone(false);
    }
  }, [today]);

  const tier = tierOf(progress.standing);
  const shunned = progress.standing < POST_STOPS;
  const awaitingPainting = progress.paintings < PAINTINGS.length && piecesOwed(progress) === 0;

  const tip = () => {
    const tips: string[] = [];
    if (!firstVisit) tips.push(`${tier.line} (The Home's good name: ${tier.name}, ${progress.standing}.)`);
    if (awaitingPainting) tips.push("Every piece of our painting is found, dear. Please a patron properly and they will send us another.");
    if (firstVisit) tips.push("Start with the Timeline, dear. If you would like me to show you round first, press “A first lesson”.");
    if (looseTotal > 0) tips.push(`${looseTotal} loose puzzle pieces are waiting in the Gallery, dear. A painting will not mend itself.`);
    if (lettersWaiting > 0) tips.push(`${lettersWaiting === 1 ? "A letter has" : `${lettersWaiting} letters have`} arrived with the rain. Some of those patrons send rather lovely curios.`);
    if (progress.best.timeline > 0) tips.push(`Your best on the timeline is ${fmtNum(progress.best.timeline)}. Keep a steady streak and the points multiply.`);
    tips.push("On the map, start with the makers: once each sits under the right movement, the works follow.");
    tips.push("If you are stuck, ask me at the desk. It costs a little lamplight, but I am rarely wrong.");
    tips.push(...WREN_LINES);
    return tips[lineIdx.current++ % tips.length];
  };

  const greeting = firstVisit
    ? "Welcome to the Home, dear. Everything here has been misfiled by someone. Shall I show you how we put it right?"
    : shunned
    ? "Nobody writes to us at present, dear. The Home is under a cloud. Honest filing on the Timeline or the Map will mend it."
    : lettersWaiting > 0
    ? "Letters have arrived with the rain, dear. Patrons do so hate to wait. Click me whenever you want a word of advice."
    : "Click me whenever you want a word of advice, dear.";

  const onDesk = (item: DeskItem) => {
    const k = deskSeed.current[item] ?? Math.floor(Math.random() * 20);
    deskSeed.current[item] = k + 1;
    setNote(deskLine(item, k, { progress, deck, dailyDone }));
  };

  return (
    <div className={compact ? "mw-c-study" : undefined}>
      <div className={compact ? "mw-c-scene" : undefined}>
        <StudyScene
          gesture={gesture}
          onWren={() => {
            setGesture(true);
            // every other click she gives advice; in between, she simply has an opinion
            const n = clicks.current++;
            setNote(n % 2 === 0 && !firstVisit ? wrenQuip(Math.floor(n / 2)) : tip());
          }}
          onDesk={compact ? undefined : onDesk}
          onGestureEnd={() => setGesture(false)}
          wall={wall}
          viewBox={compact ? "330 60 340 520" : undefined}
        />
      </div>
      <header className="mw-plaque">
        <div className="mw-kicker" style={{ letterSpacing: ".18em" }}>
          EST. 1868 · BLOOMSBURY
        </div>
        <h1>Miss Wren’s Home</h1>
        <div>for Misplaced Masterpieces</div>
      </header>
      <div className="mw-note" role="status">
        <div className="mw-note-head">
          <span>KEEPER EVELYN WREN</span>
          <span>{fmtNum(progress.score)} PTS</span>
        </div>
        <div className={`mw-standing${progress.standing < 35 ? " is-low" : ""}`} title="The Home's good name decides which patrons write. Exhibitions move it most.">
          <span className="k">GOOD NAME</span>
          <span className="bar" aria-hidden="true">
            <i style={{ width: `${progress.standing}%` }} />
          </span>
          <b>{tier.name}</b>
        </div>
        <p>{note ?? greeting}</p>
        {compact && (
          <div className="mw-desk-row" role="group" aria-label="Things on Miss Wren's desk">
            {DESK_ORDER.map((item) => (
              <button key={item} type="button" aria-label={DESK_LABEL[item]} title={DESK_LABEL[item]} onClick={() => onDesk(item)}>
                <DeskIcon item={item} />
              </button>
            ))}
          </div>
        )}
        <button type="button" className={`mw-lesson-btn${firstVisit ? " is-first" : ""}`} onClick={onTutorial}>
          {firstVisit ? "A first lesson with Miss Wren →" : "A lesson with Miss Wren"}
        </button>
      </div>
      {!compact && (
        <div className="mw-abs mw-scrawl" style={{ left: 960, top: 345, width: 230, transform: "rotate(2deg)", zIndex: 5 }}>
          Paintings you restore hang here on the wall
        </div>
      )}
      <div className="mw-dock">
        <button type="button" className={`mw-dock-card mw-dock-daily${dailyDone ? " is-done" : ""}`} onClick={() => onStart("daily")}>
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <rect x="10" y="4" width="40" height="36" fill="#efe4c4" stroke="#8a7456" />
            <rect x="10" y="4" width="40" height="10" fill="#8c2323" />
            <text x="30" y="34" textAnchor="middle" fontSize="16" fontWeight="700" fontFamily="Georgia, serif" fill="#22190f">
              {folioNumber(today)}
            </text>
          </svg>
          <span>
            <span className="mw-kicker">{dailyDone ? "FILED TODAY ✓ · SEE THE BOARD" : "NEW TODAY · ONE ATTEMPT"}</span>
            <b>The Daily Folio</b>
            <i>The same cards for everyone, and a leaderboard</i>
          </span>
        </button>
        <button type="button" className="mw-dock-card" onClick={() => onStart("timeline")}>
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <line x1="4" y1="22" x2="56" y2="22" stroke="#5ec4b6" strokeWidth="2" />
            <rect x="6" y="10" width="12" height="24" fill="#f1e6cc" />
            <rect x="24" y="10" width="12" height="24" fill="#f1e6cc" />
            <rect x="42" y="10" width="12" height="24" fill="none" stroke="#5ec4b6" strokeDasharray="2 2" />
          </svg>
          <span>
            <span className="mw-kicker">EXPEDITION I{progress.best.timeline ? ` · BEST ${fmtNum(progress.best.timeline)}` : ""}</span>
            <b>The Timeline</b>
            <i>File as many works as you can before the lamp dies</i>
          </span>
        </button>
        <button type="button" className="mw-dock-card" onClick={() => onStart("map")}>
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <g fill="#ebd09b">
              <rect x="4" y="2" width="14" height="8" />
              <rect x="23" y="2" width="14" height="8" />
              <rect x="42" y="2" width="14" height="8" />
            </g>
            <g fill="#f1e6cc">
              <rect x="2" y="17" width="8" height="8" />
              <rect x="12" y="17" width="8" height="8" />
              <rect x="21" y="17" width="8" height="8" />
              <rect x="31" y="17" width="8" height="8" />
              <rect x="40" y="17" width="8" height="8" />
              <rect x="50" y="17" width="8" height="8" />
            </g>
            <g fill="#c9bfae">
              <rect x="1" y="33" width="5" height="9" />
              <rect x="15" y="33" width="5" height="9" />
              <rect x="29" y="33" width="5" height="9" />
              <rect x="43" y="33" width="5" height="9" />
            </g>
          </svg>
          <span>
            <span className="mw-kicker">EXPEDITION II · LEVEL {progress.mapLevel + 1}</span>
            <b>The Map of Connections</b>
            <i>Movements, makers and works, untangled</i>
          </span>
        </button>
        <button
          type="button"
          className={`mw-dock-card${shunned ? " is-shut" : ""}`}
          style={{ borderColor: lettersWaiting && !shunned ? "#ebd09b" : undefined }}
          onClick={() => (shunned ? setNote(tier.line) : onStart("letters"))}
        >
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <rect x="4" y="6" width="52" height="34" fill="#efe4c4" stroke="#8a7456" />
            <path d="M4 6 L30 26 L56 6" fill="none" stroke="#8a7456" />
            <circle cx="30" cy="27" r="7" fill="#8c2323" stroke="#ebd09b" />
          </svg>
          <span>
            <span className="mw-kicker">{shunned ? "NO POST · UNDER A CLOUD" : `EXPEDITION III${progress.best.letters ? ` · BEST ${fmtNum(progress.best.letters)}` : ""}`}</span>
            <b>Patrons’ Letters</b>
            <i>{shunned ? "Mend the Home’s name on the Timeline or the Map" : "Hang an exhibition for each demanding guest"}</i>
          </span>
          {lettersWaiting > 0 && !shunned && <span className="mw-badge">{lettersWaiting}</span>}
        </button>
      </div>
      <button type="button" className="mw-studio-line" onClick={onCredits}>
        <StudioLogo seal width={compact ? 40 : 44} ink="#ebd09b" accent="#e07a7a" />
        <span>Credits</span>
      </button>
    </div>
  );
}
