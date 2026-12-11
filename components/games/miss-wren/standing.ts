// The Home's good name ("standing", 0–100). Exhibitions move it most; careful work elsewhere
// earns it back slowly. It decides which patrons write and whether the evening post comes at all.

export const STANDING_START = 30;
/** Below this the evening post does not come. */
export const POST_STOPS = 15;

export interface StandingTier {
  min: number;
  name: string;
  /** what Miss Wren says about it */
  line: string;
}

export const TIERS: StandingTier[] = [
  { min: 0, name: "Under a Cloud", line: "Nobody writes to a Home under a cloud, dear. Do some honest filing and let them forget." },
  { min: POST_STOPS, name: "Obscure", line: "Only the vicar and the cinema man write to us. One must begin somewhere." },
  { min: 35, name: "Respectable", line: "We are respectable, dear. Oxford has started to write." },
  { min: 55, name: "Well Spoken Of", line: "People speak well of us. Do not let it go to your head." },
  { min: 75, name: "Esteemed", line: "The great houses write to us now. They forgive nothing." },
  { min: 90, name: "By Royal Appointment", line: "By Royal Appointment, near enough. I shall have the brass polished." },
];

export const clampStanding = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
export const tierOf = (s: number) => [...TIERS].reverse().find((t) => s >= t.min)!;
/** highest patron rank (1–3) that will write at this standing */
export const patronRankFor = (s: number) => (s >= 65 ? 3 : s >= 35 ? 2 : 1);
export const RANK_NAMES = ["", "a modest patron", "a patron of standing", "a grand patron"];

export type Verdict = "perfect" | "good" | "poor" | "awful";

/** How an exhibition went: three right works and the right line is perfect; random hanging is awful. */
export function verdictOf(fitting: number, thesisOk: boolean, perfect: boolean): Verdict {
  if (perfect && thesisOk) return "perfect";
  if ((fitting === 3 && !thesisOk) || (fitting === 2 && thesisOk)) return "good";
  if (fitting === 2 || (fitting === 1 && thesisOk)) return "poor";
  return "awful";
}

/** Change of standing after one exhibition; grand patrons talk louder when displeased. */
export function exhibitionDelta(v: Verdict, rank: number): number {
  const loud = [1, 1, 1.3, 1.6][rank];
  switch (v) {
    case "perfect":
      return 5 + rank;
    case "good":
      return 2;
    case "poor":
      return -Math.round(5 * loud);
    case "awful":
      return -Math.round(10 * loud);
  }
}

/** Pieces a patron pays, by rank. Half for a good answer, nothing for less. */
export const RANK_PAY = [0, 4, 8, 14];
export const payFor = (v: Verdict, full: number) => (v === "perfect" ? full : v === "good" ? Math.floor(full / 2) : 0);

/** Standing earned on the Timeline: careful filing helps a little, guessing hurts. */
export function timelineDelta(filed: number, misses: number): number {
  if (misses >= 4 && misses >= filed) return -2;
  if (filed >= 10 && misses * 4 <= filed) return 2;
  if (filed >= 5 && misses * 3 <= filed) return 1;
  return 0;
}
