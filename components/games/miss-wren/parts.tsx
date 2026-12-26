"use client";

// Small shared pieces of the interface: icons, card faces, exhibit objects.

import React, { type CSSProperties } from "react";
import { KIND_INFO, LEDGER, fallbackPrint, type Card, type Kind } from "./data";
import { WorkArt } from "./art";

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function centuryOf(year: number): string {
  if (year <= 0) return "Antiquity";
  const c = Math.ceil(year / 100);
  const suffix = c % 100 >= 11 && c % 100 <= 13 ? "th" : c % 10 === 1 ? "st" : c % 10 === 2 ? "nd" : c % 10 === 3 ? "rd" : "th";
  return `${c}${suffix} century`;
}

export function Icon({ name }: { name: "home" | "desk" | "gallery" | "guide" | "gear" | "left" | "right" }) {
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, "aria-hidden": true } as const;
  switch (name) {
    case "home":
      return (<svg {...p}><path d="M3 11 L12 4 L21 11" /><path d="M5 10 V20 H19 V10" /><path d="M10 20 V14 H14 V20" /></svg>);
    case "desk":
      return (<svg {...p}><rect x="3" y="9" width="18" height="4" /><path d="M5 13 V20 M19 13 V20" /><path d="M8 9 L9 5 H15 L16 9" /></svg>);
    case "gallery":
      return (<svg {...p}><rect x="3" y="4" width="18" height="16" /><rect x="6" y="7" width="12" height="10" /><path d="M6 15 L10 11 L13 14 L15 12 L18 15" /></svg>);
    case "guide":
      return (<svg {...p} width={20} height={20}><path d="M4 5 Q8 3 12 6 Q16 3 20 5 V19 Q16 17 12 20 Q8 17 4 19 Z" /><path d="M12 6 V20" /></svg>);
    case "gear":
      return (<svg {...p} width={20} height={20}><circle cx="12" cy="12" r="3" /><path d="M12 2 V5 M12 19 V22 M2 12 H5 M19 12 H22 M4.9 4.9 L7 7 M17 17 L19.1 19.1 M4.9 19.1 L7 17 M17 7 L19.1 4.9" /></svg>);
    case "left":
      return (<svg {...p} width={16} height={16} strokeWidth={2}><path d="M15 5 L8 12 L15 19" /></svg>);
    case "right":
      return (<svg {...p} width={16} height={16} strokeWidth={2}><path d="M9 5 L16 12 L9 19" /></svg>);
  }
}

export function Seal({ filled, size = 30 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <path
        d="M15 2 L18 5 L22 4 L23 8 L27 10 L25 14 L27 18 L23 20 L22 24 L18 23 L15 27 L12 23 L8 24 L7 20 L3 18 L5 14 L3 10 L7 8 L8 4 L12 5 Z"
        fill={filled ? "#8c2323" : "none"}
        stroke={filled ? "#ebd09b" : "#c89d54"}
        strokeWidth={filled ? 0.8 : 1.2}
        strokeDasharray={filled ? undefined : "2 2"}
      />
      {filled && <circle cx="15" cy="14.5" r="5" fill="none" stroke="#f6c2a6" strokeWidth="1" />}
    </svg>
  );
}

/** The body of a specimen card, used on the desk, under the loupe and inside the lens. */
export function CardFace({ card, thumb, smallPrint, century, side, press }: { card: Card; thumb: number; smallPrint: boolean; century?: boolean; side?: boolean; press?: boolean }) {
  const print = LEDGER[card.id]?.print ?? fallbackPrint(card);
  return (
    <div className={`mw-face${side ? " is-side" : ""}`}>
      <div className="mw-active-head">
        <span>UNFILED · {KIND_INFO[card.kind].label.toUpperCase()}</span>
        <span className="mw-year-q">{century ? centuryOf(card.year).toUpperCase() : "YEAR ????"}</span>
      </div>
      <div className="mw-face-thumb" style={{ height: thumb }}>
        <WorkArt id={card.id} title={card.title} creator={card.creator} kind={card.kind} year={card.year} genre={card.genre} press={press} className="mw-work-art" />
      </div>
      <div className="mw-face-text">
        <h2 className={card.title.length > 34 ? "is-long" : undefined}>{card.title}</h2>
        <p className="mw-by">
          {KIND_INFO[card.kind].by} {card.creator}
        </p>
        {smallPrint && <p className="mw-small">{print}</p>}
      </div>
    </div>
  );
}

/** A work on its easel, with a paper label. */
export function ExhibitObject({ title, creator, kind }: { title: string; creator: string; kind: Kind }) {
  return (
    <div className="mw-exhibit">
      <div className="mw-exhibit-obj">
        <WorkArt title={title} creator={creator} kind={kind} className="mw-work-art" />
      </div>
      <div className="mw-exhibit-plaque">
        <b>{title}</b>
        <span>{creator}</span>
      </div>
    </div>
  );
}

export const KIND_COLOUR: Record<Kind, string> = { book: "#e4d3ae", art: "#b08a3e", music: "#f6efdc", stage: "#7c2424", film: "#8c2323", architecture: "#2c4f7c", history: "#d8d0b8" };
