"use client";

// Small pieces shared by every room at the desk.

import React from "react";
import { WrenPortrait } from "./scenes";

/** The brass medallion: ask Miss Wren for a hint, which costs a little lamplight. */
/**
 * Miss Wren's medallion. On the Timeline she will name a card's century (a few times an evening, at a price);
 * everywhere else she only explains how the room works.
 */
export function Medallion({ cost, compact, onAsk, left, advice }: { cost: number; compact: boolean; onAsk: () => void; left?: number; advice?: boolean }) {
  const label = advice
    ? "Ask Miss Wren how this room works"
    : cost === 0
      ? "Ask Miss Wren for a hint"
      : `Ask Miss Wren for a hint (${left ?? 0} left, costs ${cost} seconds)`;
  return (
    <button type="button" className={`mw-medal${left === 0 ? " is-spent" : ""}`} onClick={onAsk} aria-label={label} title={advice ? "How this room works" : undefined}>
      <WrenPortrait size={compact ? 44 : 54} />
      {advice ? (
        <span className="mw-medal-q" aria-hidden="true">?</span>
      ) : (
      <span>
        ASK MISS WREN
        <small>{cost === 0 ? "FREE IN THE LESSON" : left === 0 ? "NO HINTS LEFT" : `${left} LEFT · −${cost} s`}</small>
      </span>
      )}
    </button>
  );
}

/** Focus an element when it mounts, without scrolling the page (the stage is scaled, and a plain autofocus jumps). */
export const focusOnMount = (el: HTMLElement | null) => {
  if (el) el.focus({ preventScroll: true });
};

/** Miss Wren's speech bubble at the desk. */
export function Bubble({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div className="mw-bubble" role="status">
      <WrenPortrait size={40} />
      <p>{text}</p>
    </div>
  );
}

/** Brass plate with the room's name, plus the room's chips and the medallion. */
export function DeskHeader({ kicker, children }: { kicker: string; children?: React.ReactNode }) {
  return (
    <div className="mw-deskhead">
      <div className="mw-plate">
        <div className="mw-kicker">{kicker}</div>
        <div className="mw-plate-title">Miss Wren’s Home for Misplaced Masterpieces</div>
      </div>
      <div className="mw-deskhead-chips">{children}</div>
    </div>
  );
}

/** Narrow screens: the room's status, pinned above the bottom menu. */
export function StatusBar({ children }: { children: React.ReactNode }) {
  return <div className="mw-c-bar">{children}</div>;
}
