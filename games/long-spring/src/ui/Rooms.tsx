"use client";
import { watchPictures } from "../care";
import { useEffect, useRef, type ReactNode } from "react";
import { MONSTERS, type Look, type MonsterId, type Mount, type Rider } from "../config";
import { Slab } from "./Slab";
import { WHEN_FACE, faceStone, helpPicture, paintBeast, paintSmith, paintTurn } from "../menu/rooms";

/** a canvas that fills its box and is painted ten or thirty times a second, or once when the game is set to calm */
function Living({ paint, calm, fps = 30, className, dep }: { paint: (g: CanvasRenderingContext2D, w: number, h: number, t: number, still: boolean, scale: number) => void; calm: boolean; fps?: number; className?: string; dep?: unknown }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fn = useRef(paint);
  useEffect(() => {
    fn.current = paint;
  }, [paint]);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let raf = 0;
    let last = -1e9;
    let t = 0;
    const draw = (still: boolean) => {
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w || !h) return;
      const s = Math.min(2, (window.devicePixelRatio || 1) * 1.1);
      if (c.width !== Math.round(w * s) || c.height !== Math.round(h * s)) {
        c.width = Math.round(w * s);
        c.height = Math.round(h * s);
      }
      const g = c.getContext("2d")!;
      g.setTransform(s, 0, 0, s, 0, 0);
      g.clearRect(0, 0, w, h);
      fn.current(g, w, h, t, still, s);
    };
    const ro = new ResizeObserver(() => draw(calm));
    ro.observe(c);
    if (!calm) {
      const loop = (n: number) => {
        if (n - last >= 1000 / fps - 4) {
          t += Math.min(0.1, (n - last) / 1000);
          last = n;
          draw(false);
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    const unwatch = watchPictures(c, () => draw(calm));
    return () => {
      cancelAnimationFrame(raf);
      unwatch();
      ro.disconnect();
    };
  }, [calm, fps, dep]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

const nameOf = (id: MonsterId) => MONSTERS[id].name.replace(/^the /, "").replace(/^./, (c) => c.toUpperCase());

/** one king, seven faces: he stands in the light, the words are on the stone, his other faces look out below */
export function Beasts({ seen, killed, at, onAt, calm }: { seen: MonsterId[]; killed: MonsterId[]; at: number; onAt: (i: number) => void; calm: boolean }) {
  const [form, id] = WHEN_FACE[at];
  const m = MONSTERS[id];
  const known = seen.includes(id);
  return (
    <div className="ls-beastroom">
      <Living className="ls-beast-stage" fps={12} calm={calm} dep={`${at}${known}`} paint={(g, w, h, t, still) => paintBeast(g, w, h, t, still, form, known)} />
      <div className="ls-plate" aria-live="polite">
        <PlateSkin />
        <p className="ls-lab">
          {WHEN_FACE[at][2]} · {m.hp} {m.hp === 1 ? "blow" : "blows"}
          {killed.includes(id) ? " · brought down" : ""}
        </p>
        <h3 className="ls-plate-h">{known ? `The ${nameOf(id)}` : "Not met yet"}</h3>
        {known ? (
          <>
            <p>{m.lore}</p>
            <dl>
              <dt>How it hunts</dt>
              <dd>{m.danger}</dd>
              <dt>How to live</dt>
              <dd>{m.counter}</dd>
            </dl>
          </>
        ) : (
          <p>Something waits later in the night. In the Wild Hunt all of him is out at once; a face is known once you have met it.</p>
        )}
      </div>
      <div className="ls-faces" role="group" aria-label="His seven faces">
        {WHEN_FACE.map(([f, mid], i) => {
          const k = seen.includes(mid);
          return (
            <button key={mid} type="button" className="ls-face" aria-pressed={i === at} onClick={() => onAt(i)}>
              <Living calm dep={`${i === at}${k}`} paint={(g, w) => faceStone(g, w, f, i === at, k)} />
              <span>{k ? nameOf(mid) : <><span aria-hidden="true">?</span><span className="sr-only">Not met yet, {WHEN_FACE[i][2].toLowerCase()}</span></>}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}


const PlateSkin = () => <Slab seed={9} />;

/** the rider on her mount, on a turning stone */
export function Turntable({ rider, mount, look, locked, calm, label }: { rider: Rider; mount: Mount; look: Look; locked: boolean; calm: boolean; label: string }) {
  return (
    <div className="ls-turn" role="img" aria-label={label}>
      <Living calm={calm} fps={24} dep={`${rider.id}${mount.id}${JSON.stringify(look)}${locked}`} paint={(g, w, h, t, still) => paintTurn(g, w, h, t, still, rider.id, mount.id, look, locked)} />
    </div>
  );
}
export function Smith({ calm }: { calm: boolean }) {
  return <Living className="ls-smith" calm={calm} fps={10} paint={(g, w, h, t, still) => paintSmith(g, w, h, t, still)} />;
}

/** the book of how to play: a picture on the left leaf, the words on the right */
export function HelpBook({ title, picture, calm, children }: { title: string; picture: number; calm: boolean; children: ReactNode }) {
  return (
    <div className="ls-vellum">
      <Slab kind="vellum" />
      <div className="ls-vellum-l">
        <h3>{title}</h3>
        <Living calm={calm} fps={10} dep={picture} paint={(g, w, h, t, still) => helpPicture(g, w, h, t, still, picture)} />
      </div>
      <div className="ls-vellum-r" tabIndex={0} role="group" aria-label={title}>{children}</div>
    </div>
  );
}
