"use client";

// Painted scenes. Static artwork is kept as SVG markup strings (exactly as approved in the
// design canvas); only the parts that react to the game are JSX.

import { DESK_LABEL, type DeskItem } from "./voice";
import { patronSvg, type Mood } from "./patronArt";
import type { Patron } from "./patrons";
import React, { type KeyboardEvent } from "react";
import { frameSvg, hangerSvg, openingFor, STUDY_BACK, WALL_SLOTS, WREN_BODY, WREN_HANDS } from "./study-art";

/* --------------------------------------------------------------------------- The Study */

const STUDY_DEFS = `
<pattern id="mw-dm" width="56" height="64" patternUnits="userSpaceOnUse"><rect width="56" height="64" fill="#1a2f25"/><path d="M28 6 L40 22 L28 38 L16 22 Z" fill="none" stroke="#253f33" stroke-width="1.1"/><path d="M28 22 C34 30 34 40 28 50 C22 40 22 30 28 22 Z" fill="#1f382b"/><circle cx="0" cy="32" r="3.4" fill="#253f33"/><circle cx="56" cy="32" r="3.4" fill="#253f33"/></pattern>
<pattern id="mw-tweed" width="24" height="24" patternUnits="userSpaceOnUse"><g fill="none" stroke="#2f2114" stroke-width=".8" opacity=".55"><path d="M0 3 l3 -3 M3 0 l3 3"/><path d="M0 6 l3 -3 M3 3 l3 3"/><path d="M0 9 l3 -3 M3 6 l3 3"/><path d="M0 12 l3 -3 M3 9 l3 3"/><path d="M0 15 l3 -3 M3 12 l3 3"/><path d="M0 18 l3 -3 M3 15 l3 3"/><path d="M0 21 l3 -3 M3 18 l3 3"/><path d="M0 24 l3 -3 M3 21 l3 3"/><path d="M6 3 l3 -3 M9 0 l3 3"/><path d="M6 6 l3 -3 M9 3 l3 3"/><path d="M6 9 l3 -3 M9 6 l3 3"/><path d="M6 12 l3 -3 M9 9 l3 3"/><path d="M6 15 l3 -3 M9 12 l3 3"/><path d="M6 18 l3 -3 M9 15 l3 3"/><path d="M6 21 l3 -3 M9 18 l3 3"/><path d="M6 24 l3 -3 M9 21 l3 3"/><path d="M12 3 l3 -3 M15 0 l3 3"/><path d="M12 6 l3 -3 M15 3 l3 3"/><path d="M12 9 l3 -3 M15 6 l3 3"/><path d="M12 12 l3 -3 M15 9 l3 3"/><path d="M12 15 l3 -3 M15 12 l3 3"/><path d="M12 18 l3 -3 M15 15 l3 3"/><path d="M12 21 l3 -3 M15 18 l3 3"/><path d="M12 24 l3 -3 M15 21 l3 3"/><path d="M18 3 l3 -3 M21 0 l3 3"/><path d="M18 6 l3 -3 M21 3 l3 3"/><path d="M18 9 l3 -3 M21 6 l3 3"/><path d="M18 12 l3 -3 M21 9 l3 3"/><path d="M18 15 l3 -3 M21 12 l3 3"/><path d="M18 18 l3 -3 M21 15 l3 3"/><path d="M18 21 l3 -3 M21 18 l3 3"/><path d="M18 24 l3 -3 M21 21 l3 3"/></g><g fill="none" stroke="#c9ab7c" stroke-width=".45" opacity=".5" transform="translate(0 1.4)"><path d="M0 3 l3 -3 M3 0 l3 3"/><path d="M0 6 l3 -3 M3 3 l3 3"/><path d="M0 9 l3 -3 M3 6 l3 3"/><path d="M0 12 l3 -3 M3 9 l3 3"/><path d="M0 15 l3 -3 M3 12 l3 3"/><path d="M0 18 l3 -3 M3 15 l3 3"/><path d="M0 21 l3 -3 M3 18 l3 3"/><path d="M0 24 l3 -3 M3 21 l3 3"/><path d="M6 3 l3 -3 M9 0 l3 3"/><path d="M6 6 l3 -3 M9 3 l3 3"/><path d="M6 9 l3 -3 M9 6 l3 3"/><path d="M6 12 l3 -3 M9 9 l3 3"/><path d="M6 15 l3 -3 M9 12 l3 3"/><path d="M6 18 l3 -3 M9 15 l3 3"/><path d="M6 21 l3 -3 M9 18 l3 3"/><path d="M6 24 l3 -3 M9 21 l3 3"/><path d="M12 3 l3 -3 M15 0 l3 3"/><path d="M12 6 l3 -3 M15 3 l3 3"/><path d="M12 9 l3 -3 M15 6 l3 3"/><path d="M12 12 l3 -3 M15 9 l3 3"/><path d="M12 15 l3 -3 M15 12 l3 3"/><path d="M12 18 l3 -3 M15 15 l3 3"/><path d="M12 21 l3 -3 M15 18 l3 3"/><path d="M12 24 l3 -3 M15 21 l3 3"/><path d="M18 3 l3 -3 M21 0 l3 3"/><path d="M18 6 l3 -3 M21 3 l3 3"/><path d="M18 9 l3 -3 M21 6 l3 3"/><path d="M18 12 l3 -3 M21 9 l3 3"/><path d="M18 15 l3 -3 M21 12 l3 3"/><path d="M18 18 l3 -3 M21 15 l3 3"/><path d="M18 21 l3 -3 M21 18 l3 3"/><path d="M18 24 l3 -3 M21 21 l3 3"/></g><path d="M12 0 V24 M0 12 H24" stroke="#a9502f" stroke-width=".7" opacity=".55"/><circle cx="5.7" cy="13.1" r=".5" fill="#d9a24e"/><circle cx="8.9" cy="14.5" r=".5" fill="#b5522f"/><circle cx="15.0" cy="1.6" r=".5" fill="#5f8a7a"/><circle cx="0.3" cy="20.1" r=".5" fill="#d8c9a4"/><circle cx="6.2" cy="5.6" r=".5" fill="#d9a24e"/><circle cx="23.9" cy="11.3" r=".5" fill="#d8c9a4"/><circle cx="20.1" cy="11.4" r=".5" fill="#8c3f2a"/><circle cx="15.3" cy="3.6" r=".5" fill="#d8c9a4"/></pattern>
<pattern id="mw-brocade" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M6 1 L11 6 L6 11 L1 6 Z" fill="none" stroke="#c89d54" stroke-width=".6" opacity=".55"/><circle cx="6" cy="6" r=".9" fill="#c89d54" opacity=".6"/></pattern>
<pattern id="mw-rainp" width="24" height="40" patternUnits="userSpaceOnUse"><line x1="20" y1="0" x2="16" y2="22" stroke="#cfe6f2" stroke-width="1" opacity=".55"/><line x1="8" y1="18" x2="5" y2="34" stroke="#cfe6f2" stroke-width=".8" opacity=".4"/></pattern>
<pattern id="mw-rainq" width="34" height="56" patternUnits="userSpaceOnUse"><line x1="12" y1="4" x2="7" y2="30" stroke="#e6f3fa" stroke-width="1.3" opacity=".5"/><line x1="30" y1="26" x2="26" y2="46" stroke="#e6f3fa" stroke-width="1" opacity=".35"/></pattern>
<linearGradient id="mw-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2214"/><stop offset="1" stop-color="#1a0f08"/></linearGradient>
<linearGradient id="mw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4a56"/><stop offset=".6" stop-color="#1e2b33"/><stop offset="1" stop-color="#121a1f"/></linearGradient>
<linearGradient id="mw-brassG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e3b4"/><stop offset=".5" stop-color="#c89d54"/><stop offset="1" stop-color="#6e4d1b"/></linearGradient>
<linearGradient id="mw-gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fef3c7" stop-opacity=".6"/><stop offset=".6" stop-color="#fde68a" stop-opacity=".2"/><stop offset="1" stop-color="#78350f" stop-opacity=".35"/></linearGradient>
<radialGradient id="mw-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fde68a" stop-opacity=".5"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
<linearGradient id="mw-jacket" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f2a1e"/><stop offset="1" stop-color="#24160f"/></linearGradient>
<linearGradient id="mw-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d2b8"/><stop offset="1" stop-color="#e2b898"/></linearGradient>
<linearGradient id="mw-vel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2e0c10"/><stop offset=".45" stop-color="#6b1d24"/><stop offset="1" stop-color="#2e0c10"/></linearGradient>
<linearGradient id="mw-dt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16372d"/><stop offset="1" stop-color="#0b1f19"/></linearGradient>
<radialGradient id="mw-vg" gradientUnits="userSpaceOnUse" cx="500" cy="335" r="610"><stop offset="0" stop-color="#060302" stop-opacity="0"/><stop offset=".19" stop-color="#060302" stop-opacity="0"/><stop offset=".33" stop-color="#060302" stop-opacity=".3"/><stop offset=".5" stop-color="#060302" stop-opacity=".58"/><stop offset=".72" stop-color="#060302" stop-opacity=".8"/><stop offset="1" stop-color="#060302" stop-opacity=".95"/></radialGradient>
<radialGradient id="mw-lift" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".52"/><stop offset=".6" stop-color="#000" stop-opacity=".4"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="mw-warm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffdf9c" stop-opacity=".17"/><stop offset=".55" stop-color="#ffcf7d" stop-opacity=".1"/><stop offset="1" stop-color="#ffcf7d" stop-opacity="0"/></radialGradient>
<linearGradient id="mw-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6ad" stop-opacity=".34"/><stop offset=".45" stop-color="#ffdc98" stop-opacity=".12"/><stop offset="1" stop-color="#ffdc98" stop-opacity="0"/></linearGradient>`;



const STUDY_FRONT = `
<rect x="0" y="486" width="1000" height="50" fill="url(#mw-dt)"/>
<rect x="0" y="486" width="1000" height="3" fill="#c89d54"/>
<rect x="0" y="536" width="1000" height="89" fill="#24140b"/><rect x="0" y="536" width="1000" height="6" fill="#3f2614"/><rect x="0" y="542" width="1000" height="3" fill="#120a05"/><rect x="18" y="553" width="180" height="58" fill="#2c190e" stroke="#4e301b" stroke-width="1.4"/><path d="M24 605 V559 H192" fill="none" stroke="#120a05" stroke-width="1.6"/><rect x="214" y="553" width="180" height="58" fill="#2c190e" stroke="#4e301b" stroke-width="1.4"/><path d="M220 605 V559 H388" fill="none" stroke="#120a05" stroke-width="1.6"/><rect x="410" y="553" width="180" height="58" fill="#2c190e" stroke="#4e301b" stroke-width="1.4"/><path d="M416 605 V559 H584" fill="none" stroke="#120a05" stroke-width="1.6"/><rect x="606" y="553" width="180" height="58" fill="#2c190e" stroke="#4e301b" stroke-width="1.4"/><path d="M612 605 V559 H780" fill="none" stroke="#120a05" stroke-width="1.6"/><rect x="802" y="553" width="180" height="58" fill="#2c190e" stroke="#4e301b" stroke-width="1.4"/><path d="M808 605 V559 H976" fill="none" stroke="#120a05" stroke-width="1.6"/>`;
// One lamp over Miss Wren, and the dark that begins where its light ends. The wall of pictures keeps a little light of its own.
const STUDY_VIGNETTE = `<mask id="mw-vgm" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="625"><rect width="1000" height="625" fill="#fff"/><ellipse cx="846" cy="238" rx="215" ry="205" fill="url(#mw-lift)"/></mask>
<g pointer-events="none"><rect width="1000" height="625" fill="url(#mw-vg)" mask="url(#mw-vgm)"/>
<g class="mw-lamplight" style="mix-blend-mode:screen"><path d="M474 184 H526 L668 560 H332Z" fill="url(#mw-beam)"/><ellipse cx="500" cy="330" rx="205" ry="215" fill="url(#mw-warm)"/><ellipse cx="500" cy="516" rx="215" ry="26" fill="url(#mw-warm)"/></g>
<path d="M500 0 V160" stroke="#1a0f08" stroke-width="2.4"/><rect x="494" y="156" width="12" height="7" rx="2" fill="#c89d54"/><path d="M466 184 C468 170 482 162 500 162 C518 162 532 170 534 184Z" fill="#1d4a38" stroke="#0d2219" stroke-width="1.2"/><path d="M472 180 C476 171 485 166 494 165" fill="none" stroke="#5c9a7c" stroke-width="1.6" stroke-linecap="round"/><path d="M465 184 H535" stroke="#c89d54" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="500" cy="186" rx="17" ry="4.500" fill="#fff3cc"/></g>`;

/* The things on Miss Wren's desk. Each is a button: click it and she has something to say. */
const DESK_ART: Record<"books" | "tea" | "server" | "mast", { box: [number, number, number, number]; svg: string }> = {
  // drawn as part of the room; only the clicking is here
  server: { box: [236, 434, 50, 52], svg: "" },
  mast: { box: [556, 188, 48, 150], svg: "" },
  books: {
    box: [286, 452, 92, 64],
    svg: `<ellipse cx="331" cy="510" rx="44" ry="5" fill="#000" opacity=".35"/>
<rect x="290" y="493" width="80" height="15" rx="2" fill="#5c2a1a" stroke="#2a1208"/><rect x="366" y="495" width="3" height="11" fill="#efe4c4"/><line x1="300" y1="493" x2="300" y2="508" stroke="#c89d54" stroke-width="1.5"/><line x1="356" y1="493" x2="356" y2="508" stroke="#c89d54" stroke-width="1.5"/>
<rect x="297" y="480" width="68" height="13" rx="2" fill="#1f4a3a" stroke="#0d2418"/><rect x="361" y="482" width="3" height="9" fill="#efe4c4"/><rect x="318" y="484" width="26" height="5" fill="#c89d54" opacity=".8"/>
<rect x="293" y="469" width="74" height="11" rx="2" fill="#7a5a2a" stroke="#3b2608"/><rect x="363" y="471" width="3" height="7" fill="#efe4c4"/><line x1="303" y1="469" x2="303" y2="480" stroke="#3b2608"/>
<rect x="306" y="458" width="56" height="11" rx="2" fill="#7c2424" stroke="#3b0f0f" transform="rotate(-4 334 463)"/>`,
  },
  tea: {
    box: [622, 440, 162, 76],
    svg: `<g transform="translate(-156 0)"><ellipse cx="864" cy="511" rx="80" ry="5" fill="#000" opacity=".35"/>
<g><path d="M846 465 C858 454 876 458 875 474 C874 488 862 495 848 494" fill="none" stroke="#8a7456" stroke-width="6.19" stroke-linecap="round"/><path d="M846 465 C858 454 876 458 875 474 C874 488 862 495 848 494" fill="none" stroke="#f8f2e2" stroke-width="4.6" stroke-linecap="round"/><path d="M814 497 C801 494 797 484 794 474 C792 467 789 462 783 458.50 L789 454 C797 457 802 463 805 469 C808 474 812 475 817 474Z" fill="#f8f2e2" stroke="#8a7456" stroke-width="1.1" stroke-linejoin="round"/><path d="M814 497 C801 494 797 484 794 474 C798 480 804 487 816 489Z" fill="#d9ccb0" opacity=".8"/><path d="M783.50 458.30 L788.70 454.40" fill="none" stroke="#c89d54" stroke-width="1.6" stroke-linecap="round"/><path d="M819 507 H843 L846 511 H816Z" fill="#f8f2e2" stroke="#8a7456" stroke-width="1"/><path d="M831 459 C848 459 859 468 859 482 C859 497 848 507 831 507 C814 507 803 497 803 482 C803 468 814 459 831 459Z" fill="#f8f2e2" stroke="#8a7456" stroke-width="1.1"/><path d="M850 464 C856 468 859 474 859 482 C859 497 848 507 831 507 C822 507 815 504 810 500 C836 504 852 492 850 464Z" fill="#d9ccb0" opacity=".75"/><path d="M805 476 C818 480 844 480 857 476" fill="none" stroke="#c89d54" stroke-width="1.1" stroke-linecap="round" opacity=".9"/><path d="M828.24 492.38 q-6.89 -0.91 -8.73 4.14 q5.97 2.3 8.73 -4.14Z M833.76 492.38 q6.89 -1.83 8.73 3.21 q-5.97 2.76 -8.73 -3.21Z" fill="#3f7a52"/><circle cx="831" cy="491" r="4.6" fill="#c2475a"/><path d="M828.47 491.46 q0.45 -3.67 3.21 -2.3 q2.3 1.83 -0.45 3.21 M828.24 493.07 q3.21 2.76 5.52 -0.91" fill="none" stroke="#f3b9bd" stroke-width="0.9" stroke-linecap="round"/><circle cx="817" cy="488" r="2.6" fill="#c2475a"/><path d="M815.57 488.26 q0.26 -2.08 1.81 -1.3 q1.3 1.04 -0.26 1.81 M815.44 489.17 q1.81 1.56 3.12 -0.52" fill="none" stroke="#f3b9bd" stroke-width="0.9" stroke-linecap="round"/><circle cx="845" cy="488" r="2.6" fill="#c2475a"/><path d="M843.57 488.26 q0.26 -2.08 1.81 -1.3 q1.3 1.04 -0.26 1.81 M843.44 489.17 q1.81 1.56 3.12 -0.52" fill="none" stroke="#f3b9bd" stroke-width="0.9" stroke-linecap="round"/><path d="M811 470 C814 466 818 464 822 463" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/><path d="M815 461 C817 452 824 449 831 449 C838 449 845 452 847 461 C838 464 824 464 815 461Z" fill="#f8f2e2" stroke="#8a7456" stroke-width="1.1"/><path d="M816 460.50 C825 463.50 837 463.50 846 460.50" fill="none" stroke="#c89d54" stroke-width="1.4" stroke-linecap="round"/><circle cx="831" cy="446.50" r="3.40" fill="#c89d54" stroke="#6e4d1b" stroke-width=".9"/></g>
<ellipse cx="904" cy="508" rx="31" ry="5.50" fill="#f8f2e2" stroke="#8a7456" stroke-width="1"/><ellipse cx="904" cy="507" rx="25" ry="3.80" fill="none" stroke="#c89d54" stroke-width="1"/><ellipse cx="904" cy="507" rx="13" ry="2.20" fill="#d9ccb0"/><path d="M919 487 C927 482 934 486 932 492 C930 498 922 500 915 499" fill="none" stroke="#8a7456" stroke-width="4.2" stroke-linecap="round"/><path d="M919 487 C927 482 934 486 932 492 C930 498 922 500 915 499" fill="none" stroke="#f8f2e2" stroke-width="2.6" stroke-linecap="round"/><path d="M898 503 H910 L912 507 H896Z" fill="#f8f2e2" stroke="#8a7456" stroke-width=".9"/><path d="M882 481 C883 494 891 504 904 504 C917 504 925 494 926 481Z" fill="#f8f2e2" stroke="#8a7456" stroke-width="1.1"/><path d="M917 482 C917 494 909 502 897 502.50 C899 503.50 901 504 904 504 C917 504 925 494 926 481Z" fill="#d9ccb0" opacity=".75"/><ellipse cx="904" cy="481" rx="22" ry="4" fill="#f8f2e2" stroke="#8a7456" stroke-width="1"/><ellipse cx="904" cy="481.40" rx="18.50" ry="2.80" fill="#8a4a22"/><path d="M883 484 C890 488.50 918 488.50 925 484" fill="none" stroke="#c89d54" stroke-width="1" stroke-linecap="round"/><path d="M900.96 495.02 q-5.1 -0.68 -6.46 3.06 q4.42 1.7 6.46 -3.06Z M905.04 495.02 q5.1 -1.36 6.46 2.38 q-4.42 2.04 -6.46 -2.38Z" fill="#3f7a52"/><circle cx="903" cy="494" r="3.4" fill="#c2475a"/><path d="M901.13 494.34 q0.34 -2.72 2.38 -1.7 q1.7 1.36 -0.34 2.38 M900.96 495.53 q2.38 2.04 4.08 -0.68" fill="none" stroke="#f3b9bd" stroke-width="0.9" stroke-linecap="round"/>
<g class="mw-steam" fill="none" stroke="#fff" stroke-width="1.6" opacity=".45" stroke-linecap="round"><path d="M899 474 q-4 -6 0 -12 q4 -6 0 -12"/><path d="M909 474 q4 -6 0 -12 q-4 -6 0 -12"/></g></g>`,
  },
};
const DESK_ORDER = ["server", "mast", "books", "tea"] as const;

export { DESK_ORDER };

export interface WallPicture {
  href: string | null;
  tint: [string, string, string];
  label: string;
  /** width over height of the painting, so that its frame fits */
  ratio: number;
  /** a paper tag on the frame: how many pieces are mended */
  tag?: string;
}

export function StudyScene(props: {
  gesture: boolean;
  onWren: () => void;
  onGestureEnd: () => void;
  /** up to three pictures for the wall, one for each of WALL_SLOTS */
  wall: (WallPicture | null)[];
  /** crop for narrow screens, kept from the top */
  viewBox?: string;
  /** when given, the things on the desk can be clicked */
  onDesk?: (item: DeskItem) => void;
  /** when given, each frame on the wall can be clicked to choose its painting */
  onFrame?: (slot: number) => void;
}) {
  const { gesture, onWren, onGestureEnd, wall, viewBox = "0 0 1000 625", onDesk, onFrame } = props;
  const onKey = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onWren();
    }
  };
  // Each frame is cut to its picture's own proportions; an empty one shows its backing board and a "?".
  const frame = (i: number) => {
    const slot = WALL_SLOTS[i];
    const pic = wall[i] ?? null;
    const { w, h } = openingFor(slot, pic?.ratio ?? slot.ratio);
    const x = -w / 2;
    const y = -h / 2;
    return (
      <g
        key={i}
        className={onFrame ? "mw-frame-btn" : undefined}
        role={onFrame ? "button" : undefined}
        tabIndex={onFrame ? 0 : undefined}
        aria-label={onFrame ? `Frame ${i + 1}: ${pic ? pic.label : "empty"}. Choose a painting to hang here` : undefined}
        aria-hidden={onFrame ? undefined : true}
        onClick={onFrame ? () => onFrame(i) : undefined}
        onKeyDown={
          onFrame
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onFrame(i);
                }
              }
            : undefined
        }
        transform={`translate(${slot.x} ${slot.y})`}
      >
        {onFrame && <title>{pic ? pic.label : "An empty frame"}</title>}
        <g dangerouslySetInnerHTML={{ __html: hangerSvg(slot, i, w, h) }} />
        <g transform={`rotate(${slot.tilt})`}>
          <rect x={x - 9} y={y - 7} width={w + 24} height={h + 25} fill="#000" opacity=".38" />
          <g dangerouslySetInnerHTML={{ __html: frameSvg(i, w, h) }} />
          {pic ? (
            <>
              <rect x={x} y={y} width={w} height={h} fill={pic.tint[1]} />
              {pic.href && <image href={pic.href} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" />}
            </>
          ) : (
            <>
              <rect x={x} y={y} width={w} height={h} fill="#2b1a0f" />
              <path d={`M${x + w / 3} ${y} v${h} M${x + (2 * w) / 3} ${y} v${h}`} stroke="#150b05" strokeWidth="1.2" />
              <text x="0" y="8" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="24" fill="#a8803f">
                ?
              </text>
            </>
          )}
          {/* the shadow the moulding throws on the picture, and a century of varnish */}
          <path d={`M${x} ${y + h} V${y} H${x + w} V${y + 3} H${x + 3} V${y + h}Z`} fill="#000" opacity=".45" />
          <rect x={x} y={y} width={w} height={h} fill="#c8902c" opacity={pic ? 0.07 : 0} />
          {pic?.tag && (
            <g transform={`translate(${w / 2 - 6} ${h / 2 - 4}) rotate(8)`}>
              <path d="M-30 -8 H8 L13 0 L8 8 H-30Z" fill="#f4ead2" stroke="#8a7456" strokeWidth=".8" />
              <circle cx="8" cy="0" r="1.6" fill="#6e4d1b" />
              <text x="-13" y="3.4" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="9.5" fill="#22190f">
                {pic.tag}
              </text>
            </g>
          )}
        </g>
      </g>
    );
  };
  return (
    <svg className="mw-scene" viewBox={viewBox} preserveAspectRatio={props.viewBox ? "xMidYMin slice" : "xMidYMid slice"}>
      <defs dangerouslySetInnerHTML={{ __html: STUDY_DEFS }} />
      <g aria-hidden="true" dangerouslySetInnerHTML={{ __html: STUDY_BACK }} />
      <g>
        <defs>
          <linearGradient id="mw-gilt" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a9884c" />
            <stop offset=".4" stopColor="#7a5c2a" />
            <stop offset=".65" stopColor="#957642" />
            <stop offset="1" stopColor="#4e3816" />
          </linearGradient>
        </defs>
        {WALL_SLOTS.map((_, i) => frame(i))}
      </g>
      <g
        className={`mw-wren${gesture ? " is-gesture" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Miss Evelyn Wren. Ask for her counsel"
        onClick={onWren}
        onKeyDown={onKey}
        onAnimationEnd={(e) => e.animationName.includes("wrenHead") && onGestureEnd()}
        transform="translate(0 46)"
      >
        <g dangerouslySetInnerHTML={{ __html: WREN_BODY }} />
      </g>
      <g aria-hidden="true" dangerouslySetInnerHTML={{ __html: STUDY_FRONT }} />
      <g className="mw-wren-front" aria-hidden="true" pointerEvents="none" transform="translate(0 46)" dangerouslySetInnerHTML={{ __html: WREN_HANDS }} />
      {onDesk &&
        DESK_ORDER.map((item) => {
          const [x, y, w, h] = DESK_ART[item].box;
          return (
            <g
              key={item}
              className={`mw-desk-item is-${item}`}
              role="button"
              tabIndex={0}
              aria-label={DESK_LABEL[item]}
              onClick={() => onDesk(item)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onDesk(item);
                }
              }}
            >
              <title>{DESK_LABEL[item]}</title>
              <rect className="hit" x={x} y={y} width={w} height={h} rx="6" />
              <g dangerouslySetInnerHTML={{ __html: DESK_ART[item].svg }} />
            </g>
          );
        })}
      <g aria-hidden="true" dangerouslySetInnerHTML={{ __html: STUDY_VIGNETTE }} />
    </svg>
  );
}

/* --------------------------------------------------------------------------- The Desk, from above */

const DESK_DEFS = `
<pattern id="mw-grain" width="260" height="22" patternUnits="userSpaceOnUse"><path d="M0 6 Q65 2 130 7 T260 6" fill="none" stroke="#2a170b" stroke-width="1" opacity=".5"/><path d="M0 15 Q80 19 160 14 T260 16" fill="none" stroke="#6b4426" stroke-width=".8" opacity=".45"/></pattern>
<linearGradient id="mw-plank" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a2c18"/><stop offset=".5" stop-color="#5e3a20"/><stop offset="1" stop-color="#43281a"/></linearGradient>
<linearGradient id="mw-lea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a5640"/><stop offset="1" stop-color="#173524"/></linearGradient>
<pattern id="mw-pebble" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".7" fill="#0d2418" opacity=".35"/><circle cx="5" cy="4.5" r=".6" fill="#3f7a58" opacity=".25"/></pattern>
<linearGradient id="mw-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e3b4"/><stop offset=".5" stop-color="#c89d54"/><stop offset="1" stop-color="#6e4d1b"/></linearGradient>
<radialGradient id="mw-pool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset=".5" stop-color="#f2b544" stop-opacity=".18"/><stop offset="1" stop-color="#f2b544" stop-opacity="0"/></radialGradient>
<radialGradient id="mw-cloth" cx="50%" cy="50%" r="50%"><stop offset=".25" stop-color="#3f8a60"/><stop offset=".7" stop-color="#22573c"/><stop offset="1" stop-color="#143524"/></radialGradient>
<radialGradient id="mw-bulb" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbeb"/><stop offset=".6" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></radialGradient>
<radialGradient id="mw-lens" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#ffffff" stop-opacity=".5"/><stop offset=".5" stop-color="#cfe8ee" stop-opacity=".12"/><stop offset="1" stop-color="#9fc7d6" stop-opacity=".22"/></radialGradient>
<linearGradient id="mw-handle" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a140a"/><stop offset=".5" stop-color="#7a4424"/><stop offset="1" stop-color="#2a140a"/></linearGradient>
<filter id="mw-sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter>
<radialGradient id="mw-dvig" cx="50%" cy="50%" r="72%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>`;

const DESK_WOOD = `
<rect width="1440" height="900" fill="url(#mw-plank)"/>
<rect width="1440" height="900" fill="url(#mw-grain)"/>
<g stroke="#2a170b" stroke-width="2" opacity=".7"><line x1="0" y1="180" x2="1440" y2="180"/><line x1="0" y1="370" x2="1440" y2="370"/><line x1="0" y1="560" x2="1440" y2="560"/><line x1="0" y1="750" x2="1440" y2="750"/></g>
<g fill="#1a0d05"><circle cx="40" cy="190" r="2.4"/><circle cx="1400" cy="190" r="2.4"/><circle cx="40" cy="380" r="2.4"/><circle cx="1400" cy="380" r="2.4"/><circle cx="40" cy="570" r="2.4"/><circle cx="1400" cy="570" r="2.4"/></g>`;

const DESK_BLOTTER = `
<rect x="336" y="110" width="790" height="440" rx="6" fill="#000" opacity=".45" filter="url(#mw-sh)" transform="translate(6 10)"/>
<rect x="330" y="104" width="790" height="440" rx="6" fill="url(#mw-lea)"/>
<rect x="330" y="104" width="790" height="440" rx="6" fill="url(#mw-pebble)"/>
<rect x="344" y="118" width="762" height="412" rx="3" fill="none" stroke="#c89d54" stroke-width="2"/>
<rect x="352" y="126" width="746" height="396" rx="2" fill="none" stroke="#c89d54" stroke-width=".8" stroke-dasharray="4 3" opacity=".7"/>
<g fill="#c89d54"><circle cx="725" cy="118" r="4"/><circle cx="725" cy="530" r="4"/></g>`;

const DESK_LAMP = `
<path d="M200 270 Q120 330 60 360 Q20 380 -10 372" fill="none" stroke="#1a0d05" stroke-width="5" stroke-linecap="round"/>
<circle cx="208" cy="278" r="130" fill="#000" opacity=".45" filter="url(#mw-sh)"/>
<circle cx="200" cy="262" r="128" fill="url(#mw-cloth)" stroke="#0f2a1c" stroke-width="2"/>
<g stroke="#174832" stroke-width="2" opacity=".85"><line x1="200" y1="262" x2="328" y2="262"/><line x1="200" y1="262" x2="311" y2="326"/><line x1="200" y1="262" x2="264" y2="373"/><line x1="200" y1="262" x2="200" y2="390"/><line x1="200" y1="262" x2="136" y2="373"/><line x1="200" y1="262" x2="89" y2="326"/><line x1="200" y1="262" x2="72" y2="262"/><line x1="200" y1="262" x2="89" y2="198"/><line x1="200" y1="262" x2="136" y2="151"/><line x1="200" y1="262" x2="200" y2="134"/><line x1="200" y1="262" x2="264" y2="151"/><line x1="200" y1="262" x2="311" y2="198"/></g>
<g stroke="#5fae80" stroke-width="1" opacity=".45"><line x1="200" y1="262" x2="324" y2="295"/><line x1="200" y1="262" x2="291" y2="353"/><line x1="200" y1="262" x2="233" y2="386"/><line x1="200" y1="262" x2="167" y2="386"/><line x1="200" y1="262" x2="109" y2="353"/><line x1="200" y1="262" x2="76" y2="295"/><line x1="200" y1="262" x2="76" y2="229"/><line x1="200" y1="262" x2="109" y2="171"/><line x1="200" y1="262" x2="167" y2="138"/><line x1="200" y1="262" x2="233" y2="138"/><line x1="200" y1="262" x2="291" y2="171"/><line x1="200" y1="262" x2="324" y2="229"/></g>
<circle cx="200" cy="262" r="128" fill="none" stroke="#c89d54" stroke-width="3" stroke-dasharray="2 5"/>
<circle cx="200" cy="262" r="134" fill="none" stroke="#c89d54" stroke-width="1.2" stroke-dasharray="1 3" opacity=".8"/>
<circle cx="200" cy="262" r="46" fill="#0e2a1c" stroke="url(#mw-brass)" stroke-width="5"/>`;

const DESK_TOOLS = `
<g transform="rotate(-8 412 360)">
<rect x="372" y="300" width="96" height="132" rx="4" fill="#000" opacity=".4" transform="translate(4 6)"/>
<rect x="378" y="292" width="96" height="132" rx="4" fill="#163c31" stroke="#c89d54"/>
<rect x="374" y="296" width="96" height="132" rx="4" fill="#163c31" stroke="#c89d54"/>
<rect x="370" y="300" width="96" height="132" rx="4" fill="#163c31" stroke="#c89d54" stroke-width="1.5"/>
<rect x="378" y="308" width="80" height="116" rx="2" fill="none" stroke="#c89d54" stroke-dasharray="3 2"/>
<text x="418" y="376" text-anchor="middle" font-family="Cormorant Garamond, serif" font-weight="700" font-size="40" fill="#ebd09b">W</text>
</g>
<g>
<ellipse cx="1000" cy="420" rx="70" ry="66" fill="#000" opacity=".4" filter="url(#mw-sh)" transform="translate(10 14)"/>
<line x1="1040" y1="462" x2="1110" y2="532" stroke="#000" stroke-width="22" stroke-linecap="round" opacity=".35" transform="translate(8 10)"/>
<line x1="1040" y1="462" x2="1110" y2="532" stroke="url(#mw-handle)" stroke-width="20" stroke-linecap="round"/>
<line x1="1046" y1="468" x2="1104" y2="526" stroke="#a0643a" stroke-width="2" opacity=".6"/>
<rect x="1028" y="446" width="26" height="20" rx="3" transform="rotate(45 1041 456)" fill="url(#mw-brass)" stroke="#3b2608"/>
<circle cx="992" cy="408" r="66" fill="#2a5640" opacity=".55"/>
<circle cx="992" cy="408" r="66" fill="url(#mw-lens)" stroke="url(#mw-brass)" stroke-width="13"/>
<circle cx="992" cy="408" r="58" fill="none" stroke="#fff3c4" stroke-width="1" opacity=".7"/>
<path d="M948 372 Q964 350 994 346" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
</g>
<g>
<polygon points="1172,128 1424,116 1432,392 1182,404" fill="#000" opacity=".45" filter="url(#mw-sh)" transform="translate(8 10)"/>
<polygon points="1166,124 1300,118 1306,398 1176,404" fill="#efe4c4" stroke="#6e4d1b"/>
<polygon points="1300,118 1426,112 1434,390 1306,398" fill="#f4ead2" stroke="#6e4d1b"/>
<polygon points="1160,120 1166,124 1176,404 1170,408" fill="#5c2a1a"/>
<polygon points="1426,112 1432,108 1440,386 1434,390" fill="#5c2a1a"/>
<line x1="1300" y1="118" x2="1306" y2="398" stroke="#8a6a3a" stroke-width="3"/>
<g stroke="#b9a27a" stroke-width=".9"><line x1="1184" y1="160" x2="1290" y2="156"/><line x1="1185" y1="184" x2="1291" y2="180"/><line x1="1186" y1="208" x2="1292" y2="204"/><line x1="1187" y1="232" x2="1293" y2="228"/><line x1="1188" y1="256" x2="1294" y2="252"/><line x1="1189" y1="280" x2="1295" y2="276"/><line x1="1318" y1="152" x2="1418" y2="148"/><line x1="1319" y1="176" x2="1419" y2="172"/><line x1="1320" y1="200" x2="1420" y2="196"/><line x1="1321" y1="224" x2="1421" y2="220"/></g>
<path d="M1188 176 q14 -6 30 0 t36 -2" fill="none" stroke="#1d3e8a" stroke-width="1.8"/>
<path d="M1189 200 q20 -5 38 0 t28 0" fill="none" stroke="#1d3e8a" stroke-width="1.8"/>
<rect x="1360" y="112" width="14" height="300" fill="#7c2424"/>
<path d="M1360 412 L1367 404 L1374 412" fill="#7c2424"/>
</g>
<g>
<circle cx="1392" cy="462" r="34" fill="#000" opacity=".4" filter="url(#mw-sh)" transform="translate(6 8)"/>
<circle cx="1392" cy="462" r="32" fill="#17402e" stroke="#3b6a50" stroke-width="2"/>
<circle cx="1392" cy="462" r="14" fill="url(#mw-brass)" stroke="#3b2608"/>
<circle cx="1392" cy="462" r="8" fill="#0c0a14"/>
<line x1="1392" y1="462" x2="1250" y2="520" stroke="#d8cdb0" stroke-width="2.4" stroke-linecap="round"/>
<path d="M1392 462 Q1320 470 1250 520 Q1300 506 1340 496 Q1372 482 1392 462 Z" fill="#efe6cf" stroke="#b9ab88" stroke-width=".8"/>
</g>
<rect x="0" y="580" width="1440" height="200" fill="#1a0d05" opacity=".35"/>
<rect x="30" y="596" width="1380" height="168" rx="4" fill="#24130a" stroke="#6e501e" stroke-width="2"/>
<rect x="30" y="676" width="1380" height="8" fill="url(#mw-brass)" opacity=".85"/>`;

/** The desk seen from above. `light` 0..1 dims the lamp pool as lamplight runs out. */
export function DeskScene({ light, tools }: { light: number; tools: boolean }) {
  const l = Math.max(0, Math.min(1, light));
  return (
    <svg className="mw-scene" viewBox="0 0 1440 900" aria-hidden="true">
      <defs dangerouslySetInnerHTML={{ __html: DESK_DEFS }} />
      <g dangerouslySetInnerHTML={{ __html: DESK_WOOD }} />
      {tools && <g dangerouslySetInnerHTML={{ __html: DESK_BLOTTER }} />}
      <ellipse cx="200" cy="290" rx={200 + 130 * l} ry={170 + 100 * l} fill="url(#mw-pool)" opacity={0.25 + 0.75 * l} />
      <g dangerouslySetInnerHTML={{ __html: DESK_LAMP }} />
      <circle cx="200" cy="262" r="30" fill="url(#mw-bulb)" opacity={0.3 + 0.7 * l} className={l > 0 && l < 0.25 ? "mw-gutter" : undefined} />
      <circle cx="200" cy="262" r="11" fill="url(#mw-brass)" stroke="#3b2608" />
      {tools && <g dangerouslySetInnerHTML={{ __html: DESK_TOOLS }} />}
      <rect width="1440" height="900" fill="url(#mw-dvig)" />
      <rect width="1440" height="900" fill="#000" opacity={(1 - l) * 0.35} pointerEvents="none" />
    </svg>
  );
}

/* --------------------------------------------------------------------------- Miss Wren, portrait */

const HEAD_START = WREN_BODY.indexOf('<g class="mw-head-in">');
const WREN_HEAD = WREN_BODY.slice(HEAD_START, WREN_BODY.lastIndexOf("</g>"));
const PORTRAIT = `
<defs><linearGradient id="mwp-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d2b8"/><stop offset="1" stop-color="#e2b898"/></linearGradient>
<radialGradient id="mwp-bg" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#2a5640"/><stop offset="1" stop-color="#0f2a1c"/></radialGradient></defs>
<circle cx="500" cy="232" r="70" fill="url(#mwp-bg)"/>
<path d="M440 306 Q470 284 500 284 Q530 284 560 306 V310 H440Z" fill="#75583c"/>
<path d="M472 296 C480 286 520 286 528 296 L532 304 L500 318 L468 304 Z" fill="#f4ebd9"/>
${WREN_HEAD.replace(/mw-skin/g, "mwp-skin")}
<circle cx="500" cy="232" r="70" fill="none" stroke="#c89d54" stroke-width="6"/>
<circle cx="500" cy="232" r="64" fill="none" stroke="#ebd09b" stroke-width="1" opacity=".6"/>`;

/** Miss Wren from the Study, as plain SVG markup for pictures made outside the page (the share image). */
export const wrenBustMarkup = (prefix: string) =>
  `<defs>${STUDY_DEFS}</defs>${WREN_BODY}`.replace(/class="mw-wren-hit"/g, 'fill="none"').replace(/id="mw-/g, `id="${prefix}-`).replace(/url\(#mw-/g, `url(#${prefix}-`);

/** Miss Wren in a brass medallion. She blinks too. */
export function WrenPortrait({ size = 64 }: { size?: number }) {
  return <svg className="mw-portrait" width={size} height={size} viewBox="426 158 148 148" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PORTRAIT }} />;
}

/* --------------------------------------------------------------------------- The desk laid out for an exhibition */

const EXHIBITION = `
<rect x="516" y="106" width="900" height="336" rx="6" fill="#000" opacity=".45" filter="url(#mw-sh)" transform="translate(6 10)"/>
<rect x="510" y="100" width="900" height="336" rx="6" fill="url(#mw-lea)"/><rect x="510" y="100" width="900" height="336" rx="6" fill="url(#mw-pebble)"/>
<rect x="522" y="112" width="876" height="312" rx="3" fill="none" stroke="#c89d54" stroke-width="2"/><rect x="530" y="120" width="860" height="296" rx="2" fill="none" stroke="#c89d54" stroke-width=".8" stroke-dasharray="4 3" opacity=".7"/>
<ellipse cx="960" cy="250" rx="420" ry="170" fill="url(#mw-pool)" opacity=".55"/>
<g transform="translate(675 0)"><ellipse cx="0" cy="352" rx="104" ry="9" fill="#000" opacity=".35"/><path d="M-10 118 L-66 350 M10 118 L66 350" stroke="#3b2608" stroke-width="9" stroke-linecap="round"/><path d="M-10 118 L-66 350 M10 118 L66 350" stroke="url(#mw-brass)" stroke-width="6" stroke-linecap="round"/><circle cx="0" cy="114" r="8" fill="url(#mw-brass)" stroke="#3b2608"/><rect x="-92" y="336" width="184" height="10" rx="3" fill="url(#mw-brass)" stroke="#3b2608"/><circle cx="-92" cy="341" r="7" fill="url(#mw-brass)" stroke="#3b2608"/><circle cx="92" cy="341" r="7" fill="url(#mw-brass)" stroke="#3b2608"/></g><g transform="translate(960 0)"><ellipse cx="0" cy="352" rx="104" ry="9" fill="#000" opacity=".35"/><path d="M-10 118 L-66 350 M10 118 L66 350" stroke="#3b2608" stroke-width="9" stroke-linecap="round"/><path d="M-10 118 L-66 350 M10 118 L66 350" stroke="url(#mw-brass)" stroke-width="6" stroke-linecap="round"/><circle cx="0" cy="114" r="8" fill="url(#mw-brass)" stroke="#3b2608"/><rect x="-92" y="336" width="184" height="10" rx="3" fill="url(#mw-brass)" stroke="#3b2608"/><circle cx="-92" cy="341" r="7" fill="url(#mw-brass)" stroke="#3b2608"/><circle cx="92" cy="341" r="7" fill="url(#mw-brass)" stroke="#3b2608"/></g><g transform="translate(1245 0)"><ellipse cx="0" cy="352" rx="104" ry="9" fill="#000" opacity=".35"/><path d="M-10 118 L-66 350 M10 118 L66 350" stroke="#3b2608" stroke-width="9" stroke-linecap="round"/><path d="M-10 118 L-66 350 M10 118 L66 350" stroke="url(#mw-brass)" stroke-width="6" stroke-linecap="round"/><circle cx="0" cy="114" r="8" fill="url(#mw-brass)" stroke="#3b2608"/><rect x="-92" y="336" width="184" height="10" rx="3" fill="url(#mw-brass)" stroke="#3b2608"/><circle cx="-92" cy="341" r="7" fill="url(#mw-brass)" stroke="#3b2608"/><circle cx="92" cy="341" r="7" fill="url(#mw-brass)" stroke="#3b2608"/></g>
<rect x="510" y="452" width="900" height="186" rx="4" fill="#24130a" stroke="#6e501e" stroke-width="2"/><rect x="510" y="576" width="900" height="7" fill="url(#mw-brass)" opacity=".85"/><rect x="514" y="456" width="892" height="22" fill="#000" opacity=".3"/>`;

/** The same desk as the Timeline's, with three brass easels on the blotter and the drawers' works on the shelf. */
export function ExhibitionScene() {
  return (
    <svg className="mw-scene" viewBox="0 0 1440 900" aria-hidden="true">
      <defs dangerouslySetInnerHTML={{ __html: DESK_DEFS }} />
      <g dangerouslySetInnerHTML={{ __html: DESK_WOOD + EXHIBITION }} />
      <rect width="1440" height="900" fill="url(#mw-dvig)" />
    </svg>
  );
}

/* --------------------------------------------------------------------------- A patron, in Miss Wren's style */

/** A patron with a face to suit the evening. */
export function PatronFigure({ patron, mood }: { patron: Patron; mood: Mood }) {
  return <svg className={`mw-patron is-${mood}`} viewBox="0 0 200 256" aria-hidden="true" dangerouslySetInnerHTML={{ __html: patronSvg(patron.id, mood, `pf-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`) }} />;
}

/** The Home's own mark: Miss Wren cut in dark paper, in the same oval mount as her patrons. */
export function WrenCameo() {
  return <svg className="mw-cameo" viewBox="0 4 200 248" aria-hidden="true" dangerouslySetInnerHTML={{ __html: patronSvg("wren", "pleased", `wc-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`) }} />;
}
