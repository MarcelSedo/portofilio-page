"use client";

// Miss Wren's lessons: the guided first round on the Timeline, and a short introduction
// the first time a player opens the Map or the Letters.

import { focusOnMount } from "./kit";
import React, { useEffect, useRef } from "react";
import type { Card } from "./data";
import { fmtYear } from "./core";
import { WrenPortrait } from "./scenes";

/** Hamlet on the shelf, then Pride and Prejudice, then Frankenstein (which has a ledger card). */
export const LESSON_CARDS = ["Q41567", "Q170583", "Q150827"];
export const LESSON_GIFT = 4;

export type LessonStep = "intro" | "place" | "placed" | "loupe" | "hint" | "place2" | "ledgerIntro" | "ledger" | "done";
const ORDER: LessonStep[] = ["intro", "place", "placed", "loupe", "hint", "place2", "ledgerIntro", "ledger", "done"];

export function lessonText(step: LessonStep, s: { ok: boolean; card: Card | null; last: Card | null }): string {
  switch (step) {
    case "intro":
      return "Welcome to the desk, dear. Every card that comes to us has been misfiled somewhere. Our task is to put them back on the shelf in the order they were made. Hamlet is already there. The lamp is paused while I show you round.";
    case "place":
      return `Here is ${s.card?.title ?? "a card"}. Was it written before Hamlet or after? Drag the card onto a + on the shelf, or simply click the + where it belongs.`;
    case "placed":
      return s.ok
        ? `Quite right: ${s.last?.title} came out in ${s.last ? fmtYear(s.last.year) : ""}. Every card filed true earns points and a puzzle piece for the Gallery. Three in a row doubles the points.`
        : `Not quite. It has gone to its true place anyway, marked CORRECTED. In a real round a misfiled card costs five seconds of lamplight, so it pays to think.`;
    case "loupe":
      return `Now, ${s.card?.title ?? "this one"}. Pick up the loupe on the desk and run it over the card. It shows the small print: a publisher, a donor, a theatre. Clues, never the year.`;
    case "hint":
      return "When you are truly stuck, click my medallion up top. I shall tell you the century. In a real round it costs you a few seconds, so use me sparingly.";
    case "place2":
      return "There, the century is written on the card. Now file it on the shelf.";
    case "ledgerIntro":
      return "Every few cards, the ledger opens by itself and asks four quick questions about the work you just filed. The lamp waits while you write. Answer all four and the card gets a gilt edge.";
    case "ledger":
      return "";
    case "done":
      return "That is all there is to it. In a real round the lamp burns for ninety seconds and the cards keep coming. The Map and the Letters I shall explain when you first open them. Here are a few puzzle pieces to start your first painting.";
  }
}

/** Miss Wren's lesson panel. */
export function Coach(props: {
  step: LessonStep;
  text: string;
  onNext?: () => void;
  onEnd?: (next: "play" | "study") => void;
  onSkip?: () => void;
}) {
  const { step, text, onNext, onEnd, onSkip } = props;
  const n = ORDER.indexOf(step) + 1;
  const ref = useRef<HTMLElement | null>(null);
  // On narrow screens the panel sits in the page: bring it into view at each new step.
  useEffect(() => {
    const el = ref.current;
    if (el && el.closest(".mw-compact")) el.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  }, [step]);
  return (
    <aside className="mw-coach" role="status" aria-live="polite" ref={ref}>
      <WrenPortrait size={64} />
      <div className="mw-coach-body">
        <div className="mw-coach-head">
          <span>A LESSON WITH MISS WREN</span>
          <span>
            {n} / {ORDER.length}
          </span>
        </div>
        <p>{text}</p>
        <div className="mw-coach-actions">
          {onSkip && (
            <button type="button" className="mw-coach-skip" onClick={onSkip}>
              Skip the lesson
            </button>
          )}
          {onNext && (
            <button type="button" className="mw-btn" onClick={onNext} ref={focusOnMount}>
              Go on →
            </button>
          )}
          {onEnd && (
            <>
              <button type="button" className="mw-btn-ghost" onClick={() => onEnd("study")}>
                Back to the Study
              </button>
              <button type="button" className="mw-btn" onClick={() => onEnd("play")} ref={focusOnMount}>
                Start a real round →
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}

/** One-time introduction shown the first time a player opens the Map or the Letters. The clock waits. */
export function RoomIntro({ title, lines, onBegin }: { title: string; lines: string[]; onBegin: () => void }) {
  return (
    <div className="mw-intro-wrap">
      <aside className="mw-coach mw-intro" role="dialog" aria-label={title}>
        <WrenPortrait size={72} />
        <div className="mw-coach-body">
          <div className="mw-coach-head">
            <span>{title.toUpperCase()}</span>
          </div>
          {lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
          <div className="mw-coach-actions">
            <button type="button" className="mw-btn" onClick={onBegin} ref={focusOnMount}>
              Light the lamp →
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
