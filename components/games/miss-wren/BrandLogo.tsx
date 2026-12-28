"use client";

// The Turbo Teapot Games logo: three stripes at speed, which turn out to be a teapot.

import React from "react";
import { BADGE_ART, BADGE_BOX, LOGO_ART, LOGO_BOX } from "./brand-art";

const NAME = "Turbo Teapot Games";

/** The badge, for small places. */
export function BrandSeal({ size = 44 }: { size?: number }) {
  const id = `tt-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return <svg width={size} height={size} viewBox={BADGE_BOX} role="img" aria-label={NAME} dangerouslySetInnerHTML={{ __html: BADGE_ART.replaceAll("tt-sun", id) }} />;
}

/**
 * intro: the stripes race in from the left, the spout and the lid land on them, the pot revs, lets off steam and drives away.
 * play: the finished logo; a click makes it do that again.
 */
export function BrandLogo({ intro = false, play = false }: { intro?: boolean; play?: boolean }) {
  const [runs, setRuns] = React.useState(intro ? 1 : 0);
  const art = <svg key={runs} className={`mw-tt${runs > 0 ? " is-run" : ""}`} viewBox={LOGO_BOX} role="img" aria-label={NAME} dangerouslySetInnerHTML={{ __html: LOGO_ART }} />;
  return play ? (
    <button type="button" className="mw-tt-btn" aria-label={`${NAME}: play the logo again`} onClick={() => setRuns((n) => n + 1)}>
      {art}
    </button>
  ) : (
    art
  );
}
