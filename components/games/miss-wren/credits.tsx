"use client";

// Credits, rights and privacy. Not in the menu: reached from a small line in the Study and from the Guide.

import React from "react";
import { PAINTINGS } from "./data";

export const GAME_TITLE = "Miss Wren’s Home for Misplaced Masterpieces";
export const GAME_VERSION = "1.0 · December 2026";

/** Marcel Šedo Studio: a large S whose háček is a small M, running on into "tudio". */
export function StudioLogo({ width = 220, ink = "#1a120a", accent = "#8c2323" }: { width?: number; ink?: string; accent?: string }) {
  return (
    <svg width={width} viewBox="0 0 220 96" role="img" aria-label="Marcel Šedo Studio">
      <text x="8" y="80" fontFamily="var(--display), Georgia, serif" fontWeight="700" fontSize="78" fill={ink}>
        S
      </text>
      {/* the háček: an M, small and sharp, sitting where the caron of Š would be */}
      <path d="M14 22 L14 8 L22 18 L30 8 L30 22" fill="none" stroke={accent} strokeWidth="4.2" strokeLinejoin="miter" strokeLinecap="square" />
      <text x="52" y="80" fontFamily="var(--display), Georgia, serif" fontWeight="600" fontSize="40" letterSpacing="1" fill={ink}>
        tudio
      </text>
      <text x="54" y="93" fontFamily="var(--mono), monospace" fontSize="8.5" letterSpacing="3.2" fill={ink} opacity=".75">
        MARCEL ŠEDO
      </text>
    </svg>
  );
}

export function Credits() {
  const year = new Date().getFullYear();
  return (
    <div className="mw-credits">
      <div className="mw-credits-logo">
        <StudioLogo width={200} />
        <p>
          <i>{GAME_TITLE}</i>
          <br />A game by Marcel Šedo · version {GAME_VERSION}
        </p>
      </div>

      <h4>Made by</h4>
      <p>Game design, writing, code and every drawing: Marcel Šedo (Marcel Šedo Studio), Bratislava.</p>

      <h4>Sources</h4>
      <ul>
        <li>
          Titles, makers and years: <a href="https://www.wikidata.org/" target="_blank" rel="noreferrer">Wikidata</a> (CC0), with a hand-checked list. Corrections are welcome.
        </li>
        <li>
          Paintings in the Gallery: public-domain reproductions from{" "}
          <a href="https://commons.wikimedia.org/" target="_blank" rel="noreferrer">
            Wikimedia Commons
          </a>
          : {PAINTINGS.map((p) => `${p.title} (${p.artist})`).join(", ")}.
        </li>
        <li>
          Rain at the window: “Light Rain Loop” from{" "}
          <a href="https://mixkit.co/" target="_blank" rel="noreferrer">
            Mixkit
          </a>
          , used under the Mixkit Sound Effects Free License. All other sounds are synthesised in the browser.
        </li>
        <li>Typefaces: Libre Baskerville, Cormorant Garamond, IM Fell English, JetBrains Mono and Caveat, under the SIL Open Font License, via Google Fonts.</li>
      </ul>

      <h4>Rights</h4>
      <p>
        © {year} Marcel Šedo. The game, its code, texts, characters and drawings are his work; all rights reserved. Books, films, music, plays and works of art are named only to identify them, and remain the property of their
        rights holders. The pictures on the cards are original drawings of a genre, not reproductions of covers, posters or record sleeves. The game is not connected with any author, studio, label or estate.
      </p>

      <h4>Privacy</h4>
      <p>
        No cookies, no adverts and no tracking. Your progress is kept only in this browser (local storage). If you play the Daily Folio, the game sends the name you sign with, a random number that stands for this browser and
        your moves, so the server can check the score and keep the register. These are stored in London (Upstash) for 60 days and then deleted. Choose a name that does not identify you if you prefer. To have an entry
        removed sooner, write through the contact page of this site.
      </p>
    </div>
  );
}
