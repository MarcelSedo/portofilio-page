"use client";

// The Wren Chronicle: one long illuminated story of British art. The prologue is painted from the start;
// each treasure a patron sends paints one more page. Pages not yet earned are sketched in pencil.

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CURIOS } from "./data";
import { ARCH, CHRONICLE, CHRONICLE_DEFS, type ChroniclePage } from "./chronicle-art";
import { focusOnMount } from "./kit";

export const isPainted = (page: ChroniclePage, owned: string[]) => page.treasure === null || owned.includes(page.treasure);
export const pageForTreasure = (id: string) => CHRONICLE.find((p) => p.treasure === id) ?? null;

/** One page of the Chronicle: gilt arch and paint, or a pencil sketch of what will be there. */
export function ChroniclePageArt({ page, painted, width, label = true }: { page: ChroniclePage; painted: boolean; width: number; label?: boolean }) {
  const html = useMemo(() => {
    const clip = `mwc-cl-${page.key}`;
    return painted
      ? `${CHRONICLE_DEFS}<path d="${ARCH}" fill="#d9a53a" transform="translate(-6 -6) scale(1.0545 1.048)" stroke="#1d1a14" stroke-width="2.4"/><clipPath id="${clip}"><path d="${ARCH}"/></clipPath><g clip-path="url(#${clip})">${page.art}</g><path d="${ARCH}" fill="none" stroke="#1d1a14" stroke-width="3"/>`
      : `${CHRONICLE_DEFS}<path d="${ARCH}" fill="#efe3c4"/><clipPath id="${clip}-p"><path d="${ARCH}"/></clipPath><g class="mwc-pencil" clip-path="url(#${clip}-p)">${page.art}</g><path d="${ARCH}" fill="none" stroke="#9c8e74" stroke-width="1.6" stroke-dasharray="4 4"/>`;
  }, [page, painted]);
  return (
    <svg
      className={`mwc-page${painted ? "" : " is-pencil"}`}
      width={width}
      viewBox="-8 -8 236 266"
      role={label ? "img" : undefined}
      aria-label={label ? `${page.title}, ${page.year}${painted ? "" : ", still in pencil"}` : undefined}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** The Chronicle, opened as a long strip with the chosen page shown large beneath it. */
export function TheChronicle({ owned, onClose, compact }: { owned: string[]; onClose: () => void; compact: boolean }) {
  const painted = CHRONICLE.filter((p) => isPainted(p, owned)).length;
  const lastPainted = [...CHRONICLE].reverse().find((p) => p.treasure && owned.includes(p.treasure)) ?? CHRONICLE[0];
  const [sel, setSel] = useState<ChroniclePage>(lastPainted);
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stripRef.current?.querySelector<HTMLElement>(`[data-key="${lastPainted.key}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "center" });
    // only when it opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const treasure = sel.treasure ? CURIOS.find((c) => c.id === sel.treasure) : null;
  const isOn = isPainted(sel, owned);
  return (
    <>
      <div className="mw-overlay" onClick={onClose} />
      <div className="mw-dialog mw-chronicle" role="dialog" aria-labelledby="mw-chr-title" onKeyDown={(e) => e.key === "Escape" && onClose()}>
        <header className="mw-chr-head">
          <div>
            <div className="mw-kicker">THE GALLERY · YOUR COLLECTION</div>
            <h3 id="mw-chr-title">The Wren Chronicle</h3>
            <p>Every treasure a patron sends paints one more page in a long story of British art.</p>
          </div>
          <div className="mw-chr-count">
            <span className="mw-kicker">PAGES PAINTED</span>
            <b>
              {painted} <small>of {CHRONICLE.length}</small>
            </b>
            <span className="mw-chr-bar" aria-hidden="true">
              {CHRONICLE.map((p) => (
                <i key={p.key} className={isPainted(p, owned) ? "is-on" : undefined} />
              ))}
            </span>
          </div>
        </header>
        <div className="mw-chr-strip" ref={stripRef} role="list" aria-label="The pages of the Chronicle">
          {CHRONICLE.map((p) => (
            <button
              key={p.key}
              type="button"
              role="listitem"
              data-key={p.key}
              className={`mw-chr-cell${sel.key === p.key ? " is-sel" : ""}`}
              onClick={() => setSel(p)}
              aria-label={`${p.title}, ${p.year}${isPainted(p, owned) ? "" : ", still in pencil"}`}
              aria-pressed={sel.key === p.key}
            >
              <ChroniclePageArt page={p} painted={isPainted(p, owned)} width={compact ? 118 : 150} label={false} />
              <span className="mw-chr-cap">
                {p.title} <i>{p.year}</i>
              </span>
            </button>
          ))}
        </div>
        <section className="mw-chr-detail" aria-live="polite">
          <ChroniclePageArt page={sel} painted={isOn} width={compact ? 200 : 230} />
          <div className="mw-chr-text">
            <span className={`mw-chr-tag${isOn ? "" : " is-pencil"}`}>{isOn ? (sel.treasure ? "PAINTED" : "THE PROLOGUE") : "STILL IN PENCIL"}</span>
            <h4>{sel.title}</h4>
            <div className="mw-chr-year">{sel.year}</div>
            {!sel.treasure ? (
              <p>Where the story begins: every keeper of the Home is given this page on their first evening.</p>
            ) : isOn && treasure ? (
              <p>
                Painted for <b>{treasure.name}</b> ({treasure.year}). {treasure.note}
              </p>
            ) : treasure ? (
              <p>
                Miss Wren has sketched it in. It will be painted when <b>{treasure.name}</b> comes to the Home: a perfect exhibition for a patron who writes by hand, or every fifth evening of work, may bring it.
              </p>
            ) : null}
          </div>
        </section>
        <div className="mw-dialog-foot">
          <span />
          <button type="button" className="mw-btn" onClick={onClose} ref={focusOnMount}>
            Close the Chronicle
          </button>
        </div>
      </div>
    </>
  );
}
