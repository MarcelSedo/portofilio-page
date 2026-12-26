"use client";

// The Šedo & Sons logo: nine glazed tiles on a board of ten places, a sliding puzzle with one place free.
// The three S are the same tile. The bird is the caron, and it belongs to the place, not to the tile.

import React from "react";
import { BRAND_BIRD, BRAND_MARK, BRAND_TILES } from "./brand-tiles";

const GOAL = "SEDO&SONS ";
const COLS = 5;

const near = (a: number, b: number) => Math.abs((a % COLS) - (b % COLS)) + Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS)) === 1;

/** The mark that stands alone: one tile with an S and its bird. */
export function BrandSeal({ size = 44 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 256 256" role="img" aria-label="Šedo & Sons" dangerouslySetInnerHTML={{ __html: BRAND_MARK }} />;
}

/**
 * intro: the ampersand starts at the end of the bottom row and slides up into its place, then the bird lands.
 * play: the finished logo, whose tiles can be moved. Without either it stands still.
 */
export function BrandLogo({ intro = false, play = false }: { intro?: boolean; play?: boolean }) {
  // cells[place] = the tile that lies there, or -1 for the free place
  const [cells, setCells] = React.useState<number[]>(() => [...GOAL].map((c, i) => (c === " " ? -1 : i)));
  const [moved, setMoved] = React.useState(false);
  const solved = cells.every((t, i) => (t < 0 ? " " : GOAL[t]) === GOAL[i]);

  const push = (place: number) => {
    const hole = cells.indexOf(-1);
    const sameRow = Math.floor(place / COLS) === Math.floor(hole / COLS);
    if (place === hole || (!sameRow && !near(place, hole))) return;
    const next = [...cells];
    if (sameRow) {
      const step = Math.sign(place - hole);
      for (let k = hole; k !== place; k += step) next[k] = next[k + step];
    } else next[hole] = next[place];
    next[place] = -1;
    setCells(next);
    setMoved(true);
  };

  const tiles = [...GOAL].map((c, t) => {
    if (c === " ") return null;
    const place = cells.indexOf(t);
    const style = { "--c": place % COLS, "--r": Math.floor(place / COLS) } as React.CSSProperties;
    const className = `mw-logo-tile${c === "&" ? " is-amp" : ""}`;
    return play ? (
      <button key={t} type="button" className={className} style={style} aria-label={`${c}, row ${Math.floor(place / COLS) + 1}, column ${(place % COLS) + 1}`} onClick={() => push(place)} dangerouslySetInnerHTML={{ __html: BRAND_TILES[c] }} />
    ) : (
      <span key={t} className={className} style={style} dangerouslySetInnerHTML={{ __html: BRAND_TILES[c] }} />
    );
  });

  return (
    <span className={`mw-logo${intro ? " is-intro" : ""}${play && moved && solved ? " is-solved" : ""}`} role={play ? "group" : "img"} aria-label={play ? "Šedo & Sons, a sliding puzzle" : "Šedo & Sons"}>
      <span className="mw-logo-bird" aria-hidden="true">
        <svg viewBox="-36 -34 72 46" dangerouslySetInnerHTML={{ __html: BRAND_BIRD }} />
      </span>
      {tiles}
    </span>
  );
}
