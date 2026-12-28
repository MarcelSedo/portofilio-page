"use client";

// Two ceremonies: the title card when the game opens, and the crate when a patron sends a new painting.

import { WrenCameo } from "./scenes";
import { focusOnMount } from "./kit";
import React from "react";
import { paintingUrl, type Painting } from "./data";
import { BrandLogo } from "./BrandLogo";

/** A crate has come: the painting itself, whole for a moment before it goes to pieces. */
export function PaintingAnnounce({ painting, failed, onLook, onClose }: { painting: Painting; failed: boolean; onLook: () => void; onClose: () => void }) {
  return (
    <>
      <div className="mw-overlay mw-overlay-deep" onClick={onClose} />
      <div className="mw-dialog mw-announce" role="dialog" aria-labelledby="mw-announce-title" onKeyDown={(e) => e.key === "Escape" && onClose()}>
        <div className="mw-announce-rays" aria-hidden="true" />
        <div className="mw-kicker">A CRATE HAS COME · A NEW PAINTING FOR THE GALLERY</div>
        <div className="mw-announce-art">
          {failed ? (
            <span className="mw-announce-pic" style={{ width: 240, height: 200, background: `linear-gradient(${painting.tint.join(",")})` }} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- the itch build serves plain files from a folder
            <img className="mw-announce-pic" src={paintingUrl(painting, 800)} alt={`${painting.title} by ${painting.artist}`} />
          )}
        </div>
        <h3 id="mw-announce-title">{painting.title}</h3>
        <div className="mw-announce-by">
          {painting.artist}, {painting.year}
        </div>
        <p className="mw-announce-wren">
          <span>Miss Wren:</span> “{painting.note}”
        </p>
        <div className="mw-announce-go">
          <button type="button" className="mw-btn-ghost" onClick={onClose}>
            Later
          </button>
          <button type="button" className="mw-btn" onClick={onLook} ref={focusOnMount}>
            Put it on the easel
          </button>
        </div>
      </div>
    </>
  );
}

/** The title card shown when the game opens, once per visit. Behind it the Study is already alive. */
export function TitleScreen({ onEnter, logo }: { onEnter: (withSound: boolean) => void; logo: React.ReactNode }) {
  // The Turbo Teapot logo comes first: the stripes race in and turn into a teapot. A few seconds, or a click, and then the bell.
  const [brand, setBrand] = React.useState(true);
  React.useEffect(() => {
    const t = window.setTimeout(() => setBrand(false), 4550);
    return () => window.clearTimeout(t);
  }, []);
  if (brand) {
    return (
      <button type="button" className="mw-brand" aria-label="Continue" onClick={() => setBrand(false)}>
        <BrandLogo intro />
        <span className="mw-brand-hint">Click to continue</span>
      </button>
    );
  }
  return (
    <div className="mw-title" role="dialog" aria-modal="true" aria-labelledby="mw-title-h">
      <div className="mw-title-card">
        <div className="mw-title-cameo">
          <WrenCameo />
        </div>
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
