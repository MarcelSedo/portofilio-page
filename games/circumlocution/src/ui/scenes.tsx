"use client";

// Painted SVG scenes, in the manner of Miss Wren's study: walnut, green leather and brass.
// Everything is drawn for the 1440 x 900 stage; the narrow layout uses the same pieces.

import { memo } from "react";
import { figureSvg } from "./figureArt";
import { LOOKS, cropBox } from "./Figure";

const DEFS = `
<pattern id="co-grain" width="260" height="22" patternUnits="userSpaceOnUse"><path d="M0 6 Q65 2 130 7 T260 6" fill="none" stroke="#2a170b" stroke-width="1" opacity=".5"/><path d="M0 15 Q80 19 160 14 T260 16" fill="none" stroke="#6b4426" stroke-width=".8" opacity=".45"/></pattern>
<linearGradient id="co-plank" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a2c18"/><stop offset=".5" stop-color="#5e3a20"/><stop offset="1" stop-color="#43281a"/></linearGradient>
<linearGradient id="co-lea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a5640"/><stop offset="1" stop-color="#173524"/></linearGradient>
<pattern id="co-pebble" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".7" fill="#0d2418" opacity=".35"/><circle cx="5" cy="4.5" r=".6" fill="#3f7a58" opacity=".25"/></pattern>
<linearGradient id="co-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e3b4"/><stop offset=".5" stop-color="#c89d54"/><stop offset="1" stop-color="#6e4d1b"/></linearGradient>
<radialGradient id="co-pool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd98a" stop-opacity=".42"/><stop offset=".55" stop-color="#f2b544" stop-opacity=".12"/><stop offset="1" stop-color="#f2b544" stop-opacity="0"/></radialGradient>
<filter id="co-sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter>
<radialGradient id="co-vig" cx="50%" cy="50%" r="72%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
<linearGradient id="co-tray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e190c"/><stop offset="1" stop-color="#1c0f07"/></linearGradient>`;

const WOOD = `
<rect width="1440" height="900" fill="url(#co-plank)"/>
<rect width="1440" height="900" fill="url(#co-grain)"/>
<g stroke="#2a170b" stroke-width="2" opacity=".7"><line x1="0" y1="180" x2="1440" y2="180"/><line x1="0" y1="370" x2="1440" y2="370"/><line x1="0" y1="560" x2="1440" y2="560"/><line x1="0" y1="750" x2="1440" y2="750"/></g>
<g fill="#1a0d05"><circle cx="40" cy="190" r="2.4"/><circle cx="1400" cy="190" r="2.4"/><circle cx="40" cy="380" r="2.4"/><circle cx="1400" cy="380" r="2.4"/><circle cx="40" cy="570" r="2.4"/><circle cx="1400" cy="570" r="2.4"/></g>`;

/** the green leather blotter in the middle of the desk */
const BLOTTER = `
<rect x="430" y="112" width="620" height="680" rx="6" fill="#000" opacity=".45" filter="url(#co-sh)" transform="translate(6 10)"/>
<rect x="424" y="104" width="620" height="684" rx="6" fill="url(#co-lea)"/>
<rect x="424" y="104" width="620" height="684" rx="6" fill="url(#co-pebble)"/>
<rect x="438" y="118" width="592" height="656" rx="3" fill="none" stroke="#c89d54" stroke-width="2"/>
<rect x="446" y="126" width="576" height="640" rx="2" fill="none" stroke="#c89d54" stroke-width=".8" stroke-dasharray="4 3" opacity=".7"/>
<g fill="#c89d54"><circle cx="734" cy="118" r="4"/><circle cx="734" cy="774" r="4"/></g>
<ellipse cx="734" cy="400" rx="420" ry="360" fill="url(#co-pool)"/>`;

/** the stamp rack on the right and the bench along the bottom */
const RACK = `
<rect x="1066" y="112" width="352" height="680" rx="4" fill="#000" opacity=".4" filter="url(#co-sh)" transform="translate(6 8)"/>
<rect x="1060" y="104" width="356" height="684" rx="4" fill="url(#co-tray)" stroke="#6e501e" stroke-width="2"/>
<rect x="1060" y="104" width="356" height="684" rx="4" fill="url(#co-grain)" opacity=".6"/>
<rect x="1072" y="116" width="332" height="660" rx="2" fill="none" stroke="#c89d54" stroke-width="1" opacity=".55"/>
<rect x="0" y="800" width="1440" height="100" fill="#1a0d05" opacity=".55"/>
<rect x="0" y="800" width="1440" height="4" fill="url(#co-brass)" opacity=".85"/>`;

export const OfficeScene = memo(function OfficeScene({ desk = true }: { desk?: boolean }) {
  return (
    <svg className="co-scene" viewBox="0 0 1440 900" aria-hidden="true">
      <defs dangerouslySetInnerHTML={{ __html: DEFS }} />
      <g dangerouslySetInnerHTML={{ __html: WOOD }} />
      {desk && <g dangerouslySetInnerHTML={{ __html: BLOTTER + RACK }} />}
      <rect width="1440" height="900" fill="url(#co-vig)" />
    </svg>
  );
});

/* ------------------------------------------------------------------ the counter window */

const DAMASK = `
<pattern id="co-damask" width="40" height="52" patternUnits="userSpaceOnUse"><rect width="40" height="52" fill="#2e3d33"/><path d="M20 6 Q30 16 20 26 Q10 16 20 6 Z M20 26 Q32 34 20 46 Q8 34 20 26 Z" fill="#36493c"/><circle cx="0" cy="26" r="3" fill="#36493c"/><circle cx="40" cy="26" r="3" fill="#36493c"/></pattern>
<linearGradient id="co-brass-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e3b4"/><stop offset=".5" stop-color="#c89d54"/><stop offset="1" stop-color="#6e4d1b"/></linearGradient>
<pattern id="co-grain-c" width="260" height="22" patternUnits="userSpaceOnUse"><path d="M0 6 Q65 2 130 7 T260 6" fill="none" stroke="#2a170b" stroke-width="1" opacity=".5"/><path d="M0 15 Q80 19 160 14 T260 16" fill="none" stroke="#6b4426" stroke-width=".8" opacity=".45"/></pattern>
<radialGradient id="co-gas" cx="50%" cy="10%" r="80%"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".35"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient>`;

/**
 * The window across the counter. Whoever is at the desk stands in it, from the waist up.
 * `who` null shows the empty window and the queue's bench.
 */
export function Counter({ who, mood = "cool", label }: { who: string | null; mood?: "pleased" | "cool" | "appalled"; label?: string }) {
  const look = who ? LOOKS[who] : null;
  return (
    <svg className="co-counter-svg" viewBox="0 0 380 470" preserveAspectRatio="xMidYMin slice" role={who ? "img" : undefined} aria-label={label} aria-hidden={who ? undefined : true}>
      <defs dangerouslySetInnerHTML={{ __html: DAMASK }} />
      <rect width="380" height="470" fill="url(#co-damask)" />
      <rect y="0" width="380" height="16" fill="#2a170b" />
      <rect y="16" width="380" height="5" fill="url(#co-brass-c)" />
      <g opacity=".85">
        <rect x="248" y="70" width="104" height="78" fill="#1a0f08" stroke="#c89d54" strokeWidth="3" />
        <text x="300" y="98" textAnchor="middle" fontFamily="var(--mono)" fontSize="10" fill="#c89d54" letterSpacing="1.5">ENQUIRIES</text>
        <text x="300" y="120" textAnchor="middle" fontFamily="var(--display)" fontStyle="italic" fontWeight="700" fontSize="17" fill="#ebd09b">How Not</text>
        <text x="300" y="139" textAnchor="middle" fontFamily="var(--display)" fontStyle="italic" fontWeight="700" fontSize="17" fill="#ebd09b">To Do It</text>
      </g>
      <rect width="380" height="470" fill="url(#co-gas)" />
      {look && (
        <g className="co-counter-figure" key={`${who}-${mood}`}>
          <svg x="10" y="30" width="360" height="452" viewBox={cropBox(who!, "bust")} dangerouslySetInnerHTML={{ __html: figureSvg(look, mood, `ctr-${who}`) }} />
        </g>
      )}
      {!who && (
        <g fill="#14100c" opacity=".55">
          <rect x="60" y="300" width="260" height="20" rx="4" />
          <rect x="72" y="320" width="12" height="80" />
          <rect x="296" y="320" width="12" height="80" />
        </g>
      )}
      {/* the counter itself, which hides everyone's legs */}
      <rect y="404" width="380" height="66" fill="#3b2214" />
      <rect y="404" width="380" height="66" fill="url(#co-grain-c)" opacity=".8" />
      <rect y="400" width="380" height="7" fill="url(#co-brass-c)" />
      <rect x="0" y="0" width="380" height="470" fill="none" stroke="#c89d54" strokeWidth="6" />
      <rect x="7" y="7" width="366" height="456" fill="none" stroke="#ebd09b" strokeWidth="1" opacity=".5" />
    </svg>
  );
}

/* ------------------------------------------------------------------ home, Clerkenwell */

/** A room in Clerkenwell. `fire` 0..1 is the coal you paid for, `rain` the weather at the window. */
export function HomeScene({ fire = 1 }: { fire?: number }) {
  const f = Math.max(0, Math.min(1, fire));
  return (
    <svg className="co-scene" viewBox="0 0 1440 900" aria-hidden="true">
      <defs>
        <pattern id="co-paper" width="36" height="36" patternUnits="userSpaceOnUse">
          <rect width="36" height="36" fill="#4a5a44" />
          <path d="M0 0 L0 36 M18 0 L18 36" stroke="#3f4d3a" strokeWidth="6" />
          <circle cx="9" cy="18" r="2.2" fill="#6a7a5a" opacity=".6" />
        </pattern>
        <pattern id="co-boards" width="140" height="22" patternUnits="userSpaceOnUse">
          <rect width="140" height="22" fill="#3a2414" />
          <line x1="0" y1="21.5" x2="140" y2="21.5" stroke="#1e1209" />
          <line x1="90" y1="0" x2="90" y2="22" stroke="#1e1209" />
        </pattern>
        <pattern id="co-grain-h" width="260" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 6 Q65 2 130 7 T260 6" fill="none" stroke="#2a170b" strokeWidth="1" opacity=".5" />
        </pattern>
        <radialGradient id="co-fire" cx="50%" cy="80%" r="70%">
          <stop offset="0" stopColor="#ffd27a" stopOpacity={0.9 * f} />
          <stop offset=".5" stopColor="#e8742a" stopOpacity={0.5 * f} />
          <stop offset="1" stopColor="#e8742a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="co-hvig" cx="60%" cy="55%" r="75%">
          <stop offset=".45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".75" />
        </radialGradient>
      </defs>
      <rect width="1440" height="900" fill="url(#co-paper)" />
      <rect y="560" width="1440" height="340" fill="url(#co-boards)" />
      <rect y="548" width="1440" height="14" fill="#2a170b" />
      {/* the window, with rain */}
      <g>
        <rect x="70" y="110" width="250" height="330" fill="#1a2430" stroke="#2a170b" strokeWidth="14" />
        <line x1="195" y1="110" x2="195" y2="440" stroke="#2a170b" strokeWidth="8" />
        <line x1="70" y1="275" x2="320" y2="275" stroke="#2a170b" strokeWidth="8" />
        <g className="co-rain" stroke="#9fb4c8" strokeWidth="1.4" opacity=".5">
          {Array.from({ length: 18 }, (_, i) => (
            <line key={i} x1={84 + ((i * 53) % 224)} y1={124 + ((i * 37) % 290)} x2={80 + ((i * 53) % 224)} y2={140 + ((i * 37) % 290)} />
          ))}
        </g>
        <rect x="60" y="440" width="270" height="14" fill="#3a2414" />
      </g>
      {/* the fireplace */}
      <g>
        <rect x="1080" y="300" width="300" height="260" fill="#2a1a12" />
        <rect x="1060" y="282" width="340" height="26" fill="#4a3022" />
        <rect x="1130" y="380" width="200" height="180" fill="#0c0806" />
        <ellipse cx="1230" cy="540" rx={60 + 40 * f} ry={20 + 14 * f} fill="#e8742a" opacity={0.15 + 0.6 * f} />
        {f > 0 && (
          <g className="co-flame" style={{ transformOrigin: "1230px 548px" }}>
            <path d={`M1190 548 Q1200 ${500 - 40 * f} 1222 ${470 - 50 * f} Q1228 ${510 - 20 * f} 1246 ${480 - 50 * f} Q1268 ${520 - 30 * f} 1272 548 Z`} fill="#f2a03a" />
            <path d={`M1208 548 Q1216 ${520 - 20 * f} 1230 ${500 - 30 * f} Q1244 ${524 - 16 * f} 1254 548 Z`} fill="#ffe08a" />
          </g>
        )}
        <rect x="1150" y="544" width="160" height="10" fill="#1a1a1a" />
        <rect width="1440" height="900" fill="url(#co-fire)" />
      </g>
      {/* the table */}
      <ellipse cx="740" cy="760" rx="520" ry="60" fill="#000" opacity=".35" />
      <rect x="230" y="610" width="1020" height="200" rx="8" fill="#5e3a20" />
      <rect x="230" y="610" width="1020" height="200" rx="8" fill="url(#co-grain-h)" />
      <rect x="230" y="604" width="1020" height="12" rx="4" fill="#6b4426" />
      <rect width="1440" height="900" fill="url(#co-hvig)" />
      <rect width="1440" height="900" fill="#0a0c14" opacity={0.35 * (1 - f)} />
    </svg>
  );
}

/* ------------------------------------------------------------------ small drawn things */

/** a rubber stamp seen from the side: wooden handle, brass ferrule, the word on the rubber */
export function StampHandle({ tone }: { tone: "red" | "blue" | "grey" | "blank" }) {
  const ink = tone === "red" ? "#8c2323" : tone === "blue" ? "#1d3e8a" : tone === "grey" ? "#5a4a62" : "#3a2a1a";
  return (
    <svg className="co-stamp-handle" viewBox="0 0 60 70" aria-hidden="true">
      <ellipse cx="30" cy="14" rx="15" ry="13" fill={tone === "blank" ? "#4a3a2a" : "#6b3a1e"} stroke="#2a140a" />
      <ellipse cx="25" cy="10" rx="5" ry="3.5" fill="#fff" opacity=".18" />
      <rect x="24" y="24" width="12" height="20" fill="#5a2e16" stroke="#2a140a" />
      <rect x="14" y="44" width="32" height="8" fill="url(#co-brass-s)" stroke="#3b2608" />
      <rect x="10" y="52" width="40" height="12" rx="1.5" fill={ink} stroke="#1a0f08" />
      <defs>
        <linearGradient id="co-brass-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e3b4" />
          <stop offset=".5" stopColor="#c89d54" />
          <stop offset="1" stopColor="#6e4d1b" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export type IconName = "favour" | "good" | "fund" | "purse" | "clock" | "records" | "lens" | "pancks" | "board" | "guide" | "menu" | "home" | "bench";

/** line icons in the brass of Miss Wren's menu */
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "favour":
      return (
        <svg {...p}>
          <path d="M7 4h10v11H7z" fill="currentColor" fillOpacity=".18" />
          <path d="M3 17c4-1.6 14-1.6 18 0M7 12h10" />
        </svg>
      );
    case "good":
      return (
        <svg {...p}>
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="currentColor" fillOpacity=".18" />
        </svg>
      );
    case "fund":
      return (
        <svg {...p}>
          <path d="M12 3v17M5 7h14M8 20h8" />
          <path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z" fill="currentColor" fillOpacity=".18" />
        </svg>
      );
    case "purse":
      return (
        <svg {...p}>
          <path d="M5 9h14l-1.5 10h-11z" fill="currentColor" fillOpacity=".18" />
          <path d="M8 9a4 4 0 0 1 8 0M10 4.5h4" />
        </svg>
      );
    case "clock":
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity=".12" />
          <path d="M12 7v5l3.2 2" />
        </svg>
      );
    case "records":
      return (
        <svg {...p}>
          <path d="M4 4h16v6H4zM4 10h16v10H4z" fill="currentColor" fillOpacity=".12" />
          <path d="M10 7h4M10 14h4" />
        </svg>
      );
    case "lens":
      return (
        <svg {...p}>
          <circle cx="10" cy="10" r="6" fill="currentColor" fillOpacity=".12" />
          <path d="M14.5 14.5L20 20" strokeWidth="2.6" />
        </svg>
      );
    case "pancks":
      return (
        <svg {...p}>
          <path d="M6 20c0-4 2.6-6 6-6s6 2 6 6" fill="currentColor" fillOpacity=".12" />
          <circle cx="12" cy="8.5" r="3.5" />
          <path d="M17 6c1.5-.8 2.8-.6 3.5.4M18 9c1.2 0 2 .5 2.5 1.3" />
        </svg>
      );
    case "board":
      return (
        <svg {...p}>
          <rect x="3" y="4" width="18" height="15" rx="1" fill="currentColor" fillOpacity=".12" />
          <path d="M7 9l5 4 5-5" />
          <circle cx="7" cy="9" r="1.3" fill="currentColor" />
          <circle cx="12" cy="13" r="1.3" fill="currentColor" />
          <circle cx="17" cy="8" r="1.3" fill="currentColor" />
        </svg>
      );
    case "guide":
      return (
        <svg {...p}>
          <path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z" fill="currentColor" fillOpacity=".12" />
        </svg>
      );
    case "menu":
      return (
        <svg {...p}>
          <path d="M5 7h14M5 12h14M5 17h14" />
        </svg>
      );
    case "home":
      return (
        <svg {...p}>
          <path d="M4 11l8-6 8 6v9H4z" fill="currentColor" fillOpacity=".12" />
          <path d="M10 20v-5h4v5" />
        </svg>
      );
    case "bench":
      return (
        <svg {...p}>
          <path d="M3 11h18M5 11v7M19 11v7M3 15h18" />
        </svg>
      );
  }
}

/** a gas-lamp wall clock face: hours left are lit */
export function ClockFace({ left, total, size = 46 }: { left: number; total: number; size?: number }) {
  const used = total - left;
  const angle = -90 + (360 / 12) * ((9 + used) % 12);
  return (
    <svg width={size} height={size} viewBox="0 0 50 50" aria-hidden="true">
      <circle cx="25" cy="25" r="23" fill="#efe4c4" stroke="#c89d54" strokeWidth="3" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i * 30 - 90) * Math.PI) / 180;
        // hours 9..5 marked: lit if still to come
        const hour = i === 0 ? 12 : i;
        const idx = (hour - 9 + 12) % 12;
        const inDay = idx < total;
        const lit = inDay && idx >= used;
        return <circle key={i} cx={25 + 17.5 * Math.cos(a)} cy={25 + 17.5 * Math.sin(a)} r={inDay ? 2.6 : 1.2} fill={inDay ? (lit ? "#0f3a2a" : "#c9b994") : "#8a7456"} />;
      })}
      <line x1="25" y1="25" x2={25 + 13 * Math.cos((angle * Math.PI) / 180)} y2={25 + 13 * Math.sin((angle * Math.PI) / 180)} stroke="#22190f" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="25" cy="25" r="2.6" fill="#c89d54" stroke="#3b2608" />
    </svg>
  );
}
