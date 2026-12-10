"use client";

// Small pieces shared by every room at the desk.

import React from "react";
import { WrenPortrait } from "./scenes";

/** The brass medallion: ask Miss Wren for a hint, which costs a little lamplight. */
export function Medallion({ cost, compact, onAsk }: { cost: number; compact: boolean; onAsk: () => void }) {
  return (
    <button type="button" className="mw-medal" onClick={onAsk} aria-label={cost === 0 ? "Ask Miss Wren for a hint" : `Ask Miss Wren for a hint (costs ${cost} seconds)`}>
      <WrenPortrait size={compact ? 44 : 54} />
      <span>
        ASK MISS WREN
        <small>{cost === 0 ? "FREE IN THE LESSON" : `−${cost} s`}</small>
      </span>
    </button>
  );
}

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
