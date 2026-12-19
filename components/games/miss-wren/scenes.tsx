"use client";

// Painted scenes. Static artwork is kept as SVG markup strings (exactly as approved in the
// design canvas); only the parts that react to the game are JSX.

import { DESK_LABEL, type DeskItem } from "./voice";
import { patronSvg, type Mood } from "./patronArt";
import type { Patron } from "./patrons";
import React, { type KeyboardEvent } from "react";

/* --------------------------------------------------------------------------- The Study */

const STUDY_DEFS = `
<pattern id="mw-dm" width="56" height="64" patternUnits="userSpaceOnUse"><rect width="56" height="64" fill="#1a2f25"/><path d="M28 6 L40 22 L28 38 L16 22 Z" fill="none" stroke="#2f4f41" stroke-width="1.2"/><path d="M28 22 C34 30 34 40 28 50 C22 40 22 30 28 22 Z" fill="#23402f"/><circle cx="0" cy="32" r="5" fill="#2f4f41"/><circle cx="56" cy="32" r="5" fill="#2f4f41"/><circle cx="28" cy="60" r="2" fill="#c89d54" opacity=".35"/></pattern>
<pattern id="mw-brocade" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M6 1 L11 6 L6 11 L1 6 Z" fill="none" stroke="#c89d54" stroke-width=".6" opacity=".55"/><circle cx="6" cy="6" r=".9" fill="#c89d54" opacity=".6"/></pattern>
<pattern id="mw-rainp" width="24" height="40" patternUnits="userSpaceOnUse"><line x1="20" y1="0" x2="16" y2="22" stroke="#cfe6f2" stroke-width="1" opacity=".55"/><line x1="8" y1="18" x2="5" y2="34" stroke="#cfe6f2" stroke-width=".8" opacity=".4"/></pattern>
<pattern id="mw-rainq" width="34" height="56" patternUnits="userSpaceOnUse"><line x1="12" y1="4" x2="7" y2="30" stroke="#e6f3fa" stroke-width="1.3" opacity=".5"/><line x1="30" y1="26" x2="26" y2="46" stroke="#e6f3fa" stroke-width="1" opacity=".35"/></pattern>
<clipPath id="mw-win"><rect x="66" y="84" width="232" height="300"/></clipPath>
<clipPath id="mw-wall1"><rect x="710" y="80" width="90" height="120"/></clipPath>
<clipPath id="mw-wall2"><rect x="850" y="106" width="90" height="68"/></clipPath>
<linearGradient id="mw-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2214"/><stop offset="1" stop-color="#1a0f08"/></linearGradient>
<linearGradient id="mw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4a56"/><stop offset=".6" stop-color="#1e2b33"/><stop offset="1" stop-color="#121a1f"/></linearGradient>
<linearGradient id="mw-brassG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e3b4"/><stop offset=".5" stop-color="#c89d54"/><stop offset="1" stop-color="#6e4d1b"/></linearGradient>
<linearGradient id="mw-gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fef3c7" stop-opacity=".6"/><stop offset=".6" stop-color="#fde68a" stop-opacity=".2"/><stop offset="1" stop-color="#78350f" stop-opacity=".35"/></linearGradient>
<radialGradient id="mw-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fde68a" stop-opacity=".5"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
<linearGradient id="mw-jacket" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f2a1e"/><stop offset="1" stop-color="#24160f"/></linearGradient>
<linearGradient id="mw-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d2b8"/><stop offset="1" stop-color="#e2b898"/></linearGradient>
<linearGradient id="mw-vel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2e0c10"/><stop offset=".45" stop-color="#6b1d24"/><stop offset="1" stop-color="#2e0c10"/></linearGradient>
<linearGradient id="mw-dt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16372d"/><stop offset="1" stop-color="#0b1f19"/></linearGradient>
<radialGradient id="mw-vg" cx="50%" cy="42%" r="72%"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></radialGradient>`;

const STUDY_BACK = `
<rect width="1000" height="625" fill="url(#mw-dm)"/>
<rect width="1000" height="420" fill="#000" opacity=".15"/>
<rect x="0" y="420" width="1000" height="205" fill="url(#mw-wd)"/>
<rect x="66" y="84" width="232" height="300" fill="url(#mw-sky)"/>
<g clip-path="url(#mw-win)">
<path d="M66 300 Q110 280 140 294 L150 250 L162 294 Q200 276 230 290 L236 262 L250 262 L254 290 Q280 284 298 296 V384 H66 Z" fill="#0b1418"/>
<g fill="#f2c26a" opacity=".75"><rect x="240" y="270" width="4" height="6"/><rect x="246" y="270" width="4" height="6"/><rect x="154" y="268" width="3" height="5"/></g>
<rect class="mw-flash" x="66" y="84" width="232" height="300" fill="#eaf4ff" opacity="0"/>
<path class="mw-bolt" d="M210 96 L196 140 L210 140 L190 196" fill="none" stroke="#f6fbff" stroke-width="2" opacity="0"/>
<rect class="mw-rain2" x="40" y="40" width="300" height="400" fill="url(#mw-rainq)"/>
<rect class="mw-rain" x="40" y="40" width="300" height="400" fill="url(#mw-rainp)"/>
<g fill="#dbeef7" opacity=".55"><circle cx="92" cy="120" r="2"/><circle cx="130" cy="160" r="1.5"/><circle cx="214" cy="110" r="2.2"/><circle cx="250" cy="170" r="1.6"/><circle cx="110" cy="232" r="2"/><circle cx="228" cy="236" r="1.8"/><circle cx="160" cy="320" r="2.2"/><circle cx="270" cy="330" r="1.6"/></g>
<g stroke="#dbeef7" stroke-width="1.4" opacity=".4" stroke-linecap="round" fill="none"><path d="M92 122 Q90 140 93 158"/><path d="M214 112 Q212 136 215 150"/><path d="M110 234 Q108 252 111 266"/><path d="M160 322 Q158 340 161 356"/></g>
</g>
<rect x="66" y="84" width="232" height="300" fill="none" stroke="#2c190e" stroke-width="12"/>
<line x1="179" y1="84" x2="179" y2="384" stroke="#2c190e" stroke-width="6"/><line x1="66" y1="206" x2="298" y2="206" stroke="#2c190e" stroke-width="5"/>
<rect x="56" y="384" width="252" height="10" fill="#3a2214"/>
<line x1="30" y1="60" x2="334" y2="60" stroke="#c89d54" stroke-width="6" stroke-linecap="round"/>
<path d="M36 64 C58 150 46 280 70 392 L34 392 Z" fill="url(#mw-vel)"/><path d="M328 64 C306 150 318 280 292 392 L330 392 Z" fill="url(#mw-vel)"/>
<g stroke="#1a0608" stroke-opacity=".5" stroke-width="2" fill="none"><path d="M50 80 C66 170 58 270 66 380"/><path d="M314 80 C298 170 306 270 300 380"/></g>
<circle cx="500" cy="156" r="200" fill="url(#mw-glow)"/>
<g transform="translate(0 -50)">
<rect x="495" y="96" width="10" height="40" fill="#8f6d34"/>
<path d="M478 136 Q500 128 522 136 L528 146 L472 146 Z" fill="url(#mw-brassG)" stroke="#3b2608"/>
<polygon points="462,146 538,146 552,222 448,222" fill="url(#mw-gl)" stroke="#c89d54" stroke-width="1.4"/>
<g stroke="#c89d54"><line x1="462" y1="146" x2="448" y2="222" stroke-width="2.2"/><line x1="538" y1="146" x2="552" y2="222" stroke-width="2.2"/><line x1="500" y1="146" x2="500" y2="222" stroke-width="1.4"/><line x1="481" y1="146" x2="474" y2="222"/><line x1="519" y1="146" x2="526" y2="222"/></g>
<ellipse class="mw-flame" cx="500" cy="188" rx="15" ry="19" fill="#fde68a" opacity=".7"/><path d="M500 174 Q504 184 500 196 Q496 184 500 174 Z" fill="#fffbeb"/>
<path d="M440 222 Q500 238 560 222 L556 228 Q500 244 444 228 Z" fill="url(#mw-brassG)" stroke="#3b2608" stroke-width=".8"/>
<circle cx="500" cy="246" r="4" fill="#c89d54"/>
</g>`;

const WREN_BODY = `
<rect class="mw-wren-hit" x="390" y="180" width="240" height="270"/>
<g class="mw-armL">
<line x1="438" y1="338" x2="422" y2="400" stroke="#2b1c14" stroke-width="24" stroke-linecap="round"/>
<line x1="436" y1="344" x2="426" y2="390" stroke="#3f2a1e" stroke-width="3" stroke-linecap="round" opacity=".6"/>
</g>
<g class="mw-forearmL">
<line x1="422" y1="400" x2="414" y2="434" stroke="#2b1c14" stroke-width="20" stroke-linecap="round"/>
<line x1="418" y1="422" x2="410" y2="428" stroke="#f4ebd9" stroke-width="7"/>
<ellipse cx="412" cy="442" rx="7" ry="9" fill="url(#mw-skin)" stroke="#b38466" stroke-width=".6"/>
<path d="M408 446 Q412 450 417 446" fill="none" stroke="#b38466" stroke-width=".7"/>
<line x1="412" y1="440" x2="386" y2="404" stroke="#22190f" stroke-width="1.6" stroke-linecap="round"/>
<path d="M386 404 C380 398 376 390 382 384 C390 392 392 398 386 404 Z" fill="#f1e6cc" stroke="#8a7456" stroke-width=".6"/>
</g>
<g class="mw-torso">
<path d="M426 340 C434 302 466 290 500 290 C534 290 566 302 574 340 L590 440 L410 440 Z" fill="url(#mw-jacket)" stroke="#140b06" stroke-width="2"/>
<path d="M458 296 L474 334 L452 420 L440 380 Z" fill="#241610" stroke="#0c0604" stroke-width="1"/>
<path d="M542 296 L526 334 L548 420 L560 380 Z" fill="#241610" stroke="#0c0604" stroke-width="1"/>
<path d="M464 298 L536 298 L532 440 L468 440 Z" fill="#163c31" stroke="#c89d54" stroke-width="1.2"/>
<path d="M464 298 L536 298 L532 440 L468 440 Z" fill="url(#mw-brocade)"/>
<path d="M470 302 L530 302 L527 436 L473 436 Z" fill="none" stroke="#c89d54" stroke-width=".6" opacity=".6"/>
<g fill="#ebd09b" stroke="#6e4d1b" stroke-width=".6"><circle cx="500" cy="336" r="2.8"/><circle cx="500" cy="366" r="2.8"/><circle cx="500" cy="396" r="2.8"/><circle cx="500" cy="426" r="2.8"/></g>
<rect x="516" y="372" width="16" height="12" rx="1" fill="#0c1f19" stroke="#c89d54" stroke-width=".8"/>
<path d="M464 350 Q500 392 536 350" fill="none" stroke="#ebd09b" stroke-width="1.2" stroke-dasharray="2.5 1.5"/>
<rect x="528" y="354" width="10" height="14" rx="1.5" fill="#7c2424" stroke="#ebd09b" stroke-width=".9"/>
<path d="M472 296 C480 286 520 286 528 296 L532 304 L500 334 L468 304 Z" fill="#f4ebd9" stroke="#8a7456" stroke-width=".8"/>
<g fill="#f4ebd9" stroke="#b9a27a" stroke-width=".4"><circle cx="476" cy="300" r="2"/><circle cx="484" cy="296" r="2"/><circle cx="492" cy="294" r="2"/><circle cx="500" cy="293" r="2"/><circle cx="508" cy="294" r="2"/><circle cx="516" cy="296" r="2"/><circle cx="524" cy="300" r="2"/></g>
<path d="M500 326 L490 320 L494 332 Z M500 326 L510 320 L506 332 Z" fill="#1d3a2f" stroke="#0c1612" stroke-width=".6"/>
<ellipse cx="500" cy="344" rx="6" ry="7" fill="#7c2424" stroke="#ebd09b" stroke-width="1.6"/>
<path d="M497 341 Q500 338 503 342 L502 347 Q499 349 497 347 Z" fill="#f4ebd9"/>
<path d="M490 258 L510 258 L512 298 L488 298 Z" fill="url(#mw-skin)"/>
</g>
<g class="mw-armR">
<line x1="562" y1="338" x2="578" y2="400" stroke="#2b1c14" stroke-width="24" stroke-linecap="round"/>
<line x1="566" y1="344" x2="574" y2="390" stroke="#3f2a1e" stroke-width="3" stroke-linecap="round" opacity=".6"/>
</g>
<g class="mw-forearmR">
<line x1="578" y1="400" x2="588" y2="434" stroke="#2b1c14" stroke-width="20" stroke-linecap="round"/>
<line x1="582" y1="422" x2="592" y2="428" stroke="#f4ebd9" stroke-width="7"/>
<ellipse cx="592" cy="442" rx="7" ry="9" fill="url(#mw-skin)" stroke="#b38466" stroke-width=".6" transform="rotate(20 592 442)"/>
<path d="M588 448 Q594 452 599 446" fill="none" stroke="#b38466" stroke-width=".7"/>
<line x1="596" y1="436" x2="614" y2="418" stroke="#4a2314" stroke-width="4.5" stroke-linecap="round"/>
<circle cx="620" cy="410" r="14" fill="#bae6fd" fill-opacity=".22" stroke="#c89d54" stroke-width="3.5"/>
<circle cx="620" cy="410" r="11" fill="none" stroke="#ebd09b" stroke-width=".8"/>
<path d="M612 402 Q616 398 622 400" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
</g>
<g class="mw-head">
<g class="mw-head-in">
<circle cx="500" cy="186" r="17" fill="#462014" stroke="#260f08" stroke-width="1"/>
<path d="M490 172 Q500 166 510 172" fill="none" stroke="#6b3423" stroke-width="1.2"/>
<path d="M487 181 Q500 176 513 181" fill="none" stroke="#6b3423" stroke-width="1" opacity=".7"/>
<path d="M478 192 L522 180" stroke="#c89d54" stroke-width="2" stroke-linecap="round"/>
<circle cx="522" cy="180" r="2.2" fill="#ebd09b"/>
<path d="M466 236 C464 212 478 194 500 194 C522 194 536 212 534 236 C534 262 520 276 500 276 C480 276 466 262 466 236 Z" fill="url(#mw-skin)" stroke="#b38466" stroke-width="1.1"/>
<ellipse cx="478" cy="252" rx="7" ry="4" fill="#e8a090" opacity=".35"/>
<ellipse cx="522" cy="252" rx="7" ry="4" fill="#e8a090" opacity=".35"/>
<path d="M464 232 C462 204 478 192 500 192 C522 192 538 204 536 232 C530 218 516 208 500 208 C486 208 472 218 464 232 Z" fill="#462014"/>
<path d="M478 206 Q492 200 500 212" fill="none" stroke="#6b3423" stroke-width="1" opacity=".7"/>
<path d="M522 206 Q508 200 500 212" fill="none" stroke="#6b3423" stroke-width="1" opacity=".7"/>
<ellipse cx="535" cy="240" rx="4" ry="6" fill="#ecc4a6" stroke="#b38466" stroke-width=".8"/>
<circle cx="535" cy="249" r="2.2" fill="#ebd09b"/>
<path d="M472 222 Q482 215 492 221" fill="none" stroke="#462014" stroke-width="2" stroke-linecap="round"/>
<path d="M508 221 Q518 215 528 222" fill="none" stroke="#462014" stroke-width="2" stroke-linecap="round"/>
<ellipse cx="484" cy="234" rx="5" ry="3.2" fill="#f8f4ec" stroke="#8a7456" stroke-width=".6"/>
<ellipse cx="516" cy="234" rx="5" ry="3.2" fill="#f8f4ec" stroke="#8a7456" stroke-width=".6"/>
<circle cx="484" cy="234" r="2.2" fill="#5a3a22"/><circle cx="516" cy="234" r="2.2" fill="#5a3a22"/>
<circle cx="484" cy="234" r="1.1" fill="#1e293b"/><circle cx="516" cy="234" r="1.1" fill="#1e293b"/>
<circle cx="484.8" cy="233.2" r=".6" fill="#fff"/><circle cx="516.8" cy="233.2" r=".6" fill="#fff"/>
<ellipse class="mw-lid" cx="484" cy="234" rx="5.6" ry="3.8" fill="#ecc4a6"/>
<ellipse class="mw-lid" cx="516" cy="234" rx="5.6" ry="3.8" fill="#ecc4a6"/>
<path d="M478 231 Q484 228 490 231" fill="none" stroke="#3a2212" stroke-width="1"/>
<path d="M510 231 Q516 228 522 231" fill="none" stroke="#3a2212" stroke-width="1"/>
<path d="M500 238 Q503 250 499 256 Q503 258 507 256" fill="none" stroke="#b38466" stroke-width="1.1" stroke-linecap="round"/>
<path d="M492 266 Q496 263 500 264 Q504 263 508 266 Q500 270 492 266 Z" fill="#9b3a3a"/>
<path d="M492 266 Q500 272 508 266" fill="none" stroke="#6a2020" stroke-width=".8"/>
<circle cx="484" cy="234" r="9.5" fill="#1a2226" fill-opacity=".28" stroke="#24140b" stroke-width="2.2"/>
<circle cx="516" cy="234" r="9.5" fill="#1a2226" fill-opacity=".28" stroke="#24140b" stroke-width="2.2"/>
<circle cx="484" cy="234" r="8.2" fill="none" stroke="#6e4d1b" stroke-width=".5"/>
<circle cx="516" cy="234" r="8.2" fill="none" stroke="#6e4d1b" stroke-width=".5"/>
<path d="M493.5 232 Q500 228 506.5 232" fill="none" stroke="#24140b" stroke-width="2"/>
<line x1="474.5" y1="232" x2="466" y2="230" stroke="#24140b" stroke-width="1.6"/>
<line x1="525.5" y1="232" x2="534" y2="230" stroke="#24140b" stroke-width="1.6"/>
<path d="M478 229 Q481 227 484 228" fill="none" stroke="#fff" stroke-width=".8" opacity=".6"/>
<path d="M510 229 Q513 227 516 228" fill="none" stroke="#fff" stroke-width=".8" opacity=".6"/>
<path d="M480 262 Q500 284 520 262" fill="none" stroke="#b38466" stroke-width=".8" opacity=".5"/>
</g>
</g>`;

const STUDY_FRONT = `
<rect x="0" y="486" width="1000" height="50" fill="url(#mw-dt)"/>
<rect x="0" y="486" width="1000" height="3" fill="#c89d54"/>
<rect x="0" y="536" width="1000" height="89" fill="#1a0f08"/>`;
const STUDY_VIGNETTE = `<rect width="1000" height="625" fill="url(#mw-vg)" pointer-events="none"/>`;

/* The things on Miss Wren's desk. Each is a button: click it and she has something to say. */
const DESK_ART: Record<DeskItem, { box: [number, number, number, number]; svg: string }> = {
  books: {
    box: [286, 452, 92, 64],
    svg: `<ellipse cx="331" cy="510" rx="44" ry="5" fill="#000" opacity=".35"/>
<rect x="290" y="493" width="80" height="15" rx="2" fill="#5c2a1a" stroke="#2a1208"/><rect x="366" y="495" width="3" height="11" fill="#efe4c4"/><line x1="300" y1="493" x2="300" y2="508" stroke="#c89d54" stroke-width="1.5"/><line x1="356" y1="493" x2="356" y2="508" stroke="#c89d54" stroke-width="1.5"/>
<rect x="297" y="480" width="68" height="13" rx="2" fill="#1f4a3a" stroke="#0d2418"/><rect x="361" y="482" width="3" height="9" fill="#efe4c4"/><rect x="318" y="484" width="26" height="5" fill="#c89d54" opacity=".8"/>
<rect x="293" y="469" width="74" height="11" rx="2" fill="#7a5a2a" stroke="#3b2608"/><rect x="363" y="471" width="3" height="7" fill="#efe4c4"/><line x1="303" y1="469" x2="303" y2="480" stroke="#3b2608"/>
<rect x="306" y="458" width="56" height="11" rx="2" fill="#7c2424" stroke="#3b0f0f" transform="rotate(-4 334 463)"/>`,
  },
  drawer: {
    box: [650, 448, 90, 66],
    svg: `<ellipse cx="695" cy="511" rx="42" ry="5" fill="#000" opacity=".35"/>
<g fill="#f4ead2" stroke="#b9a27a" stroke-width=".8"><rect x="666" y="455" width="56" height="16" transform="rotate(-3 694 463)"/><rect x="664" y="458" width="56" height="14"/><rect x="668" y="460" width="56" height="14" transform="rotate(2 696 467)"/></g>
<rect x="656" y="468" width="78" height="42" rx="2" fill="#6b4022" stroke="#2a170b" stroke-width="1.5"/>
<rect x="660" y="472" width="70" height="34" fill="none" stroke="#8a5a32" stroke-width="1"/>
<rect x="682" y="477" width="26" height="10" fill="#c89d54" stroke="#6e4d1b"/><rect x="685" y="479" width="20" height="6" fill="#f4ead2"/>
<circle cx="695" cy="497" r="5" fill="none" stroke="#c89d54" stroke-width="2"/>`,
  },
  tea: {
    box: [784, 438, 160, 78],
    svg: `<ellipse cx="864" cy="511" rx="78" ry="5" fill="#000" opacity=".35"/>
<g>
<path d="M800 476 q-14 -4 -16 -16" fill="none" stroke="#f4ead2" stroke-width="4" stroke-linecap="round"/>
<path d="M846 470 q12 2 14 16 q1 8 -8 10" fill="none" stroke="#f4ead2" stroke-width="4"/>
<path d="M804 466 q0 -16 24 -18 q24 2 24 18 q4 20 -6 34 q-18 10 -36 0 q-10 -14 -6 -34 z" fill="#f4ead2" stroke="#b9a27a"/>
<path d="M806 470 h44" stroke="#c89d54" stroke-width="1.5"/><path d="M807 492 h42" stroke="#c89d54" stroke-width="1.2"/>
<path d="M812 480 q4 4 8 0 q4 -4 8 0 q4 4 8 0 q4 -4 8 0" fill="none" stroke="#2f6b4c" stroke-width="1.2"/>
<ellipse cx="828" cy="448" rx="14" ry="3" fill="#efe4c4" stroke="#b9a27a"/><circle cx="828" cy="443" r="3.5" fill="#c89d54" stroke="#6e4d1b"/>
<ellipse cx="828" cy="504" rx="20" ry="3" fill="#e4d6b4"/>
</g>
<ellipse cx="896" cy="508" rx="31" ry="6" fill="#f1e6cc" stroke="#b9a27a"/>
<path d="M914 490 q14 0 12 9 q-2 7 -13 6" fill="none" stroke="#f4ead2" stroke-width="3.5"/>
<path d="M877 486 h38 q-2 21 -19 21 q-17 0 -19 -21 z" fill="#f4ead2" stroke="#b9a27a"/>
<ellipse cx="896" cy="486" rx="19" ry="3.5" fill="#6b3a1c" stroke="#b9a27a"/>
<path d="M878 491 h36" stroke="#c89d54" stroke-width="1.5"/>
<path d="M882 496 q3 3 6 0 q3 -3 6 0 q3 3 6 0 q3 -3 6 0" fill="none" stroke="#2f6b4c" stroke-width="1"/>
<path d="M902 506 l22 -9" stroke="#d8c8a0" stroke-width="2" stroke-linecap="round"/><ellipse cx="925" cy="496.5" rx="3.4" ry="2.2" fill="#d8c8a0"/>
<g class="mw-steam" fill="none" stroke="#fff" stroke-width="1.6" opacity=".45" stroke-linecap="round"><path d="M890 478 q-4 -6 0 -12 q4 -6 0 -12"/><path d="M901 478 q4 -6 0 -12 q-4 -6 0 -12"/></g>`,
  },
};
const DESK_ORDER: DeskItem[] = ["books", "drawer", "tea"];

/** A small picture of a desk item for the compact layout's buttons. */
export function DeskIcon({ item }: { item: DeskItem }) {
  const [x, y, w, h] = DESK_ART[item].box;
  return <svg viewBox={`${x} ${y} ${w} ${h}`} width={Math.round((30 * w) / h)} height="30" aria-hidden="true" dangerouslySetInnerHTML={{ __html: DESK_ART[item].svg }} />;
}
export { DESK_ORDER };

export interface WallPicture {
  href: string | null;
  tint: [string, string, string];
  label: string;
}

export function StudyScene(props: {
  gesture: boolean;
  onWren: () => void;
  onGestureEnd: () => void;
  /** up to four pictures for the wall, the first is the largest */
  wall: (WallPicture | null)[];
  /** crop for narrow screens */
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
  // A gilt frame with corner rosettes; the picture, or an empty "?" if nothing hangs there yet.
  const frame = (pic: WallPicture | null, x: number, y: number, w: number, h: number, i: number) => (
    <g
      key={i}
      className={onFrame ? "mw-frame-btn" : undefined}
      role={onFrame ? "button" : undefined}
      tabIndex={onFrame ? 0 : undefined}
      aria-label={onFrame ? `Frame ${i + 1}: ${pic ? pic.label.toLowerCase() : "empty"}. Choose a painting to hang here` : undefined}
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
    >
      <rect x={x - 13} y={y - 9} width={w + 26} height={h + 26} fill="#000" opacity=".35" />
      <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} fill="url(#mw-gilt)" stroke="#3b2608" strokeWidth="1.5" />
      <rect x={x - 9} y={y - 9} width={w + 18} height={h + 18} fill="none" stroke="#c8a868" strokeWidth=".8" opacity=".45" />
      <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} fill="#5a3f18" stroke="#2a1a08" />
      {[
        [x - 14, y - 14],
        [x + w + 14, y - 14],
        [x - 14, y + h + 14],
        [x + w + 14, y + h + 14],
      ].map(([cx, cy], k) => (
        <g key={k}>
          <circle cx={cx} cy={cy} r="5.5" fill="#9a7a44" stroke="#4e3816" />
          <circle cx={cx} cy={cy} r="2.2" fill="#5e4520" />
        </g>
      ))}
      <path d={`M${x + w / 2 - 12} ${y - 14} q12 -10 24 0 z`} fill="#9a7a44" stroke="#4e3816" />
      <clipPath id={`mw-wallclip${i}`}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      {pic ? (
        <>
          <rect x={x} y={y} width={w} height={h} fill={pic.tint[1]} />
          {pic.href && <image href={pic.href} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#mw-wallclip${i})`} />}
          <rect x={x + w / 2 - Math.max(38, w / 2 + 4)} y={y + h + 18} width={Math.max(76, w + 8)} height={11} fill="#a08454" stroke="#4e3816" strokeWidth=".6" />
          <text x={x + w / 2} y={y + h + 26} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="5.6" fill="#22190f">
            {pic.label}
          </text>
        </>
      ) : (
        <>
          <rect x={x} y={y} width={w} height={h} fill="#140c06" />
          <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} fill="none" stroke="#c89d54" strokeDasharray="3 3" opacity=".6" />
          <text x={x + w / 2} y={y + h / 2 + 8} textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="22" fill="#6e501e">
            ?
          </text>
        </>
      )}
    </g>
  );
  const SLOTS: [number, number, number, number][] = [
    [664, 128, 92, 120],
    [800, 128, 150, 96],
    [790, 280, 58, 44],
    [896, 280, 58, 44],
  ];
  return (
    <svg className="mw-scene" viewBox={viewBox} preserveAspectRatio="xMidYMid slice">
      <defs dangerouslySetInnerHTML={{ __html: STUDY_DEFS }} />
      <g aria-hidden="true" dangerouslySetInnerHTML={{ __html: STUDY_BACK }} />
      <g aria-hidden="true">
        <defs>
          <linearGradient id="mw-gilt" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a9884c" />
            <stop offset=".4" stopColor="#7a5c2a" />
            <stop offset=".65" stopColor="#957642" />
            <stop offset="1" stopColor="#4e3816" />
          </linearGradient>
        </defs>
        {SLOTS.map(([x, y, w, h], i) => frame(wall[i] ?? null, x, y, w, h, i))}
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
<path d="M440 300 Q500 270 560 300 L560 310 L440 310 Z" fill="#163c31"/>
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

/* --------------------------------------------------------------------------- The exhibition room */

const ROOM = `
<defs>
<pattern id="mw-rwall" width="40" height="48" patternUnits="userSpaceOnUse"><rect width="40" height="48" fill="#5a1f24"/><path d="M20 6 L30 20 L20 34 L10 20 Z" fill="none" stroke="#7a2e32" stroke-width="1"/><circle cx="20" cy="20" r="2" fill="#c89d54" opacity=".4"/><circle cx="0" cy="40" r="3" fill="#6e272b"/><circle cx="40" cy="40" r="3" fill="#6e272b"/></pattern>
<pattern id="mw-rfloor" width="120" height="16" patternUnits="userSpaceOnUse"><rect width="120" height="16" fill="#4a2c18"/><line x1="0" y1="15.5" x2="120" y2="15.5" stroke="#2a170b"/><line x1="70" y1="0" x2="70" y2="16" stroke="#2a170b"/></pattern>
<radialGradient id="mw-rlight" cx="50%" cy="0%" r="80%"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".35"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient>
<linearGradient id="mw-rbrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e3b4"/><stop offset=".5" stop-color="#c89d54"/><stop offset="1" stop-color="#6e4d1b"/></linearGradient>
<linearGradient id="mw-rplinth" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a170b"/><stop offset=".5" stop-color="#5e3a20"/><stop offset="1" stop-color="#2a170b"/></linearGradient>
</defs>
<rect width="880" height="360" fill="url(#mw-rwall)"/>
<rect width="880" height="14" fill="#2a170b"/>
<rect y="14" width="880" height="6" fill="url(#mw-rbrass)"/>
<line x1="0" y1="40" x2="880" y2="40" stroke="#c89d54" stroke-width="2"/>
<rect y="250" width="880" height="40" fill="#3a2214"/>
<rect y="248" width="880" height="4" fill="url(#mw-rbrass)"/>
<g fill="none" stroke="#5a3a20" stroke-width="2"><rect x="20" y="258" width="180" height="26"/><rect x="230" y="258" width="180" height="26"/><rect x="470" y="258" width="180" height="26"/><rect x="680" y="258" width="180" height="26"/></g>
<rect y="290" width="880" height="70" fill="url(#mw-rfloor)"/>
<ellipse cx="440" cy="322" rx="300" ry="26" fill="#6b1d24" opacity=".55"/>
<ellipse cx="440" cy="322" rx="280" ry="20" fill="none" stroke="#c89d54" stroke-width="1.5" stroke-dasharray="4 4" opacity=".6"/>
<rect width="880" height="360" fill="url(#mw-rlight)"/>
<g stroke="#c89d54" stroke-width="1.4"><line x1="150" y1="40" x2="130" y2="66"/><line x1="150" y1="40" x2="170" y2="66"/><line x1="730" y1="40" x2="710" y2="66"/><line x1="730" y1="40" x2="750" y2="66"/></g>
<g><path d="M24 120 Q20 100 34 96 L34 150 L24 150 Z" fill="url(#mw-rbrass)"/><ellipse cx="34" cy="92" rx="8" ry="10" fill="#fde68a" opacity=".85"/></g>
<g><path d="M856 120 Q860 100 846 96 L846 150 L856 150 Z" fill="url(#mw-rbrass)"/><ellipse cx="846" cy="92" rx="8" ry="10" fill="#fde68a" opacity=".85"/></g>
<path d="M340 300 L520 300 L506 250 L354 250 Z" fill="#000" opacity=".25"/>
<rect x="364" y="214" width="132" height="86" fill="url(#mw-rplinth)" stroke="#1a0f08"/>
<rect x="356" y="204" width="148" height="12" fill="url(#mw-rbrass)"/>
<rect x="356" y="296" width="148" height="10" fill="#2a170b"/>
<rect x="414" y="242" width="32" height="10" fill="url(#mw-rbrass)"/>
<rect x="0" y="0" width="880" height="360" fill="none" stroke="#c89d54" stroke-width="4"/>`;

export function RoomScene() {
  return <svg className="mw-scene" viewBox="0 0 880 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ROOM }} />;
}

/* --------------------------------------------------------------------------- A patron, in Miss Wren's style */

/** A patron with a face to suit the evening. */
export function PatronFigure({ patron, mood }: { patron: Patron; mood: Mood }) {
  return <svg className={`mw-patron is-${mood}`} viewBox="100 20 200 344" aria-hidden="true" dangerouslySetInnerHTML={{ __html: patronSvg(patron.look, mood, `pf-${patron.id}`) }} />;
}

/** A brass gauge. value 0..1 swings the needle from left to right. */
export function Gauge({ value, size = 150 }: { value: number; size?: number }) {
  const angle = -70 + 140 * Math.max(0, Math.min(1, value));
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 200 124" aria-hidden="true">
      <path d="M20 110 A80 80 0 0 1 180 110" fill="#efe4c4" stroke="#6e4d1b" strokeWidth="3" />
      <path d="M32 110 A68 68 0 0 1 72 48" fill="none" stroke="#8c2323" strokeWidth="10" />
      <path d="M72 48 A68 68 0 0 1 128 48" fill="none" stroke="#c89d54" strokeWidth="10" />
      <path d="M128 48 A68 68 0 0 1 168 110" fill="none" stroke="#0f3a2a" strokeWidth="10" />
      <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: "100px 110px", transition: "transform 1.2s cubic-bezier(.3,1.6,.5,1)" }}>
        <line x1="100" y1="110" x2="100" y2="40" stroke="#22190f" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="100" cy="110" r="8" fill="#c89d54" stroke="#3b2608" />
    </svg>
  );
}
