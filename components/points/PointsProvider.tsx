"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import registry from "@/content/discoveries.json";

/**
 * Points for finding things. Each discovery in content/discoveries.json scores once; nothing
 * scores twice, so clicking about gets you nowhere: you have to look.
 *
 * Components only know an id:
 *   const { discover, count } = usePoints();
 *   discover("folk-elf");            // the elf was found
 *   count("notes", slug);            // one more different note read (for "read 3 notes")
 * Code outside React (the console quest, a game) can fire a window event instead:
 *   emitDiscover("console-riddle");
 *
 * Kept in localStorage, read only after mount (no hydration mismatch). No server, no tracking.
 */

export type Discovery = {
  id: string;
  points: number;
  title: string;
  message: string;
  hint?: string;
  /** awarded once all of these are found */
  requires?: string[];
  /** awarded when `at` different things of this kind were counted */
  counter?: string;
  at?: number;
  /** never hinted at in the quest log */
  secret?: boolean;
};

export const DISCOVERIES: Discovery[] = (registry as { discoveries: Discovery[] }).discoveries;
const byId = new Map(DISCOVERIES.map((d) => [d.id, d]));

type Saved = { found: string[]; counters: Record<string, string[]>; hidden: boolean };
const KEY = "marcel-quest-v1";
const EVENT = "marcel:discover";

type PointsState = {
  /** false until localStorage has been read */
  ready: boolean;
  total: number;
  found: Discovery[];
  /** the player turned the whole thing off */
  hidden: boolean;
  setHidden: (h: boolean) => void;
  discover: (id: string) => void;
  count: (counter: string, key: string) => void;
  reset: () => void;
  /** the toast now showing */
  toast: Discovery | null;
  dismissToast: () => void;
};

const PointsContext = createContext<PointsState | null>(null);

/** for code outside React: the provider listens for this */
export function emitDiscover(id: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
}

export function PointsProvider({ children }: { children: React.ReactNode }) {
  const [saved, setSaved] = useState<Saved>({ found: [], counters: {}, hidden: false });
  const [ready, setReady] = useState(false);
  const [queue, setQueue] = useState<Discovery[]>([]);
  // the latest state for callbacks fired in a burst (several discoveries in one tick)
  const live = useRef(saved);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Saved>;
        const next = { found: s.found ?? [], counters: s.counters ?? {}, hidden: !!s.hidden };
        live.current = next;
        setSaved(next);
      }
    } catch {
      /* private mode, or a broken value: start afresh */
    }
    setReady(true);
  }, []);

  const commit = useCallback((next: Saved, fresh: Discovery[]) => {
    live.current = next;
    setSaved(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage full or blocked: points just won't outlive the visit */
    }
    if (fresh.length && !next.hidden) setQueue((q) => [...q, ...fresh]);
  }, []);

  /** find `ids`, then anything that is now complete because of them (sets of finds, counters) */
  const award = useCallback(
    (ids: string[], counters = live.current.counters) => {
      const found = new Set(live.current.found);
      const fresh: Discovery[] = [];
      const add = (id: string) => {
        const d = byId.get(id);
        if (!d || found.has(id)) return;
        found.add(id);
        fresh.push(d);
      };
      ids.forEach(add);
      // composite and counted discoveries, until nothing more falls into place
      let more = true;
      while (more) {
        more = false;
        for (const d of DISCOVERIES) {
          if (found.has(d.id)) continue;
          const done =
            (d.requires && d.requires.every((r) => found.has(r))) ||
            (d.counter && d.at && (counters[d.counter]?.length ?? 0) >= d.at);
          if (done) {
            add(d.id);
            more = true;
          }
        }
      }
      if (fresh.length || counters !== live.current.counters) commit({ ...live.current, found: [...found], counters }, fresh);
    },
    [commit],
  );

  const discover = useCallback((id: string) => ready && award([id]), [ready, award]);

  const count = useCallback(
    (counter: string, key: string) => {
      if (!ready) return;
      const have = live.current.counters[counter] ?? [];
      if (have.includes(key)) return;
      award([], { ...live.current.counters, [counter]: [...have, key] });
    },
    [ready, award],
  );

  // the bridge for code outside React
  useEffect(() => {
    const on = (e: Event) => discover(String((e as CustomEvent).detail));
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [discover]);

  // the CV, wherever its link is: one listener for all of them
  useEffect(() => {
    const on = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href$='.pdf']");
      if (a && /CV/i.test(a.getAttribute("href") ?? "")) discover("cv-download");
    };
    document.addEventListener("click", on);
    return () => document.removeEventListener("click", on);
  }, [discover]);

  // a small one for visitors who come at night
  useEffect(() => {
    if (!ready) return;
    const h = new Date().getHours();
    if (h >= 0 && h < 5) discover("night-owl");
  }, [ready, discover]);

  const value = useMemo<PointsState>(() => {
    const found = saved.found.map((id) => byId.get(id)).filter((d): d is Discovery => !!d);
    return {
      ready,
      total: found.reduce((n, d) => n + d.points, 0),
      found,
      hidden: saved.hidden,
      setHidden: (hidden) => {
        commit({ ...live.current, hidden }, []);
        if (hidden) setQueue([]);
      },
      discover,
      count,
      reset: () => {
        setQueue([]);
        commit({ found: [], counters: {}, hidden: false }, []);
      },
      toast: queue[0] ?? null,
      dismissToast: () => setQueue((q) => q.slice(1)),
    };
  }, [saved, ready, discover, count, commit, queue]);

  return <PointsContext.Provider value={value}>{children}</PointsContext.Provider>;
}

export function usePoints() {
  const ctx = useContext(PointsContext);
  if (!ctx) throw new Error("usePoints must be used inside <PointsProvider>");
  return ctx;
}
