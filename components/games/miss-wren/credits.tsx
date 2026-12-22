"use client";

// Credits, rights and privacy. Not in the menu: reached from a small line in the Study and from the Guide.

import React from "react";
import { PAINTINGS } from "./data";
import { BrandLogo } from "./BrandLogo";

export const GAME_TITLE = "Miss Wren’s Home for Misplaced Masterpieces";
export const GAME_VERSION = "1.0 · December 2026";

/**
 * Marcel Šedo Studio: a seal with a serif S whose háček is a small M,
 * set beside the name. `seal` draws the round mark alone (for tight spaces).
 */
export function StudioLogo({
  width = 250,
  ink = "#1a120a",
  accent = "#8c2323",
  seal = false,
}: {
  width?: number;
  ink?: string;
  accent?: string;
  seal?: boolean;
}) {
  return (
    <svg width={width} viewBox={seal ? "0 0 92 92" : "0 0 250 92"} role="img" aria-label="Marcel Šedo Studio">
      <circle cx="46" cy="46" r="42" fill="none" stroke={ink} strokeWidth={seal ? 2.4 : 2} />
      <circle cx="46" cy="46" r="36.5" fill="none" stroke={ink} strokeWidth={seal ? 1 : 0.8} opacity=".7" />
      {/* the háček: an M, small and sharp, sitting where the caron of Š would be */}
      <path d="M38.3 30 V21.5 L46 28 L53.7 21.5 V30" fill="none" stroke={accent} strokeWidth={seal ? 3.4 : 3} strokeLinejoin="miter" />
      <text x="46" y="69" textAnchor="middle" fontFamily="var(--display), Georgia, serif" fontWeight="700" fontSize="50" fill={ink}>
        S
      </text>
      {!seal && (
        <>
          <text x="102" y="46" fontFamily="var(--display), Georgia, serif" fontWeight="600" fontSize="27" fill={ink} textLength="128" lengthAdjust="spacingAndGlyphs">
            Marcel Šedo
          </text>
          <line x1="103" y1="56" x2="232" y2="56" stroke={accent} strokeWidth="1.2" />
          <text x="103" y="72" fontFamily="var(--mono), monospace" fontWeight="500" fontSize="10" letterSpacing="7.4" fill={ink} opacity=".85" textLength="124">
            STUDIO
          </text>
        </>
      )}
    </svg>
  );
}

export function Credits() {
  const year = new Date().getFullYear();
  return (
    <div className="mw-credits">
      <div className="mw-credits-logo">
        <div style={{ maxWidth: 320, margin: "0 auto 12px" }}>
          <BrandLogo />
        </div>
        <p>
          <i>{GAME_TITLE}</i>
          <br />A game by Marcel Šedo · version {GAME_VERSION}
        </p>
      </div>

      <h4>Made by</h4>
      <p>Game design, writing, code and every drawing: Marcel Šedo (Šedo &amp; Sons), Bratislava.</p>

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
