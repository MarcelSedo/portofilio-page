"use client";

// Credits, rights and privacy. Not in the menu: reached from a small line in the Study and from the Guide.

import React from "react";
import RECORDINGS from "./recordings.json";
import { PAINTINGS } from "./data";
import { BrandLogo } from "./BrandLogo";

export const GAME_TITLE = "Miss Wren’s Home for Misplaced Masterpieces";
export const GAME_VERSION = "1.0 · December 2026";

export function Credits() {
  const year = new Date().getFullYear();
  return (
    <div className="mw-credits">
      <div className="mw-credits-logo">
        <BrandLogo play />
        <p>
          <i>{GAME_TITLE}</i>
          <br />A game by Marcel Šedo · version {GAME_VERSION}
        </p>
      </div>

      <h4>Made by</h4>
      <p>Game design, writing, code and every drawing: Marcel Šedo (Turbo Teapot Games), Bratislava.</p>
      <p>
        <i>Made with some help from the thing it buries. Miss Wren has not been told.</i>
      </p>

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
          , used under the Mixkit Sound Effects Free License. All other sounds are recordings from{" "}
          <a href="https://freesound.org/" target="_blank" rel="noreferrer">
            Freesound
          </a>{" "}
          (CC0): {RECORDINGS.map((r) => `“${r.title}” by ${r.author}`).join(", ")}.
        </li>
        <li>Typefaces: Libre Baskerville, Cormorant Garamond, IM Fell English, JetBrains Mono and Caveat, and Racing Sans One and Russo One in the studio logo, under the SIL Open Font License, via Google Fonts.</li>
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
