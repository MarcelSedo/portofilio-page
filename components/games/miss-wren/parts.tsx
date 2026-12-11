"use client";

// Small shared pieces of the interface: icons, card faces, exhibit objects.

import React, { type CSSProperties } from "react";
import { KIND_INFO, LEDGER, fallbackPrint, type Card, type CurioIcon, type Kind } from "./data";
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

/** Abstract thumbnail for a card, by kind. Never a reproduction, never a hint at the era. */
export function KindThumb({ card, height }: { card: Card; height: number }) {
  const h = hash(card.id);
  const hue = h % 360;
  const a = `hsl(${hue} 30% 38%)`;
  const b = `hsl(${(hue + 40) % 360} 28% 22%)`;
  const c = `hsl(${(hue + 200) % 360} 25% 45%)`;
  const base: CSSProperties = { height, position: "relative" };
  switch (card.kind) {
    case "art":
      return (
        <div style={{ ...base, border: "8px solid #b08a3e", outline: "1px solid #6e4d1b", boxShadow: "inset 0 0 0 2px #f6e3b4", background: `linear-gradient(${h % 180}deg, ${a}, ${b} 60%, ${c})` }}>
          <span className="mw-face-tag">OIL ON CANVAS</span>
        </div>
      );
    case "book":
      return (
        <div style={{ ...base, background: "#f4ead2", border: "3px double #5a3a20", display: "grid", placeItems: "center" }}>
          <div style={{ width: "46%", height: "70%", borderRadius: "50%", border: `1.5px solid ${b}`, display: "grid", placeItems: "center", font: "italic 600 16px var(--display)", color: b }}>Ex Libris</div>
          <span className="mw-face-tag">BOOKPLATE</span>
        </div>
      );
    case "music":
      return (
        <div style={{ ...base, background: "#f6efdc", border: "1px solid #8a7456", backgroundImage: "repeating-linear-gradient(transparent 0 10px, #4d3f30 10px 11px)", backgroundSize: "100% 55px", backgroundRepeat: "repeat-x", backgroundPosition: "0 14px" }}>
          {[0.18, 0.34, 0.52, 0.7].map((x, i) => (
            <span key={i} style={{ position: "absolute", left: `${x * 100}%`, top: 14 + ((h >> (i * 3)) % 4) * 10, width: 9, height: 7, borderRadius: "50%", background: "#22190f" }} />
          ))}
          <span className="mw-face-tag">SCORE</span>
        </div>
      );
    case "stage":
      return (
        <div style={{ ...base, background: "#ece0bd", border: "1px solid #8a7456", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <div style={{ width: "100%", padding: "4px 0", background: "#7c2424", color: "#f6e3b4", font: "700 12px var(--display)", letterSpacing: ".22em", textAlign: "center" }}>TONIGHT</div>
          <div style={{ width: "40%", height: 2, background: "#7c2424" }} />
          <span className="mw-face-tag">PLAYBILL</span>
        </div>
      );
    case "film":
      return (
        <div style={{ ...base, background: "#8c2323", borderLeft: "6px dotted #f1e6cc", borderRight: "6px dotted #f1e6cc", display: "grid", placeItems: "center" }}>
          <div style={{ border: "1.5px solid #ebd09b", padding: "6px 12px", font: "700 11px var(--mono)", letterSpacing: ".2em", color: "#f6e3b4" }}>ADMIT ONE</div>
          <span className="mw-face-tag">TICKET</span>
        </div>
      );
    case "history":
      return (
        <div style={{ ...base, background: "#f2ecdc", border: "1px solid #8a7456", padding: 6 }}>
          <div style={{ textAlign: "center", borderBottom: "3px double #22190f", font: "700 15px var(--note)", color: "#22190f" }}>The Chronicle</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 5, marginTop: 6 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ height: height - 40, background: "repeating-linear-gradient(#8a7d68 0 1px, transparent 1px 5px)" }} />
            ))}
          </div>
          <span className="mw-face-tag">NEWSPAPER</span>
        </div>
      );
  }
}

/** The body of a specimen card, used on the desk, under the loupe and inside the lens. */
export function CardFace({ card, thumb, smallPrint, century }: { card: Card; thumb: number; smallPrint: boolean; century?: boolean }) {
  const print = LEDGER[card.id]?.print ?? fallbackPrint(card);
  return (
    <div className="mw-face">
      <div className="mw-active-head">
        <span>UNFILED · {KIND_INFO[card.kind].label.toUpperCase()}</span>
        <span className="mw-year-q">{century ? centuryOf(card.year).toUpperCase() : "YEAR ????"}</span>
      </div>
      <div className="mw-face-thumb" style={{ height: thumb }}>
        <WorkArt id={card.id} title={card.title} creator={card.creator} kind={card.kind} year={card.year} genre={card.genre} className="mw-work-art" />
      </div>
      <h2>{card.title}</h2>
      <p className="mw-by">
        {KIND_INFO[card.kind].by} {card.creator}
      </p>
      {smallPrint && <p className="mw-small">{print}</p>}
    </div>
  );
}

export function CurioIconSvg({ icon }: { icon: CurioIcon }) {
  const p = { width: 46, height: 46, viewBox: "0 0 54 54", "aria-hidden": true } as const;
  switch (icon) {
    case "brooch":
      return (<svg {...p}><ellipse cx="27" cy="27" rx="16" ry="20" fill="#14110f" stroke="#c89d54" strokeWidth="2" /><ellipse cx="27" cy="27" rx="9" ry="12" fill="#2a2522" /></svg>);
    case "quill":
      return (<svg {...p}><path d="M10 48 Q28 26 46 6 Q40 24 30 34 Q20 44 10 48 Z" fill="#1a1a22" stroke="#6a6a80" /></svg>);
    case "token":
      return (<svg {...p}><circle cx="27" cy="27" r="18" fill="none" stroke="#c89d54" strokeWidth="3" /><circle cx="27" cy="27" r="12" fill="#c89d54" /><text x="27" y="31" textAnchor="middle" fontSize="11" fontWeight="700" fill="#22190f">G</text></svg>);
    case "score":
      return (<svg {...p}><rect x="12" y="10" width="30" height="36" fill="#efe4c4" stroke="#8a7456" /><g stroke="#22190f"><line x1="16" y1="18" x2="38" y2="18" /><line x1="16" y1="24" x2="38" y2="24" /><line x1="16" y1="30" x2="38" y2="30" /></g><circle cx="22" cy="24" r="2" fill="#22190f" /></svg>);
    case "ticket":
      return (<svg {...p}><rect x="8" y="16" width="38" height="22" fill="#8c2323" stroke="#ebd09b" /><text x="27" y="31" textAnchor="middle" fontSize="7" fill="#ebd09b">ADMIT ONE</text></svg>);
    case "button":
      return (<svg {...p}><circle cx="27" cy="27" r="16" fill="none" stroke="#c89d54" strokeWidth="3" /><circle cx="27" cy="27" r="13" fill="#b08a3e" /><path d="M27 17 V36 M21 31 Q27 38 33 31 M23 21 H31" stroke="#3b2608" strokeWidth="2" fill="none" /></svg>);
    case "book":
      return (<svg {...p}><rect x="14" y="10" width="26" height="34" fill="#2a1d12" stroke="#c89d54" /><path d="M27 18 V30 M22 23 H32" stroke="#ebd09b" strokeWidth="2" /></svg>);
    case "key":
      return (<svg {...p}><circle cx="16" cy="27" r="8" fill="none" stroke="#c89d54" strokeWidth="3" /><path d="M24 27 H46 M40 27 V34 M34 27 V32" stroke="#c89d54" strokeWidth="3" /></svg>);
    case "shell":
      return (<svg {...p}><path d="M27 10 L44 40 H10 Z" fill="#efe4c4" stroke="#8a7456" /></svg>);
    case "glove":
      return (<svg {...p}><path d="M16 44 V22 L20 12 L24 22 L28 10 L32 22 L36 14 L38 26 V44 Z" fill="#efe4c4" stroke="#8a7456" /></svg>);
    case "lens":
      return (<svg {...p}><circle cx="17" cy="28" r="9" fill="#cfe3ea" fillOpacity=".35" stroke="#c89d54" strokeWidth="2.5" /><circle cx="37" cy="28" r="9" fill="#cfe3ea" fillOpacity=".35" stroke="#c89d54" strokeWidth="2.5" /><path d="M26 27 Q27 23 28 27" stroke="#c89d54" strokeWidth="2.5" fill="none" /><path d="M46 28 Q50 34 48 44" stroke="#14110f" fill="none" /></svg>);
    case "medal":
      return (<svg {...p}><path d="M19 6 H35 L31 24 H23 Z" fill="#8c2323" /><path d="M24 6 H30 L28 24 H26 Z" fill="#efe4c4" /><path d="M21 6 H23 L24.5 24 H23.5 Z M31 6 H33 L30.5 24 H29.5 Z" fill="#2a3e7a" /><circle cx="27" cy="35" r="12" fill="#a0702e" stroke="#ebd09b" strokeWidth="1.5" /><path d="M21 37 L24 31 L27 35 L30 31 L33 37 Z" fill="#ebd09b" /></svg>);
    case "teacup":
      return (<svg {...p}><path d="M10 20 H38 Q38 38 24 40 Q10 38 10 20 Z" fill="#eef3ea" stroke="#3d6b55" strokeWidth="1.5" /><path d="M38 24 Q46 24 44 31 Q42 36 36 34" fill="none" stroke="#3d6b55" strokeWidth="2" /><ellipse cx="24" cy="44" rx="17" ry="3" fill="#eef3ea" stroke="#3d6b55" /><path d="M16 27 Q24 31 32 27" stroke="#c89d54" fill="none" /><path d="M30 20 L33 14" stroke="#8a7456" strokeWidth="1.2" /></svg>);
    case "compass":
      return (<svg {...p}><circle cx="27" cy="29" r="17" fill="#22190f" stroke="#c89d54" strokeWidth="3" /><circle cx="27" cy="8" r="3" fill="none" stroke="#c89d54" strokeWidth="2" /><path d="M27 15 L31 29 L27 43 L23 29 Z" fill="#efe4c4" /><path d="M27 15 L31 29 H23 Z" fill="#8c2323" /></svg>);
    case "orrery":
      return (<svg {...p}><ellipse cx="27" cy="27" rx="20" ry="8" fill="none" stroke="#c89d54" strokeWidth="1.5" /><ellipse cx="27" cy="27" rx="12" ry="5" fill="none" stroke="#c89d54" strokeWidth="1.2" /><circle cx="27" cy="27" r="5" fill="#f2b544" /><circle cx="46" cy="28" r="3" fill="#5e8fb8" /><circle cx="17" cy="31" r="2.2" fill="#b86a4a" /><path d="M27 32 V46 M19 47 H35" stroke="#c89d54" strokeWidth="2" /></svg>);
  }
}


/** A work as it stands in the exhibition room: a small painted object, shaped by its kind and varied by its title. */
export function ExhibitObject({ title, creator, kind, small, plinth }: { title: string; creator: string; kind: Kind; small?: boolean; plinth?: boolean }) {
  return (
    <div className={`mw-exhibit${small ? " is-small" : ""}${plinth ? " on-plinth" : ""}`}>
      <div className="mw-exhibit-obj">
        <WorkArt title={title} creator={creator} kind={kind} tight className="mw-work-art" />
      </div>
      <div className="mw-exhibit-plaque">
        <b>{title}</b>
        <span>{creator}</span>
      </div>
    </div>
  );
}

export const KIND_COLOUR: Record<Kind, string> = { book: "#e4d3ae", art: "#b08a3e", music: "#f6efdc", stage: "#7c2424", film: "#8c2323", history: "#d8d0b8" };
