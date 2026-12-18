// POST /api/miss-wren/daily/submit  { playerId, date, nickname, moves: { guesses, reading } }
// The browser sends its guesses, not its score. The server opens the same parcel, replays the
// guesses and the chosen reading, and only then writes the score.

import { checkNickname, previousDate } from "@/components/games/miss-wren/folio";
import { scoreMystery, type MysteryMoves } from "@/components/games/miss-wren/mystery";
import { DAILY_DECK, TTL, board, encodeScore, json, keys, readBody, validDate, validPlayer } from "../../_lib/daily-server";
import { redis } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Nobody types a guess and reads four readings in under this many seconds. */
const QUICKEST = 3;

export async function POST(request: Request) {
  const body = await readBody(request, 8000);
  if (!body) return json({ error: "Unreadable request." }, 400);
  const { playerId: pid, date } = body;
  const moves = body.moves as MysteryMoves | undefined;
  if (!validPlayer(pid) || !validDate(date) || !moves || typeof moves !== "object") return json({ error: "Incomplete request." }, 400);
  const nick = checkNickname(body.nickname);
  if (!nick.ok) return json({ error: nick.reason, field: "nickname" }, 400);

  try {
    const [started, done] = await redis([
      ["GET", keys.start(date, pid)],
      ["GET", keys.done(date, pid)],
    ]);
    if (!started) return json({ error: "This folio was never opened from this browser." }, 409);
    if (done) return json({ error: "Today's folio has already been filed.", result: JSON.parse(String(done)) }, 409);

    const outcome = scoreMystery(DAILY_DECK, date, { guesses: moves.guesses, reading: moves.reading ?? null });
    if (!outcome.valid) return json({ error: outcome.reason ?? "The guesses do not add up." }, 422);
    const now = Date.now();
    if ((now - Number(started)) / 1000 < QUICKEST) return json({ error: "The parcel cannot have been opened that quickly." }, 422);

    const [claimed] = await redis([["SET", keys.nick(date, nick.name), pid, "NX", "EX", TTL]]);
    if (claimed !== "OK") {
      const [owner] = await redis([["GET", keys.nick(date, nick.name)]]);
      if (owner !== pid) return json({ error: "Someone has already signed with that name today.", field: "nickname" }, 409);
    }

    // One finished parcel per browser per day.
    const record = { points: outcome.points, solved: outcome.solved, tries: outcome.tries, readingRight: outcome.readingRight, rows: outcome.rows, name: nick.name };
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
