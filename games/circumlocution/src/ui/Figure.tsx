"use client";

import { memo } from "react";
import { figureSvg, type Look, type Mood } from "./figureArt";

export type { Mood };

/**
 * Everyone who comes to the desk, drawn in the same hand as Miss Wren's patrons.
 * `FACES` in content/days.ts still holds the old pixel colours; these looks replace them in the UI.
 */
const M = (l: Partial<Look> & Pick<Look, "skin" | "coat">): Look => ({
  lady: false,
  build: 1,
  tall: 0,
  hairColor: "#3a2a1a",
  hair: "short",
  face: "none",
  trim: "#e8dcc0",
  hat: "none",
  hatColor: "#1a1a1a",
  extras: [],
  ...l,
});
const S = { pale: "#f2d3b6", warm: "#e7b98f", ruddy: "#e9a985", old: "#e8c9a8", grey: "#dcc6b0" };

export const LOOKS: Record<string, Look> = {
  junior: M({ skin: S.pale, hairColor: "#c9a25a", hair: "swept", coat: "#3b4a7a", trim: "#d9c9a0", extras: ["monocle", "cravat"], build: 0.92, tall: -6 }),
  tite: M({ skin: S.ruddy, hairColor: "#e7e2d6", hair: "bald", face: "chops", coat: "#1d1d24", trim: "#5a1a1a", extras: ["cravat", "medals"], build: 1.12, ruddy: true }),
  pancks: M({ skin: S.warm, hairColor: "#1b1410", hair: "fringe", face: "stubble", coat: "#4a3b2a", trim: "#6b2b2b", build: 0.94 }),
  micawber: M({ skin: S.ruddy, hairColor: "#1b1410", hair: "bald", coat: "#5a3d2a", trim: "#c8a868", extras: ["specs", "cravat", "cane"], build: 1.22, ruddy: true }),
  flite: M({ lady: true, skin: S.old, hairColor: "#b8b0a2", hair: "bun", coat: "#6c5f78", trim: "#a898b8", hat: "bonnet", hatColor: "#8a7a9e", extras: ["bird", "shawl"], build: 0.9 }),
  doyce: M({ skin: S.warm, hairColor: "#7a6a5a", hair: "short", face: "beard", coat: "#2f4a3a", trim: "#b9a27a", extras: ["books"] }),
  dorrit: M({ skin: S.grey, hairColor: "#e2ddd2", hair: "fringe", coat: "#4b4038", trim: "#6a5a4a", hat: "cap", hatColor: "#3a3030", build: 0.92 }),
  heep: M({ skin: "#e8d0c0", hairColor: "#b8471f", hair: "fringe", coat: "#22201e", trim: "#3a3634", extras: ["collar"], build: 0.86, tall: 14 }),
  cratchit: M({ skin: S.pale, hairColor: "#6a4a2a", hair: "short", coat: "#40504a", trim: "#9a2a2a", extras: ["scarf"], build: 0.92 }),
  scrooge: M({ skin: S.grey, hairColor: "#e9e5dc", hair: "fringe", face: "chops", coat: "#2a2a2a", trim: "#3a3a3a", hat: "topper", hatColor: "#1a1a1a", extras: ["cane"], build: 0.88, tall: 6 }),
  flora: M({ lady: true, skin: S.pale, hairColor: "#a8642a", hair: "curls", coat: "#9a4a6a", trim: "#e8c0d0", hat: "feathers", hatColor: "#c26a8a", extras: ["fan", "pearls"], build: 1.12 }),
  merdle: M({ skin: S.ruddy, hairColor: "#4a3a2a", hair: "short", face: "chops", coat: "#1a1a2a", trim: "#7c2424", hat: "topper", hatColor: "#12121a", extras: ["cravat", "cane"], build: 1.16 }),
  bumble: M({ skin: S.ruddy, hairColor: "#4a3a2a", hair: "short", coat: "#2c3a7a", trim: "#e8c24a", hat: "cocked", hatColor: "#1d1d2e", extras: ["cane"], build: 1.26, ruddy: true }),
  oliver: M({ skin: S.pale, hairColor: "#7a5a3a", hair: "fringe", coat: "#7a7064", trim: "#9a9080", build: 0.82, tall: -70 }),
  skimpole: M({ skin: S.pale, hairColor: "#d6a75a", hair: "swept", coat: "#6a8a5a", trim: "#d66a6a", extras: ["bowtie"], build: 0.92 }),
  squeers: M({ skin: S.ruddy, hairColor: "#2a2a2a", hair: "short", face: "stubble", coat: "#2a2a24", trim: "#4a4438", hat: "topper", hatColor: "#3a3530", extras: ["cane"], build: 1.08 }),
  jellyby: M({ lady: true, skin: S.pale, hairColor: "#a6743a", hair: "updo", coat: "#5a6a8a", trim: "#c8d0e0", hat: "mob", hatColor: "#efe8da", extras: ["books"] }),
  jo: M({ skin: S.warm, hairColor: "#3a2a1a", hair: "fringe", coat: "#5a5048", trim: "#4a4038", hat: "cap", hatColor: "#4a4038", extras: ["broom"], build: 0.8, tall: -64 }),
  bucket: M({ skin: S.warm, hairColor: "#2a2018", hair: "short", face: "chops", coat: "#24262a", trim: "#3a3a40", hat: "bowler", hatColor: "#26241e", extras: ["cane"], build: 1.06 }),
  stephen: M({ skin: S.warm, hairColor: "#7a7066", hair: "fringe", coat: "#4a4a40", trim: "#6a6a5a", hat: "cap", hatColor: "#3a3a3a", extras: ["scarf"], build: 0.94 }),
  bounderby: M({ skin: "#eaa07a", hairColor: "#c87a4a", hair: "bald", face: "chops", coat: "#3a2a1a", trim: "#c8a050", hat: "topper", hatColor: "#2a221a", extras: ["cravat"], build: 1.24, ruddy: true }),
  jaggers: M({ skin: S.warm, hairColor: "#1a1a1a", hair: "bald", face: "stubble", coat: "#1a1a1a", trim: "#2a2a2a", extras: ["cravat"], build: 1.08 }),
  plornish: M({ skin: S.warm, hairColor: "#8a6a4a", hair: "short", face: "stubble", coat: "#7a6a52", trim: "#c8c0b0", hat: "cap", hatColor: "#c8c0b0", extras: ["scarf"] }),
  widows: M({ lady: true, skin: S.pale, hairColor: "#3a2a20", hair: "bun", coat: "#1c1a1e", trim: "#2a282c", hat: "bonnet", hatColor: "#141216", extras: ["shawl"] }),
  rugg: M({ skin: S.ruddy, hairColor: "#b8a890", hair: "bald", coat: "#3a3428", trim: "#6a5a40", extras: ["specs", "cravat", "books"], build: 1.04 }),
  ellen: M({ lady: true, skin: S.pale, hairColor: "#6a3a2a", hair: "updo", coat: "#5a4a6a", trim: "#b8a8c8", hat: "mob", hatColor: "#efe8da", extras: ["shawl"] }),
  casby: M({ skin: S.ruddy, hairColor: "#f2efe6", hair: "long", coat: "#4a3a5a", trim: "#c8b8d8", extras: ["cravat"], build: 1.18, ruddy: true }),
  wickfield: M({ skin: "#e9b8a0", hairColor: "#d8d0c4", hair: "swept", coat: "#2a2a30", trim: "#5a1a1a", extras: ["cravat"], ruddy: true }),
  losberne: M({ skin: S.warm, hairColor: "#5a4a3a", hair: "short", face: "chops", coat: "#3a3a2a", trim: "#8a7a5a", extras: ["specs"] }),
  tomg: M({ skin: S.pale, hairColor: "#9a7a4a", hair: "swept", coat: "#5a4a3a", trim: "#a83a3a", extras: ["bowtie"], build: 0.9, tall: -10 }),
  ferdinand: M({ skin: S.pale, hairColor: "#d8b06a", hair: "swept", coat: "#5a6a9a", trim: "#e8d0e0", extras: ["monocle", "cravat"], build: 0.9 }),
  yard: M({ skin: S.warm, hairColor: "#5a4a3a", hair: "short", face: "stubble", coat: "#5a5040", trim: "#8a7a60", hat: "cap", hatColor: "#6a5a4a", extras: ["scarf"] }),
  cobb: M({ lady: true, skin: S.pale, hairColor: "#c8642a", hair: "curls", coat: "#8a3a5a", trim: "#e8b0c0", hat: "bonnet", hatColor: "#6a2a4a" }),
  turveydrop: M({ skin: "#f0c8b0", hairColor: "#3a2a1a", hair: "swept", face: "chops", coat: "#3a5a8a", trim: "#f2efe6", extras: ["monocle", "cravat", "cane"], build: 1.1 }),
  polly: M({ lady: true, skin: S.pale, hairColor: "#6a3a2a", hair: "curls", coat: "#8a5a5a", trim: "#e8dcc0", build: 0.78, tall: -62 }),
  tom: M({ skin: S.pale, hairColor: "#8a6a3a", hair: "fringe", coat: "#4a5a7a", trim: "#d9c9a0", build: 0.74, tall: -78 }),
  betty: M({ lady: true, skin: S.old, hairColor: "#c8c2b6", hair: "bun", coat: "#6a4a3a", trim: "#8a6a50", hat: "mob", hatColor: "#e6dfcf", extras: ["shawl"], build: 0.9, tall: -8 }),
};
const FALLBACK = M({ skin: S.warm, coat: "#3a3a3a" });

/**
 * "full" = the whole figure, "bust" = from the waist up (the counter), "head" = a cameo.
 * Short people (children) have their heads lower down, so the crops follow the head.
 */
export function cropBox(id: string, crop: "full" | "bust" | "head") {
  const drop = -(LOOKS[id]?.tall ?? 0);
  if (crop === "full") return "100 20 200 344";
  if (crop === "bust") return `118 ${24 + Math.max(0, drop) * 0.6} 164 206`;
  return `150 ${40 + drop} 100 112`;
}

export const Figure = memo(function Figure({ id, mood = "cool", crop = "full", className = "" }: { id: string; mood?: Mood; crop?: "full" | "bust" | "head"; className?: string }) {
  const svg = figureSvg(LOOKS[id] ?? FALLBACK, mood, `f-${id}-${crop}`);
  return <svg className={`co-figure is-${crop} is-${mood} ${className}`} viewBox={cropBox(id, crop)} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
});

/** a face in a brass oval, for the pile, the board and speech bubbles */
export function Cameo({ id, size = 48, mood = "cool" }: { id: string; size?: number; mood?: Mood }) {
  return (
    <span className="co-cameo" style={{ width: size, height: size * 1.12 }}>
      <Figure id={id} crop="head" mood={mood} />
    </span>
  );
}
