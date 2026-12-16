"use client";

// The treasure cabinet: things of British culture that grateful patrons send to the Home,
// and the little ceremony when a new one arrives.

import { focusOnMount } from "./kit";
import React, { useState } from "react";
import { CURIOS, type Curio } from "./data";
import { CurioIconSvg } from "./parts";

/** The glass cabinet: three shelves of five. Empty places show only a faint outline. */
export function TreasureCabinet({ owned, onClose }: { owned: string[]; onClose: () => void }) {
  const shelves = [CURIOS.slice(0, 5), CURIOS.slice(5, 10), CURIOS.slice(10, 15)];
  const first = CURIOS.find((c) => owned.includes(c.id)) ?? null;
  const [sel, setSel] = useState<Curio | null>(first);
  return (
    <>
      <div className="mw-overlay" onClick={onClose} />
      <div className="mw-dialog mw-treasury" role="dialog" aria-labelledby="mw-treasury-title" onKeyDown={(e) => e.key === "Escape" && onClose()}>
        <div className="mw-kicker">GIFTS FROM WELL-PLEASED PATRONS</div>
        <h3 id="mw-treasury-title">The Treasure Cabinet</h3>
        <p className="mw-treasury-lead">
          {owned.length} of {CURIOS.length} treasures. A perfect exhibition for a patron who has written by hand, and every fifth expedition, may add one.
        </p>
        <div className="mw-treasury-glass">
          {shelves.map((row, r) => (
            <div key={r} className="mw-treasury-shelf">
              {row.map((t) =>
                owned.includes(t.id) ? (
                  <figure
                    key={t.id}
                    className={`mw-treasure${sel?.id === t.id ? " is-sel" : ""}`}
                    tabIndex={0}
                    aria-describedby="mw-treasury-detail"
                    onMouseEnter={() => setSel(t)}
                    onFocus={() => setSel(t)}
                    onClick={() => setSel(t)}
                  >
                    <CurioIconSvg icon={t.icon} size={60} />
                    <figcaption>
                      <b>{t.name}</b>
                      <span>{t.year}</span>
                    </figcaption>
                  </figure>
                ) : (
                  <figure key={t.id} className="mw-treasure is-empty" aria-label="An empty place in the cabinet">
                    <span aria-hidden="true">?</span>
                  </figure>
                )
              )}
            </div>
          ))}
        </div>
        <p id="mw-treasury-detail" className="mw-treasury-detail" aria-live="polite">
          {sel ? (
            <>
              <b>{sel.name}</b>, {sel.year}. {sel.note}
            </>
          ) : (
            "The cabinet is empty for now. Patrons are watching."
          )}
        </p>
        <div className="mw-dialog-foot">
          <span />
          <button type="button" className="mw-btn" onClick={onClose} ref={focusOnMount}>
            Close the cabinet
          </button>
        </div>
      </div>
    </>
  );
}

const ANNOUNCE = [
  "Well, well. Look what the carriage brought.",
  "Gloves on, dear. This one goes straight into the cabinet.",
  "I had to sit down. Fetch the good duster.",
  "A gift, dear, and a handsome one. Somebody was very pleased with us.",
];

/** Miss Wren announces a new treasure. */
export function TreasureAnnounce({ treasure, onClose }: { treasure: Curio; onClose: () => void }) {
  const line = ANNOUNCE[treasure.id.length % ANNOUNCE.length];
  return (
    <>
      <div className="mw-overlay mw-overlay-deep" onClick={onClose} />
      <div className="mw-dialog mw-announce" role="dialog" aria-labelledby="mw-announce-title" onKeyDown={(e) => e.key === "Escape" && onClose()}>
        <div className="mw-announce-rays" aria-hidden="true" />
        <div className="mw-kicker">A TREASURE FOR THE CABINET</div>
        <div className="mw-announce-art">
          <CurioIconSvg icon={treasure.icon} size={150} />
        </div>
        <h3 id="mw-announce-title">{treasure.name}</h3>
        <div className="mw-announce-year">{treasure.year}</div>
        <p className="mw-announce-note">{treasure.note}</p>
        <p className="mw-announce-wren">
          <span>Miss Wren:</span> “{line}”
        </p>
        <button type="button" className="mw-btn" onClick={onClose} ref={focusOnMount}>
          Put it in the cabinet
        </button>
      </div>
    </>
  );
}

/** The title card shown when the game opens, once per visit. Behind it the Study is already alive. */
export function TitleScreen({ onEnter, logo }: { onEnter: (withSound: boolean) => void; logo: React.ReactNode }) {
  return (
    <div className="mw-title" role="dialog" aria-modal="true" aria-labelledby="mw-title-h">
      <div className="mw-title-card">
        <div className="mw-title-est">EST. 1868 · BLOOMSBURY</div>
        <h1 id="mw-title-h">
          Miss Wren’s Home
          <span>for Misplaced Masterpieces</span>
        </h1>
        <div className="mw-title-rule" aria-hidden="true">
          <i />
          ❦
          <i />
        </div>
        <p className="mw-title-hook">Someone has misfiled the whole of British culture. Miss Wren would like a word.</p>
        <button type="button" className="mw-title-enter" onClick={() => onEnter(true)} ref={focusOnMount}>
          Ring the bell and come in
        </button>
        <button type="button" className="mw-title-quiet" onClick={() => onEnter(false)}>
          Come in quietly, without sound
        </button>
        <div className="mw-title-small">A cosy archive game of British culture</div>
      </div>
      <div className="mw-title-studio">{logo}</div>
    </div>
  );
}
