// Shared pieces of the Daily Folio API routes.

import { NextResponse } from "next/server";
import { cards } from "@/content/games/britain";
import { normalizeCards } from "@/components/games/miss-wren/data";
import { folioNumber } from "@/components/games/miss-wren/folio";
import { redis } from "@/lib/redis";

/** Keys live for 60 days, which is plenty for streaks and yesterday's board. */
export const TTL = 60 * 24 * 3600;
const DECK = normalizeCards(cards);

/** the whole deck: the day's parcel and the catalogue of guesses are both drawn from it */
export const DAILY_DECK = DECK;

export const keys = {
  start: (date: string, pid: string) => `mw:d:${date}:start:${pid}`,
  done: (date: string, pid: string) => `mw:d:${date}:done:${pid}`,
  nick: (date: string, name: string) => `mw:d:${date}:nick:${name.toLowerCase()}`,
  board: (date: string) => `mw:d:${date}:board`,
  names: (date: string) => `mw:d:${date}:names`,
  player: (pid: string) => `mw:p:${pid}`,
};

/** The browser makes up its own random id; it must look like one. */
export const validPlayer = (pid: unknown): pid is string => typeof pid === "string" && /^[A-Za-z0-9-]{16,64}$/.test(pid);
export const validDate = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);

/** Scores are stored as points * 1e6 + a bonus for finishing earlier in the day, so ties go to the early bird. */
export const encodeScore = (points: number, at: number) => points * 1e6 + (1e6 - Math.floor((at % 86400000) / 100));
export const decodeScore = (score: number) => Math.floor(score / 1e6);

export async function board(date: string, pid?: string, limit = 20) {
  const [top, total, myRank, myScore] = await redis([
    ["ZREVRANGE", keys.board(date), 0, limit - 1, "WITHSCORES"],
    ["ZCARD", keys.board(date)],
    ["ZREVRANK", keys.board(date), pid ?? "-"],
    ["ZSCORE", keys.board(date), pid ?? "-"],
  ]);
  const flat = (top as string[]) ?? [];
  const ids: string[] = [];
  const scores: number[] = [];
  for (let i = 0; i < flat.length; i += 2) {
    ids.push(flat[i]);
    scores.push(Number(flat[i + 1]));
  }
  const names = ids.length ? ((await redis([["HMGET", keys.names(date), ...ids]]))[0] as (string | null)[]) : [];
  return {
    date,
    number: folioNumber(date),
    total: Number(total) || 0,
    top: ids.map((id, i) => ({ rank: i + 1, name: names[i] ?? "Anonymous", points: decodeScore(scores[i]), me: id === pid })),
    me: myRank === null || myRank === undefined ? null : { rank: Number(myRank) + 1, points: decodeScore(Number(myScore)) },
  };
}

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Reads a small JSON body; refuses anything large. */
export async function readBody(request: Request, max = 20000): Promise<Record<string, unknown> | null> {
  const text = await request.text();
  if (text.length > max) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
