// GET /api/miss-wren/daily/board?date=YYYY-MM-DD&playerId=…
// Today's top twenty, the player's own place and their streak. Defaults to today in London.

import { londonDate } from "@/components/games/miss-wren/folio";
import { board, json, keys, validDate, validPlayer } from "../../_lib/daily-server";
import { redis } from "../../_lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = url.searchParams.get("date") ?? londonDate();
  const pid = url.searchParams.get("playerId") ?? undefined;
  if (!validDate(date)) return json({ error: "Bad date." }, 400);
  try {
    const b = await board(date, validPlayer(pid) ? pid : undefined);
    let streak = 0;
    if (validPlayer(pid)) {
      const [s] = await redis([["HMGET", keys.player(pid), "streak", "last"]]);
      const [st, last] = (s as (string | null)[]) ?? [];
      streak = last === date || last === new Date(Date.parse(`${date}T12:00:00Z`) - 86400000).toISOString().slice(0, 10) ? Number(st ?? 0) : 0;
    }
    return json({ ...b, streak });
  } catch (e) {
    console.error("[miss-wren] board", e);
    return json({ error: "The post office is closed. Please try again later." }, 503);
  }
}
