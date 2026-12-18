// POST /api/miss-wren/daily/start  { playerId }
// Opens today's parcel. Each browser gets one attempt a day. There is no clock, so a parcel opened
// and left can be taken up again: the browser keeps its guesses and sends them all at the end.

import { londonDate, folioNumber } from "@/components/games/miss-wren/folio";
import { TTL, json, keys, readBody, validPlayer } from "../../_lib/daily-server";
import { redis } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await readBody(request);
  const pid = body?.playerId;
  if (!validPlayer(pid)) return json({ error: "Unknown player." }, 400);
  const date = londonDate();
  const now = Date.now();
  try {
    const [set, done] = await redis([
      ["SET", keys.start(date, pid), now, "NX", "EX", TTL],
      ["GET", keys.done(date, pid)],
    ]);
    if (set !== "OK") {
      return json({ status: done ? "played" : "resume", date, number: folioNumber(date), result: done ? JSON.parse(String(done)) : null });
    }
    return json({ status: "ok", date, number: folioNumber(date) });
  } catch (e) {
    console.error("[miss-wren] start", e);
    return json({ error: "The post office is closed. Please try again later." }, 503);
  }
}
