// The Daily Folio: one Timeline round a day, the same cards for everyone.
// This file has no React and no browser code, so the server uses it too: it deals the day's deck
// and replays a player's moves to work out the score, so nobody can simply post a made-up number.

import type { Card } from "./data";

export const DAILY_SECONDS = 90;
export const DAILY_MISS = 5;
export const DAILY_HINT = 5;
export const DAILY_LOUPE = 3;
/** Folio #1 */
export const DAILY_EPOCH = "2026-12-10";
const FAME = 50;
const DECK_LENGTH = 120;

/** Today's date in London as YYYY-MM-DD: a new folio starts at midnight UK time. */
export function londonDate(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** The folio's number: #1 on the first day. */
export function folioNumber(date: string): number {
  const ms = Date.parse(`${date}T00:00:00Z`) - Date.parse(`${DAILY_EPOCH}T00:00:00Z`);
  return Math.round(ms / 86400000) + 1;
}

export function previousDate(date: string): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
}

/** Milliseconds until the next London midnight (approximate to the minute, which is all the countdown needs). */
export function msToNextFolio(now: Date = new Date()): number {
  const t = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const n = (k: string) => Number(t.find((p) => p.type === k)?.value ?? 0);
  return ((23 - n("hour")) * 3600 + (59 - n("minute")) * 60 + (60 - n("second"))) * 1000;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The day's cards, in the order they are dealt. The first one starts the shelf. Only canonical works. */
export function dailyDeck(deck: Card[], date: string): Card[] {
  const pool = deck.filter((c) => c.fame >= FAME).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const rnd = mulberry32(seedOf(`miss-wren-daily:${date}`));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, DECK_LENGTH);
}

export type DailyEvent = { t: number; type: "place"; slot: number } | { t: number; type: "hint" } | { t: number; type: "loupe" };

export interface DailyOutcome {
  valid: boolean;
  reason?: string;
  points: number;
  filed: number;
  misses: number;
  bestStreak: number;
  /** one mark per card placed: true when filed right */
  marks: boolean[];
  /** seconds of lamplight spent on misses, hints and the loupe */
  spent: number;
}

const multiplier = (streak: number) => (streak >= 6 ? 3 : streak >= 3 ? 2 : 1);

/**
 * Replays a round. `t` is milliseconds since the lamp was lit. A move made after the lamp would
 * have gone out (allowing a second for the clock's tick) makes the whole round invalid.
 */
export function simulateDaily(deck: Card[], events: DailyEvent[]): DailyOutcome {
  const out: DailyOutcome = { valid: true, points: 0, filed: 0, misses: 0, bestStreak: 0, marks: [], spent: 0 };
  const fail = (reason: string): DailyOutcome => ({ ...out, valid: false, reason });
  if (!Array.isArray(events) || events.length > 400) return fail("Too many moves.");
  if (!deck.length) return fail("No cards.");
  const line: Card[] = [deck[0]];
  let next = 1;
  let streak = 0;
  let lastT = 0;
  let hinted = false;
  for (const e of events) {
    if (!e || typeof e.t !== "number" || !Number.isFinite(e.t) || e.t < lastT || e.t < 0) return fail("The moves are out of order.");
    lastT = e.t;
    const left = DAILY_SECONDS - e.t / 1000 - out.spent;
    if (left < -1) return fail("A move came after the lamp went out.");
    if (e.type === "hint") {
      if (hinted) return fail("Only one hint per card.");
      hinted = true;
      out.spent += DAILY_HINT;
    } else if (e.type === "loupe") {
      out.spent += DAILY_LOUPE;
    } else if (e.type === "place") {
      const card = deck[next];
      if (!card) return fail("The folio has no more cards.");
      if (!Number.isInteger(e.slot) || e.slot < 0 || e.slot > line.length) return fail("No such place on the shelf.");
      const prev = e.slot > 0 ? line[e.slot - 1] : undefined;
      const after = e.slot < line.length ? line[e.slot] : undefined;
      const ok = (!prev || prev.year <= card.year) && (!after || card.year <= after.year);
      let at = line.findIndex((c) => card.year < c.year);
      if (at === -1) at = line.length;
      line.splice(at, 0, card);
      next++;
      hinted = false;
      out.marks.push(ok);
      if (ok) {
        streak++;
        out.filed++;
        out.points += 100 * multiplier(streak);
        out.bestStreak = Math.max(out.bestStreak, streak);
      } else {
        streak = 0;
        out.misses++;
        out.spent += DAILY_MISS;
      }
    } else return fail("Unknown move.");
  }
  return out;
}

/** Text for sharing a result, in the spirit of Wordle. */
export function shareText(date: string, o: Pick<DailyOutcome, "points" | "marks">, rank?: number, total?: number, url?: string): string {
  const rows: string[] = [];
  for (let i = 0; i < o.marks.length; i += 10) rows.push(o.marks.slice(i, i + 10).map((m) => (m ? "🟩" : "🟥")).join(""));
  return [
    `Miss Wren’s Daily Folio #${folioNumber(date)}`,
    `${o.points.toLocaleString("en-GB")} points${rank && total ? ` · ${rank} of ${total}` : ""}`,
    ...rows,
    url ?? "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Nicknames: 2–20 letters, digits, spaces and . _ ' - ; a short list of words is refused. */
const BLOCKED = ["fuck", "shit", "cunt", "nigg", "fag", "rape", "nazi", "hitler", "whore", "bitch", "kurva", "piča", "pica", "kokot", "jebat", "buzerant"];
export function checkNickname(raw: unknown): { ok: true; name: string } | { ok: false; reason: string } {
  if (typeof raw !== "string") return { ok: false, reason: "Please sign your name." };
  const name = raw.normalize("NFC").replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 20) return { ok: false, reason: "A name of 2 to 20 characters, please." };
  if (!/^[\p{L}\p{N} ._'-]+$/u.test(name)) return { ok: false, reason: "Letters, numbers, spaces and . _ ' - only." };
  const plain = name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (BLOCKED.some((w) => plain.includes(w))) return { ok: false, reason: "Miss Wren would rather you chose another name." };
  return { ok: true, name };
}
