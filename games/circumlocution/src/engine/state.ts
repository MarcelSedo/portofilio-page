import { CASES } from "../content/cases";
import { PINS, STRANDS, type StrandState } from "../content/board";
import { AUDITOR, BRIBE_FLAGS, DAYS, DISMISS_AT, EPILOGUE, HOUSE, PANCKS_DAYS, REFORM_BONUS, REFORM_FLAGS, START, titleFor } from "../content/days";
import type { Case, Choice, Effect, Meter, Need, Outcome, RiskKind } from "../content/types";

export const SAVE_KEY = "circumlocution-v2";
export const PREFS_KEY = "circumlocution-prefs";
export const LAST_DAY = DAYS.length;

export type Screen = "menu" | "gazette" | "morning" | "desk" | "case" | "evening" | "night" | "over" | "file";
export type Judge = "match" | "differ";
export type Over = "dismissed" | "evicted" | "alone";

export type Work = { marks?: string[]; opened?: boolean; searched?: boolean; compared?: Judge; pancks?: boolean; atPancks?: boolean };
export type Decision = { caseId: string; day: number; stamp: string; log: string; ignored?: boolean };
export type Result = { caseId: string; choiceId: string };
export type Risk = { caseId: string; day: number; finding: string; safe: boolean; kind: RiskKind; sum: number; audited?: boolean };
export type Home = { hungry: number; cold: number; arrears: number; ill: string | null; illNights: number; badNights: number };
export type Night = { wage: number; spent: number; notes: string[] };
export type Bills = { rent: boolean; food: boolean; coal: boolean; medicine: boolean; copying?: boolean; pawn?: boolean; lend?: boolean; boots?: boolean; horse?: boolean; shawl?: boolean };
export type AuditMove = "accept" | "repay" | "blame";
export type Audit = { text: string; ok: boolean; pending?: boolean; investigation?: boolean; caseId?: string };

export type Game = {
  v: 2;
  screen: Screen;
  day: number;
  hours: number;
  meters: Record<Meter, number>;
  purse: number;
  home: Home;
  night: Night | null;
  over: Over | null;
  flags: string[];
  counts: Record<string, number>;
  pile: string[];
  done: string[];
  work: Record<string, Work>;
  /** case id → the day it comes back from Mr Pancks */
  deferred: Record<string, number>;
  pancksDay: number;
  current: string | null;
  result: Result | null;
  decisions: Decision[];
  risks: Risk[];
  audit: Audit | null;
  gazette: string[];
  /** headlines from today's stamps, printed tomorrow */
  tomorrow: string[];
  /** Pancks's reports that arrived this morning (case ids) */
  arrived: string[];
  /** the game as it was this morning, for "try the day again" */
  snapshot: string | null;
  /** strings on the corkboard you have already looked at */
  boardSeen: string[];
};

export const byId: Record<string, Case> = Object.fromEntries(CASES.map((c) => [c.id, c]));
export const dayInfo = (d: number) => DAYS[d - 1];
export const wage = (g: Game) => Math.max(2, HOUSE.wage(g.meters.favour) - (g.flags.includes("wage_cut") ? 1 : 0));

/* ------------------------------- needs ------------------------------- */
const EVIDENCE = new Set(["records", "match", "differ", "pancks"]);
export const MARKS = 2;
const SPOT = /^spot:(\w+)$/;

function rawMet(g: Game, need: string, caseId?: string): boolean {
  const at = /^(seen|records|pancks)@(\w+)$/.exec(need);
  if (at) {
    const w = g.work[at[2]];
    if (at[1] === "seen") return !!w?.opened || g.done.includes(at[2]);
    if (at[1] === "records") return !!w?.searched;
    return !!w?.pancks;
  }
  const m = /^(\w+)>=(\d+)$/.exec(need);
  if (m) return (g.counts[m[1]] ?? 0) >= Number(m[2]);
  const sp = SPOT.exec(need);
  if (sp) return !!caseId && flawFound(g, caseId, sp[1]);
  if (EVIDENCE.has(need)) {
    const w = caseId ? g.work[caseId] : undefined;
    if (!w) return false;
    if (need === "records") return !!w.searched;
    if (need === "pancks") return !!w.pancks;
    return w.compared === need;
  }
  return g.flags.includes(need);
}

export function met(g: Game, need: Need, caseId?: string) {
  return need.startsWith("!") ? !rawMet(g, need.slice(1), caseId) : rawMet(g, need, caseId);
}
export const allMet = (g: Game, needs: Need[] | undefined, caseId?: string) => (needs ?? []).every((n) => met(g, n, caseId));
const isEvidence = (n: Need) => EVIDENCE.has(n.replace(/^!/, "")) || SPOT.test(n.replace(/^!/, ""));

/**
 * Why a stamp can't be used yet. Evidence lacks ("records", "pancks", "lens") mean the stamp
 * is not earned: the desk shows it blank, so its wording doesn't give the discovery away.
 * "contradicted": your note on the signatures says otherwise, so it never inks.
 */
export type Lack = "spot" | "records" | "pancks" | "lens" | "contradicted" | "hours" | "fund" | "purse";
export type ChoiceView = { choice: Choice; enabled: boolean; why?: string; lack?: Lack };

/** Story needs hide a choice; evidence, time and money only grey it out, with a reason. */
export function choiceViews(g: Game, c: Case): ChoiceView[] {
  const out: ChoiceView[] = [];
  for (const ch of c.choices) {
    const story = (ch.needs ?? []).filter((n) => !isEvidence(n));
    if (!allMet(g, story, c.id)) continue;
    let why: string | undefined;
    let lack: Lack | undefined;
    for (const n of (ch.needs ?? []).filter(isEvidence)) {
      if (met(g, n, c.id)) continue;
      const w = g.work[c.id];
      if (SPOT.test(n)) [why, lack] = ["A detail in the papers would earn this stamp.", "spot"];
      else if (n === "records") [why, lack] = ["Something in the Records would earn this stamp.", "records"];
      else if (n === "pancks") [why, lack] = ["Mr Pancks could find the grounds for this one.", "pancks"];
      else if (w?.compared) [why, lack] = ["Your note on the signatures says otherwise.", "contradicted"];
      else [why, lack] = ["Look closely at the signatures.", "lens"];
      break;
    }
    if (!why && (ch.cost ?? 0) > g.hours) [why, lack] = ["Not enough hours left today.", "hours"];
    const spend = -(ch.effect.money ?? 0);
    if (!why && spend > 0 && spend > g.meters.money) [why, lack] = [`The Relief Fund has only ${g.meters.money}s left.`, "fund"];
    if (!why && (ch.purse ?? 0) < 0 && -(ch.purse ?? 0) > g.purse) [why, lack] = [`You have only ${g.purse}s in your purse.`, "purse"];
    out.push({ choice: ch, enabled: !why, why, lack });
  }
  return out;
}

/** how a person takes your stamp, for their face at the counter */
export const moodOf = (ch: Choice): "pleased" | "cool" | "appalled" => {
  if (["REFUSED", "REPORTED", "CLOSED", "NO FORM", "MISFILED", "PUBLIC RECORD"].includes(ch.stamp)) return "appalled";
  if (["REFERRED", "FILED", "PENDING", "PASSED ON", "FORWARDED", "DIVIDED", "ONE PAGE"].includes(ch.stamp)) return (ch.effect.good ?? 0) > 0 ? "pleased" : "cool";
  if ((ch.purse ?? 0) < 0 || (ch.effect.good ?? 0) > 0 || ch.stamp !== "—") return "pleased";
  return "cool";
};

/* ------------------------------- days ------------------------------- */
function apply(g: Game, e: Effect | undefined) {
  if (!e) return;
  for (const k of Object.keys(e) as Meter[]) g.meters[k] += e[k] ?? 0;
  if (g.meters.money < 0) g.meters.money = 0;
  if (g.meters.favour <= DISMISS_AT && !g.over) g.over = "dismissed";
}
function setFlags(g: Game, set: string[] | undefined) {
  for (const f of set ?? []) if (!g.flags.includes(f)) g.flags.push(f);
}

const KIND_WORDS: Record<RiskKind, string> = {
  relief: "relief paid without proper papers",
  pension: "pensions outside the regulations",
  school: "schools closed on thin evidence",
  grant: "grants turned to other uses",
  register: "gaps in the registers",
};

/**
 * Mr Rugg is not random. On Wednesday he looks at relief (Junior warns you on Tuesday);
 * on Friday at whatever kind of irregular stamp you have made most often. He takes the
 * biggest unexplained sum first. Two unexplained stamps of the same kind make a pattern,
 * and a pattern gets a file.
 */
function runAudit(g: Game) {
  const open = g.risks.filter((r) => !r.audited);
  const tally = new Map<RiskKind, number>();
  for (const r of g.risks) tally.set(r.kind, (tally.get(r.kind) ?? 0) + 1);
  const interest: RiskKind | undefined = g.day === 3 ? "relief" : [...tally.entries()].sort((x, y) => y[1] - x[1])[0]?.[0];
  const rank = (r: Risk) => (r.safe ? 0 : 100) + (r.kind === interest ? 50 : 0) + r.sum;
  const pick = [...open].sort((x, y) => rank(y) - rank(x))[0];
  const lead = interest ? `Mr Rugg is looking at ${KIND_WORDS[interest]}. ` : "";
  if (!pick) {
    g.audit = { text: `${lead}He goes through your stamps and finds nothing irregular. He seems disappointed.`, ok: true };
    return;
  }
  pick.audited = true;
  const who = byId[pick.caseId].who;
  if (pick.safe) {
    apply(g, { favour: 1 });
    g.audit = { text: `${lead}He checks your stamp for ${who}: ${pick.finding}. The evidence is on file. "Irregular, but documented. Hm." Favour +1.`, ok: true };
    return;
  }
  const same = g.risks.filter((r) => r.kind === pick.kind && !r.safe).length;
  const investigation = same >= 2;
  g.audit = {
    text: `${lead}He checks your stamp for ${who} and finds ${pick.finding}, with nothing on file to explain it.${
      investigation ? ` And it is not the first time: he has found ${same} of these. "That is not an accident. That is a habit."` : ""
    }`,
    ok: false,
    pending: true,
    investigation,
    caseId: pick.caseId,
  };
}

export const auditMoves = (g: Game) => {
  const inv = !!g.audit?.investigation;
  const moves: { id: AuditMove; label: string; detail: string; enabled: boolean }[] = [
    { id: "accept", label: "Accept the black mark", detail: inv ? "Favour −5, and Mr Rugg opens a file on you." : "Favour −3.", enabled: true },
    { id: "repay", label: "Make it good from your own purse (10s)", detail: inv ? "Purse −10s, favour −3, and the file stays open." : "Purse −10s, favour −1.", enabled: g.purse >= 10 },
  ];
  if (!g.flags.includes("junior_blamed")) moves.push({ id: "blame", label: "Say Barnacle Junior stamped it", detail: inv ? "Favour −2. He won't argue. Good −1." : "No black mark. He won't argue. Good −1.", enabled: true });
  return moves;
};

export function resolveAudit(g0: Game, move: AuditMove): Game {
  if (!g0.audit?.pending) return g0;
  const g = clone(g0);
  const inv = !!g.audit!.investigation;
  let text = "";
  if (move === "accept") {
    apply(g, { favour: inv ? -5 : -3 });
    text = inv ? "Mr Rugg writes your name on a new file, and puts it on top of the pile. Favour −5." : "Mr Rugg writes it down. Favour −3.";
  } else if (move === "repay" && g.purse >= 10) {
    g.purse -= 10;
    apply(g, { favour: inv ? -3 : -1 });
    text = inv ? "You count ten shillings onto his desk. He takes them, and keeps the file open anyway." : "You count ten shillings onto his desk. \"Restitution. Hm. Most irregular. Most correct.\" Favour −1.";
  } else {
    apply(g, { favour: inv ? -2 : 0, good: -1 });
    setFlags(g, ["junior_blamed"]);
    text = "You say it was Barnacle Junior's stamp. He opens his mouth, looks at you, and shuts it again. Mr Rugg writes down his name instead.";
  }
  if (inv) setFlags(g, ["rugg_file"]);
  g.audit = { text, ok: move !== "accept", pending: false };
  if (g.over) g.screen = "over";
  return g;
}

/** Our Man at Whitehall: a line about you in every morning's paper */
function reputation(g: Game) {
  const { favour, good } = g.meters;
  if (g.flags.includes("cobb_paid")) return "Our Man at Whitehall: in Seven Dials they say the new clerk 'gives a pension to any story with a bonnet on it'.";
  if (favour >= 4 && good <= 0) return "Our Man at Whitehall: the new clerk is 'a credit to the Barnacles'. The queues outside grow longer.";
  if (good >= 8 && favour <= -3) return "Our Man at Whitehall: a clerk who 'actually reads things' has been seen at the Office. Upstairs is said to be alarmed.";
  if (good >= 8) return "Our Man at Whitehall: word in the poorer streets is that there is a clerk at the Office who listens.";
  if (favour <= -5) return "Our Man at Whitehall: there is talk of a clerk 'on thin ice'. Nobody upstairs will say who.";
  return "Our Man at Whitehall: the Office remains, as ever, the Office.";
}

function startDay(g: Game, d: number) {
  const info = dayInfo(d);
  g.day = d;
  g.hours = info.hours + (d === LAST_DAY && g.flags.includes("reform") ? REFORM_BONUS : 0);
  g.current = null;
  g.result = null;
  g.audit = null;
  g.night = null;

  // Mr Pancks comes back
  g.arrived = [];
  const back: string[] = [];
  for (const [id, when] of Object.entries(g.deferred)) {
    if (when !== d) continue;
    const w = (g.work[id] ??= {});
    w.atPancks = false;
    w.pancks = true;
    w.opened = false;
    setFlags(g, byId[id].pancks?.set);
    back.push(id);
    g.arrived.push(id);
    delete g.deferred[id];
  }

  // the morning paper, then the auditor
  const fixed = info.headlines.filter((h) => allMet(g, h.requires));
  for (const h of fixed) {
    apply(g, h.effect);
    setFlags(g, h.set);
  }
  g.gazette = [...fixed.map((h) => h.text), ...g.tomorrow];
  if (d > 1) g.gazette.push(reputation(g));
  g.tomorrow = [];
  if (info.audit) runAudit(g);
  if (g.flags.includes("tired")) {
    g.hours -= 1;
    g.flags = g.flags.filter((f) => f !== "tired");
  }

  const fresh = CASES.filter((c) => c.day === d && !g.done.includes(c.id) && allMet(g, c.requires)).map((c) => c.id);
  g.pile = [...back, ...fresh];
  g.screen = g.over ? "over" : d === 1 ? "morning" : "gazette";
  g.snapshot = null;
  g.snapshot = JSON.stringify(g);
}

export function newGame(): Game {
  const g: Game = {
    v: 2,
    screen: "morning",
    day: 1,
    hours: 0,
    meters: { ...START },
    purse: HOUSE.purse,
    home: { hungry: 0, cold: 0, arrears: 0, ill: null, illNights: 0, badNights: 0 },
    night: null,
    over: null,
    flags: [],
    counts: {},
    pile: [],
    done: [],
    work: {},
    deferred: {},
    pancksDay: 0,
    current: null,
    result: null,
    decisions: [],
    risks: [],
    audit: null,
    gazette: [],
    tomorrow: [],
    arrived: [],
    snapshot: null,
    boardSeen: [],
  };
  startDay(g, 1);
  return g;
}

/* ------------------------------ actions ------------------------------ */
const clone = (g: Game): Game => JSON.parse(JSON.stringify(g));

export const openCost = (g: Game, id: string) => (byId[id].quick || g.work[id]?.opened ? 0 : 1);

export function openCase(g0: Game, id: string): Game {
  const g = clone(g0);
  const cost = openCost(g, id);
  if (cost > g.hours) return g0;
  g.hours -= cost;
  (g.work[id] ??= {}).opened = true;
  g.current = id;
  g.result = null;
  g.screen = "case";
  return g;
}

export function searchRecords(g0: Game): Game {
  const id = g0.current;
  if (!id || g0.hours < 1 || g0.work[id]?.searched) return g0;
  const g = clone(g0);
  g.hours -= 1;
  g.work[id].searched = true;
  return g;
}

/** is this flaw found: one of its lines circled, or the Records searched */
export function flawFound(g: Game, caseId: string, flawId: string): boolean {
  const f = byId[caseId]?.flaws?.find((x) => x.id === flawId);
  if (!f) return false;
  const w = g.work[caseId];
  return !!w?.searched || f.where.some(([d, i]) => w?.marks?.includes(`${d}:${i}`));
}

/** circle (or rub out) a line of a document with the pencil */
export function toggleMark(g0: Game, docId: string, line: number): Game {
  const id = g0.current;
  if (!id) return g0;
  const key = `${docId}:${line}`;
  const marks = g0.work[id]?.marks ?? [];
  if (!marks.includes(key) && marks.length >= MARKS) return g0;
  const g = clone(g0);
  (g.work[id] ??= {}).marks = marks.includes(key) ? marks.filter((m) => m !== key) : [...marks, key];
  return g;
}

export function noteSignatures(g0: Game, judge: Judge): Game {
  const id = g0.current;
  if (!id || g0.work[id]?.compared) return g0;
  const g = clone(g0);
  g.work[id].compared = judge;
  return g;
}

export const canPancks = (g: Game, c: Case) =>
  !!c.pancks && PANCKS_DAYS.includes(g.day) && g.pancksDay !== g.day && g.purse >= HOUSE.pancks && !g.work[c.id]?.pancks && !g.work[c.id]?.atPancks;

export function sendToPancks(g0: Game): Game {
  const id = g0.current;
  if (!id || !canPancks(g0, byId[id])) return g0;
  const g = clone(g0);
  g.purse -= HOUSE.pancks;
  g.work[id].atPancks = true;
  g.deferred[id] = g.day + 1;
  g.pancksDay = g.day;
  g.pile = g.pile.filter((p) => p !== id);
  g.current = null;
  g.screen = "desk";
  return g;
}

function settle(g: Game, c: Case, o: Outcome, stamp: string, ignored = false) {
  apply(g, o.effect);
  g.purse += o.purse ?? 0;
  setFlags(g, o.set);
  if (o.count) g.counts[o.count] = (g.counts[o.count] ?? 0) + (o.countBy ?? 1);
  if (o.gazette) g.tomorrow.push(o.gazette);
  g.decisions.push({ caseId: c.id, day: g.day, stamp, log: o.log, ignored });
  g.done.push(c.id);
  g.pile = g.pile.filter((p) => p !== c.id);
}

export function decide(g0: Game, choiceId: string): Game {
  const id = g0.current;
  if (!id) return g0;
  const c = byId[id];
  const view = choiceViews(g0, c).find((v) => v.choice.id === choiceId);
  if (!view?.enabled) return g0;
  const g = clone(g0);
  const ch = view.choice;
  g.hours -= ch.cost ?? 0;
  if (ch.risky)
    g.risks.push({
      caseId: id,
      day: g.day,
      finding: ch.risky.finding,
      kind: ch.risky.kind,
      sum: ch.risky.sum ?? 0,
      safe: !!ch.risky.safeWith && allMet(g, ch.risky.safeWith, id),
    });
  settle(g, c, ch, ch.stamp);
  g.result = { caseId: id, choiceId };
  return g;
}

/** after the stamp: back to the pile, or out of the building */
export function backToDesk(g0: Game): Game {
  const g = clone(g0);
  g.current = null;
  g.result = null;
  g.screen = g.over ? "over" : "desk";
  return g;
}

export function closeDay(g0: Game): Game {
  const g = clone(g0);
  for (const id of [...g.pile]) settle(g, byId[id], byId[id].ignored, "LEFT IN THE PILE", true);
  g.current = null;
  g.result = null;
  g.screen = g.over ? "over" : "evening";
  return g;
}

export function billsFor(g: Game) {
  const list: { key: keyof Bills; label: string; cost: number; note: string }[] = [
    { key: "rent", label: "Rent", cost: HOUSE.rent, note: g.home.arrears ? "Already one night behind. Another, and the landlord puts you out." : "Due every night." },
    { key: "food", label: "Food", cost: HOUSE.food, note: g.home.hungry ? "They went hungry last night." : "Bread, dripping, tea." },
    { key: "coal", label: "Coal", cost: HOUSE.coal, note: g.home.cold ? "The room was cold last night." : "A November fire." },
  ];
  if (g.home.ill) list.push({ key: "medicine", label: "Medicine", cost: HOUSE.medicine, note: `For ${g.home.ill}. ${g.home.illNights ? "No better since last night." : "Fever."}` });
  return list;
}

/** things you may do at home tonight, besides paying: they add money or take it */
export function extrasFor(g: Game) {
  const list: { key: keyof Bills; label: string; amount: number; note: string }[] = [];
  if (g.day >= 2 && g.day < LAST_DAY)
    list.push({ key: "copying", label: "Night copying for Mr Snagsby, law-stationer", amount: 2, note: "+2s. You'll be at the desk an hour late tomorrow." });
  if (!g.flags.includes("watch_pawned")) list.push({ key: "pawn", label: "Pawn your father's watch", amount: 5, note: "+5s. You won't get it back this week." });
  if (g.day === 3 && g.purse + wage(g) >= 2)
    list.push({ key: "lend", label: "Lend Mrs Bagnet next door 2s for her children's boots", amount: -2, note: "−2s. She says she'll pay you back. She usually does." });
  if (g.day === 1) list.push({ key: "boots", label: "New soles for Polly's boots", amount: -2, note: "−2s. Ellen has stuffed them with newspaper. It's raining." });
  if (g.day === 2) list.push({ key: "horse", label: "A wooden horse for Tom, from the stall", amount: -2, note: "−2s. He is five on Thursday. He has been looking at it all week." });
  if (g.day === 4) list.push({ key: "shawl", label: "Redeem Ellen's mother's shawl", amount: -3, note: "−3s. It falls due at the pawnbroker's tomorrow, then it's sold." });
  return list;
}

/** what Ellen says over supper, from what you stamped today */
export function ellenTalk(g: Game): string {
  const ds = g.decisions.filter((d) => d.day === g.day && !d.ignored);
  if (!ds.length) return `${HOUSE.wife} asks about your day. "Quiet," you say. She looks at you a moment longer than she needs to, and lets it be.`;
  const harsh = (d: Decision) => ["REFUSED", "REPORTED", "CLOSED", "NO FORM", "MISFILED", "PUBLIC RECORD"].includes(d.stamp);
  const d = ds.find(harsh) ?? ds[ds.length - 1];
  const who = byId[d.caseId]?.who ?? "someone";
  if (harsh(d)) return `You tell ${HOUSE.wife} about ${who}, and what you stamped. She is quiet for a while. "Did they have anyone?" she says. You don't know.`;
  if (d.stamp === "—" || ["REFERRED", "FILED", "PENDING", "PASSED ON", "FORWARDED"].includes(d.stamp)) return `You tell ${HOUSE.wife} about ${who}. "So you sent them somewhere else," she says. "Well. It's what the Office is for." She does not sound pleased, or surprised.`;
  return `You tell ${HOUSE.wife} about ${who}. "And can we afford it?" she says. Then, before you can answer: "No. Good." She puts the larger piece of bread on your plate.`;
}

/** news from home, for the morning paper-pile */
export function homeMorning(g: Game): string[] {
  const out: string[] = [];
  const [kid1, kid2] = HOUSE.kids;
  if (g.day === 2) out.push(g.flags.includes("boots_ok") ? `${kid1} walked to the pump in her new soles and told the whole Yard about them.` : g.flags.includes("boots_skipped") ? `${kid1}'s feet were wet all day yesterday, and she is sniffling. ${HOUSE.wife} says it's nothing.` : "");
  if (g.day === 3) out.push(g.flags.includes("horse_bought") ? `${kid2} took the wooden horse to bed and has named it Mr Pancks, because it snorts.` : g.flags.includes("horse_skipped") ? `${kid2} has not mentioned the horse. That is how you know.` : "");
  if (g.day === 5) out.push(g.flags.includes("shawl_ok") ? `${HOUSE.wife} wore her mother's shawl to the door this morning and said nothing about it.` : g.flags.includes("shawl_skipped") ? `The shawl is gone from the pawnbroker's window. ${HOUSE.wife} has not mentioned it.` : "");
  if (g.home.ill) out.push(`${g.home.ill} is ill. Medicine costs ${HOUSE.medicine}s tonight.`);
  return out.filter(Boolean);
}

/** pay the bills at home, see what the night brings */
export function goToBed(g0: Game, pay: Bills): Game {
  const g = clone(g0);
  const earned = wage(g);
  g.purse += earned;
  const notes: string[] = [];
  let spent = 0;
  if (pay.copying && g.day >= 2 && g.day < LAST_DAY) {
    g.purse += 2;
    setFlags(g, ["tired"]);
    notes.push("You copy law-writing for Mr Snagsby until two in the morning. Two shillings, and sore eyes.");
  }
  if (pay.pawn && !g.flags.includes("watch_pawned")) {
    g.purse += 5;
    setFlags(g, ["watch_pawned"]);
    notes.push("The pawnbroker gives you five shillings for your father's watch, and a ticket.");
  }
  if (pay.lend && g.day === 3 && g.purse >= 2) {
    g.purse -= 2;
    setFlags(g, ["bagnet_lent"]);
    notes.push("Mrs Bagnet takes the two shillings, and squeezes your hand.");
  }
  const want = (key: "boots" | "horse" | "shawl", cost: number, day: number, yes: string, no: string, ok: string, skip: string) => {
    if (g.day !== day) return;
    if (pay[key] && g.purse >= cost) {
      g.purse -= cost;
      setFlags(g, [ok]);
      notes.push(yes);
    } else {
      setFlags(g, [skip]);
      notes.push(no);
    }
  };
  want("boots", 2, 1, `${HOUSE.kids[0]} puts her new soles by the fire to look at them.`, `${HOUSE.kids[0]} goes to bed in the old boots, which are by the fire, drying. Slowly.`, "boots_ok", "boots_skipped");
  want("horse", 2, 2, `${HOUSE.kids[1]} is asleep with the wooden horse under his chin.`, `${HOUSE.kids[1]} says he doesn't mind about the horse.`, "horse_bought", "horse_skipped");
  want("shawl", 3, 4, `${HOUSE.wife} holds the shawl against her face for a moment, then folds it away.`, `${HOUSE.wife} says she did not need the shawl. She says it twice.`, "shawl_ok", "shawl_skipped");
  let stew = false;
  if (g.day === LAST_DAY && g.flags.includes("bagnet_lent")) {
    g.purse += 3;
    stew = true;
    notes.push("Mrs Bagnet knocks: three shillings, 'one for the kindness', and a pot of stew. Supper is paid for.");
  }
  const payIf = (want: boolean, cost: number) => {
    if (want && g.purse >= cost) {
      g.purse -= cost;
      spent += cost;
      return true;
    }
    return false;
  };
  const [kid1, kid2] = HOUSE.kids;

  // medicine first, for whoever was already ill
  if (g.home.ill) {
    if (payIf(pay.medicine, HOUSE.medicine)) {
      notes.push(`${g.home.ill} sleeps through the night. The fever has broken.`);
      g.home.ill = null;
      g.home.illNights = 0;
    } else {
      g.home.illNights += 1;
      notes.push(`${g.home.ill} is worse. ${HOUSE.wife} sits up all night.`);
      if (g.home.illNights >= 2) g.over = g.over ?? "alone";
    }
  }
  if (payIf(pay.rent, HOUSE.rent)) g.home.arrears = 0;
  else {
    g.home.arrears += 1;
    notes.push(g.home.arrears >= 2 ? "The landlord comes with two men and a cart." : "The landlord knocks, and says he'll come back tomorrow.");
    if (g.home.arrears >= 2) g.over = g.over ?? "evicted";
  }
  if (stew || payIf(pay.food, HOUSE.food)) g.home.hungry = 0;
  else {
    g.home.hungry += 1;
    notes.push("Supper is bread and water. The children don't complain, which is worse.");
  }
  if (payIf(pay.coal, HOUSE.coal)) g.home.cold = 0;
  else {
    g.home.cold += 1;
    notes.push("No fire. You all sleep in your coats.");
  }

  if (g.home.hungry || g.home.cold || g.home.arrears) g.home.badNights += 1;

  // new illness
  if (!g.home.ill && !g.over) {
    if (g.flags.includes("jo_home") && !g.flags.includes("jo_fever")) {
      g.flags.push("jo_fever");
      g.home.ill = kid2;
      g.home.illNights = 0;
      notes.push(`Jo sleeps by your fire and is better by morning. But ${kid2} wakes up burning. It's the same fever.`);
    } else if (g.flags.includes("boots_skipped") && g.home.cold >= 1 && !g.flags.includes("polly_chill")) {
      g.flags.push("polly_chill");
      g.home.ill = kid1;
      g.home.illNights = 0;
      notes.push(`${kid1} has a wet cough since the boots, and no fire to sit by. By midnight it is a fever.`);
    } else if (g.home.hungry >= 2 || g.home.cold >= 2) {
      g.home.ill = kid1;
      g.home.illNights = 0;
      notes.push(`${kid1} has caught a chill and a fever with it.`);
    }
  }
  if (!notes.length) notes.push(`${HOUSE.wife} has kept supper warm. The children are asleep. A quiet night.`);
  g.night = { wage: earned, spent, notes };
  g.screen = g.over ? "over" : "night";
  return g;
}

export function nextDay(g0: Game): Game {
  const g = clone(g0);
  if (g.over) {
    g.screen = "over";
    return g;
  }
  if (g.day >= LAST_DAY) {
    g.screen = "file";
    return g;
  }
  startDay(g, g.day + 1);
  return g;
}

/** "Try the day again": back to this morning */
export function retryDay(g0: Game): Game | null {
  if (!g0.snapshot) return null;
  const g = JSON.parse(g0.snapshot) as Game;
  g.snapshot = g0.snapshot;
  return g;
}

export const goTo = (g0: Game, screen: Screen): Game => ({ ...g0, screen });

export function epilogue(g: Game) {
  return EPILOGUE.filter((e) => allMet(g, e.requires)).map((e) => e.text);
}

export function ending(g: Game) {
  return titleFor({
    favour: g.meters.favour,
    good: g.meters.good,
    money: g.meters.money,
    purse: g.purse,
    badNights: g.home.badNights ?? 0,
    reforms: REFORM_FLAGS.filter((f) => g.flags.includes(f)).length,
    bribes: BRIBE_FLAGS.filter((f) => g.flags.includes(f)).length,
  });
}

export function homeLine(g: Game) {
  if (g.home.ill) return `${g.home.ill} is still ill at home.`;
  if (g.home.hungry || g.home.cold) return "Your family got through the week, cold and hungry some nights.";
  return "Your family ate every night and had a fire. In that street, that is a lot.";
}

export const auditor = AUDITOR;

/* ------------------------------ corkboard ------------------------------ */
export type BoardStrand = { id: string; a: string; b: string; label: string; state: StrandState | "plain"; note?: string; fresh: boolean };

export function board(g: Game) {
  const strands: BoardStrand[] = STRANDS.filter((s) => allMet(g, s.reveal)).map((s) => {
    const st = s.states?.find((x) => allMet(g, x.when));
    return { id: s.id, a: s.a, b: s.b, label: s.label, state: st?.state ?? "plain", note: st?.note, fresh: !g.boardSeen.includes(s.id) };
  });
  const onBoard = new Set<string>();
  for (const s of strands) {
    onBoard.add(s.a);
    onBoard.add(s.b);
  }
  for (const p of PINS) if (p.caseId && met(g, `seen@${p.caseId}`)) onBoard.add(p.id);
  const pins = PINS.filter((p) => onBoard.has(p.id));
  return { pins, strands, fresh: strands.filter((s) => s.fresh).length };
}

export function lookAtBoard(g0: Game): Game {
  const ids = board(g0).strands.map((s) => s.id);
  if (ids.every((id) => g0.boardSeen.includes(id))) return g0;
  return { ...g0, boardSeen: ids };
}

/** clock shown on the desk: 9 o'clock at the start, 5 o'clock at the end */
export function clock(g: Game) {
  const total = dayInfo(g.day).hours + (g.day === LAST_DAY && g.flags.includes("reform") ? REFORM_BONUS : 0);
  const h = 9 + (total - g.hours);
  const twelve = h > 12 ? h - 12 : h;
  return { label: `${twelve} o'clock`, left: g.hours, total };
}

/* ------------------------------ storage ------------------------------ */
export function loadGame(): Game | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const g = JSON.parse(raw) as Game;
    if (g?.v !== 2) return null;
    g.boardSeen ??= [];
    g.home.badNights ??= 0;
    return g;
  } catch {
    return null;
  }
}
export function saveGame(g: Game) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(g));
  } catch {
    /* private mode: the game still works, it just won't remember */
  }
}
export function clearGame() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}
export function loadSound(): boolean {
  try {
    return localStorage.getItem(PREFS_KEY) !== "mute";
  } catch {
    return true;
  }
}
export function saveSound(on: boolean) {
  try {
    localStorage.setItem(PREFS_KEY, on ? "on" : "mute");
  } catch {
    /* ignore */
  }
}
