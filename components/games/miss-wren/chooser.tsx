"use client";

// The desk: where the evening's work is chosen. If an evening is already under way, it offers to carry on;
// starting something else abandons it, and Miss Wren says plainly what that will cost.

import React, { useEffect, useState } from "react";
import { LETTERS } from "./data";
import { folioNumber, londonDate } from "./folio";
import { eveningsUntil, fmtNum, modeOpen, type Mode, type Progress } from "./core";
import { POST_STOPS, patronRankFor, tierOf } from "./standing";
import { PATRONS, patronByName } from "./patrons";
import { WorkArt } from "./art";
import { ArchivePicture } from "./Archive";
import { PatronFigure, WrenPortrait } from "./scenes";
import { focusOnMount } from "./kit";

export const MODE_NAME: Record<Mode, string> = {
  daily: "The Daily Folio",
  timeline: "The Timeline",
  letters: "Patrons’ Letters",
  archive: "The Archive",
};

const ABANDON_COST: Record<Mode, string> = {
  daily: "Nothing is lost: your guesses are kept, and you can carry on unwrapping later today.",
  timeline: "The cards you have filed this evening will earn nothing.",
  letters: "Walking out on a patron is noticed: the Home's good name drops by 5, and tonight's letters earn nothing.",
  archive: "Nothing is lost: what you have filed stays filed, and its pieces are already in the Gallery.",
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
      letters: "Patrons write to a Home with a name. Give it a few more evenings, dear, and the post will start.",
    archive: "The Archive is through the back, dear. A couple of evenings here first, and then I shall trust you with the cabinet.",
  };
  const locked = (m: Mode) => !modeOpen(progress, m);
  // "new" only for a kind of work never tried, so players from before the locks don't see it
  const tried = (m: Mode) => (m === "letters" ? progress.letters.length > 0 || progress.best.letters > 0 : m === "archive" ? !!progress.archive?.filed.length : true);
  const fresh = (m: Mode) => !locked(m) && !tried(m) && !progress.seen.includes(`open-${m}`);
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
          <span>{note ?? (open ? `You left ${MODE_NAME[open]} half done, dear. It's waiting just as you left it.` : "Choose your work. Each kind earns puzzle pieces for the Gallery.")}</span>
        </p>
      </div>
      {open && (
        <button type="button" className="mw-chooser-continue" onClick={onContinue}>
          <span className="mw-kicker">AN EVENING UNDER WAY</span>
          <b>Carry on with {MODE_NAME[open]} →</b>
        </button>
      )}
      <div className="mw-dock mw-chooser-cards">
        <button type="button" className="mw-dock-card" onClick={() => onPick("timeline")}>
          <span className="mw-dock-pic is-fan">
            <WorkArt title="Pride and Prejudice" creator="Jane Austen" kind="book" />
            <WorkArt title="The Planets" creator="Gustav Holst" kind="music" />
            <WorkArt title="Macbeth" creator="William Shakespeare" kind="stage" />
          </span>
          <span>
            <span className="mw-kicker">EXPEDITION I{progress.best.timeline ? ` · BEST ${fmtNum(progress.best.timeline)}` : ""}</span>
            <b>The Timeline</b>
            <i>File as many works as you can before the lamp dies</i>
          </span>
        </button>
        <button
          type="button"
          className={`mw-dock-card${locked("letters") ? " is-locked" : shunned ? " is-shut" : ""}`}
          style={{ borderColor: lettersWaiting && !shunned && !locked("letters") ? "#ebd09b" : undefined }}
          aria-disabled={locked("letters")}
          onClick={() => (locked("letters") ? onPick("letters") : shunned ? setNote(tier.line) : onPick("letters"))}
        >
          <span className="mw-dock-pic is-post">
            <PatronFigure patron={PATRONS[0]} mood="cool" />
            <PatronFigure patron={PATRONS[8]} mood="cool" />
            <PatronFigure patron={PATRONS[7]} mood="cool" />
          </span>
          <span>
            <span className="mw-kicker">{locked("letters") ? lockKicker("letters") : shunned ? "NO POST · UNDER A CLOUD" : `EXPEDITION II${progress.best.letters ? ` · BEST ${fmtNum(progress.best.letters)}` : ""}`}</span>
            <b>Patrons’ Letters</b>
            <i>{shunned ? "Mend the Home’s name on the Timeline" : "Three works for a demanding guest, and more than one good answer"}</i>
          </span>
          {fresh("letters") ? <span className="mw-badge is-new">NEW</span> : lettersWaiting > 0 && !shunned && !locked("letters") && <span className="mw-badge">{lettersWaiting}</span>}
        </button>
        <button type="button" className={`mw-dock-card${locked("archive") ? " is-locked" : ""}`} aria-disabled={locked("archive")} onClick={() => onPick("archive")}>
          <span className="mw-dock-pic is-files">
            <ArchivePicture />
          </span>
          <span>
            <span className="mw-kicker">{locked("archive") ? lockKicker("archive") : `NO CLOCK${progress.archive?.filed.length ? ` · ${fmtNum(progress.archive.filed.length)} BROUGHT HOME` : ""}`}</span>
            <b>The Archive</b>
            <i>Unwrap a work, look it up and put it in its folder, in your own time</i>
          </span>
          {fresh("archive") && <span className="mw-badge is-new">NEW</span>}
        </button>
        <button type="button" className={`mw-dock-card mw-dock-daily${dailySoon ? " is-locked is-soon" : dailyDone ? " is-done" : ""}`} onClick={() => onPick("daily")} aria-disabled={dailySoon || undefined}>
          <span className="mw-dock-pic">
            <svg viewBox="0 0 240 180" aria-hidden="true">
              <ellipse cx="120" cy="164" rx="92" ry="9" opacity=".4" />
              <path d="M40 46 L200 40 L206 156 L46 164Z" fill="#c69a5f" stroke="#5e3f1c" strokeWidth="2.5" />
              <path d="M40 46 L200 40 L186 62 L56 68Z" fill="#dbb47c" stroke="#5e3f1c" strokeWidth="1.5" />
              <path d="M56 68 L62 163 M186 62 L190 157" stroke="#9c7440" strokeWidth="1.5" />
              <path d="M116 43 L124 160 M42 104 L204 97" stroke="#8c2323" strokeWidth="6" />
              <path d="M118 98 C92 66 76 88 118 100 C160 66 170 92 120 100 M118 100 L100 124 M120 100 L140 122" fill="none" stroke="#a83a32" strokeWidth="5" strokeLinecap="round" />
              <path d="M136 112 L190 108 L192 142 L139 147Z" fill="#f4ead2" stroke="#8a7456" />
              <text x="165" y="136" textAnchor="middle" fontSize="24" fontWeight="700" fill="#22190f" style={{ fontFamily: "var(--display)" }}>
                {folioNumber(today)}
              </text>
            </svg>
          </span>
          <span>
            <span className="mw-kicker">{dailySoon ? "SOON · NOT OPEN YET" : dailyDone ? "OPENED TODAY ✓ · SEE THE BOARD" : "A NEW PARCEL TODAY · ONE ATTEMPT"}</span>
            <b>The Daily Folio</b>
            <i>Guess the work in today’s parcel, the same for everyone</i>
          </span>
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
