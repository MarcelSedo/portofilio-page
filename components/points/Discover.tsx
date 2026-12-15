"use client";

import { useEffect } from "react";
import { usePoints } from "./PointsProvider";

/** Drop into a page: the visit itself is the discovery (e.g. a game opened). Renders nothing. */
export function Discover({ id }: { id: string }) {
  const { ready, discover } = usePoints();
  useEffect(() => {
    if (ready) discover(id);
  }, [ready, discover, id]);
  return null;
}

/** Drop into a page: counts one more different thing of a kind (e.g. a note read). Renders nothing. */
export function CountVisit({ counter, item }: { counter: string; item: string }) {
  const { ready, count } = usePoints();
  useEffect(() => {
    if (ready) count(counter, item);
  }, [ready, count, counter, item]);
  return null;
}
