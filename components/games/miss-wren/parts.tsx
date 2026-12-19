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
    case "architecture":
      return (
        <div style={{ ...base, background: "#22406a", border: "1px solid #0f2340", backgroundImage: "linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px)", backgroundSize: "12px 12px", display: "grid", placeItems: "center" }}>
          <div style={{ border: "1.5px solid #e8eef5", padding: "6px 12px", font: "700 11px var(--mono)", letterSpacing: ".2em", color: "#e8eef5" }}>ELEVATION</div>
          <span className="mw-face-tag">PLAN</span>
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

/** The treasures in the cabinet, each drawn as a small object (viewBox 64 x 64). */
const TREASURE_ART: Record<CurioIcon, string> = {
  folio: `<rect x="17" y="7" width="32" height="50" fill="#d8c8a0"/><rect x="15" y="6" width="32" height="50" fill="#e9dcbc"/><rect x="13" y="5" width="32" height="50" fill="#f6eed8" stroke="#a8946a" stroke-width=".6"/>
<path d="M45 6 l2 1 v49 l-2 -1z M45 56 l2 0" fill="#cdbb92"/>
<text x="29" y="11.5" font-size="3.1" text-anchor="middle" font-family="Georgia,serif" fill="#22190f" letter-spacing=".2">SHAKESPEARES</text>
<rect x="17" y="13.2" width="24" height=".6" fill="#22190f"/>
<g fill="#5a4a36"><rect x="19" y="15" width="20" height=".9"/><rect x="21" y="16.8" width="16" height=".7"/></g>
<rect x="20" y="20" width="18" height="22" fill="#efe6cc" stroke="#22190f" stroke-width=".7"/>
<g stroke="#22190f" stroke-width=".25" opacity=".55"><path d="M21 21 l16 0M21 22.2 l16 0M21 23.4 l16 0M21 24.6 l16 0M21 25.8 l16 0M21 27 l16 0M21 28.2 l16 0M21 29.4 l16 0M21 30.6 l16 0"/></g>
<path d="M24.5 30 q0 -7 4.5 -7 q4.5 0 4.5 7 q0 4 -2 6 h-5 q-2 -2 -2 -6z" fill="#e9dcbc" stroke="#22190f" stroke-width=".5"/>
<path d="M25 27 q1 -5 4 -5.4 q3 .4 4 5.4 q-1 -2.4 -4 -2.6 q-3 .2 -4 2.6z" fill="#3a2a1a"/>
<g fill="none" stroke="#22190f" stroke-width=".35"><path d="M27.2 29.5 h1.2M29.6 29.5 h1.2M29 30 v2.6M28 33.6 q1 .6 2 0"/></g>
<path d="M22 42 q7 -6.5 14 0 z" fill="#f6eed8" stroke="#22190f" stroke-width=".5"/><path d="M23.5 41.6 l5.5 -2.8 l5.5 2.8" fill="none" stroke="#22190f" stroke-width=".35"/>
<g fill="#5a4a36"><rect x="18" y="45" width="22" height=".8"/><rect x="21" y="47" width="16" height=".7"/></g>
<text x="29" y="52.2" font-size="2.2" text-anchor="middle" font-family="Georgia,serif" fill="#22190f">LONDON · 1623</text>`,
  dictionary: `<rect x="10" y="12" width="20" height="42" rx="2" fill="#6b3a1c" stroke="#2a170b"/><rect x="33" y="10" width="20" height="44" rx="2" fill="#5c2f16" stroke="#2a170b"/>
<g fill="#c89d54"><rect x="10" y="17" width="20" height="2"/><rect x="10" y="47" width="20" height="2"/><rect x="33" y="15" width="20" height="2"/><rect x="33" y="47" width="20" height="2"/></g>
<rect x="13" y="22" width="14" height="9" fill="#8c2323"/><rect x="36" y="20" width="14" height="9" fill="#8c2323"/>
<text x="20" y="27.6" font-size="3" text-anchor="middle" fill="#f2d58a" font-family="Georgia,serif">JOHNSON</text><text x="43" y="25.6" font-size="3" text-anchor="middle" fill="#f2d58a" font-family="Georgia,serif">JOHNSON</text>
<text x="20" y="40" font-size="5" text-anchor="middle" fill="#c89d54" font-family="Georgia,serif">I</text><text x="43" y="40" font-size="5" text-anchor="middle" fill="#c89d54" font-family="Georgia,serif">II</text>`,
  blake: `<rect x="12" y="5" width="40" height="54" fill="#efe2bf" stroke="#a8946a" stroke-width=".6"/>
<rect x="15" y="8" width="34" height="48" fill="#e7d3a4"/>
<path d="M15 8 h34 v14 q-8 4 -17 2 q-9 -2 -17 2z" fill="#9cc0c8" opacity=".55"/>
<path d="M15 44 q9 -4 17 -1 q9 3 17 -1 v14 h-34z" fill="#8fae6a" opacity=".55"/>
<path d="M44 56 c-2 -10 3 -16 1 -26 c-1 -7 3 -12 4 -16" fill="none" stroke="#5a3a1c" stroke-width="2.2" stroke-linecap="round"/>
<g fill="none" stroke="#5a7a3a" stroke-width=".8" stroke-linecap="round"><path d="M45 22 c-6 -3 -12 0 -16 -3 c-3 -2 -5 0 -6 2"/><path d="M46 32 c-4 1 -6 4 -10 3"/><path d="M23 21 c-1 -2 -3 -2 -4 0 c0 2 2 2 3 1"/></g>
<g fill="#d9534f"><circle cx="20" cy="19" r="1"/><circle cx="35" cy="34.6" r="1"/><circle cx="28" cy="17.6" r=".8"/></g>
<text x="29" y="15.2" font-size="5.6" text-anchor="middle" font-family="Georgia,serif" font-style="italic" fill="#b5442c">Songs</text>
<text x="29" y="19.6" font-size="2" text-anchor="middle" font-family="Georgia,serif" font-style="italic" fill="#5a3a1c">of Innocence &amp; of Experience</text>
<g stroke="#6e4a2a" stroke-width=".5" opacity=".8"><path d="M18 27 h18M18 29.2 h16M18 31.4 h18M18 33.6 h12"/><path d="M18 37 h18M18 39.2 h15M18 41.4 h17"/></g>
<path d="M18 50 q3 -4 6 -1 q2 -3 5 0" fill="none" stroke="#5a3a1c" stroke-width=".7"/><circle cx="21" cy="47.6" r="1.3" fill="#f2c27a" stroke="#5a3a1c" stroke-width=".4"/>`,
  programme: `<rect x="14" y="6" width="36" height="52" fill="#f1e6cc" stroke="#8a7456"/><rect x="17" y="9" width="30" height="46" fill="none" stroke="#8c2323" stroke-width="1.2"/>
<text x="32" y="17" font-size="4" text-anchor="middle" fill="#8c2323" font-family="Georgia,serif" font-weight="700">SAVOY</text><text x="32" y="21.5" font-size="2.6" text-anchor="middle" fill="#22190f" font-family="Georgia,serif">THEATRE</text>
<path d="M22 34 q10 -12 20 0 z" fill="#c89d54" stroke="#6e4d1b" stroke-width=".6"/><g stroke="#6e4d1b" stroke-width=".5"><path d="M32 34 L26 26M32 34 L30 24.5M32 34 L34 24.5M32 34 L38 26"/></g>
<text x="32" y="43" font-size="4.4" text-anchor="middle" fill="#22190f" font-family="Georgia,serif" font-style="italic">The Mikado</text><text x="32" y="49" font-size="2.6" text-anchor="middle" fill="#5a4a36" font-family="Georgia,serif">MARCH 1885</text>
<path d="M40 52 q4 -3 6 1" fill="none" stroke="#1d3e8a" stroke-width=".7"/>`,
  record: `<rect x="6" y="8" width="44" height="44" fill="#1d3e8a" opacity=".85"/><circle cx="40" cy="30" r="20" fill="#111" stroke="#333"/>
<g fill="none" stroke="#2a2a2a" stroke-width=".7"><circle cx="40" cy="30" r="16.5"/><circle cx="40" cy="30" r="13.5"/><circle cx="40" cy="30" r="11"/></g>
<circle cx="40" cy="30" r="8" fill="#1a1a1a" stroke="#c89d54" stroke-width="1"/><text x="40" y="28.5" font-size="2.4" text-anchor="middle" fill="#e3c27a" font-family="Georgia,serif">PARLOPHONE</text><circle cx="40" cy="30" r="1.2" fill="#000"/>
<text x="8.5" y="46" font-size="3.2" fill="#f1e6cc" font-family="Georgia,serif" font-weight="700">PLEASE</text><text x="8.5" y="50" font-size="3.2" fill="#f1e6cc" font-family="Georgia,serif" font-weight="700">PLEASE ME</text>`,
  alice: `<rect x="5" y="10" width="54" height="44" rx="1.5" fill="#24331c"/>
<rect x="7" y="12" width="24.6" height="40" fill="#f4ecd4"/><rect x="32.4" y="12" width="24.6" height="40" fill="#f6efd9"/>
<path d="M32 12 v40" stroke="#bfae84" stroke-width=".8"/>
<g fill="none" stroke="#3a2c1c" stroke-width=".45" stroke-linecap="round"><path d="M10 17 c3 -.8 5 .6 8 0 s5 -.6 8 0 s3 .4 3 .2"/><path d="M10 20 c3 -.6 6 .5 9 0 s6 -.5 9 .2"/><path d="M10 23 c4 -.6 6 .5 10 0 s5 -.3 8 .1"/><path d="M10 26 c3 -.6 5 .5 9 0 s6 -.5 9 0"/><path d="M10 29 c3 -.5 6 .5 9 0 s4 -.3 6 0"/><path d="M10 32 c4 -.6 6 .5 9 0 s6 -.5 9 0"/><path d="M10 35 c3 -.5 6 .5 9 0 s6 -.5 9 .1"/><path d="M10 38 c3 -.6 5 .5 9 0 s4 -.3 7 0"/><path d="M10 41 c3 -.5 6 .5 9 0 s6 -.5 9 0"/><path d="M10 44 c3 -.6 6 .5 9 0"/></g>
<g fill="none" stroke="#2a2016" stroke-width=".6" stroke-linecap="round" stroke-linejoin="round">
<path d="M44 18.5 c-2.4 0 -3.6 2 -3.4 4.2 c.2 2 1.6 3.3 3.4 3.3 c1.9 0 3.2 -1.4 3.3 -3.4 c.1 -2.3 -1.2 -4.1 -3.3 -4.1z"/>
<path d="M40.8 21 c-1.4 3 -1.6 7 -.6 10 M47.4 21 c1.2 3 1.6 6.6 .8 9.6"/>
<path d="M42.6 26 l-.6 3 h4.4 l-.6 -3"/>
<path d="M42 29 c-2.6 4 -4.6 10 -5.6 16 h15.4 c-1 -6 -3 -12 -5.4 -16"/>
<path d="M41.6 30.6 c-2 1.6 -3.6 3.6 -4.4 6 M46.8 30.6 c2 1.6 3.4 3.6 4 6"/>
<path d="M39.6 40 c3 1 6 1 9 0"/><path d="M42.4 45 v4 M46 45 v4"/></g>
<g fill="#2a2016"><ellipse cx="42.6" cy="49.4" rx="1.2" ry=".6"/><ellipse cx="46.2" cy="49.4" rx="1.2" ry=".6"/></g>
<path d="M43 22.6 h.01 M45.2 22.6 h.01" stroke="#2a2016" stroke-width=".8" stroke-linecap="round"/>`,
  kelmscott: `<rect x="10" y="6" width="44" height="54" fill="#f2ead2" stroke="#8a7456"/><rect x="14" y="10" width="36" height="46" fill="none" stroke="#22190f" stroke-width="2.4"/>
<g fill="none" stroke="#22190f" stroke-width="1"><path d="M14 18 q6 -6 12 0 t12 0 t12 0"/><path d="M14 48 q6 6 12 0 t12 0 t12 0"/></g>
<rect x="18" y="22" width="12" height="12" fill="#22190f"/><text x="24" y="31.6" font-size="10" text-anchor="middle" fill="#f2ead2" font-family="Georgia,serif" font-weight="700">W</text>
<g stroke="#22190f" stroke-width="1"><path d="M33 24 h13M33 28 h13M33 32 h13M18 38 h28M18 42 h28M18 46 h22"/></g><text x="32" y="17.4" font-size="3" text-anchor="middle" fill="#8c2323" font-family="Georgia,serif">CHAUCER</text>`,
  sketchbook: `<rect x="6" y="14" width="52" height="36" rx="2" fill="#4a2a18" stroke="#22130a"/><rect x="9" y="17" width="22" height="30" fill="#f1e6cc"/><rect x="33" y="17" width="22" height="30" fill="#f1e6cc"/>
<rect x="10" y="18" width="20" height="16" fill="#e7b25a" opacity=".75"/><rect x="10" y="26" width="20" height="10" fill="#c8643a" opacity=".55"/><path d="M10 36 h20" stroke="#5b6e7a" stroke-width="2.4" opacity=".7"/><circle cx="22" cy="27" r="3" fill="#fff4c2" opacity=".9"/>
<rect x="34" y="18" width="20" height="18" fill="#9fb8c8" opacity=".7"/><path d="M34 30 q6 -6 10 -2 q4 -5 10 0 v6 h-20 z" fill="#5b6e7a" opacity=".7"/><path d="M36 40 q8 -2 16 0" stroke="#7a5a2a" stroke-width=".8" fill="none"/>
<path d="M31 17 v30" stroke="#22130a"/>`,
  bronte: `<ellipse cx="32" cy="52" rx="24" ry="3" fill="#000" opacity=".25"/>
<rect x="9" y="22" width="30" height="24" fill="#8a6a44"/><rect x="10" y="23" width="13.6" height="22" fill="#f3e9cf"/><rect x="24.4" y="23" width="13.6" height="22" fill="#f6eed8"/>
<path d="M24 23 v22" stroke="#bfae84" stroke-width=".5"/>
<g stroke="#4a3a28" stroke-width=".28"><path d="M11 25 h11.6M11 26.2 h11.6M11 27.4 h11.6M11 28.6 h11.6M11 29.8 h11.6M11 31 h11.6M11 32.2 h11.6M11 33.4 h11.6M11 34.6 h11.6M11 35.8 h11.6M11 37 h11.6M11 38.2 h11.6M11 39.4 h11.6M11 40.6 h11.6M11 41.8 h10M11 43 h11.6"/><path d="M25.4 25 h11.6M25.4 26.2 h11.6M25.4 27.4 h11.6M25.4 28.6 h11.6M25.4 29.8 h11.6M25.4 31 h11.6M25.4 32.2 h11.6M25.4 33.4 h11.6M25.4 34.6 h11.6M25.4 35.8 h11.6M25.4 37 h11.6M25.4 38.2 h11.6M25.4 39.4 h11.6M25.4 40.6 h8"/></g>
<circle cx="47" cy="44" r="6.4" fill="#b4823a" stroke="#6e4d1b"/><circle cx="47" cy="44" r="4.8" fill="none" stroke="#8a6228" stroke-width=".5"/><path d="M45 42.6 q2 -2 3.4 0 q.6 2 -.4 3.2 q-1.6 .8 -3 -.4z" fill="#8a6228"/>
<circle cx="37" cy="17" r="10" fill="#f6eed8" stroke="#c89d54" stroke-width="2.2"/>
<clipPath id="mw-tr-lens"><circle cx="37" cy="17" r="8.8"/></clipPath>
<g clip-path="url(#mw-tr-lens)"><rect x="27" y="7" width="20" height="20" fill="#f6eed8"/><g fill="none" stroke="#3a2c1c" stroke-width=".6" stroke-linecap="round"><path d="M29 11 c2 -1 3 1 5 0 s3 -1 5 0 s3 1 5 0"/><path d="M29 14.5 c2 -1 3 1 5 0 s3 -1 5 0 s3 1 5 0"/><path d="M29 18 c2 -1 3 1 5 0 s3 -1 5 0 s3 1 5 0"/><path d="M29 21.5 c2 -1 3 1 5 0 s3 -1 4 0"/></g></g>
<path d="M30 24 l-5 6" stroke="#5a3a1c" stroke-width="3" stroke-linecap="round"/>`,
  photo: `<rect x="12" y="6" width="40" height="52" fill="#d9c7a0" stroke="#8a7456"/><ellipse cx="32" cy="29" rx="14" ry="18" fill="#6e5236"/>
<ellipse cx="32" cy="29" rx="12.5" ry="16.5" fill="#a88a64"/><ellipse cx="32" cy="25" rx="6" ry="7.4" fill="#e2cfa8"/><path d="M24 26 q8 -14 16 0 q-1 -8 -8 -9 q-7 1 -8 9z" fill="#4a3424"/><path d="M20 46 q12 -14 24 0" fill="#4a3424"/>
<text x="32" y="54" font-size="2.6" text-anchor="middle" fill="#5a4a36" font-family="Georgia,serif" font-style="italic">J. M. Cameron</text>`,
  vase: `<ellipse cx="32" cy="56" rx="12" ry="2.5" fill="#000" opacity=".3"/>
<path d="M26 8 h12 v4 q10 6 10 20 q0 16 -12 22 h-8 q-12 -6 -12 -22 q0 -14 10 -20 z" fill="#1d2433" stroke="#0b0f18"/>
<path d="M20 16 q-6 4 -2 12M44 16 q6 4 2 12" fill="none" stroke="#1d2433" stroke-width="2.6"/>
<g fill="#eef0f2"><circle cx="27" cy="30" r="2"/><path d="M25.5 32 l-2 9 h5 l-1 -9z"/><path d="M34 26 q4 -2 6 2 q-3 8 -1 13 h-4 q-2 -6 -1 -15z"/><path d="M22 44 q10 -3 20 0" stroke="#eef0f2" stroke-width="1" fill="none"/><path d="M30 24 q2 -3 4 0" stroke="#eef0f2" fill="none"/></g>`,
  textile: `<path d="M6 10 h52 v40 q-6 4 -13 0 q-7 4 -13 0 q-7 4 -13 0 q-7 4 -13 0 z" fill="#25385c"/>
<g fill="#c8443a"><circle cx="16" cy="22" r="3"/><circle cx="44" cy="36" r="3"/><circle cx="32" cy="16" r="2.4"/></g><g fill="#f2e6c8"><circle cx="15" cy="21" r=".5"/><circle cx="43" cy="35" r=".5"/></g>
<g fill="#e6d3a2" stroke="#6e5a3e" stroke-width=".4"><path d="M22 34 q6 -6 12 -2 q-2 3 -6 3 l3 4 q-6 0 -9 -5z"/><path d="M38 20 q6 -5 11 -1 q-2 3 -5 3 l2 4 q-5 0 -8 -6z"/></g>
<g fill="none" stroke="#5e8f6a" stroke-width="1.2"><path d="M8 40 q10 -8 18 -2 q8 6 18 -2 q6 -4 12 0"/><path d="M10 14 q6 6 12 2"/></g><g fill="#5e8f6a"><path d="M18 40 q2 -4 5 -2 q-2 3 -5 2z"/><path d="M40 38 q3 -3 5 0 q-3 2 -5 0z"/></g>`,
  hogarth: `<rect x="5" y="8" width="54" height="46" fill="#1a120a"/><rect x="8" y="11" width="48" height="40" fill="#eee5cd"/>
<g stroke="#2a2016" stroke-width=".3" opacity=".55"><path d="M9 12 l46 0M9 13.4 l46 0M9 14.8 l46 0M9 16.2 l46 0M9 17.6 l46 0M9 19 l46 0M9 20.4 l46 0M9 21.8 l46 0M9 23.2 l46 0"/></g>
<rect x="38" y="13" width="12" height="15" fill="#eee5cd" stroke="#2a2016" stroke-width=".6"/><path d="M44 13 v15 M38 20.5 h12" stroke="#2a2016" stroke-width=".5"/>
<path d="M9 40 h46" stroke="#2a2016" stroke-width=".6"/><g stroke="#2a2016" stroke-width=".3" opacity=".6"><path d="M9 42 l46 0M9 44 l46 0M9 46 l46 0M9 48 l46 0M9 50 l46 0"/></g>
<rect x="24" y="33" width="16" height="2" fill="#2a2016"/><path d="M26 35 v6 M38 35 v6" stroke="#2a2016" stroke-width=".9"/>
<path d="M17 24 q2.6 -.4 3 2.2 q.2 2 -1.4 2.6 l1.8 1.4 q3 1.6 3.4 5 l.6 5.6 h-2 l-.8 8 h-1.8 l-.4 -7 l-.6 7 h-1.8 l-.2 -8 h-1.6 l1 -6 q.2 -3 2 -4.6 q-2.6 -1 -1.8 -3.6 q.4 -2 1.8 -2.6z" fill="#2a2016"/>
<path d="M33 25 q2.2 0 2.6 2.2 q.2 2 -1.6 2.6 q3.6 1.4 3.8 6 l.6 5 q-2 2.6 -5.4 2.6 q-3.4 0 -5.4 -2.6 l1.2 -5 q.6 -4.4 3.8 -6 q-1.8 -.6 -1.6 -2.6 q.4 -2.2 2 -2.2z" fill="#4a3a2a"/>
<path d="M47 28 q2.2 -.2 2.6 2 q.2 1.8 -1.4 2.6 q2.8 1 3 4.6 l.4 7 h-1.8 l-.6 6 h-1.6 l-.6 -6 h-1.4 l.2 -7 q.2 -3.6 2.8 -4.6 q-1.6 -.8 -1.4 -2.6 q.4 -2 1.8 -2z" fill="#2a2016"/>
<g stroke="#eee5cd" stroke-width=".25" opacity=".7"><path d="M31 33 l4 4M30.6 35 l5 5M31 37.6 l3 3M14 34 l4 3"/></g>
<text x="32" y="56.6" font-size="2.6" text-anchor="middle" fill="#c8b48a" font-family="Georgia,serif" font-style="italic">A Rake's Progress · Plate III</text>`,
  messiah: `<rect x="10" y="6" width="44" height="52" fill="#f1e6cc" stroke="#8a7456"/><text x="32" y="15" font-size="4.6" text-anchor="middle" fill="#22190f" font-family="Georgia,serif" font-weight="700">MESSIAH</text><text x="32" y="19.5" font-size="2.4" text-anchor="middle" fill="#5a4a36" font-family="Georgia,serif">AN ORATORIO · G. F. HANDEL</text>
<g stroke="#22190f" stroke-width=".45"><path d="M14 26 h36M14 28 h36M14 30 h36M14 32 h36M14 34 h36"/><path d="M14 42 h36M14 44 h36M14 46 h36M14 48 h36M14 50 h36"/></g>
<g fill="#22190f"><ellipse cx="20" cy="31" rx="1.4" ry="1"/><ellipse cx="26" cy="29" rx="1.4" ry="1"/><ellipse cx="32" cy="27" rx="1.4" ry="1"/><ellipse cx="40" cy="33" rx="1.4" ry="1"/><ellipse cx="22" cy="47" rx="1.4" ry="1"/><ellipse cx="30" cy="45" rx="1.4" ry="1"/><ellipse cx="38" cy="43" rx="1.4" ry="1"/></g>
<g stroke="#22190f" stroke-width=".6"><path d="M21.3 31 v-6M27.3 29 v-6M33.3 27 v-6M41.3 33 v-6M23.3 47 v-6M31.3 45 v-6M39.3 43 v-6"/></g>`,
  cloud: `<rect x="4" y="12" width="56" height="40" fill="url(#mw-tr-gilt)" stroke="#3b2608"/><rect x="9" y="17" width="46" height="30" fill="#6f93b8"/>
<g fill="#f3efe6" opacity=".92"><ellipse cx="22" cy="30" rx="10" ry="5"/><ellipse cx="30" cy="27" rx="8" ry="6"/><ellipse cx="42" cy="33" rx="9" ry="4.5"/><ellipse cx="34" cy="36" rx="12" ry="3.5"/></g>
<g fill="#b7c3cf" opacity=".85"><ellipse cx="24" cy="33" rx="8" ry="2.4"/><ellipse cx="44" cy="36" rx="7" ry="2"/></g><path d="M9 45 q14 -3 46 -1 v3 h-46 z" fill="#4a5a3a"/>`,
};

export function CurioIconSvg({ icon, size = 46 }: { icon: CurioIcon; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="mw-tr-gilt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2d58a" />
          <stop offset=".5" stopColor="#b8863b" />
          <stop offset="1" stopColor="#e3c27a" />
        </linearGradient>
      </defs>
      <g dangerouslySetInnerHTML={{ __html: TREASURE_ART[icon] }} />
    </svg>
  );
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

export const KIND_COLOUR: Record<Kind, string> = { book: "#e4d3ae", art: "#b08a3e", music: "#f6efdc", stage: "#7c2424", film: "#8c2323", architecture: "#2c4f7c", history: "#d8d0b8" };
