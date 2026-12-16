"use client";

// The result card at the end of an expedition, and the Guide and Settings dialogs.

import { focusOnMount } from "./kit";
import React, { useState } from "react";
import { CURIOS, KIND_INFO } from "./data";
import { LOUPE_COST, fmtNum, type Result, type Settings } from "./core";
import { Credits } from "./credits";
import { tierOf } from "./standing";

export function ResultCard(props: { result: Result; compact: boolean; onAgain: () => void; onGallery?: () => void; onStudy: () => void }) {
  const { result, compact, onAgain, onGallery, onStudy } = props;
  const curio = result.curio ? CURIOS.find((c) => c.id === result.curio) : null;
  return (
    <>
      <div className="mw-overlay" />
      <div className="mw-result" role="dialog" aria-labelledby="mw-result-title">
        <div className="mw-result-seal">
          <svg width={compact ? 90 : 140} height={compact ? 90 : 140} viewBox="0 0 30 30" aria-hidden="true">
            <path d="M15 1 L18 4 L22.5 3 L23.5 7.5 L28 9.5 L26 14 L28 18.5 L23.5 20.5 L22.5 25 L18 24 L15 28 L12 24 L7.5 25 L6.5 20.5 L2 18.5 L4 14 L2 9.5 L6.5 7.5 L7.5 3 L12 4 Z" fill="#8c2323" stroke="#ebd09b" strokeWidth=".5" />
            <circle cx="15" cy="14.5" r="7" fill="none" stroke="#f6c2a6" strokeWidth=".5" />
            <text x="15" y="17.5" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontWeight="700" fontSize="8" fill="#f6c2a6">
              W
            </text>
          </svg>
          <div className="tier">{result.tier}</div>
        </div>
        <div>
          <div className="mw-kicker" style={{ color: "#5a4a36" }}>
            {result.kicker}
          </div>
          <h2 id="mw-result-title">{result.title}</h2>
          <div className="pts">+{fmtNum(result.points)}</div>
          <ul>
            <li>
              <b>{result.pieces}</b> puzzle piece{result.pieces === 1 ? "" : "s"} for the Gallery
            </li>
            {curio && (
              <li>
                A treasure for the cabinet: <b>{curio.name}</b>
              </li>
            )}
            {result.painting && (
              <li>
                A new painting for the Gallery: <b>{result.painting}</b>
              </li>
            )}
            {result.standing && result.standing.to !== result.standing.from && (
              <li className={result.standing.to > result.standing.from ? "mw-up" : "mw-down"}>
                The Home’s good name: {result.standing.from} → <b>{result.standing.to}</b> ({tierOf(result.standing.to).name})
              </li>
            )}
            {result.lines.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
          <div className="mw-result-actions">
            <button type="button" className="mw-btn" ref={focusOnMount} onClick={onAgain}>
              New expedition →
            </button>
            {result.pieces > 0 && onGallery && (
              <button type="button" className="mw-btn-ghost" onClick={onGallery}>
                Place pieces in the Gallery
              </button>
            )}
            <button type="button" className="mw-btn-ghost" onClick={onStudy}>
              Back to the Study
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export function Dialog(props: {
  kind: "guide" | "settings" | "credits";
  settings: Settings;
  setSettings: (s: Settings) => void;
  onClose: () => void;
  onReset: () => void;
  onLesson: () => void;
  onCredits?: () => void;
}) {
  const { kind, settings, setSettings, onClose, onReset, onLesson, onCredits } = props;
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <>
      <div className="mw-overlay" onClick={onClose} />
      <div className="mw-dialog" role="dialog" aria-labelledby="mw-dialog-title" onKeyDown={(e) => e.key === "Escape" && onClose()}>
        {kind === "credits" ? (
          <>
            <h3 id="mw-dialog-title">Credits, rights and privacy</h3>
            <Credits />
            <div className="mw-dialog-foot">
              <span />
              <button type="button" className="mw-btn" onClick={onClose} ref={focusOnMount}>
                Close
              </button>
            </div>
          </>
        ) : kind === "guide" ? (
          <>
            <h3 id="mw-dialog-title">The Keeper’s Guide</h3>
            <ol>
              <li>
                <b>The Timeline.</b> File as many works on the shelf as you can before the lamp dies. A misfiled card costs 5 seconds. Three right in a row double your points, six triple them.
              </li>
              <li>
                <b>The loupe</b> magnifies the small print: sources, donors, theatres, never the year. Each look costs {LOUPE_COST} seconds.
              </li>
              <li>
                <b>The ledger card</b> appears every few cards. Four quick questions; a full card earns a gilt edge. The lamp waits while you write.
              </li>
              <li>
                <b>The Map of Connections.</b> Every box from the attic is different. Swap papers of the same rank until every thread runs true. A check that finds a mistake costs 15 seconds, and only a finished map counts.
              </li>
              <li>
                <b>Patrons’ Letters.</b> Three minutes of post. Hang three works in the room, choose a line for the evening and seal it. The patron will tell you what they think. Patrons pay the most pieces, but only for an exhibition that is right.
              </li>
              <li>
                <b>The Home’s good name.</b> A fine exhibition raises it; a careless one costs dearly, and the grander the patron, the more it costs. Only a respectable Home hears from Oxford and the Colonel, and only an esteemed one from the great houses. Fall too low and the post stops altogether until honest work on the Timeline, the Map or the Daily Folio mends it.
              </li>
              <li>
                <b>Miss Wren</b> gives advice in the Study and hints at the desk. Hints cost a little lamplight.
              </li>
              <li>
                <b>The Gallery.</b> You begin with one painting. Successes earn its pieces; once every piece is found, the next well-pleased patron sends a new painting. A restored painting grants a lasting perk.
              </li>
            </ol>
            <div className="mw-dialog-foot">
              <button
                type="button"
                className="mw-btn-ghost"
                onClick={() => {
                  onClose();
                  onLesson();
                }}
              >
                Take the lesson again
              </button>
              {onCredits && (
                <button type="button" className="mw-link-btn" onClick={onCredits}>
                  Credits &amp; privacy
                </button>
              )}
              <button type="button" className="mw-btn" onClick={onClose} ref={focusOnMount}>
                Back to work
              </button>
            </div>
          </>
        ) : (
          <>
            <h3 id="mw-dialog-title">Settings</h3>
            <label className="mw-check">
              <input type="checkbox" checked={settings.sound} onChange={(e) => setSettings({ ...settings, sound: e.target.checked })} />
              Sound: soft rain at the window, pen, paper and the odd chime
            </label>
            <label className="mw-check">
              <input type="checkbox" checked={settings.ambience} disabled={!settings.sound} onChange={(e) => setSettings({ ...settings, ambience: e.target.checked })} />
              Room sounds now and then: tea being poured, books, a carriage in the street
            </label>
            <label className="mw-check">
              <input type="checkbox" checked={settings.classicsOnly} onChange={(e) => setSettings({ ...settings, classicsOnly: e.target.checked })} />
              Canonical works only (recommended)
            </label>
            <label className="mw-check">
              <input type="checkbox" checked={settings.showGaps} onChange={(e) => setSettings({ ...settings, showGaps: e.target.checked })} />
              Show the years between cards on the shelf
            </label>
            <div style={{ fontSize: 14 }}>Timeline drawer</div>
            <div className="mw-pills" role="group" aria-label="Timeline drawer">
              {(["all", "book", "art", "music", "stage", "film", "history"] as const).map((k) => (
                <button key={k} type="button" aria-pressed={settings.kind === k} onClick={() => setSettings({ ...settings, kind: k })}>
                  {k === "all" ? "All drawers" : KIND_INFO[k].label}
                </button>
              ))}
            </div>
            <p style={{ fontSize: 13, color: "#5a4a36", margin: "0 0 12px" }}>Changes apply from the next timeline expedition.</p>
            <div className="mw-dialog-foot">
              {confirmReset ? (
                <button
                  type="button"
                  className="mw-danger"
                  onClick={() => {
                    onReset();
                    setConfirmReset(false);
                  }}
                >
                  Yes, erase all progress
                </button>
              ) : (
                <button type="button" className="mw-danger" onClick={() => setConfirmReset(true)}>
                  Reset progress…
                </button>
              )}
              <button type="button" className="mw-btn" onClick={onClose} ref={focusOnMount}>
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
