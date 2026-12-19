"use client";

// Pictures for the works, drawn rather than downloaded. Each work becomes an object of its kind
// (a cloth-bound book, a film poster, a record sleeve, a playbill, a framed painting, a newspaper)
// carrying one bold motif for its genre. Shapes are few and contrasts strong, so they read when small.

import React from "react";
import type { Kind } from "./data";
import { MOTIF_LABEL, motifOf, type Motif, type MotifInput } from "./motifs";

const INK = "#1a120a";
const CREAM = "#f4ead2";
const GILT = "#e9c46a";
const RED = "#a3271f";

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/* ===================================================================== icons, drawn in a 40 x 40 box */

type Draw = (fg: string, ac: string) => React.ReactNode;
const sw = (w: number) => ({ strokeWidth: w, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" });

const ICONS: Record<Motif, Draw> = {
  /* architecture, drawn as elevations */
  stones: (f, a) => (<><path d="M3 35 H37" stroke={f} {...sw(1.5)} /><rect x="5" y="14" width="6" height="21" fill={f} /><rect x="17" y="14" width="6" height="21" fill={f} /><rect x="29" y="14" width="6" height="21" fill={f} /><rect x="3" y="9" width="22" height="5" fill={a} /><rect x="27" y="11" width="10" height="4" fill={a} /></>),
  cathedral: (f, a) => (<><path d="M4 38 V20 L10 14 L16 20 V38 Z M16 38 V24 H32 V38 Z" fill={f} /><path d="M7 20 L10 2 L13 20 Z" fill={f} /><path d="M20 38 V30 Q24 25 28 30 V38 Z M9 30 Q10 26 11 30 V36 H9 Z" fill={a} /><circle cx="10" cy="20" r="1.8" fill={a} /></>),
  portico: (f, a) => (<><path d="M3 14 L20 4 L37 14 Z" fill={f} /><rect x="3" y="14" width="34" height="3" fill={a} />{[6, 13, 20, 27, 34].map((x) => (<rect key={x} x={x - 1.5} y="17" width="3" height="17" fill={f} />))}<rect x="2" y="34" width="36" height="4" fill={f} /></>),
  dome: (f, a) => (<><path d="M9 22 Q9 8 20 8 Q31 8 31 22 Z" fill={f} /><path d="M20 8 V2" stroke={f} {...sw(2)} /><circle cx="20" cy="2.5" r="1.6" fill={a} /><rect x="6" y="22" width="28" height="3" fill={a} />{[9, 15, 21, 27, 33].map((x) => (<rect key={x} x={x - 1.3} y="25" width="2.6" height="10" fill={f} />))}<rect x="4" y="35" width="32" height="3" fill={f} /></>),
  bridge: (f, a) => (<><path d="M1 24 H39" stroke={f} {...sw(2.5)} /><rect x="9" y="8" width="5" height="30" fill={f} /><rect x="26" y="8" width="5" height="30" fill={f} /><path d="M1 22 Q11 34 20 24 Q29 34 39 22" stroke={a} {...sw(1.4)} /><path d="M11.5 8 Q20 20 28.5 8" stroke={a} {...sw(1.4)} /><path d="M1 34 Q10 31 20 34 T39 34" stroke={a} {...sw(1)} opacity=".7" /></>),
  tower: (f, a) => (<><path d="M14 38 V12 L20 2 L26 12 V38 Z" fill={f} /><rect x="16" y="14" width="8" height="8" fill={a} /><circle cx="20" cy="18" r="2.6" fill={f} /><path d="M17 26 h6 M17 30 h6 M17 34 h6" stroke={a} {...sw(1)} /><path d="M4 38 H36" stroke={f} {...sw(1.5)} /></>),
  concrete: (f, a) => (<><rect x="6" y="4" width="14" height="34" fill={f} /><rect x="22" y="14" width="13" height="24" fill={f} />{[8, 13, 18, 23, 28, 33].map((y) => (<path key={y} d={`M8 ${y} H18`} stroke={a} {...sw(1.4)} />))}{[18, 23, 28, 33].map((y) => (<path key={y} d={`M24 ${y} H33`} stroke={a} {...sw(1.4)} />))}<rect x="20" y="8" width="5" height="4" fill={f} /></>),
  glasshouse: (f, a) => (<><path d="M3 36 V22 Q20 2 37 22 V36 Z" fill={a} opacity=".55" /><path d="M3 36 V22 Q20 2 37 22 V36 Z M20 7 V36 M11 13 V36 M29 13 V36 M3 28 H37" stroke={f} {...sw(1.4)} /><path d="M2 36 H38" stroke={f} {...sw(2)} /></>),
  terrace: (f, a) => (<><path d="M2 38 V16 Q20 6 38 16 V38 Z" fill={f} />{[6, 12, 18, 24, 30].map((x) => (<g key={x}><rect x={x} y="20" width="3" height="5" fill={a} /><rect x={x} y="29" width="3" height="5" fill={a} /></g>))}<path d="M2 16 Q20 6 38 16" stroke={a} {...sw(1)} /></>),
  /* books */
  poetry: (f, a) => (<><path d="M33 3 C20 7 11 19 9 33 L12 34 C17 22 24 12 33 3Z" fill={f} /><path d="M14 27 L24 14" stroke={a} {...sw(1.2)} /><path d="M9 33 L6 38" stroke={f} {...sw(2)} /><rect x="24" y="31" width="10" height="7" rx="1.5" fill={a} /></>),
  legend: (f, a) => (<><path d="M20 3 L23 8 L23 27 L17 27 L17 8 Z" fill={f} /><rect x="9" y="26" width="22" height="4" rx="2" fill={a} /><rect x="18" y="30" width="4" height="6" fill={f} /><circle cx="20" cy="37.5" r="2.5" fill={a} /></>),
  gothic: (f, a) => (<><circle cx="30" cy="9" r="6" fill={a} /><path d="M4 38 V20 H8 V16 H11 V20 H14 V12 L17 8 L20 12 V20 H24 V17 H27 V20 H30 V38 Z" fill={f} /><rect x="16" y="28" width="5" height="10" rx="2.5" fill={a} /></>),
  romance: (f, a) => (<><path d="M20 35 C8 26 4 19 8 13 C11 8 18 9 20 15 C22 9 29 8 32 13 C36 19 32 26 20 35Z" fill={f} /><path d="M30 6 C28 3 24 4 25 8 C25.5 10 28 12 30 13 C32 12 35 10 35.5 8 C36 4 32 3 30 6Z" fill={a} /></>),
  society: (f, a) => (<><rect x="11" y="6" width="18" height="22" rx="2" fill={f} /><rect x="11" y="22" width="18" height="4" fill={a} /><rect x="4" y="28" width="32" height="5" rx="2.5" fill={f} /></>),
  crime: (f, a) => (<><circle cx="16" cy="16" r="10" fill={a} stroke={f} strokeWidth="3.5" /><path d="M23.5 23.5 L35 35" stroke={f} {...sw(5)} /><path d="M11 13 Q13 10 17 10" stroke={CREAM} {...sw(1.5)} /></>),
  spy: (f, a) => (<><circle cx="20" cy="20" r="17" fill={a} /><circle cx="20" cy="16" r="5.5" fill={f} /><path d="M17 19 L23 19 L25 31 L15 31 Z" fill={f} /></>),
  adventure: (f, a) => (<><path d="M5 27 H35 L30 35 H10 Z" fill={f} /><path d="M19 4 V27" stroke={f} {...sw(2)} /><path d="M21 6 L33 24 H21 Z" fill={a} /><path d="M17 9 L8 24 H17 Z" fill={a} /><path d="M19 4 L26 6 L19 8" fill={RED} /></>),
  scifi: (f, a) => (<><path d="M20 3 C27 9 28 19 26 28 H14 C12 19 13 9 20 3Z" fill={f} /><circle cx="20" cy="15" r="3.5" fill={a} /><path d="M14 22 L8 31 L14 29 Z M26 22 L32 31 L26 29 Z" fill={f} /><path d="M16 29 L20 38 L24 29 Z" fill={a} /></>),
  dystopia: (f, a) => (<><path d="M3 20 Q20 4 37 20 Q20 36 3 20Z" fill={f} /><circle cx="20" cy="20" r="8" fill={a} /><circle cx="20" cy="20" r="3.5" fill={INK} /></>),
  fantasy: (f, a) => (<><path d="M20 2 L30 32 H10 Z" fill={f} /><path d="M5 31 Q20 37 35 31 L35 34 Q20 40 5 34 Z" fill={f} /><path d="M18 13 l1.5 3 3 .5 -2.2 2 .6 3 -2.9 -1.5 -2.9 1.5 .6 -3 -2.2 -2 3 -.5z" fill={a} /><circle cx="25" cy="23" r="1.6" fill={a} /></>),
  children: (f, a) => (<><circle cx="10" cy="10" r="5.5" fill={f} /><circle cx="30" cy="10" r="5.5" fill={f} /><circle cx="20" cy="21" r="14" fill={f} /><circle cx="20" cy="25" r="6" fill={a} /><circle cx="15" cy="17" r="1.8" fill={INK} /><circle cx="25" cy="17" r="1.8" fill={INK} /><circle cx="20" cy="23.5" r="2" fill={INK} /></>),
  modernist: (f, a) => (<><path d="M16 9 H24 L26 34 H14 Z" fill={f} /><rect x="14" y="5" width="12" height="5" fill={a} /><path d="M17 3 H23 L20 0 Z" fill={f} /><path d="M26 7 L39 2 V12 Z" fill={a} opacity=".7" /><path d="M2 36 Q8 32 14 36 T26 36 T38 36" stroke={f} {...sw(2)} /><rect x="14" y="18" width="12" height="3" fill={a} /></>),
  chronicle: (f, a) => (<><rect x="7" y="5" width="26" height="4" fill={f} /><path d="M9 9 H31 L29 12 H11 Z" fill={a} /><rect x="12" y="12" width="3.5" height="21" fill={f} /><rect x="18.25" y="12" width="3.5" height="21" fill={f} /><rect x="24.5" y="12" width="3.5" height="21" fill={f} /><rect x="7" y="33" width="26" height="4" fill={f} /></>),
  science: (f, a) => (<><ellipse cx="20" cy="20" rx="17" ry="6.5" stroke={f} {...sw(2.5)} /><ellipse cx="20" cy="20" rx="17" ry="6.5" stroke={f} {...sw(2.5)} transform="rotate(60 20 20)" /><ellipse cx="20" cy="20" rx="17" ry="6.5" stroke={f} {...sw(2.5)} transform="rotate(-60 20 20)" /><circle cx="20" cy="20" r="4" fill={a} /></>),
  comic: (f, a) => (<><path d="M4 6 H36 V27 H17 L9 35 L11 27 H4 Z" fill={a} stroke={f} strokeWidth="2.5" strokeLinejoin="round" /><rect x="18" y="10" width="4" height="10" rx="2" fill={f} /><circle cx="20" cy="23.5" r="2" fill={f} /></>),
  /* stage */
  tragedy: (f, a) => (<><path d="M8 17 C8 7 32 7 32 17 C32 23 29 25 28 28 H12 C11 25 8 23 8 17Z" fill={f} /><rect x="13" y="28" width="14" height="7" rx="1.5" fill={f} /><circle cx="15" cy="17" r="3.6" fill={a} /><circle cx="25" cy="17" r="3.6" fill={a} /><path d="M20 21 L18 25 H22 Z" fill={a} /><path d="M16 29 V35 M20 29 V35 M24 29 V35" stroke={a} {...sw(1)} /></>),
  comedy: (f, a) => (<><path d="M6 8 Q20 2 34 8 Q36 26 20 36 Q4 26 6 8Z" fill={f} /><path d="M11 15 Q14 11 17 15" stroke={a} {...sw(2.5)} /><path d="M23 15 Q26 11 29 15" stroke={a} {...sw(2.5)} /><path d="M12 22 Q20 32 28 22 Z" fill={a} /></>),
  royal: (f, a) => (<><path d="M5 31 L3 11 L12 19 L20 6 L28 19 L37 11 L35 31 Z" fill={f} /><rect x="5" y="31" width="30" height="5" fill={f} /><circle cx="20" cy="24" r="3" fill={a} /><circle cx="11" cy="26" r="2" fill={a} /><circle cx="29" cy="26" r="2" fill={a} /></>),
  musical: (f, a) => (<><path d="M20 2 L24 14 L37 14 L27 22 L31 35 L20 27 L9 35 L13 22 L3 14 L16 14 Z" fill={f} /><circle cx="20" cy="19" r="4" fill={a} /></>),
  operetta: (f, a) => (<><path d="M10 6 C4 14 8 26 14 31 H26 C32 26 36 14 30 6" stroke={f} {...sw(3.5)} /><path d="M10 6 H30" stroke={f} {...sw(3)} /><path d="M16 9 V30 M20 9 V30 M24 9 V30" stroke={a} {...sw(1.4)} /><rect x="12" y="31" width="16" height="5" rx="2" fill={f} /></>),
  ballet: (f, a) => (<><path d="M30 34 C10 34 4 26 10 20 C14 16 20 20 18 24 C26 22 30 14 26 6 C24 3 27 1 29 4 C34 12 36 26 30 34Z" fill={f} /><path d="M26 6 L22 5 L25 8 Z" fill={a} /><circle cx="27.5" cy="5.5" r="1" fill={a} /></>),
  mystery: (f, a) => (<><circle cx="12" cy="12" r="8" stroke={f} {...sw(4)} /><path d="M18 18 L35 35 M28 28 L24 32 M32 32 L29 35" stroke={f} {...sw(4)} /><circle cx="12" cy="12" r="3" fill={a} /></>),
  magic: (f, a) => (<><path d="M6 36 L26 16" stroke={f} {...sw(4)} /><path d="M6 36 L10 32" stroke={a} {...sw(4)} /><path d="M29 3 l2.5 6.5 7 .5 -5.5 4.5 2 7 -6 -4 -6 4 2 -7 -5.5 -4.5 7 -.5z" fill={a} /><circle cx="12" cy="10" r="1.6" fill={f} /><circle cx="34" cy="28" r="1.6" fill={f} /></>),
  drama: (f, a) => (<><path d="M20 0 V8" stroke={f} {...sw(1.5)} /><path d="M14 13 Q20 6 26 13 Z" fill={f} /><circle cx="20" cy="15" r="3" fill={a} /><path d="M14 13 L6 30 H34 L26 13 Z" fill={a} opacity=".25" /><rect x="13" y="24" width="14" height="3" fill={f} /><path d="M14 27 V38 M26 27 V38 M25 24 V16" stroke={f} {...sw(2.5)} /></>),
  /* music */
  choral: (f, a) => (<><rect x="3" y="14" width="5" height="22" rx="2.5" fill={f} /><rect x="10" y="8" width="5" height="28" rx="2.5" fill={f} /><rect x="17" y="3" width="6" height="33" rx="3" fill={f} /><rect x="25" y="8" width="5" height="28" rx="2.5" fill={f} /><rect x="32" y="14" width="5" height="22" rx="2.5" fill={f} /><rect x="2" y="33" width="36" height="5" fill={a} /></>),
  anthem: (f, a) => (<><path d="M8 3 V38" stroke={f} {...sw(2.5)} /><path d="M9 5 H35 L30 13 L35 21 H9 Z" fill={f} /><path d="M9 11 H32 M9 15 H32" stroke={a} {...sw(2)} /><circle cx="8" cy="3" r="2" fill={a} /></>),
  orchestral: (f, a) => (<><path d="M20 12 C13 12 11 17 14 20 C10 23 11 34 20 34 C29 34 30 23 26 20 C29 17 27 12 20 12Z" fill={f} /><rect x="18.5" y="1" width="3" height="13" fill={f} /><path d="M16 22 Q18 20 16 18 M24 22 Q22 20 24 18" stroke={a} {...sw(1.4)} /><path d="M5 34 L35 6" stroke={a} {...sw(1.8)} /></>),
  early: (f, a) => (<><ellipse cx="16" cy="25" rx="11" ry="12" fill={f} /><circle cx="16" cy="25" r="3" fill={a} /><path d="M23 16 L33 6 L37 8" stroke={f} {...sw(3.5)} /><path d="M14 30 L26 17" stroke={a} {...sw(1)} /></>),
  folk: (f, a) => (<><path d="M8 4 Q30 6 34 36 H10 Z" fill="none" stroke={f} strokeWidth="3.5" strokeLinejoin="round" /><path d="M8 4 V36" stroke={f} {...sw(4)} /><path d="M12 10 L26 34 M12 16 L22 34 M12 23 L17 34" stroke={a} {...sw(1.2)} /></>),
  rock: (f, a) => (<><path d="M10 22 L7 30 L13 37 L19 33 L25 33 L23 26 L28 20 L20 19 L16 22 Z" fill={f} /><path d="M24 21 L35 4" stroke={f} {...sw(3)} /><path d="M33 3 L37 5" stroke={a} {...sw(3)} /><circle cx="16" cy="28" r="2" fill={a} /></>),
  metal: (f, a) => (<><path d="M24 2 L8 22 H18 L14 38 L32 16 H21 Z" fill={f} stroke={a} strokeWidth="1.5" strokeLinejoin="round" /></>),
  pop: (f, a) => (<><circle cx="20" cy="20" r="17" fill={f} /><circle cx="20" cy="20" r="12" stroke={a} {...sw(0.6)} opacity=".6" /><circle cx="20" cy="20" r="7" fill={a} /><circle cx="20" cy="20" r="1.6" fill={f} /></>),
  psych: (f, a) => (<><path d="M20 20 m0 -2 a2 2 0 1 1 -2 2 a4 4 0 1 1 4 4 a6 6 0 1 1 -6 -6 a8 8 0 1 1 8 8 a10 10 0 1 1 -10 -10 a12 12 0 1 1 12 12 a14 14 0 1 1 -14 -14" stroke={f} {...sw(2.6)} /><circle cx="20" cy="20" r="2.2" fill={a} /></>),
  punk: (f, a) => (<><path d="M6 31 L28 9 Q33 4 36 8 Q39 12 33 16 L12 36" stroke={f} {...sw(2.6)} /><path d="M10 35 L30 14" stroke={f} {...sw(2.6)} /><circle cx="7" cy="33" r="3.5" fill={a} /><path d="M3 4 l6 3 M4 10 l5 -1" stroke={a} {...sw(2)} /></>),
  synth: (f, a) => (<><rect x="2" y="10" width="36" height="22" rx="2" fill={f} /><rect x="4" y="18" width="32" height="12" fill={CREAM} /><path d="M8.5 18 V30 M13 18 V30 M17.5 18 V30 M22 18 V30 M26.5 18 V30 M31 18 V30" stroke={f} {...sw(1)} /><path d="M7 18 h3 v7 h-3z M15.5 18 h3 v7 h-3z M24.5 18 h3 v7 h-3z M29 18 h3 v7 h-3z" fill={f} /><circle cx="8" cy="14" r="1.6" fill={a} /><circle cx="13" cy="14" r="1.6" fill={a} /><rect x="22" y="12.5" width="12" height="3" fill={a} /></>),
  indie: (f, a) => (<><rect x="3" y="9" width="34" height="23" rx="2.5" fill={f} /><rect x="8" y="13" width="24" height="10" rx="1.5" fill={a} /><circle cx="14" cy="18" r="3" fill={f} /><circle cx="26" cy="18" r="3" fill={f} /><path d="M11 32 L14 26 H26 L29 32" fill={a} /></>),
  soul: (f, a) => (<><rect x="13" y="3" width="14" height="20" rx="7" fill={f} /><path d="M15 9 H25 M15 13 H25 M15 17 H25" stroke={a} {...sw(1.2)} /><path d="M9 18 Q9 28 20 28 Q31 28 31 18" stroke={f} {...sw(2.5)} /><path d="M20 28 V35 M13 36 H27" stroke={f} {...sw(2.5)} /></>),
  /* film */
  action: (f, a) => (<><path d="M6 26 L9 18 Q11 14 16 14 H26 Q30 14 33 19 L37 21 V27 Z" fill={f} /><circle cx="13" cy="28" r="4" fill={f} stroke={a} strokeWidth="2" /><circle cx="30" cy="28" r="4" fill={f} stroke={a} strokeWidth="2" /><path d="M17 16 H24 L27 20 H15 Z" fill={a} /><path d="M1 18 H5 M0 23 H4 M2 28 H5" stroke={a} {...sw(1.8)} /></>),
  mountain: (f, a) => (<><circle cx="29" cy="10" r="5" fill={a} /><path d="M1 36 L14 12 L21 24 L26 17 L39 36 Z" fill={f} /><path d="M14 12 L10 19 L14 17 L17 20 Z" fill={CREAM} /></>),
  cartoon: (f, a) => (<><ellipse cx="20" cy="22" rx="14" ry="15" fill={f} /><ellipse cx="14.5" cy="17" rx="4" ry="5" fill={CREAM} /><ellipse cx="25.5" cy="17" rx="4" ry="5" fill={CREAM} /><circle cx="15.5" cy="18" r="2" fill={INK} /><circle cx="24.5" cy="18" r="2" fill={INK} /><path d="M12 27 Q20 34 28 27" stroke={a} {...sw(2.5)} /></>),
  farce: (f, a) => (<><path d="M11 18 Q11 6 20 6 Q29 6 29 18 Z" fill={f} /><path d="M4 19 Q20 13 36 19 Q20 24 4 19Z" fill={f} /><rect x="11" y="15" width="18" height="3" fill={a} /><path d="M30 38 V25 Q30 21 34 21 Q37 21 37 24" stroke={a} {...sw(2.5)} /></>),
  horror: (f, a) => (<><circle cx="20" cy="17" r="13" fill={a} /><path d="M20 22 C16 17 11 17 2 20 C7 21 8 24 7 27 C11 25 14 26 16 29 C17 26 18 24 20 24 C22 24 23 26 24 29 C26 26 29 25 33 27 C32 24 33 21 38 20 C29 17 24 17 20 22Z" fill={f} /></>),
  noir: (f, a) => (<><rect x="2" y="4" width="36" height="32" fill={a} /><path d="M2 10 H38 M2 16 H38 M2 22 H38 M2 28 H38" stroke={f} {...sw(2.2)} opacity=".55" /><path d="M10 36 Q10 24 20 24 Q30 24 30 36 Z" fill={f} /><circle cx="20" cy="19" r="5" fill={f} /><path d="M12 15 Q20 11 28 15 L25 13 Q20 7 15 13 Z" fill={f} /></>),
  love: (f, a) => (<><circle cx="20" cy="13" r="8" fill={f} /><path d="M20 13 m-4 0 a4 4 0 1 1 4 4" stroke={a} {...sw(1.5)} /><path d="M20 21 V38" stroke={a} {...sw(2.5)} /><path d="M20 29 Q12 24 10 30 Q16 33 20 29 Z M20 33 Q28 28 30 34 Q24 36 20 33Z" fill={a} /></>),
  saucer: (f, a) => (<><path d="M13 16 Q20 4 27 16 Z" fill={a} /><ellipse cx="20" cy="18" rx="17" ry="5" fill={f} /><circle cx="11" cy="18" r="1.5" fill={a} /><circle cx="20" cy="19.5" r="1.5" fill={a} /><circle cx="29" cy="18" r="1.5" fill={a} /><path d="M14 23 L8 38 H32 L26 23 Z" fill={a} opacity=".35" /></>),
  sport: (f, a) => (<><path d="M11 5 H29 V13 Q29 24 20 25 Q11 24 11 13 Z" fill={f} /><path d="M11 8 Q4 8 5 13 Q6 18 12 18 M29 8 Q36 8 35 13 Q34 18 28 18" stroke={f} {...sw(2.2)} /><rect x="18" y="25" width="4" height="6" fill={f} /><rect x="12" y="31" width="16" height="5" rx="1" fill={a} /></>),
  war: (f, a) => (<><path d="M4 26 Q4 9 20 9 Q36 9 36 26 Z" fill={f} /><path d="M1 26 H39 L37 30 H3 Z" fill={f} /><path d="M10 18 H30" stroke={a} {...sw(1.5)} /><circle cx="20" cy="14" r="1.5" fill={a} /></>),
  spotlight: (f, a) => (<><path d="M6 6 L14 2 L16 8 L9 11 Z" fill={f} /><path d="M12 9 L34 36 H8 Z" fill={a} opacity=".55" /><ellipse cx="21" cy="36" rx="13" ry="2.5" fill={a} /><circle cx="22" cy="23" r="3" fill={f} /><path d="M22 26 V33 M18 29 H26" stroke={f} {...sw(2)} /></>),
  castle: (f, a) => (<><path d="M3 38 V18 H7 V14 H10 V18 H13 V10 H17 V6 H23 V10 H27 V18 H30 V14 H33 V18 H37 V38 Z" fill={f} /><path d="M20 6 V1 L26 3 L20 5" fill={a} stroke={a} strokeWidth="1" /><path d="M16 38 V30 Q20 25 24 30 V38 Z" fill={a} /></>),
  /* painting scenes are drawn separately; these are their small icons */
  portrait: (f, a) => (<><ellipse cx="20" cy="20" rx="15" ry="18" fill={a} /><circle cx="20" cy="15" r="6" fill={f} /><path d="M9 34 Q11 23 20 23 Q29 23 31 34 Z" fill={f} /></>),
  landscape: (f, a) => (<><rect x="2" y="4" width="36" height="32" fill={a} opacity=".5" /><circle cx="29" cy="11" r="4" fill={CREAM} /><path d="M2 26 Q12 18 22 24 T38 22 V36 H2 Z" fill={f} /><path d="M10 28 V18 M10 18 Q5 18 6 14 Q7 10 10 11 Q13 9 15 13 Q16 18 10 18" fill={f} stroke={f} strokeWidth="1.5" /></>),
  seascape: (f, a) => (<><rect x="2" y="4" width="36" height="32" fill={a} opacity=".5" /><path d="M14 22 V8 L24 20 Z" fill={CREAM} /><path d="M9 23 H28 L25 27 H12 Z" fill={f} /><path d="M2 30 Q7 26 12 30 T22 30 T32 30 T42 30 V36 H2 Z" fill={f} /></>),
  myth: (f, a) => (<><rect x="4" y="4" width="32" height="32" fill={a} opacity=".5" /><circle cx="20" cy="11" r="4" fill={f} /><path d="M14 36 Q12 22 17 16 H23 Q28 22 26 36 Z" fill={f} /><path d="M17 18 Q8 22 10 34" stroke={CREAM} {...sw(1.6)} /></>),
  modern: (f, a) => (<><rect x="3" y="3" width="15" height="20" fill={f} /><circle cx="28" cy="13" r="9" fill={a} /><rect x="3" y="26" width="34" height="11" fill={a} opacity=".6" /><path d="M20 26 L37 37 H20 Z" fill={f} /></>),
  sculpture: (f, a) => (<><path d="M15 30 Q8 18 14 9 Q20 2 26 9 Q32 18 25 30 Z" fill={f} /><ellipse cx="20" cy="14" rx="3" ry="4" fill={a} /><rect x="9" y="30" width="22" height="7" fill={a} /></>),
  street: (f, a) => (<><rect x="2" y="2" width="36" height="36" fill={CREAM} /><path d="M2 12 H38 M2 22 H38 M2 32 H38 M12 2 V12 M28 12 V22 M12 22 V32 M28 32 V38" stroke={a} {...sw(0.8)} opacity=".6" /><path d="M26 10 C24 7 20 8 21 12 C22 15 26 17 26 17 C26 17 30 15 31 12 C32 8 28 7 26 10Z" fill={RED} /><path d="M26 17 Q24 24 14 30" stroke={f} {...sw(1.2)} /><circle cx="12" cy="31" r="3" fill={f} /><path d="M10 34 L9 38 M14 34 L15 38" stroke={f} {...sw(1.5)} /></>),
  game: (f, a) => (<><rect x="4" y="10" width="32" height="20" rx="10" fill={f} /><path d="M11 17 V23 M8 20 H14" stroke={a} {...sw(2.5)} /><circle cx="27" cy="17" r="2.2" fill={a} /><circle cx="31" cy="21" r="2.2" fill={a} /><rect x="16" y="2" width="8" height="8" fill={a} /><rect x="18" y="4" width="4" height="4" fill={f} /></>),
  candle: (f, a) => (<><path d="M20 3 Q25 10 20 15 Q15 10 20 3Z" fill={a} /><rect x="16" y="15" width="8" height="18" fill={CREAM} stroke={f} strokeWidth="1.5" /><path d="M8 33 H32 L29 37 H11 Z" fill={f} /><circle cx="20" cy="10" r="13" fill={a} opacity=".18" /></>),
  city: (f, a) => (<><rect x="2" y="2" width="36" height="36" fill={a} opacity=".4" /><path d="M2 38 V20 H8 V12 H14 V22 H18 V8 H22 V2 H24 V8 H27 V24 H32 V16 H38 V38 Z" fill={f} /><path d="M5 26 h2 M11 16 h2 M19 12 h2 M29 28 h2 M34 21 h2" stroke={a} {...sw(1.5)} /></>),
  /* history */
  broadcast: (f, a) => (<><path d="M20 10 L12 38 M20 10 L28 38 M15 28 H25 M17 20 H23" stroke={f} {...sw(2.5)} /><circle cx="20" cy="9" r="3" fill={a} /><path d="M12 4 Q8 9 12 14 M28 4 Q32 9 28 14 M7 1 Q1 9 7 17 M33 1 Q39 9 33 17" stroke={a} {...sw(1.8)} /></>),
  map: (f, a) => (<><rect x="2" y="2" width="36" height="36" fill={CREAM} /><path d="M2 14 H16 L26 24 H38" stroke={RED} {...sw(3)} /><path d="M12 2 V38" stroke={f} {...sw(3)} /><path d="M2 30 H20 L30 10 V2" stroke={a} {...sw(3)} /><circle cx="12" cy="14" r="2.6" fill={CREAM} stroke={f} strokeWidth="1.8" /><circle cx="12" cy="30" r="2.6" fill={CREAM} stroke={f} strokeWidth="1.8" /><circle cx="26" cy="24" r="2.6" fill={CREAM} stroke={f} strokeWidth="1.8" /></>),
  paperback: (f, a) => (<><rect x="9" y="3" width="22" height="34" fill={CREAM} stroke={f} strokeWidth="1.5" /><rect x="9" y="3" width="22" height="10" fill={a} /><rect x="9" y="27" width="22" height="10" fill={a} /><ellipse cx="20" cy="20" rx="4" ry="3" fill={f} /></>),
  plane: (f, a) => (<><path d="M2 21 L24 18 L36 12 Q39 12 37 16 L30 21 L37 26 Q39 30 36 30 L24 24 L2 21Z" fill={f} /><path d="M14 20 L8 8 H12 L22 19 Z M14 22 L8 34 H12 L22 23 Z" fill={f} /><circle cx="32" cy="16" r="1.4" fill={a} /></>),
  nhs: (f, a) => (<><path d="M20 35 C8 26 4 19 8 13 C11 8 18 9 20 15 C22 9 29 8 32 13 C36 19 32 26 20 35Z" fill={f} /><path d="M5 20 H13 L16 14 L20 26 L23 18 L25 20 H35" stroke={a} {...sw(2.2)} /></>),
  skylon: (f, a) => (<><path d="M20 1 L23 18 L20 30 L17 18 Z" fill={f} /><path d="M20 30 L8 38 M20 30 L32 38 M20 30 V38" stroke={a} {...sw(1.4)} /><circle cx="20" cy="17" r="12" stroke={a} {...sw(0.8)} opacity=".6" /></>),
  helix: (f, a) => (<><path d="M12 2 C30 10 10 18 28 26 C34 29 26 34 12 38" stroke={f} {...sw(3)} /><path d="M28 2 C10 10 30 18 12 26 C6 29 14 34 28 38" stroke={a} {...sw(3)} /><path d="M15 6 H25 M15 14 H25 M16 22 H24 M15 30 H25" stroke={f} {...sw(1.2)} /></>),
  football: (f, a) => (<><circle cx="20" cy="20" r="16" fill={CREAM} stroke={f} strokeWidth="2.5" /><path d="M20 12 L27 17 L24 25 H16 L13 17 Z" fill={f} /><path d="M20 4 V12 M27 17 L35 14 M24 25 L29 33 M16 25 L11 33 M13 17 L5 14" stroke={f} {...sw(1.6)} /><circle cx="20" cy="20" r="16" stroke={a} {...sw(0.8)} /></>),
  web: (f, a) => (<><circle cx="20" cy="20" r="16" fill={a} /><ellipse cx="20" cy="20" rx="7" ry="16" stroke={f} {...sw(2)} /><path d="M4 20 H36 M7 12 H33 M7 28 H33 M20 4 V36" stroke={f} {...sw(1.6)} /></>),
  tunnel: (f, a) => (<><rect x="2" y="2" width="36" height="36" fill={a} opacity=".5" /><path d="M5 38 V20 Q5 6 20 6 Q35 6 35 20 V38 Z" fill={f} /><path d="M12 38 V24 Q12 16 20 16 Q28 16 28 24 V38 Z" fill={INK} /><path d="M15 38 V28 Q15 24 20 24 Q25 24 25 28 V38 Z" fill={CREAM} /><circle cx="18" cy="31" r="1.2" fill={a} /><circle cx="22" cy="31" r="1.2" fill={a} /></>),
  sheep: (f, a) => (<><circle cx="14" cy="18" r="7" fill={CREAM} stroke={f} strokeWidth="1.5" /><circle cx="22" cy="15" r="7" fill={CREAM} stroke={f} strokeWidth="1.5" /><circle cx="27" cy="21" r="7" fill={CREAM} stroke={f} strokeWidth="1.5" /><circle cx="17" cy="24" r="7" fill={CREAM} stroke={f} strokeWidth="1.5" /><ellipse cx="34" cy="17" rx="5" ry="4" fill={f} /><path d="M14 30 V37 M26 29 V37" stroke={f} {...sw(2.5)} /><circle cx="35" cy="16" r="1" fill={a} /></>),
  wheel: (f, a) => (<><circle cx="20" cy="18" r="15" stroke={f} {...sw(2.5)} /><path d="M20 3 V33 M5 18 H35 M9.4 7.4 L30.6 28.6 M30.6 7.4 L9.4 28.6" stroke={f} {...sw(1.2)} /><circle cx="20" cy="18" r="3" fill={a} /><path d="M20 18 L12 38 M20 18 L28 38" stroke={f} {...sw(2)} />{[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (<circle key={k} cx={20 + 15 * Math.cos((k * Math.PI) / 4)} cy={18 + 15 * Math.sin((k * Math.PI) / 4)} r="2.2" fill={a} />))}</>),
  torch: (f, a) => (<><path d="M20 2 Q28 10 22 16 Q24 10 20 8 Q18 12 16 14 Q12 9 20 2Z" fill={a} /><path d="M13 16 H27 L23 22 H17 Z" fill={f} /><path d="M18 22 H22 L21 38 H19 Z" fill={f} /></>),
};

/* ===================================================================== colours */

/** Each group of motifs has a colour, so a shelf of works looks varied but orderly. */
const SCHEME: Partial<Record<Motif, [string, string]>> = {
  gothic: ["#1d1a2e", "#cfd3df"], horror: ["#120f14", "#d9c38c"], noir: ["#1b1b1b", "#d8cfb6"], crime: ["#2a1f14", "#d6b56a"], spy: ["#14202a", "#c63c2f"],
  romance: ["#5a1626", "#f0b9b0"], love: ["#5a1626", "#f0b9b0"], scifi: ["#16243b", "#7fd0d6"], saucer: ["#16243b", "#7fd0d6"], dystopia: ["#262626", "#d0402e"],
  fantasy: ["#2b1d47", "#e9c46a"], castle: ["#2b1d47", "#e9c46a"], children: ["#7a3b16", "#f3d38a"], cartoon: ["#c8642a", "#f6e3b4"], adventure: ["#183a40", "#e9c46a"],
  mountain: ["#5c3a1e", "#f2b544"], action: ["#1c1c1c", "#e8833a"], war: ["#3a3f26", "#d6c79a"], farce: ["#203a2e", "#f2d58a"], sport: ["#1f3a5c", "#e9c46a"],
  spotlight: ["#3b1530", "#f2d58a"], tragedy: ["#1a1414", "#c63c2f"], comedy: ["#7c2424", "#f4ead2"], royal: ["#3a1a4a", "#e9c46a"], musical: ["#3b1530", "#f2d58a"],
  operetta: ["#1f3a5c", "#e9c46a"], ballet: ["#23324a", "#f0d6e0"], mystery: ["#1d1a2e", "#d6b56a"], magic: ["#2b1d47", "#e9c46a"], drama: ["#2a2420", "#f2d58a"],
  choral: ["#2a1f14", "#e9c46a"], anthem: ["#1f2f5c", "#d64035"], orchestral: ["#3a2412", "#e9c46a"], early: ["#4a3a1a", "#e9c46a"], folk: ["#2f4a2a", "#e9c46a"],
  rock: ["#151515", "#e8833a"], metal: ["#0f0f0f", "#d0d0d0"], pop: ["#c23a5a", "#f6e3b4"], psych: ["#5b2a7a", "#f2c94c"], punk: ["#f2e33a", "#e0245e"],
  synth: ["#101830", "#ff4fa3"], indie: ["#2f4f6f", "#f2b544"], soul: ["#2b1a12", "#e9c46a"], poetry: ["#2f2a4a", "#e9c46a"], legend: ["#3a1a1a", "#e9c46a"],
  society: ["#24331f", "#e9c46a"], modernist: ["#1f3a46", "#f2b544"], chronicle: ["#4a2412", "#e9c46a"], science: ["#16303a", "#e9c46a"], comic: ["#d23b2a", "#f6e94a"],
};
const scheme = (m: Motif): [string, string] => SCHEME[m] ?? ["#2a1d12", GILT];
const CLOTHS = ["#5c1b1b", "#1b3a2b", "#1d2b4a", "#4a2c14", "#3a1f3f", "#24331f"];

/* ===================================================================== painting scenes */

const SKIES = [
  ["#8fb3c9", "#efd9a8", "#5d7a4a", "#2f4a2a"],
  ["#d79a5a", "#f3d9a0", "#6b5a3a", "#3a2a1a"],
  ["#5a6f8a", "#c9cfcf", "#46604f", "#1f2f27"],
  ["#c97b6b", "#f0c9a0", "#7a6a4a", "#3b2f22"],
];

/** A small painted scene in a 100 x 80 box, for framed works. */
function Scene({ motif, seed }: { motif: Motif; seed: number }) {
  const [sky, glow, land, dark] = SKIES[seed % SKIES.length];
  const r = (n: number, k: number) => (seed >>> k) % n;
  switch (motif) {
    case "portrait":
      return (<><rect width="100" height="80" fill={dark} /><ellipse cx="50" cy="40" rx="30" ry="36" fill={land} opacity=".55" /><ellipse cx="50" cy="30" rx="11" ry="13" fill="#e8c9a8" /><path d="M38 28 Q50 6 62 28 Q58 16 50 16 Q42 16 38 28 Z" fill={INK} /><path d="M24 80 Q28 48 50 46 Q72 48 76 80 Z" fill={r(2, 3) ? "#2a3e6a" : "#7a2430"} /><path d="M44 47 L50 58 L56 47" fill={CREAM} /></>);
    case "landscape":
      return (<><rect width="100" height="80" fill={sky} /><circle cx={22 + r(56, 4)} cy="20" r="8" fill={glow} /><path d={`M0 ${46 + r(10, 6)} Q30 ${34 + r(8, 9)} 55 ${46 + r(6, 12)} T100 ${44 + r(8, 15)} V80 H0 Z`} fill={land} /><path d="M0 64 Q40 56 100 66 V80 H0 Z" fill={dark} /><path d="M24 60 V44 M24 44 Q14 44 16 36 Q18 28 24 30 Q30 26 33 34 Q35 44 24 44" fill={dark} stroke={dark} strokeWidth="2" /></>);
    case "seascape":
      return (<><rect width="100" height="80" fill={sky} /><circle cx={70 - r(40, 4)} cy="22" r="10" fill={glow} opacity=".9" /><path d="M42 50 V18 L62 46 Z" fill={CREAM} /><path d="M40 46 V24 L26 44 Z" fill={CREAM} opacity=".85" /><path d="M26 50 H66 L60 58 H32 Z" fill={INK} /><path d="M0 60 Q12 54 25 60 T50 60 T75 60 T100 60 V80 H0 Z" fill={dark} /><path d="M0 68 Q15 63 30 68 T60 68 T100 68" stroke={glow} strokeWidth="1.5" fill="none" opacity=".6" /></>);
    case "myth":
      return (<><rect width="100" height="80" fill={land} /><rect y="54" width="100" height="26" fill={dark} /><circle cx="50" cy="22" r="7" fill="#e8c9a8" /><path d="M40 80 Q36 44 46 32 H54 Q64 44 60 80 Z" fill={r(2, 5) ? "#c9a24a" : "#e0d6c0"} /><path d="M46 34 Q26 42 30 70" stroke={RED} strokeWidth="5" fill="none" /><path d="M16 80 V30 M84 80 V30" stroke={CREAM} strokeWidth="5" opacity=".7" /></>);
    case "modern":
      return (<><rect width="100" height="80" fill={CREAM} /><rect x="8" y="8" width={30 + r(20, 3)} height="40" fill={[RED, "#1f3a5c", "#e9c46a"][r(3, 7)]} /><circle cx="70" cy="30" r={14 + r(8, 9)} fill={INK} /><rect x="40" y="52" width="52" height="20" fill={["#1f3a5c", "#e9c46a", RED][r(3, 11)]} /><path d="M8 72 L36 52" stroke={INK} strokeWidth="3" /></>);
    case "city":
      return (<><rect width="100" height="80" fill="#d8d2c4" /><path d="M0 50 V30 H12 V22 H22 V36 H30 V14 H36 V8 H40 V14 H46 V40 H58 V26 H70 V34 H80 V18 H90 V50 Z" fill="#5a5a5a" /><rect y="50" width="100" height="30" fill="#e8e4d8" />{Array.from({ length: 14 }, (_, k) => (<path key={k} d={`M${6 + k * 7} ${58 + (k % 3) * 6} v6 M${4 + k * 7} ${60 + (k % 3) * 6} h4`} stroke={INK} strokeWidth="1.5" />))}</>);
    case "candle":
      return (<><rect width="100" height="80" fill="#140c06" /><circle cx="50" cy="40" r="34" fill="#f2b544" opacity=".22" /><circle cx="50" cy="40" r="18" fill="#f2b544" opacity=".25" /><path d="M50 28 Q55 35 50 40 Q45 35 50 28Z" fill="#fff3c4" /><rect x="46" y="40" width="8" height="16" fill={CREAM} /><ellipse cx="22" cy="44" rx="8" ry="10" fill="#c98a5a" /><ellipse cx="78" cy="44" rx="8" ry="10" fill="#c98a5a" /><path d="M8 80 Q22 54 36 80 M64 80 Q78 54 92 80" fill={INK} /></>);
    default:
      return (<><rect width="100" height="80" fill={sky} /><path d="M0 50 Q50 40 100 50 V80 H0 Z" fill={land} /></>);
  }
}

/* ===================================================================== the objects */

/** Squeezes long labels into the width of the object. */
const fit = (text: string, max: number, width: number) => (text.length > max ? { textLength: width, lengthAdjust: "spacingAndGlyphs" as const } : {});

export interface WorkArtProps extends MotifInput {
  /** cover: the work as an object on a backdrop; tile: a small square with the motif */
  variant?: "cover" | "tile";
  /** crop to the object itself, for the exhibition room */
  tight?: boolean;
  className?: string;
}

/** Draws a work. Used on index cards, in the exhibition room and on map and letter tiles. */
export function WorkArt(props: WorkArtProps) {
  const { variant = "cover", className } = props;
  const motif = motifOf(props);
  const [bg, fg] = scheme(motif);
  const seed = hash(props.title);
  const box = (m: Motif, x: number, y: number, size: number, f: string, a: string) => (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 40 40" overflow="visible">
      {ICONS[m](f, a)}
    </svg>
  );

  if (variant === "tile")
    return (
      <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="4" fill={bg} />
        <svg x="5" y="5" width="30" height="30" viewBox="0 0 40 40">
          {ICONS[motif](fg, props.kind === "music" || props.kind === "film" ? CREAM : fg === CREAM ? GILT : CREAM)}
        </svg>
      </svg>
    );

  const label = MOTIF_LABEL[motif];
  const shadow = <filter id="mw-art-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity=".45" /></filter>;
  let body: React.ReactNode;
  switch (props.kind as Kind) {
    case "book": {
      const cloth = CLOTHS[seed % CLOTHS.length];
      body = (
        <g filter="url(#mw-art-sh)">
          <rect x="66" y="6" width="66" height="88" rx="2" fill={cloth} />
          <rect x="66" y="6" width="8" height="88" fill="#000" opacity=".25" />
          <rect x="78" y="11" width="49" height="78" fill="none" stroke={GILT} strokeWidth="1.2" />
          <rect x="81" y="14" width="43" height="72" fill="none" stroke={GILT} strokeWidth=".5" />
          {box(motif, 83, 24, 39, GILT, CREAM)}
          {label && (<text x="102.5" y="78" textAnchor="middle" fontSize="5.2" letterSpacing=".6" fontFamily="Georgia, serif" fill={GILT} {...fit(label, 13, 42)}>{label}</text>)}
        </g>
      );
      break;
    }
    case "film":
      body = (
        <g filter="url(#mw-art-sh)">
          <rect x="66" y="4" width="68" height="92" fill={bg} />
          <rect x="70" y="8" width="60" height="84" fill="none" stroke={fg} strokeWidth=".8" opacity=".7" />
          {box(motif, 78, 16, 44, fg, CREAM)}
          <rect x="66" y="74" width="68" height="22" fill={INK} opacity=".55" />
          <text x="100" y="84" textAnchor="middle" fontSize="6.5" fontWeight="700" letterSpacing="1.4" fontFamily="Georgia, serif" fill={fg} {...fit(label ?? "", 11, 58)}>{label ?? "PICTURES"}</text>
          <text x="100" y="91" textAnchor="middle" fontSize="3.6" letterSpacing="1" fontFamily="Georgia, serif" fill={CREAM} opacity=".8">NOW SHOWING</text>
        </g>
      );
      break;
    case "music": {
      const classical = ["choral", "anthem", "orchestral", "early"].includes(motif);
      body = classical ? (
        <g filter="url(#mw-art-sh)">
          <rect x="60" y="8" width="80" height="84" fill={CREAM} />
          <rect x="64" y="12" width="72" height="76" fill="none" stroke={bg} strokeWidth="1.5" />
          {[0, 1, 2].map((k) => (<path key={k} d={`M70 ${66 + k * 6} H130`} stroke={INK} strokeWidth=".5" opacity=".5" />))}
          {box(motif, 80, 18, 40, bg, RED)}
        </g>
      ) : (
        <g filter="url(#mw-art-sh)">
          <circle cx="124" cy="50" r="38" fill="#111" />
          <circle cx="124" cy="50" r="28" fill="none" stroke="#333" strokeWidth="1" />
          <circle cx="124" cy="50" r="11" fill={fg} />
          <rect x="54" y="12" width="76" height="76" fill={bg} />
          {box(motif, 66, 24, 52, fg, CREAM)}
        </g>
      );
      break;
    }
    case "stage":
      body = (
        <g filter="url(#mw-art-sh)">
          <rect x="68" y="4" width="64" height="92" fill="#efe1bf" />
          <rect x="68" y="4" width="64" height="16" fill={bg} />
          <text x="100" y="15" textAnchor="middle" fontSize="6.5" fontWeight="700" letterSpacing="1.2" fontFamily="Georgia, serif" fill={fg === CREAM ? GILT : fg} textLength="54" lengthAdjust="spacingAndGlyphs">THEATRE ROYAL</text>
          {box(motif, 82, 26, 36, bg, RED)}
          <text x="100" y="74" textAnchor="middle" fontSize="5.4" letterSpacing=".8" fontFamily="Georgia, serif" fill={INK} {...fit(label ?? "", 13, 52)}>{label ?? "THIS EVENING"}</text>
          <path d="M76 80 H124 M80 85 H120 M84 90 H116" stroke={INK} strokeWidth="1.2" opacity=".55" />
        </g>
      );
      break;
    case "art": {
      const scene = ["portrait", "landscape", "seascape", "myth", "modern", "city", "candle"].includes(motif);
      const tall = motif === "portrait" || motif === "myth";
      const w = tall ? 66 : 112;
      const x = 100 - w / 2;
      body =
        motif === "game" ? (
          <g filter="url(#mw-art-sh)">
            <rect x="56" y="10" width="88" height="66" rx="6" fill="#2a2a2a" />
            <rect x="62" y="16" width="76" height="52" fill="#0f1a24" />
            {box("game", 84, 22, 32, "#7fd0d6", "#f2b544")}
            <rect x="80" y="78" width="40" height="8" fill="#2a2a2a" />
            <rect x="70" y="86" width="60" height="6" rx="2" fill="#2a2a2a" />
          </g>
        ) : motif === "sculpture" || motif === "street" ? (
          <g filter="url(#mw-art-sh)">
            {motif === "street" ? (
              <rect x="46" y="6" width="108" height="88" fill="#c9c2b2" />
            ) : (
              <rect x="80" y="70" width="40" height="24" fill="#d8d0bc" stroke="#8a7456" />
            )}
            {box(motif, motif === "street" ? 66 : 72, motif === "street" ? 12 : 10, motif === "street" ? 70 : 56, INK, motif === "street" ? "#8a8070" : "#b08a3e")}
          </g>
        ) : (
          <g filter="url(#mw-art-sh)">
            <rect x={x} y="4" width={w} height="92" fill="#7a5520" />
            <rect x={x + 3} y="7" width={w - 6} height="86" fill="#d9b25e" />
            <rect x={x + 7} y="11" width={w - 14} height="78" fill="#8a6225" />
            <svg x={x + 10} y="14" width={w - 20} height="72" viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice">
              {scene ? <Scene motif={motif} seed={seed} /> : <rect width="100" height="80" fill={bg} />}
            </svg>
          </g>
        );
      break;
    }
    case "architecture":
      body = (
        <g filter="url(#mw-art-sh)">
          <rect x="52" y="6" width="96" height="88" fill="#22406a" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (<path key={k} d={`M${58 + k * 12} 10 V90`} stroke="#ffffff" strokeWidth=".3" opacity=".25" />))}
          {[0, 1, 2, 3, 4, 5, 6].map((k) => (<path key={k} d={`M56 ${14 + k * 12} H144`} stroke="#ffffff" strokeWidth=".3" opacity=".25" />))}
          <rect x="56" y="10" width="88" height="80" fill="none" stroke="#e8eef5" strokeWidth=".8" />
          {box(motif, 74, 14, 52, "#e8eef5", "#9cc3d6")}
          <rect x="104" y="76" width="40" height="14" fill="none" stroke="#e8eef5" strokeWidth=".6" />
          <text x="124" y="85" textAnchor="middle" fontSize="4.2" fontWeight="700" letterSpacing=".8" fontFamily="Georgia, serif" fill="#e8eef5" {...fit(label ?? "", 14, 36)}>{label ?? "ELEVATION"}</text>
          <path d="M58 86 H98" stroke="#e8eef5" strokeWidth=".6" />
          <path d="M58 84 V88 M98 84 V88" stroke="#e8eef5" strokeWidth=".6" />
        </g>
      );
      break;
    case "history":
      body = (
        <g filter="url(#mw-art-sh)">
          <rect x="44" y="6" width="112" height="88" fill="#ece3cb" />
          <text x="100" y="20" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="Georgia, serif" fill={INK}>The Chronicle</text>
          <path d="M50 24 H150 M50 26 H150" stroke={INK} strokeWidth=".8" />
          <rect x="50" y="30" width="46" height="46" fill={CREAM} stroke={INK} strokeWidth=".6" />
          {box(motif, 55, 35, 36, INK, RED)}
          {[32, 38, 44, 50, 56, 62, 68, 74, 80, 86].map((yy, k) => (<path key={k} d={`M${yy < 78 ? 102 : 50} ${yy} H${150 - (k % 3) * 8}`} stroke="#6b6258" strokeWidth="1.6" />))}
        </g>
      );
      break;
  }

  return (
    <svg className={className} viewBox={props.tight ? "40 0 120 100" : "0 0 200 100"} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>{shadow}</defs>
      {body}
    </svg>
  );
}

/** Every motif in one sheet, to check them by eye. */
export const ALL_MOTIFS = Object.keys(ICONS) as Motif[];
