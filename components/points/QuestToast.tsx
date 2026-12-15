"use client";

import { useEffect, useRef, useState } from "react";
import { usePoints } from "./PointsProvider";

/**
 * "+10 · The elf on the upper branch": a small pixel bubble for each discovery, one at a time.
 * It is read out by screen readers (a polite live region that is always in the page), never takes
 * focus, sits away from the controls, waits while hovered or focused, and closes with × or Esc.
 */
const SHOW_MS = 5200;

export function QuestToast() {
  const { toast, dismissToast } = usePoints();
  const [held, setHeld] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!toast || held) return;
    const t = window.setTimeout(dismissToast, SHOW_MS);
    return () => window.clearTimeout(t);
  }, [toast, held, dismissToast]);

  useEffect(() => {
    if (!toast) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && document.activeElement === closeRef.current) dismissToast();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [toast, dismissToast]);

  return (
    <div className="quest-toast-region" aria-live="polite" aria-atomic="true">
      {toast && (
        <div
          key={toast.id}
          className="quest-toast"
          onMouseEnter={() => setHeld(true)}
          onMouseLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          <p className="quest-toast-points">
            {toast.points > 0 ? (
              <>
                +{toast.points}
                <span className="sr-only"> points:</span>
              </>
            ) : (
              <span aria-hidden="true">✦</span>
            )}
          </p>
          <div className="quest-toast-text">
            <p className="quest-toast-title">{toast.title}</p>
            <p className="quest-toast-msg">{toast.message}</p>
          </div>
          <button ref={closeRef} type="button" className="quest-toast-close" aria-label="Close" onClick={dismissToast}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}
