"use client";

import { useEffect, useRef } from "react";
import { DISCOVERIES, usePoints } from "./PointsProvider";

/**
 * The score in the header, and the quest log behind it. It only appears after the first find,
 * so a recruiter who just wants the CV never meets it. The total number of things to find is
 * never shown: you know there is more, not how much.
 */
export function QuestHud() {
  const { ready, hidden, total, found } = usePoints();
  const dialog = useRef<HTMLDialogElement>(null);

  if (!ready || hidden || found.length === 0) return null;
  // a list item of its own, so the header's list never holds an empty one
  return (
    <li>
      <button
        type="button"
        className="quest-hud"
        aria-haspopup="dialog"
        aria-label={`Quest log: ${total} points, ${found.length} ${found.length === 1 ? "discovery" : "discoveries"}`}
        onClick={() => dialog.current?.showModal()}
      >
        <span aria-hidden="true">✦ {total}</span>
      </button>
      <QuestLogDialog ref={dialog} />
    </li>
  );
}

function QuestLogDialog({ ref }: { ref: React.RefObject<HTMLDialogElement | null> }) {
  const { total, found, setHidden, reset } = usePoints();
  const have = new Set(found.map((d) => d.id));
  // a few nudges towards what is still out there (never the secret ones)
  const hints = DISCOVERIES.filter((d) => !have.has(d.id) && d.hint && !d.secret).slice(0, 3);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    // a click on the backdrop closes it
    const onClick = (e: MouseEvent) => {
      if (e.target === d) d.close();
    };
    d.addEventListener("click", onClick);
    return () => d.removeEventListener("click", onClick);
  }, [ref]);

  const close = () => ref.current?.close();

  return (
    <dialog ref={ref} className="quest-log" aria-labelledby="quest-log-title">
      <div className="quest-log-inner">
        <header className="quest-log-head">
          <h2 id="quest-log-title" className="quest-log-title">
            Quest log
          </h2>
          <button type="button" className="quest-log-close" aria-label="Close" onClick={close}>
            ×
          </button>
        </header>
        <p className="quest-log-total">
          <strong>{total}</strong> points · {found.length} {found.length === 1 ? "discovery" : "discoveries"} · more are hidden
        </p>

        <h3 className="quest-log-h3">Found</h3>
        <ul className="quest-log-list">
          {[...found].reverse().map((d) => (
            <li key={d.id}>
              <span className="quest-log-pts">{d.points > 0 ? `+${d.points}` : "✦"}</span>
              <span>
                <strong>{d.title}</strong>
                <span className="quest-log-msg">{d.message}</span>
              </span>
            </li>
          ))}
        </ul>

        {hints.length > 0 && (
          <>
            <h3 className="quest-log-h3">Still out there</h3>
            <ul className="quest-log-list is-hints">
              {hints.map((d) => (
                <li key={d.id}>
                  <span className="quest-log-pts" aria-hidden="true">
                    ???
                  </span>
                  <span className="quest-log-msg">{d.hint}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="quest-log-actions">
          <button type="button" className="btn-pixel" onClick={close} autoFocus>
            Back to the site
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              close();
              setHidden(true);
            }}
          >
            Hide the points
          </button>
          <button
            type="button"
            className="quest-log-reset"
            onClick={() => {
              if (window.confirm("Forget every discovery and start again?")) reset();
            }}
          >
            Start again
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** in the footer: brings the points back for someone who hid them */
export function QuestRestore() {
  const { ready, hidden, setHidden } = usePoints();
  if (!ready || !hidden) return null;
  return (
    <button type="button" className="quest-restore" onClick={() => setHidden(false)}>
      Show the quest log
    </button>
  );
}
