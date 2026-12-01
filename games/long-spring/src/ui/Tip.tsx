"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** a tooltip that is never cut off by a scrolling panel: drawn over everything, next to what it explains.
 *  The words are also in the page (hidden), so a screen reader hears them with the control. */
export function Tip({ body, children, className }: { body: ReactNode; children: (describedBy: string) => ReactNode; className?: string }) {
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<{ x: number; y: number; below: boolean; host: Element } | null>(null);
  const open = () => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const below = r.top < 140;
    setAt({ x: Math.max(140, Math.min(window.innerWidth - 140, r.left + r.width / 2)), y: below ? r.bottom + 8 : r.top - 8, below, host: el.closest(".ls") ?? document.body });
  };
  const close = () => setAt(null);
  return (
    <span ref={ref} className={`ls-tipwrap ${className ?? ""}`} onMouseEnter={open} onMouseLeave={close} onFocus={open} onBlur={close}>
      {children(id)}
      <span id={id} className="sr-only">
        {body}
      </span>
      {at &&
        createPortal(
          <span className={`ls-tip is-float${at.below ? " is-below" : ""}`} style={{ left: at.x, top: at.y }} aria-hidden="true">
            {body}
          </span>,
          at.host,
        )}
    </span>
  );
}
