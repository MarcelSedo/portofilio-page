import { memo } from "react";
import type { Kind } from "@/content/games/britain";
import { cardArt } from "./cardArt";
import type { Motif } from "./poster";

export const Poster = memo(function Poster({ id, kind, motif }: { id: string; kind: Kind; motif?: Motif }) {
  const rects = cardArt(id, kind, motif);
  return (
    <svg
      className={`tt-poster is-${kind}`}
      viewBox="0 0 120 75"
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
    </svg>
  );
});