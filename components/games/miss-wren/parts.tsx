"use client";

// Small shared pieces of the interface: icons, card faces, exhibit objects.

import React, { type CSSProperties } from "react";
import { KIND_INFO, LEDGER, fallbackPrint, type Card, type CurioIcon, type Kind } from "./data";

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
        <KindThumb card={card} height={thumb} />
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
        <ExhibitArt title={title} kind={kind} plinth={!!plinth} />
      </div>
      <div className="mw-exhibit-plaque">
        <b>{title}</b>
        <span>{creator}</span>
      </div>
    </div>
  );
}

const SKIES = [
  ["#8fb3c9", "#e9dcb8", "#5d7a4a", "#2f4a2a"],
  ["#d79a5a", "#f3d9a0", "#6b5a3a", "#3a2a1a"],
  ["#5a6f8a", "#b9c3c9", "#46604f", "#1f2f27"],
  ["#c97b6b", "#f0c9a0", "#7a6a4a", "#3b2f22"],
  ["#7e9a8a", "#dfe3cf", "#8a7a4a", "#4a3a22"],
  ["#3b3f5a", "#8a8fa8", "#2f3d33", "#141a16"],
];

function ExhibitArt({ title, kind, plinth }: { title: string; kind: Kind; plinth: boolean }) {
  const h = hash(title);
  const r = (n: number, k: number) => ((h >>> k) % n + n) % n;
  const W = 200;
  const H = 150;
  const vb = `0 0 ${W} ${H}`;
  const gilt = (x: number, y: number, w: number, hh: number, inner: React.ReactNode, ornate = true) => (
    <g>
      <rect x={x} y={y} width={w} height={hh} fill="#7a5520" />
      <rect x={x + 3} y={y + 3} width={w - 6} height={hh - 6} fill="#d9b25e" />
      <rect x={x + 7} y={y + 7} width={w - 14} height={hh - 14} fill="#8a6225" />
      {ornate && (
        <g fill="#f3d58a">
          <circle cx={x + 5} cy={y + 5} r="3" />
          <circle cx={x + w - 5} cy={y + 5} r="3" />
          <circle cx={x + 5} cy={y + hh - 5} r="3" />
          <circle cx={x + w - 5} cy={y + hh - 5} r="3" />
        </g>
      )}
      <svg x={x + 10} y={y + 10} width={w - 20} height={hh - 20} viewBox="0 0 100 80" preserveAspectRatio="none">
        {inner}
      </svg>
    </g>
  );

  if (kind === "art") {
    const [sky, glow, land, dark] = SKIES[r(SKIES.length, 3)];
    const portrait = r(3, 7) === 0;
    const inner = portrait ? (
      <>
        <rect width="100" height="80" fill={dark} />
        <ellipse cx="50" cy="34" rx="14" ry="17" fill="#e8c9a8" />
        <path d="M36 30 Q50 8 64 30 Q60 20 50 19 Q40 20 36 30 Z" fill={land} />
        <path d="M22 80 Q26 54 50 52 Q74 54 78 80 Z" fill={sky} />
        <rect width="100" height="80" fill="url(#mw-ex-varnish)" />
      </>
    ) : (
      <>
        <rect width="100" height="80" fill={sky} />
        <circle cx={20 + r(60, 11)} cy={18 + r(10, 17)} r={6 + r(5, 13)} fill={glow} opacity=".9" />
        <path d={`M0 ${48 + r(10, 5)} Q30 ${36 + r(10, 9)} 55 ${48 + r(8, 15)} T100 ${44 + r(10, 19)} V80 H0 Z`} fill={land} />
        <path d={`M0 ${64 + r(6, 21)} Q40 ${56 + r(8, 23)} 100 ${66 + r(6, 25)} V80 H0 Z`} fill={dark} />
        {r(2, 27) === 0 && <path d={`M${30 + r(40, 4)} 62 l6 -14 l6 14 Z`} fill={dark} />}
        <rect width="100" height="80" fill="url(#mw-ex-varnish)" />
      </>
    );
    return (
      <svg viewBox={vb} width="100%" aria-hidden="true">
        <defs>
          <linearGradient id="mw-ex-varnish" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff6d8" stopOpacity=".18" />
            <stop offset="1" stopColor="#2a1a08" stopOpacity=".3" />
          </linearGradient>
        </defs>
        {plinth ? gilt(55, 10, 90, 110, inner) : gilt(portrait ? 45 : 18, 8, portrait ? 110 : 164, portrait ? 134 : 124, inner)}
        {plinth && <path d="M70 120 L60 146 M130 120 L140 146 M100 120 V146" stroke="#4a3018" strokeWidth="4" />}
      </svg>
    );
  }

  if (kind === "book") {
    const cloth = ["#6b1f1f", "#1f3b2c", "#1f2b4a", "#4a2f1a"][r(4, 5)];
    return (
      <svg viewBox={vb} width="100%" aria-hidden="true">
        {/* a reading stand with the book open, under a glass bell */}
        <path d="M60 14 Q100 -6 140 14 V126 H60 Z" fill="#cfe3ea" fillOpacity=".12" stroke="#e8f2f4" strokeOpacity=".5" />
        <path d="M66 112 L100 96 L134 112 L134 120 L66 120 Z" fill="#5a3a1c" />
        <path d="M68 108 L100 92 L100 52 L68 66 Z" fill="#f6eed8" stroke={cloth} strokeWidth="3" />
        <path d="M132 108 L100 92 L100 52 L132 66 Z" fill="#efe4c4" stroke={cloth} strokeWidth="3" />
        <g stroke="#8a7456" strokeWidth="1">
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <path key={k} d={`M74 ${70 + k * 6} L96 ${60 + k * 6}`} />
          ))}
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <path key={`r${k}`} d={`M104 ${60 + k * 6} L126 ${70 + k * 6}`} />
          ))}
        </g>
        <path d="M100 52 V92" stroke="#8a7456" />
        <rect x="58" y="120" width="84" height="8" fill="#3a2410" />
        <path d="M84 128 L80 148 M116 128 L120 148" stroke="#3a2410" strokeWidth="4" />
      </svg>
    );
  }

  if (kind === "music") {
    const staves = [0, 1, 2, 3];
    const notes = Array.from({ length: 14 }, (_, k) => ({ x: 12 + k * 6, y: r(5, k + 2) }));
    const score = (
      <>
        <rect width="100" height="80" fill="#f6efdc" />
        <text x="50" y="10" textAnchor="middle" fontSize="6" fontFamily="Georgia, serif" fill="#3a2a1a">
          {["Allegro", "Andante", "Maestoso", "Largo"][r(4, 3)]}
        </text>
        {staves.map((sI) => (
          <g key={sI} transform={`translate(0 ${16 + sI * 16})`}>
            {[0, 1, 2, 3, 4].map((l) => (
              <line key={l} x1="6" x2="94" y1={l * 2} y2={l * 2} stroke="#3a2a1a" strokeWidth=".35" />
            ))}
            {notes.map((n, k) => (
              <g key={k}>
                <ellipse cx={n.x} cy={n.y * 2 - ((k + sI) % 3)} rx="1.4" ry="1" fill="#1a120a" />
                <line x1={n.x + 1.3} x2={n.x + 1.3} y1={n.y * 2 - ((k + sI) % 3)} y2={n.y * 2 - ((k + sI) % 3) - 6} stroke="#1a120a" strokeWidth=".4" />
              </g>
            ))}
          </g>
        ))}
      </>
    );
    return (
      <svg viewBox={vb} width="100%" aria-hidden="true">
        {plinth ? (
          <>
            {/* a brass music stand */}
            <path d="M100 108 V146 M84 146 L100 132 L116 146" stroke="#b08a3e" strokeWidth="3" fill="none" />
            <path d="M56 104 L144 104" stroke="#b08a3e" strokeWidth="4" />
            <svg x="58" y="16" width="84" height="88" viewBox="0 0 100 80" preserveAspectRatio="none">
              {score}
            </svg>
          </>
        ) : (
          <>
            <rect x="30" y="8" width="140" height="130" fill="#2a1d12" />
            <rect x="34" y="12" width="132" height="122" fill="#c9b689" />
            <svg x="40" y="18" width="120" height="110" viewBox="0 0 100 80" preserveAspectRatio="none">
              {score}
            </svg>
          </>
        )}
      </svg>
    );
  }

  if (kind === "stage") {
    const red = ["#8c2323", "#1f3b2c", "#2a2a5a"][r(3, 4)];
    if (plinth)
      return (
        <svg viewBox={vb} width="100%" aria-hidden="true">
          {/* a model theatre */}
          <rect x="44" y="20" width="112" height="96" fill="#d9b25e" stroke="#7a5520" strokeWidth="2" />
          <path d="M44 20 Q100 4 156 20" fill="#d9b25e" stroke="#7a5520" strokeWidth="2" />
          <rect x="56" y="34" width="88" height="64" fill="#1a120a" />
          <path d="M56 34 H100 Q92 60 70 98 H56 Z" fill={red} />
          <path d="M144 34 H100 Q108 60 130 98 H144 Z" fill={red} />
          <path d="M56 34 Q100 46 144 34 V40 Q100 52 56 40 Z" fill={red} />
          <circle cx="100" cy="78" r="5" fill="#f6efdc" />
          <path d="M96 84 h8 v12 h-8 Z" fill="#f6efdc" />
          <rect x="40" y="116" width="120" height="10" fill="#5a3a1c" />
          <path d="M60 126 L56 148 M140 126 L144 148" stroke="#3a2410" strokeWidth="4" />
        </svg>
      );
    return (
      <svg viewBox={vb} width="100%" aria-hidden="true">
        {/* a playbill */}
        <rect x="46" y="4" width="108" height="142" fill="#efe1bf" stroke="#8a7456" />
        <rect x="46" y="4" width="108" height="26" fill={red} />
        <text x="100" y="21" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="Georgia, serif" fill="#f6e3b4">
          THEATRE ROYAL
        </text>
        <text x="100" y="44" textAnchor="middle" fontSize="7" fontFamily="Georgia, serif" fill="#3a2a1a">
          {["THIS EVENING", "FIRST NIGHT", "BY DEMAND"][r(3, 6)]}
        </text>
        {[56, 66, 76].map((y, k) => (
          <rect key={k} x={60 + (k % 2) * 6} y={y} width={80 - (k % 2) * 12} height="5" fill="#3a2a1a" />
        ))}
        <rect x="58" y="90" width="84" height="1" fill="#8a7456" />
        {[98, 106, 114, 122].map((y, k) => (
          <rect key={k} x={66} y={y} width={68 - r(20, k + 9)} height="3" fill="#6b5a3a" />
        ))}
        <text x="100" y="140" textAnchor="middle" fontSize="6" fontFamily="Georgia, serif" fill={red}>
          DOORS OPEN AT SEVEN
        </text>
      </svg>
    );
  }

  if (kind === "film") {
    if (plinth)
      return (
        <svg viewBox={vb} width="100%" aria-hidden="true">
          {/* a projector with two reels */}
          <circle cx="78" cy="38" r="24" fill="#2a2a2a" stroke="#8a8a8a" strokeWidth="2" />
          <circle cx="124" cy="38" r="24" fill="#2a2a2a" stroke="#8a8a8a" strokeWidth="2" />
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <circle cx={78 + 12 * Math.cos((k * 2 * Math.PI) / 3)} cy={38 + 12 * Math.sin((k * 2 * Math.PI) / 3)} r="5" fill="#111" />
              <circle cx={124 + 12 * Math.cos((k * 2 * Math.PI) / 3 + 1)} cy={38 + 12 * Math.sin((k * 2 * Math.PI) / 3 + 1)} r="5" fill="#111" />
            </g>
          ))}
          <rect x="66" y="66" width="72" height="44" rx="4" fill="#3a3a3a" stroke="#8a8a8a" />
          <path d="M138 80 L162 72 V104 L138 96 Z" fill="#5a5a5a" />
          <circle cx="164" cy="88" r="6" fill="#f6e3b4" opacity=".8" />
          <rect x="60" y="110" width="84" height="10" fill="#5a3a1c" />
          <path d="M72 120 L66 148 M132 120 L138 148" stroke="#3a2410" strokeWidth="4" />
        </svg>
      );
    const tint = ["#8c2323", "#1f3b5a", "#2f5a3a", "#5a2f5a"][r(4, 3)];
    return (
      <svg viewBox={vb} width="100%" aria-hidden="true">
        {/* a lobby card in a film-strip frame */}
        <rect x="18" y="12" width="164" height="124" fill="#111" />
        {Array.from({ length: 12 }, (_, k) => (
          <g key={k} fill="#e8e0c8">
            <rect x={24 + k * 13.5} y="16" width="7" height="6" rx="1" />
            <rect x={24 + k * 13.5} y="126" width="7" height="6" rx="1" />
          </g>
        ))}
        <rect x="24" y="28" width="152" height="92" fill={tint} />
        <path d="M24 120 L70 70 L96 92 L130 56 L176 120 Z" fill="#000" opacity=".35" />
        <circle cx={60 + r(80, 5)} cy="52" r="10" fill="#f6e3b4" opacity=".75" />
        <rect x="24" y="100" width="152" height="20" fill="#000" opacity=".45" />
        <text x="100" y="114" textAnchor="middle" fontSize="9" fontWeight="700" letterSpacing="2" fontFamily="Georgia, serif" fill="#f6e3b4">
          NOW SHOWING
        </text>
      </svg>
    );
  }

  /* history: a front page in a black frame, or a sealed document under glass */
  if (plinth)
    return (
      <svg viewBox={vb} width="100%" aria-hidden="true">
        <path d="M56 26 H144 V112 H56 Z" fill="#cfe3ea" fillOpacity=".12" stroke="#e8f2f4" strokeOpacity=".5" />
        <path d="M64 44 Q100 36 136 44 V100 Q100 108 64 100 Z" fill="#e8d9b0" stroke="#8a7456" />
        {[54, 62, 70, 78, 86].map((y, k) => (
          <path key={k} d={`M72 ${y} H${128 - r(16, k + 3)}`} stroke="#6b5a3a" strokeWidth="1.5" />
        ))}
        <circle cx="122" cy="96" r="7" fill="#8c2323" stroke="#ebd09b" />
        <rect x="50" y="112" width="100" height="10" fill="#5a3a1c" />
        <path d="M66 122 L60 148 M134 122 L140 148" stroke="#3a2410" strokeWidth="4" />
      </svg>
    );
  return (
    <svg viewBox={vb} width="100%" aria-hidden="true">
      <rect x="36" y="4" width="128" height="142" fill="#1a1a1a" />
      <rect x="42" y="10" width="116" height="130" fill="#ece3cb" />
      <text x="100" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="Georgia, serif" fill="#1a120a">
        {["THE TIMES", "THE CHRONICLE", "THE GAZETTE"][r(3, 4)]}
      </text>
      <rect x="48" y="30" width="104" height="1" fill="#1a120a" />
      <rect x="48" y="36" width="104" height="9" fill="#1a120a" />
      <rect x="48" y="50" width="48" height="36" fill="#9a9080" />
      {[50, 56, 62, 68, 74, 80, 86, 94, 100, 106, 112, 118, 124, 130].map((y, k) => (
        <rect key={k} x={y < 90 ? 102 : 48} y={y} width={y < 90 ? 50 : 104 - r(30, k + 2)} height="2" fill="#6b6258" />
      ))}
    </svg>
  );
}

export const KIND_COLOUR: Record<Kind, string> = { book: "#e4d3ae", art: "#b08a3e", music: "#f6efdc", stage: "#7c2424", film: "#8c2323", history: "#d8d0b8" };
