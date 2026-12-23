"use client";

// The desk: where the evening's work is chosen. If an evening is already under way, it offers to carry on;
// starting something else abandons it, and Miss Wren says plainly what that will cost.

import React, { useEffect, useState } from "react";
import { LETTERS } from "./data";
import { folioNumber, londonDate } from "./folio";
import { eveningsUntil, fmtNum, modeOpen, type Mode, type Progress } from "./core";
import { POST_STOPS, patronRankFor, tierOf } from "./standing";
import { patronByName } from "./patrons";
import { WrenPortrait } from "./scenes";
import { focusOnMount } from "./kit";

export const MODE_NAME: Record<Mode, string> = {
  daily: "The Daily Folio",
  timeline: "The Timeline",
  map: "The Map of Connections",
  letters: "Patrons’ Letters",
};

const ABANDON_COST: Record<Mode, string> = {
  daily: "Nothing is lost: your guesses are kept, and you can carry on unwrapping later today.",
  timeline: "The cards you have filed this evening will earn nothing.",
  map: "The half-untangled map goes back in its box, and earns nothing.",
  letters: "Walking out on a patron is noticed: the Home's good name drops by 5, and tonight's letters earn nothing.",
};

export function DeskChooser(props: {
  progress: Progress;
  /** the mode of an evening that is still under way, if any */
  open: Mode | null;
  onPick: (m: Mode) => void;
  onContinue: () => void;
  onAbandon: (next: Mode) => void;
  /** the Daily Folio is shown greyed out, marked SOON, when its server is not available (standalone builds) */
  dailySoon?: boolean;
}) {
  const { progress, open, onContinue, onAbandon, dailySoon } = props;
  const [note, setNote] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Mode | null>(null);
  const today = londonDate();
  const [dailyDone, setDailyDone] = useState(false);
  useEffect(() => {
    try {
      const v = JSON.parse(window.localStorage.getItem("miss-wren-daily") ?? "{}") as { last?: { date: string } };
      setDailyDone(v.last?.date === today);
    } catch {
      setDailyDone(false);
    }
  }, [today]);
  const tier = tierOf(progress.standing);
  const shunned = progress.standing < POST_STOPS;
  const lettersWaiting = LETTERS.filter((l) => !progress.letters.includes(l.id) && patronByName(l.patron).rank <= patronRankFor(progress.standing)).length;
  const lockedLine: Record<Mode, string> = {
    daily: "",
    timeline: "",
    map: "The attic boxes come down once you've done a little work here, dear. Try the Folio or the Timeline first.",
    letters: "Patrons write to a Home with a name. Give it a few more evenings, dear, and the post will start.",
  };
  const locked = (m: Mode) => !modeOpen(progress, m);
  // "new" only for a kind of work never tried, so players from before the locks don't see it
  const tried = (m: Mode) => (m === "map" ? progress.mapLevel > 0 : m === "letters" ? progress.letters.length > 0 || progress.best.letters > 0 : true);
  const fresh = (m: Mode) => (m === "map" || m === "letters") && !locked(m) && !tried(m) && !progress.seen.includes(`open-${m}`);
  const lockKicker = (m: Mode) => {
    const k = eveningsUntil(progress, m);
    return `LOCKED · ${k} MORE EVENING${k === 1 ? "" : "S"}`;
  };
  const onPick = (m: Mode) => {
    if (m === "daily" && dailySoon) return setNote("The Daily Folio is not open yet, dear. It arrives soon.");
    if (locked(m)) return setNote(lockedLine[m]);
    if (open && m === open) return onContinue();
    if (open) return setConfirm(m);
    props.onPick(m);
  };

  return (
    <div className="mw-chooser">
      <div className="mw-chooser-head">
        <div className="mw-kicker">MISS WREN’S DESK</div>
        <h2>What shall we do this evening?</h2>
        <p className="mw-chooser-wren">
          <WrenPortrait size={44} />
          <span>{note ?? (open ? `You left ${MODE_NAME[open]} half done, dear. It's waiting just as you left it.` : "Choose your work, dear. Each kind earns puzzle pieces for the Gallery.")}</span>
        </p>
      </div>
      {open && (
        <button type="button" className="mw-chooser-continue" onClick={onContinue}>
          <span className="mw-kicker">AN EVENING UNDER WAY</span>
          <b>Carry on with {MODE_NAME[open]} →</b>
        </button>
      )}
      <div className="mw-dock mw-chooser-cards">
        <button type="button" className={`mw-dock-card mw-dock-daily${dailySoon ? " is-locked is-soon" : dailyDone ? " is-done" : ""}`} onClick={() => onPick("daily")} aria-disabled={dailySoon || undefined}>
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <rect x="10" y="4" width="40" height="36" fill="#efe4c4" stroke="#8a7456" />
            <rect x="10" y="4" width="40" height="10" fill="#8c2323" />
            <text x="30" y="34" textAnchor="middle" fontSize="16" fontWeight="700" fontFamily="Georgia, serif" fill="#22190f">
              {folioNumber(today)}
            </text>
          </svg>
          <span>
            <span className="mw-kicker">{dailySoon ? "SOON · NOT OPEN YET" : dailyDone ? "OPENED TODAY ✓ · SEE THE BOARD" : "A NEW PARCEL TODAY · ONE ATTEMPT"}</span>
            <b>The Daily Folio</b>
            <i>Guess the work in today’s parcel, the same for everyone</i>
          </span>
        </button>
        <button type="button" className="mw-dock-card" onClick={() => onPick("timeline")}>
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <line x1="4" y1="22" x2="56" y2="22" stroke="#5ec4b6" strokeWidth="2" />
            <rect x="6" y="10" width="12" height="24" fill="#f1e6cc" />
            <rect x="24" y="10" width="12" height="24" fill="#f1e6cc" />
            <rect x="42" y="10" width="12" height="24" fill="none" stroke="#5ec4b6" strokeDasharray="2 2" />
          </svg>
          <span>
            <span className="mw-kicker">EXPEDITION I{progress.best.timeline ? ` · BEST ${fmtNum(progress.best.timeline)}` : ""}</span>
            <b>The Timeline</b>
            <i>File as many works as you can before the lamp dies</i>
          </span>
        </button>
        <button type="button" className={`mw-dock-card${locked("map") ? " is-locked" : ""}`} onClick={() => onPick("map")} aria-disabled={locked("map")}>
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <g fill="#ebd09b">
              <rect x="4" y="2" width="14" height="8" />
              <rect x="23" y="2" width="14" height="8" />
              <rect x="42" y="2" width="14" height="8" />
            </g>
            <g fill="#f1e6cc">
              <rect x="2" y="17" width="8" height="8" />
              <rect x="12" y="17" width="8" height="8" />
              <rect x="21" y="17" width="8" height="8" />
              <rect x="31" y="17" width="8" height="8" />
              <rect x="40" y="17" width="8" height="8" />
              <rect x="50" y="17" width="8" height="8" />
            </g>
            <g fill="#c9bfae">
              <rect x="1" y="33" width="5" height="9" />
              <rect x="15" y="33" width="5" height="9" />
              <rect x="29" y="33" width="5" height="9" />
              <rect x="43" y="33" width="5" height="9" />
            </g>
          </svg>
          <span>
            <span className="mw-kicker">{locked("map") ? lockKicker("map") : `EXPEDITION II${progress.mapLevel ? ` · ${progress.mapLevel} MAPS SOLVED` : ""}`}</span>
            <b>The Map of Connections</b>
            <i>One movement: find its makers and their works</i>
          </span>
          {fresh("map") && <span className="mw-badge is-new">NEW</span>}
        </button>
        <button
          type="button"
          className={`mw-dock-card${locked("letters") ? " is-locked" : shunned ? " is-shut" : ""}`}
          style={{ borderColor: lettersWaiting && !shunned && !locked("letters") ? "#ebd09b" : undefined }}
          aria-disabled={locked("letters")}
          onClick={() => (locked("letters") ? onPick("letters") : shunned ? setNote(tier.line) : onPick("letters"))}
        >
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <rect x="4" y="6" width="52" height="34" fill="#efe4c4" stroke="#8a7456" />
            <path d="M4 6 L30 26 L56 6" fill="none" stroke="#8a7456" />
            <circle cx="30" cy="27" r="7" fill="#8c2323" stroke="#ebd09b" />
          </svg>
          <span>
            <span className="mw-kicker">{locked("letters") ? lockKicker("letters") : shunned ? "NO POST · UNDER A CLOUD" : `EXPEDITION III${progress.best.letters ? ` · BEST ${fmtNum(progress.best.letters)}` : ""}`}</span>
            <b>Patrons’ Letters</b>
            <i>{shunned ? "Mend the Home’s name on the Timeline or the Map" : "Hang an exhibition for each demanding guest"}</i>
          </span>
          {fresh("letters") ? <span className="mw-badge is-new">NEW</span> : lettersWaiting > 0 && !shunned && !locked("letters") && <span className="mw-badge">{lettersWaiting}</span>}
        </button>
      </div>
      {confirm && open && (
        <>
          <div className="mw-overlay" onClick={() => setConfirm(null)} />
          <div className="mw-dialog" role="alertdialog" aria-labelledby="mw-abandon-title" aria-describedby="mw-abandon-text" onKeyDown={(e) => e.key === "Escape" && setConfirm(null)}>
            <div className="mw-kicker">AN EVENING UNDER WAY</div>
            <h3 id="mw-abandon-title">Leave {MODE_NAME[open]} unfinished?</h3>
            <p id="mw-abandon-text">{ABANDON_COST[open]} Shall I clear it away and set out {MODE_NAME[confirm]}?</p>
            <div className="mw-dialog-foot">
              <button type="button" className="mw-btn-ghost" onClick={() => setConfirm(null)} ref={focusOnMount}>
                No, I'll carry on
              </button>
              <button
                type="button"
                className="mw-btn"
                onClick={() => {
                  const next = confirm;
                  setConfirm(null);
                  onAbandon(next);
                }}
              >
                Yes, clear it away
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
