export type StartOptions = {
  /** where "Leave the Office" goes (the host site) */
  exitHref?: string;
  exitLabel?: string;
  /** called by "Start again" instead of reloading the page */
  restart?: () => void;
  /** exposes window.__CO for automated tests */
  debug?: boolean;
};
/** Mounts the game into `root`; returns a function that stops and removes it. */
export function startGame(root: HTMLElement, assets: Record<string, string>, opts?: StartOptions): () => void;
