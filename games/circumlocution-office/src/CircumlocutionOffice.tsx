"use client";

/**
 * The Circumlocution Office, a game after Charles Dickens.
 * A thin React shell: the game itself is plain JavaScript in ./engine, mounted into one <div>
 * and stopped again when the page goes away. Styles and pictures are bundled by Next.
 */
import { useEffect, useRef, useState } from "react";
import { ASSETS } from "./assets";
import { startGame } from "./engine/game";
import "./styles/office.css";

export type CircumlocutionOfficeProps = {
  /** where "Leave the Office" goes (the host site) */
  exitHref?: string;
  exitLabel?: string;
};

export function CircumlocutionOffice({ exitHref = "/", exitLabel = "Back to the site" }: CircumlocutionOfficeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!ref.current) return;
    return startGame(ref.current, ASSETS, { exitHref, exitLabel, restart: () => setRun((n) => n + 1) });
  }, [exitHref, exitLabel, run]);

  return (
    <div
      ref={ref}
      className="cof-root"
      role="application"
      aria-label="The Circumlocution Office, a game. Arrow keys to walk, up to open doors, number keys to choose."
    />
  );
}
