// POST /api/miss-wren/daily/submit  { playerId, date, nickname, events }
// The browser sends its moves, not its score. The server deals the same cards, replays the moves,
// checks the timing against the moment the lamp was lit and only then writes the score.

import { DAILY_SECONDS, checkNickname, previousDate, simulateDaily, type DailyEvent } from "@/components/games/miss-wren/folio";
import { TTL, board, deckFor, encodeScore, json, keys, readBody, validDate, validPlayer } from "../../_lib/daily-server";
import { redis } from "../../_lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Network and rendering slack, in seconds. */
const LATE = 25;
const EARLY = 4;

export async function POST(request: Request) {
  const body = await readBody(request, 40000);
  if (!body) return json({ error: "Unreadable request." }, 400);
  const { playerId: pid, date, events } = body;
  if (!validPlayer(pid) || !validDate(date) || !Array.isArray(events)) return json({ error: "Incomplete request." }, 400);
  const nick = checkNickname(body.nickname);
  if (!nick.ok) return json({ error: nick.reason, field: "nickname" }, 400);

  try {
    const [started, done] = await redis([
      ["GET", keys.start(date, pid)],
      ["GET", keys.done(date, pid)],
    ]);
    if (!started) return json({ error: "This folio was never opened from this browser." }, 409);
    if (done) return json({ error: "Today's folio has already been filed.", result: JSON.parse(String(done)) }, 409);

    const outcome = simulateDaily(deckFor(date), events as DailyEvent[]);
    if (!outcome.valid) return json({ error: outcome.reason ?? "The moves do not add up." }, 422);

    // The lamp burns for 90 seconds minus whatever misses, hints and the loupe cost.
    const now = Date.now();
    const elapsed = (now - Number(started)) / 1000;
    const burn = Math.max(0, DAILY_SECONDS - outcome.spent);
    if (elapsed > DAILY_SECONDS + LATE) return json({ error: "The lamp went out long before this arrived." }, 422);
    if (elapsed < burn - EARLY) return json({ error: "The lamp cannot have burned down that quickly." }, 422);
    const lastT = (events as DailyEvent[]).length ? (events as DailyEvent[])[events.length - 1].t / 1000 : 0;
    if (lastT > elapsed + 2) return json({ error: "The moves are later than the post." }, 422);

    const [claimed] = await redis([["SET", keys.nick(date, nick.name), pid, "NX", "EX", TTL]]);
    if (claimed !== "OK") {
      const [owner] = await redis([["GET", keys.nick(date, nick.name)]]);
      if (owner !== pid) return json({ error: "Someone has already signed with that name today.", field: "nickname" }, 409);
    }

    // One finished round per browser per day.
    const record = { points: outcome.points, filed: outcome.filed, misses: outcome.misses, bestStreak: outcome.bestStreak, marks: outcome.marks, name: nick.name };
    const [first] = await redis([["SET", keys.done(date, pid), JSON.stringify(record), "NX", "EX", TTL]]);
    if (first !== "OK") return json({ error: "Today's folio has already been filed." }, 409);

    const [player] = await redis([["HGETALL", keys.player(pid)]]);
    const p = Object.fromEntries(((player as string[]) ?? []).reduce<[string, string][]>((acc, v, i, arr) => (i % 2 ? acc : [...acc, [v, arr[i + 1]]]), []));
    const streak = p.last === previousDate(date) ? Number(p.streak ?? 0) + 1 : p.last === date ? Number(p.streak ?? 1) : 1;
    const best = Math.max(streak, Number(p.best ?? 0));

    await redis([
      ["ZADD", keys.board(date), encodeScore(outcome.points, now), pid],
      ["EXPIRE", keys.board(date), TTL],
      ["HSET", keys.names(date), pid, nick.name],
      ["EXPIRE", keys.names(date), TTL],
      ["HSET", keys.player(pid), "last", date, "streak", streak, "best", best, "name", nick.name],
      ["EXPIRE", keys.player(pid), TTL],
    ]);

    return json({ ok: true, result: record, streak, best, board: await board(date, pid) });
  } catch (e) {
    console.error("[miss-wren] submit", e);
    return json({ error: "The post office is closed. Please try again later." }, 503);
  }
}
