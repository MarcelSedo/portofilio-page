"use client";

// The treasure cabinet: things of British culture that grateful patrons send to the Home,
// and the little ceremony when a new one arrives.

import { focusOnMount } from "./kit";
import { ChroniclePageArt, pageForTreasure } from "./chronicle";
import React from "react";
import type { Curio } from "./data";
import { CurioIconSvg } from "./parts";
import { BrandLogo } from "./BrandLogo";

const ANNOUNCE = [
  "Well, well. Look what the carriage brought. Fetch my brushes.",
  "Gloves on, dear. And then the gold leaf.",
  "I had to sit down. Then I painted a page.",
  "A gift, dear, and a handsome one. The Chronicle grows.",
];

/** Miss Wren announces a new treasure, and the page of the Chronicle it paints. */
export function TreasureAnnounce({ treasure, onClose }: { treasure: Curio; onClose: () => void }) {
  const line = ANNOUNCE[treasure.id.length % ANNOUNCE.length];
  const page = pageForTreasure(treasure.id);
  return (
    <>
      <div className="mw-overlay mw-overlay-deep" onClick={onClose} />
      <div className="mw-dialog mw-announce" role="dialog" aria-labelledby="mw-announce-title" onKeyDown={(e) => e.key === "Escape" && onClose()}>
        <div className="mw-announce-rays" aria-hidden="true" />
        <div className="mw-kicker">A TREASURE, AND A NEW PAGE FOR THE CHRONICLE</div>
        <div className="mw-announce-art">
          {page ? <ChroniclePageArt page={page} painted width={170} /> : <CurioIconSvg icon={treasure.icon} size={150} />}
        </div>
        <h3 id="mw-announce-title">{page ? page.title : treasure.name}</h3>
        <div className="mw-announce-year">{page ? `${page.year} · for ${treasure.name}` : treasure.year}</div>
        <p className="mw-announce-note">{treasure.note}</p>
        <p className="mw-announce-wren">
          <span>Miss Wren:</span> “{line}”
        </p>
        <button type="button" className="mw-btn" onClick={onClose} ref={focusOnMount}>
          Paint it into the Chronicle
        </button>
      </div>
    </>
  );
}

/** The title card shown when the game opens, once per visit. Behind it the Study is already alive. */
export function TitleScreen({ onEnter, logo }: { onEnter: (withSound: boolean) => void; logo: React.ReactNode }) {
  // The Šedo & Sons crest comes first: a few seconds, or a click, and then the bell.
  const [brand, setBrand] = React.useState(true);
  React.useEffect(() => {
    const t = window.setTimeout(() => setBrand(false), 4500);
    return () => window.clearTimeout(t);
  }, []);
  if (brand) {
    return (
      <button type="button" className="mw-brand" aria-label="Continue" onClick={() => setBrand(false)}>
        <BrandLogo />
        <span className="mw-brand-hint">Click to continue</span>
      </button>
    );
  }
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
