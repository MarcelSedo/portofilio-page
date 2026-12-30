"use client";

// The Study: Miss Wren at her desk, the restored paintings on the wall and the way to the desk.

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LETTERS, PAINTINGS, WREN_LINES, paintingUrl, type Painting } from "./data";
import { folioNumber, londonDate } from "./folio";
import { fmtNum, isRestored, isUnlocked, modeOpen, piecesOwed, totalPieces, type Mode, type Progress, type SoundName } from "./core";
import { POST_STOPS, patronRankFor, tierOf } from "./standing";
import { patronByName } from "./patrons";
import { StudyScene, type WallPicture } from "./scenes";
import { WALL_SLOTS } from "./study-art";
import { deskLine, wrenQuip, type DeskItem } from "./voice";
import type { Card } from "./data";
import { BrandSeal } from "./BrandLogo";
import { focusOnMount } from "./kit";
import { WORLD_ASIDES } from "./world";

export function Study(props: {
  compact: boolean;
  progress: Progress;
  /** every card, for the index drawer's facts */
  deck: Card[];
  sound: (name: SoundName) => void;
  failedImages: Record<string, boolean>;
  /** go to the desk, where the evening's work is chosen */
  onDesk: () => void;
  onCredits: () => void;
  /** hang a restored painting in one of the three frames */
  onHang: (slot: number, paintingId: string) => void;
  /** standalone builds: the Daily Folio is not open yet */
  dailySoon?: boolean;
}) {
  const { compact, progress, deck, sound, failedImages, onDesk, onCredits, onHang, dailySoon } = props;
  const [gesture, setGesture] = useState(false);
  // What Miss Wren is saying, if anything. It fades after a while, like any good remark.
  const [speech, setSpeech] = useState<{ text: string; n: number; ms: number } | null>(null);
  const speechTimer = useRef<number | null>(null);
  const say = useCallback((text: string) => {
    if (speechTimer.current) window.clearTimeout(speechTimer.current);
    const ms = Math.min(16000, Math.max(6000, 4000 + text.length * 45));
    setSpeech((prev) => ({ text, n: (prev?.n ?? 0) + 1, ms }));
    speechTimer.current = window.setTimeout(() => setSpeech(null), ms);
  }, []);
  useEffect(() => () => {
    if (speechTimer.current) window.clearTimeout(speechTimer.current);
  }, []);
  const lineIdx = useRef(0);
  const clicks = useRef(0);
  const deskSeed = useRef<Record<string, number>>({});

  // Three old frames. You choose what hangs in each; empty choices are filled with the latest restored
  // paintings, then the one being mended, then empty frames.
  const restored = useMemo(() => PAINTINGS.filter((p) => isRestored(progress, p)), [progress]);
  // The true proportions of each picture, read from the file itself, so that every frame fits.
  const [ratios, setRatios] = useState<Record<string, number>>({});
  useEffect(() => {
    let live = true;
    for (const p of restored) {
      const img = new Image();
      img.onload = () => {
        if (live && img.naturalHeight) setRatios((r) => (r[p.id] ? r : { ...r, [p.id]: img.naturalWidth / img.naturalHeight }));
      };
      img.src = paintingUrl(p, 400);
    }
    return () => {
      live = false;
    };
  }, [restored]);
  const wall: (WallPicture | null)[] = useMemo(() => {
    const current = PAINTINGS.find((p, i) => isUnlocked(progress, i) && !isRestored(progress, p));
    const pic = (p: Painting): WallPicture => ({ href: failedImages[p.id] ? null : paintingUrl(p, 400), tint: p.tint, label: p.title, ratio: ratios[p.id] ?? p.cols / p.rows });
    const chosen = WALL_SLOTS.map((_, i) => restored.find((p) => p.id === progress.hung?.[i]) ?? null);
    const spare = [...restored].reverse().filter((p) => !chosen.includes(p));
    let usedCurrent = false;
    // tall pictures go to the tall frames and wide ones to the wide, as long as there is a choice
    const out: (WallPicture | null)[] = chosen.map((p) => p && pic(p));
    for (let i = 0; i < out.length; i++) {
      if (out[i]) continue;
      const upright = WALL_SLOTS[i].ratio < 1;
      const fit = spare.findIndex((p) => p.cols < p.rows === upright);
      const next = spare.splice(Math.max(0, fit), 1)[0];
      if (next) out[i] = pic(next);
      else if (current && !usedCurrent) {
        const done = progress.placed[current.id]?.length ?? 0;
        out[i] = { ...pic(current), href: null, label: `${current.title}, ${done} of ${totalPieces(current)} pieces mended`, tag: `${done}/${totalPieces(current)}` };
        usedCurrent = true;
      }
    }
    return out;
  }, [progress, failedImages, restored, ratios]);
  const [hangSlot, setHangSlot] = useState<number | null>(null);
  const onFrame = (i: number) => {
    if (!restored.length) return say("Nothing to hang yet, dear. Restore a painting in the Gallery first; then you may choose where it goes.");
    setHangSlot(i);
  };

  const lettersWaiting = !modeOpen(progress, "letters") ? 0 : LETTERS.filter((l) => !progress.letters.includes(l.id) && patronByName(l.patron).rank <= patronRankFor(progress.standing)).length;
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
    if (awaitingPainting) tips.push("Every piece of our painting is found. Please a patron properly and they will send us another.");
    if (firstVisit) tips.push("Start with the Timeline, dear. If you would like me to show you round first, press “A first lesson”.");
    if (looseTotal > 0) tips.push(`${looseTotal} loose puzzle pieces are waiting in the Gallery. A painting will not mend itself.`);
    if (lettersWaiting > 0) tips.push(`${lettersWaiting === 1 ? "A letter has" : `${lettersWaiting} letters have`} arrived with the rain. ${progress.paintings === 1 ? "The first patron you please sends a painting." : "A well-pleased patron may send a painting."}`);
    if (progress.best.timeline > 0) tips.push(`Your best on the timeline is ${fmtNum(progress.best.timeline)}. Keep a steady streak and the points multiply.`);
    if (progress.best.letters > 0) tips.push("Patrons say what they want and what they cannot bear. The second half is where most exhibitions come to grief.");
    tips.push("If you are stuck, ask me at the desk. It costs a little lamplight, but I am rarely wrong.");
    tips.push(...WREN_LINES.flatMap((l, i) => (WORLD_ASIDES[i] ? [l, WORLD_ASIDES[i]] : [l])));
    return tips[lineIdx.current++ % tips.length];
  };

  const greeting = firstVisit
    ? "Welcome to the Home, dear. Everything here has been misfiled by someone. Shall I show you how we put it right?"
    : shunned
    ? "Nobody writes to us at present, dear. The Home is under a cloud. Honest filing on the Timeline will mend it."
    : lettersWaiting > 0
    ? "Letters have arrived with the rain. Patrons do so hate to wait. Click me whenever you want a word of advice."
    : "Click me whenever you want a word of advice, dear.";

  // She greets you a moment after you come in.
  // (read through a ref: the saved game loads a moment after the first render)
  const greetingRef = useRef(greeting);
  greetingRef.current = greeting;
  useEffect(() => {
    const t = window.setTimeout(() => say(greetingRef.current), 900);
    return () => window.clearTimeout(t);
  }, [say]);

  const onDeskItem = (item: DeskItem) => {
    const k = deskSeed.current[item] ?? Math.floor(Math.random() * 20);
    deskSeed.current[item] = k + 1;
    say(deskLine(item, k, { progress, deck }));
    if (item === "tea") {
      sound("spoon");
      window.setTimeout(() => sound("sip"), 900);
    } else sound(item === "books" ? "books" : "page");
  };

  // one short line on the sign: what is new on the desk, or simply what is there
  const letters = lettersWaiting > 0 && !shunned ? `${lettersWaiting} LETTER${lettersWaiting === 1 ? "" : "S"} WAITING` : "";
  const folio = !dailySoon && !dailyDone ? "TODAY'S FOLIO IS NEW" : "";
  const deskNews = [letters, folio].filter(Boolean).join(" · ") || (dailySoon ? "THREE WAYS TO PLAY" : "FOUR WAYS TO PLAY");

  const toDesk = (
    <button type="button" className="mw-to-desk" onClick={onDesk}>
      <span className="mw-kicker">{deskNews}</span>
      <b>
        To the desk <span aria-hidden="true">→</span>
      </b>
    </button>
  );
  const bubble = (
    <div className={`mw-speech${speech ? " is-on" : ""}`} role="status" aria-live="polite" onClick={() => setSpeech(null)}>
      {speech && (
        <p key={speech.n} style={{ ["--mw-speech-life" as string]: `${speech.ms - 600}ms` } as React.CSSProperties}>
          <span className="mw-speech-who">Miss Wren</span>
          {speech.text}
        </p>
      )}
    </div>
  );
  return (
    <div className={compact ? "mw-c-study" : undefined}>
      <div className={compact ? "mw-c-scene" : undefined}>
        <StudyScene
          gesture={gesture}
          onWren={() => {
            setGesture(true);
            // every other click she gives advice; in between, she simply has an opinion
            const n = clicks.current++;
            say(n % 2 === 0 && !firstVisit ? wrenQuip() : tip());
          }}
          onDesk={compact ? undefined : onDeskItem}
          onFrame={compact ? undefined : onFrame}
          onGestureEnd={() => setGesture(false)}
          wall={wall}
          viewBox={compact ? "330 121 340 450" : undefined}
        />
      </div>
      <header className="mw-plaque">
        <div className="mw-kicker" style={{ letterSpacing: ".18em" }}>
          EST. 1868 · BLOOMSBURY
        </div>
        <h1>Miss Wren’s Home</h1>
        <div>for Misplaced Masterpieces</div>
      </header>
      {compact ? <div className="mw-c-talk">{bubble}</div> : bubble}
      {compact && toDesk}
      <div className="mw-note">
        <div className="mw-note-head">
          <span>THE HOME'S LEDGER</span>
          <span>{fmtNum(progress.score)} PTS</span>
        </div>
        <div className={`mw-standing${progress.standing < 35 ? " is-low" : ""}`} title="The Home's good name decides which patrons write. Exhibitions move it most.">
          <span className="k">GOOD NAME</span>
          <span className="bar" aria-hidden="true">
            <i style={{ width: `${progress.standing}%` }} />
          </span>
          <b>{tier.name}</b>
        </div>
      </div>
      {!compact && !restored.length && (
        <div className="mw-abs mw-scrawl" style={{ left: 1262, top: 462, width: 130, fontSize: 18, transform: "rotate(-2deg)", zIndex: 5 }}>
          Paintings you restore hang here
        </div>
      )}
      {!compact && toDesk}
      {hangSlot !== null && (
        <>
          <div className="mw-overlay" onClick={() => setHangSlot(null)} />
          <div className="mw-dialog mw-hang" role="dialog" aria-labelledby="mw-hang-title" onKeyDown={(e) => e.key === "Escape" && setHangSlot(null)}>
            <div className="mw-kicker">THE STUDY WALL · FRAME {hangSlot + 1} OF {WALL_SLOTS.length}</div>
            <h3 id="mw-hang-title">Which painting shall hang here?</h3>
            <div className="mw-hang-list">
              {restored.map((p, k) => (
                <button
                  key={p.id}
                  type="button"
                  className={`mw-hang-item${progress.hung?.[hangSlot] === p.id ? " is-on" : ""}`}
                  ref={k === 0 ? focusOnMount : undefined}
                  onClick={() => {
                    onHang(hangSlot, p.id);
                    setHangSlot(null);
                    say(`${p.title}. A fine choice, dear; it suits the light.`);
                  }}
                >
                  <span className="mw-hang-thumb" style={{ background: p.tint[1] }}>
                    {!failedImages[p.id] && <img src={paintingUrl(p, 200)} alt="" onError={(e) => (e.currentTarget.style.display = "none")} />}
                  </span>
                  <b>{p.title}</b>
                  <i>{p.artist}</i>
                </button>
              ))}
            </div>
            <div className="mw-dialog-foot">
              <span />
              <button type="button" className="mw-btn" onClick={() => setHangSlot(null)}>
                Leave it as it is
              </button>
            </div>
          </div>
        </>
      )}
      <button type="button" className="mw-studio-line" onClick={onCredits}>
        <BrandSeal size={compact ? 40 : 44} />
        <span>Credits</span>
      </button>
    </div>
  );
}
