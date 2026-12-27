"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { COMPACT_BELOW, STAGE_H, STAGE_W, type DragApi } from "./core";

/** Scales the fixed 1440 x 900 stage into its container, or switches to the narrow layout. In full screen the stage fills the window. */
export function useFit(full = false) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [fit, setFit] = useState({ scale: 1, x: 0, y: 0, compact: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const compact = w < COMPACT_BELOW;
      // whatever stands above the game (a site header, a margin) takes its height from the window,
      // so that the whole room is on screen when the page opens, down to the edge of the desk
      const above = Math.min(200, Math.max(0, el.getBoundingClientRect().top + window.scrollY));
      const room = Math.max(420, window.innerHeight - above - 8);
      const h = compact ? 0 : full ? el.clientHeight || window.innerHeight : Math.min(room, w * (STAGE_H / STAGE_W));
      const scale = Math.min(w / STAGE_W, (h || 1) / STAGE_H);
      setFit({ scale, x: (w - STAGE_W * scale) / 2, y: full && !compact ? Math.max(0, (h - STAGE_H * scale) / 2) : 0, compact });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [full]);
  return { ref, fit };
}

/** Calls `tick` every `ms` (once a second by default) while `running` is true. The latest callback is always used. */
export function useTicker(running: boolean, tick: () => void, ms = 1000) {
  const cb = useRef(tick);
  cb.current = tick;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => cb.current(), ms);
    return () => window.clearInterval(id);
  }, [running, ms]);
}

interface DragState {
  key: string;
  label: string;
  onDrop: (target: string) => void;
  x: number;
  y: number;
  sx: number;
  sy: number;
  moved: boolean;
}

/**
 * Pointer-based drag and drop for the desktop stage. Works with mouse, pen and touch,
 * in every browser, and does not depend on HTML5 drag events.
 * Drop targets are any elements with a data-drop attribute.
 */
export function useDrag(toStage: (x: number, y: number) => { x: number; y: number }, enabled: boolean) {
  const [state, setState] = useState<DragState | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const dropped = useRef(false);

  const start = useCallback<DragApi["start"]>(
    (e, key, label, onDrop) => {
      if (!enabled || e.button !== 0) return;
      const p = toStage(e.clientX, e.clientY);
      setState({ key, label, onDrop, x: p.x, y: p.y, sx: e.clientX, sy: e.clientY, moved: false });
    },
    [enabled, toStage]
  );

  useEffect(() => {
    if (!state) return;
    const find = (x: number, y: number) => {
      for (const el of document.elementsFromPoint(x, y)) {
        const t = (el as HTMLElement).closest?.("[data-drop]") as HTMLElement | null;
        if (t && !t.classList.contains("is-dragging")) return t.dataset.drop ?? null;
      }
      return null;
    };
    const far = (e: PointerEvent) => Math.hypot(e.clientX - state.sx, e.clientY - state.sy) > 6;
    const move = (e: PointerEvent) => {
      const p = toStage(e.clientX, e.clientY);
      const moved = state.moved || far(e);
      setState((d) => (d ? { ...d, x: p.x, y: p.y, moved } : d));
      if (moved) setOver(find(e.clientX, e.clientY));
    };
    const up = (e: PointerEvent) => {
      if (state.moved || far(e)) {
        const target = find(e.clientX, e.clientY);
        if (target) state.onDrop(target);
        dropped.current = true;
        window.setTimeout(() => (dropped.current = false), 0);
      }
      setState(null);
      setOver(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [state, toStage]);

  const api: DragApi = {
    start,
    over,
    dragging: state?.moved ? state.key : null,
    justDropped: () => dropped.current,
  };
  const ghost = state?.moved ? { x: state.x, y: state.y, label: state.label } : null;
  return { api, ghost };
}

export type { RPointerEvent };
