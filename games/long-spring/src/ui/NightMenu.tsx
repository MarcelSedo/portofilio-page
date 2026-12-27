"use client";
import { watchPictures } from "../care";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { ITEMS, createNight, layoutOf, type NightItem, type NightLayout } from "../menu/wheel";
import { CARD, paintCard } from "../menu/cards";

export type NightView = "menu" | "cards" | "room";
export type { NightItem, NightLayout };

/** the moving picture behind every page of the menu; hidden from screen readers */
export function NightScene({ view, sel, shut, calm, onLayout }: { view: NightView; sel: NightItem; shut: string; calm: boolean; onLayout: (l: NightLayout) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<ReturnType<typeof createNight> | null>(null);
  const cb = useRef(onLayout);
  useEffect(() => {
    cb.current = onLayout;
  }, [onLayout]);
  useEffect(() => {
    if (!ref.current) return;
    const n = createNight(ref.current, { calm, onLayout: (l: NightLayout) => cb.current(l) });
    api.current = n;
    return () => {
      n.destroy();
      api.current = null;
    };
    // the scene lives as long as the menu does; everything else is told to it below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    api.current?.set({ view, sel, calm, shut: shut ? shut.split(",") : [] });
  }, [view, sel, calm, shut]);
  return <canvas ref={ref} className="ls-night-scene" aria-hidden="true" />;
}

/** the first page: the name of the game and seven standing stones */
export function NightTitle({ layout, sel, onSel, onPick, hints, shut, from, headRef }: {
  layout: NightLayout; sel: NightItem; onSel: (i: NightItem) => void; onPick: (i: NightItem) => void;
  hints: Record<NightItem, string>; shut: Partial<Record<NightItem, string>>; from: NightItem | null; headRef: RefObject<HTMLHeadingElement | null>;
}) {
  const box = useRef<HTMLElement>(null);
  const h1 = useRef<HTMLHeadingElement>(null);
  const { u } = layout;
  useEffect(() => {
    // back from a page: the stone it was opened from has the focus again
    const el = from && box.current?.querySelector<HTMLElement>(`[data-item="${from}"]`);
    headRef.current = (el as HTMLHeadingElement | null) ?? h1.current;
    headRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const key = (e: React.KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowDown: layout.tall ? 2 : 1, ArrowLeft: -1, ArrowUp: layout.tall ? -2 : -1 }[e.key];
    const all = [...(box.current?.querySelectorAll<HTMLElement>("[data-item]") ?? [])];
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (!d || at < 0) return;
    e.preventDefault();
    all[Math.max(0, Math.min(all.length - 1, at + d))].focus();
  };
  return (
    <div className="ls-nm">
      <h1 id="ls-title" ref={h1} tabIndex={-1} className="ls-nm-h1" style={{ top: layout.title * u, fontSize: Math.min((layout.tall ? 50 : 58) * u, (layout.W * u) / 9.2) }}>
        The Long Spring
      </h1>
      <nav ref={box} aria-labelledby="ls-title" onKeyDown={key}>
        {ITEMS.map((it, i) => {
          const s = layout.stones[i];
          return (
            <button
              key={it.id}
              type="button"
              data-item={it.id}
              className="ls-nm-stone"
              style={{ left: s.x * u, top: s.y * u, width: s.w * u, height: s.h * u }}
              aria-disabled={shut[it.id] ? true : undefined}
              aria-describedby="ls-nm-hint"
              onPointerEnter={(e) => e.pointerType !== "touch" && onSel(it.id)}
              onFocus={() => onSel(it.id)}
              onClick={() => {
                onSel(it.id);
                if (!shut[it.id]) onPick(it.id);
              }}
            >
              {it.name}
            </button>
          );
        })}
      </nav>
      <p id="ls-nm-hint" className="ls-nm-hint" style={{ top: layout.hint * u, fontSize: Math.max(15, 21 * u) }}>
        {shut[sel] ?? hints[sel]}
      </p>
    </div>
  );
}

export type RideCard = { id: string; name: string; sub: string; note?: string; onPick: () => void; dialog?: boolean };

/** the second page: three painted cards. A card wakes when it is pointed at, focused, or (on a phone) swiped to the middle */
export function RideCards({ layout, cards, calm, onBack, headRef }: { layout: NightLayout; cards: RideCard[]; calm: boolean; onBack: () => void; headRef: RefObject<HTMLHeadingElement | null> }) {
  const w = layout.W * layout.u;
  const h = layout.H * layout.u;
  const tall = layout.tall;
  const k = tall ? Math.min(1.15, (h - 186) / CARD.h, (w - 76) / CARD.w) : Math.min(1.5, (h - 158) / CARD.h, (w - 40) / (CARD.w * 3 + 120));
  const [hot, setHot] = useState(tall ? 0 : -1);
  const list = useRef<HTMLUListElement>(null);
  const st = useRef(cards.map((_, i) => ({ h: 0, t: 3 + i, px: 0, py: 0, tx: 0, ty: 0, dirty: true })));
  const hotRef = useRef(hot);
  useEffect(() => {
    hotRef.current = hot;
  }, [hot]);
  useEffect(() => {
    const cvs = [...(list.current?.querySelectorAll("canvas") ?? [])];
    const s = Math.min(2.2, k * Math.min(2, window.devicePixelRatio || 1));
    cvs.forEach((c) => {
      c.width = Math.round(CARD.w * s);
      c.height = Math.round(CARD.h * s);
    });
    st.current.forEach((x) => (x.dirty = true));
    let raf = 0;
    let last = 0;
    const loop = (n: number) => {
      const dt = Math.min(0.05, (n - last) / 1000 || 0);
      last = n;
      st.current.forEach((x, i) => {
        const on = hotRef.current === i;
        const was = x.h;
        const wasP = Math.abs(x.px) + Math.abs(x.py);
        x.h = calm ? (on ? 1 : 0) : Math.max(0, Math.min(1, x.h + (on ? dt / 1.15 : -dt / 0.5)));
        if (!calm && (on || x.h > 0)) x.t += dt * (on ? 1 : 0.4);
        x.px += ((on && !calm ? x.tx : 0) - x.px) * Math.min(1, dt * 6);
        x.py += ((on && !calm ? x.ty : 0) - x.py) * Math.min(1, dt * 6);
        const c = cvs[i];
        if (!c || !(x.dirty || was !== x.h || (!calm && x.h > 0) || wasP > 0.004)) return;
        x.dirty = false;
        if (!calm) c.parentElement!.style.transform = `translateY(${-10 * Math.min(1, x.h * 3)}px) rotateY(${x.px * 7}deg) rotateX(${-x.py * 5}deg)`;
        const g = c.getContext("2d")!;
        g.setTransform(s, 0, 0, s, 0, 0);
        g.clearRect(0, 0, CARD.w, CARD.h);
        paintCard(g, i, x.t, x.h, -x.px, -x.py, s, calm);
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    document.fonts?.load?.('30px "LS Uncial"').then(() => st.current.forEach((x) => (x.dirty = true)));
    const unwatch = watchPictures(null, () => st.current.forEach((x) => (x.dirty = true)));
    return () => {
      cancelAnimationFrame(raf);
      unwatch();
    };
  }, [k, calm]);
  return (
    <div className={`ls-cards${tall ? " is-tall" : ""}`} style={{ "--k": k } as CSSProperties}>
      <h2 className="ls-room-h" ref={headRef} tabIndex={-1}>
        How will you ride?
      </h2>
      <ul
        ref={list}
        onScroll={(e) => {
          if (!tall) return;
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / ((el.scrollWidth - el.clientWidth) / (cards.length - 1) || 1));
          if (i !== hotRef.current) setHot(i);
        }}
      >
        {cards.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              className={`ls-card${hot === i ? " is-hot" : hot >= 0 ? " is-dim" : ""}`}
              aria-haspopup={c.dialog ? "dialog" : undefined}
              onPointerEnter={(e) => e.pointerType !== "touch" && setHot(i)}
              onPointerLeave={(e) => e.pointerType !== "touch" && document.activeElement !== e.currentTarget && setHot(-1)}
              onPointerMove={(e) => {
                const b = e.currentTarget.getBoundingClientRect();
                st.current[i].tx = ((e.clientX - b.left) / b.width) * 2 - 1;
                st.current[i].ty = ((e.clientY - b.top) / b.height) * 2 - 1;
              }}
              onFocus={() => setHot(i)}
              onBlur={() => !tall && setHot((x) => (x === i ? -1 : x))}
              onKeyDown={(e) => {
                const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
                if (!d) return;
                e.preventDefault();
                list.current?.querySelectorAll<HTMLElement>("button")[(i + d + cards.length) % cards.length].focus();
              }}
              onClick={c.onPick}
            >
              <canvas aria-hidden="true" />
              <span className="ls-card-txt">
                <span className="ls-card-name">{c.name}</span>
                <span className="ls-card-sub">{c.sub}</span>
              </span>
              {c.note && <span className="ls-card-note">{c.note}</span>}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="ls-back" onClick={onBack}>
        Back to the stones
      </button>
    </div>
  );
}
export { layoutOf };
