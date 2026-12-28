// Skyline rules. `step(state, act)` returns a new state and never touches the old one.
import { CARD, CARDS } from "./cards";
import type { Act, AttackKind, Approach, Chip, Choice, Fx, Outcome, PersonId, RivalId, Seat, SeatKind, State, StatKey, Vote } from "./types";

export const RUNGS = ["Trainee", "Engineer", "Senior", "Lead", "Director"] as const;
/** Pay per quarter in lakh, by rung. Half is spent on living. */
export const PAY = [2, 4, 7, 11, 18];
/** Score needed to leave each rung. */
export const BARS = [38, 50, 58, 64];
export const JOB_QUARTERS = 16;
export const CO_QUARTERS = 12;
export const ERA_QUARTERS = 8;
/** Share sold in each funding round, in percent of what you still hold. */
export const ROUNDS = [24, 22, 18, 15];
/** Share that wins. Shown to the player from the first day of Act 2. */
export const LIVE_SHARE = 34;
/** Lakh earned per quarter for each percent of the market. */
export const INCOME = 2.6;
/** Below this morale, one person leaves every quarter. */
export const QUIT_AT = 25;
/** Each person can look after this much market share before work piles up. */
export const LOAD = 3;

export const PEOPLE: Record<PersonId, { name: string; job: string; back: number; pitch: number }> = {
  nisha: { name: "Nisha", job: "Your manager", back: 12, pitch: 1.15 },
  kabir: { name: "Kabir", job: "Peer and rival", back: 6, pitch: 0.95 },
  farah: { name: "Farah", job: "Senior engineer", back: 8, pitch: 1 },
  tom: { name: "Tom", job: "Finance", back: 7, pitch: 0.8 },
  leela: { name: "Leela", job: "Vice president", back: 18, pitch: 1.05 },
};
export const PERSON_IDS = Object.keys(PEOPLE) as PersonId[];
export const RIVALS: Record<RivalId, { name: string; kinds: AttackKind[] }> = {
  banyan: { name: "Banyan", kinds: ["suit", "poach"] },
  paper: { name: "Paperplane", kinds: ["price", "copy"] },
  halo: { name: "Halo Labs", kinds: ["poach", "copy"] },
};
export const RIVAL_IDS = Object.keys(RIVALS) as RivalId[];
export const ATTITUDE = ["Furious", "Cold", "Cool", "Neutral", "Warm", "Friendly", "Ally"];
export const attitude = (n: number) => ATTITUDE[clamp(Math.round(n), -3, 3) + 3];

export const ATTACKS: Record<AttackKind, { name: string; fx: Fx; answers: { label: string; fx: Fx; locked?: (s: State) => string | null }[] }> = {
  suit: {
    name: "a lawsuit",
    fx: { cash: -34, morale: -5 },
    answers: [
      { label: "Hire a lawyer", fx: { cash: -13 } },
      { label: "Settle early", fx: { reach: -5, cash: -4 } },
    ],
  },
  price: {
    name: "a price war",
    fx: { share: -2, reach: -7 },
    answers: [
      { label: "Lock in customers", fx: { cash: -14 } },
      { label: "Sell on quality", fx: { morale: -4 }, locked: (s) => (s.stats.product >= 40 ? null : "Needs product 40") },
    ],
  },
  poach: {
    name: "a raid on your team",
    fx: { team: -2, morale: -8, product: -4 },
    answers: [
      { label: "Raise pay", fx: { cash: -15 } },
      { label: "Ask them to stay", fx: {}, locked: (s) => (s.stats.morale >= 65 ? null : "Needs morale 65") },
    ],
  },
  copy: {
    name: "a copy of your product",
    fx: { share: -1.2, product: -7 },
    answers: [
      { label: "Ship the next thing", fx: { morale: -7, product: 2 } },
      { label: "Tell the press", fx: { heat: 6, reach: 2 } },
    ],
  },
};

const SEAT_WANTS: Record<SeatKind, string> = {
  logic: "wants evidence",
  people: "cares about the team",
  money: "wants something back",
  careful: "hates being pushed",
  bold: "respects strength",
};
export const wants = (k: SeatKind) => SEAT_WANTS[k];
const SWAY: Record<SeatKind, Record<Approach, number>> = {
  logic: { numbers: 2, promise: 0, favour: 1, pressure: -1 },
  people: { numbers: 0, promise: 2, favour: 1, pressure: -1 },
  money: { numbers: 1, promise: 0, favour: 2, pressure: 0 },
  careful: { numbers: 1, promise: 1, favour: 1, pressure: -2 },
  bold: { numbers: 0, promise: 1, favour: 0, pressure: 2 },
};

const LABEL: Record<StatKey, string> = {
  work: "Work", seen: "Seen", energy: "Energy", money: "Savings", skill: "Skill", idea: "Idea", favours: "Favours",
  cash: "Cash", product: "Product", reach: "Reach", team: "Team", morale: "Morale", share: "Share", stake: "Your stake", trust: "Board trust", heat: "Heat",
};
const CAP: Partial<Record<StatKey, [number, number]>> = {
  work: [0, 30], seen: [0, 25], energy: [0, 100], skill: [0, 100], idea: [0, 100], favours: [0, 6], money: [0, 9999],
  product: [0, 100], reach: [0, 100], team: [1, 60], morale: [0, 100], share: [0, 100], stake: [1, 100], trust: [0, 100], heat: [0, 100],
};

export function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}
const round1 = (n: number) => Math.round(n * 10) / 10;

function rand(s: State): number {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(s: State, a: readonly T[]): T => a[Math.floor(rand(s) * a.length)];

/* ------------------------------ effects ------------------------------ */

/** Chips for an effect, for showing before and after a choice. */
export function chips(fx: Fx): Chip[] {
  const out: Chip[] = [];
  for (const k of Object.keys(LABEL) as StatKey[]) {
    const v = fx[k];
    if (v) out.push({ label: LABEL[k], v, good: k === "heat" ? v < 0 : v > 0 });
  }
  for (const [p, v] of Object.entries(fx.rel ?? {})) if (v) out.push({ label: PEOPLE[p as PersonId].name, v, good: v > 0 });
  for (const [r, v] of Object.entries(fx.mood ?? {})) if (v) out.push({ label: `${RIVALS[r as RivalId].name} mood`, v, good: v > 0 });
  for (const [r, v] of Object.entries(fx.power ?? {})) if (v) out.push({ label: `${RIVALS[r as RivalId].name} strength`, v, good: v < 0 });
  if (fx.secret) out.push({ label: `${PEOPLE[fx.secret].name}'s secret`, v: 1, good: true });
  return out;
}

function apply(s: State, fx: Fx) {
  for (const k of Object.keys(LABEL) as StatKey[]) {
    const v = fx[k];
    if (v === undefined) continue;
    const [lo, hi] = CAP[k] ?? [-9999, 99999];
    s.stats[k] = round1(clamp(s.stats[k] + v, lo, hi));
  }
  for (const [p, v] of Object.entries(fx.rel ?? {})) s.people[p as PersonId].rel = clamp(s.people[p as PersonId].rel + (v ?? 0), -3, 3);
  for (const [r, v] of Object.entries(fx.mood ?? {})) s.rivals[r as RivalId].mood = clamp(s.rivals[r as RivalId].mood + (v ?? 0), -3, 3);
  for (const [r, v] of Object.entries(fx.power ?? {})) s.rivals[r as RivalId].power = clamp(s.rivals[r as RivalId].power + (v ?? 0), 0, 100);
  if (fx.secret) s.people[fx.secret].secret = true;
  if (fx.flag && !s.flags.includes(fx.flag)) s.flags.push(fx.flag);
  if (fx.stance) s.stance = fx.stance;
  if (fx.end) finish(s, fx.end);
}

function outcome(s: State, title: string, text: string, fx: Fx, sound?: Outcome["sound"]) {
  const c = chips(fx);
  const good = c.filter((x) => x.good).length;
  s.outcome = { title, text, chips: c, sound: sound ?? (fx.secret ? "secret" : c.length === 0 ? "card" : good * 2 >= c.length ? "gain" : "loss") };
  if (s.phase !== "end") s.phase = "result";
}

function note(s: State, line: string) {
  s.log.push(line);
  if (s.log.length > 60) s.log.shift();
}

function finish(s: State, end: State["end"]) {
  s.end = end;
  s.phase = "end";
  s.card = null;
  s.vote = null;
}

/* ------------------------------ start ------------------------------ */

export function newGame(seed: number): State {
  const person = (rel: number) => ({ rel, secret: false, spent: false, left: false });
  const rival = (share: number, power: number) => ({ share, power, mood: 0, alive: true, rest: 2, pact: 0 });
  return {
    v: 1, seed, rng: seed >>> 0, name: "You", company: "", act: "job", q: 0, phase: "title", slots: 0,
    stats: {
      work: 0, seen: 0, energy: 80, money: 0, skill: 10, idea: 0, favours: 0,
      cash: 0, product: 0, reach: 0, team: 1, morale: 60, share: 0, stake: 100, trust: 60, heat: 0,
    },
    rung: 0, misses: 0, bossMood: 0, backed: [],
    people: { nisha: person(0), kabir: person(0), farah: person(0), tom: person(0), leela: person(0) },
    rivals: { banyan: rival(44, 64), paper: rival(22, 46), halo: rival(8, 34) },
    rounds: 0, stance: null, threat: null, shield: false, flow: 0, used: [], flags: [], card: null, outcome: null, review: null, vote: null, end: null, log: [],
  };
}

/* ------------------------------ quarters ------------------------------ */

export const actQuarters = (s: State) => (s.act === "job" ? JOB_QUARTERS : s.act === "company" ? CO_QUARTERS : ERA_QUARTERS);

function beginQuarter(s: State) {
  s.q++;
  s.shield = false;
  s.outcome = null;
  s.review = null;
  if (s.act === "job") {
    s.bossMood = Math.round(rand(s) * 12 - 6);
    s.slots = s.stats.energy < 15 ? 1 : 2;
  } else {
    s.slots = 2;
    threaten(s);
  }
  const fixed = CARDS.find((c) => c.act === s.act && c.at === s.q && !s.used.includes(c.id) && (!c.when || c.when(s)));
  const bag = CARDS.filter((c) => c.act === s.act && c.at === undefined && !s.used.includes(c.id) && (!c.when || c.when(s)));
  const card = fixed ?? (bag.length ? pick(s, bag) : null);
  if (card) {
    s.card = card.id;
    s.used.push(card.id);
    s.phase = "card";
  } else {
    s.card = null;
    s.phase = "plan";
  }
}

function endQuarter(s: State) {
  if (s.act === "job") return endJobQuarter(s);
  endCompanyQuarter(s);
}

function endJobQuarter(s: State) {
  s.stats.money = round1(s.stats.money + PAY[s.rung] / 2);
  s.stats.energy = clamp(s.stats.energy + 9, 0, 100);
  if (s.q % 2 === 0) return doReview(s);
  afterJobQuarter(s);
}

function afterJobQuarter(s: State) {
  if (s.misses >= 4 || (s.misses >= 3 && s.people.nisha.rel <= -2)) {
    note(s, "You were let go from Banyan.");
    s.stats.money += 4;
    s.flags.push("fired");
    s.phase = "found";
    return;
  }
  if (s.q >= JOB_QUARTERS) {
    note(s, "You left Banyan before it could be sold.");
    s.phase = "found";
    return;
  }
  beginQuarter(s);
}

/** What the next review would say right now. Shown all the time. */
export function reviewParts(s: State) {
  const back = Math.min(20, s.backed.reduce((n, p) => n + PEOPLE[p].back, 0));
  return [
    { label: "Work", v: Math.round(s.stats.work), max: 30 },
    { label: "Seen", v: Math.round(s.stats.seen), max: 25 },
    { label: "Boss", v: s.people.nisha.rel * 4, max: 12 },
    { label: "Backed by", v: back, max: 20 },
    { label: "Boss mood", v: s.bossMood, max: 6 },
  ];
}

function doReview(s: State) {
  if (s.rung >= 4) return afterJobQuarter(s);
  const parts = reviewParts(s);
  const total = parts.reduce((n, p) => n + p.v, 0);
  const bar = BARS[s.rung];
  const passed = total >= bar;
  s.review = { parts, total, bar, passed };
  s.phase = "review";
  if (!passed) s.misses++;
}

function afterReview(s: State) {
  const r = s.review!;
  s.review = null;
  s.backed = [];
  if (r.passed && s.rung === 3) return startVote(s, "director");
  if (r.passed) promote(s);
  else {
    s.stats.work = round1(s.stats.work * 0.5);
    s.stats.seen = round1(s.stats.seen * 0.5);
    afterJobQuarter(s);
  }
}

function promote(s: State) {
  s.rung++;
  s.misses = 0;
  s.stats.work = 0;
  s.stats.seen = round1(s.stats.seen * 0.4);
  note(s, `Promoted to ${RUNGS[s.rung]} in quarter ${s.q}.`);
  s.people.kabir.rel = clamp(s.people.kabir.rel - 1, -3, 3);
  outcome(s, RUNGS[s.rung], "The lift stops one floor higher. Your badge is a new colour. Kabir says well done, a second late.", { money: 2 }, "promo");
  s.stats.money += 2;
  s.flags.push("pending");
}

/* ------------------------------ votes ------------------------------ */

function startVote(s: State, why: Vote["why"]) {
  const seats: Seat[] = [];
  const add = (name: string, kind: SeatKind, lean: number) => seats.push({ name, kind, lean: clamp(Math.round(lean), -2, 2) });
  if (why === "director") {
    add("Nisha", "logic", s.people.nisha.rel / 2);
    add("Leela", "careful", s.people.leela.rel / 2);
    add("Tom", "money", s.people.tom.rel / 2);
    add("Farah", "people", s.people.farah.rel / 2);
    add("The chair", "bold", -1);
  } else {
    add(warmOrAbove(s, "leela") ? "Leela" : "The chair", "careful", warmOrAbove(s, "leela") ? 2 : -1);
    add("First investor", "money", s.stats.trust >= 50 ? 1 : -1);
    add("Your team's seat", "people", s.stats.morale >= 60 ? 1 : s.stats.morale < 40 ? -1 : 0);
    add("The fund", "logic", s.stats.share >= 20 ? 1 : -1);
    add("The old hand", "bold", s.stats.stake >= 40 ? 0 : -1);
  }
  s.vote = { why, against: why === "director" ? "Kabir" : why === "board" ? "the board's own choice" : RIVALS[strongest(s)].name, seats, round: 1, rounds: 4, next: 0, note: "" };
  s.vote.next = opponentTarget(s.vote);
  s.phase = "vote";
}

const warmOrAbove = (s: State, p: PersonId) => s.people[p].rel >= 1;

function opponentTarget(v: Vote) {
  let best = 0;
  for (let i = 1; i < v.seats.length; i++) if (Math.abs(v.seats[i].lean - 1) < Math.abs(v.seats[best].lean - 1)) best = i;
  return best;
}

export function approachLocked(s: State, how: Approach): string | null {
  if (how === "favour") return s.stats.favours >= 1 ? null : "No favours left";
  if (how === "pressure") return s.act !== "job" || PERSON_IDS.some((p) => s.people[p].secret && !s.people[p].spent) ? null : "You know no secrets";
  return null;
}

function castVote(s: State, seat: number, how: Approach) {
  const v = s.vote!;
  if (!v.seats[seat] || approachLocked(s, how)) return;
  const t = v.seats[seat];
  const d = SWAY[t.kind][how];
  t.lean = clamp(t.lean + d, -2, 2);
  if (how === "favour") s.stats.favours--;
  if (how === "pressure") {
    if (s.act === "job") {
      const p = PERSON_IDS.find((x) => s.people[x].secret && !s.people[x].spent)!;
      s.people[p].spent = true;
    } else s.stats.heat = clamp(s.stats.heat + 6, 0, 100);
  }
  const o = v.seats[v.next];
  o.lean = clamp(o.lean - 1, -2, 2);
  v.note = `${t.name} ${d > 0 ? "leans your way" : d < 0 ? "did not like that" : "did not move"}. ${v.against} worked on ${o.name}.`;
  v.round++;
  v.next = opponentTarget(v);
  if (v.round > v.rounds) endVote(s);
}

function endVote(s: State) {
  const v = s.vote!;
  const yes = v.seats.filter((x) => x.lean > 0).length;
  const won = yes > v.seats.length / 2;
  s.vote = null;
  const tally = `${yes} of ${v.seats.length} seats were with you.`;
  note(s, `${won ? "Won" : "Lost"} the vote against ${v.against}: ${yes} of ${v.seats.length}.`);
  if (v.why === "director") {
    if (won) {
      promote(s);
      s.outcome!.text = `${tally} You are a Director. The view has a horizon in it.`;
    } else {
      s.misses++;
      s.stats.work = round1(s.stats.work * 0.5);
      s.stats.seen = round1(s.stats.seen * 0.5);
      outcome(s, "Not this time", `${tally} Kabir is kind about it, which is worse.`, {}, "fail");
      s.flags.push("pending");
    }
    return;
  }
  if (!won) return finish(s, "shown");
  apply(s, { trust: 22 });
  outcome(s, "You keep your company", `${tally} Nobody says sorry. Somebody brings tea.`, { trust: 22 }, "block");
  s.flags.push(v.why === "bid" ? "bidwon" : "pending");
  if (v.why === "bid") s.flags.push("pending");
}

/* ------------------------------ company ------------------------------ */

function found(s: State, company: string) {
  s.company = company.trim().slice(0, 18) || "Floor One";
  const farah = warmOrAbove(s, "farah");
  s.act = "company";
  s.q = 0;
  s.stats.cash = round1(26 + s.stats.money * 0.8);
  s.stats.product = round1(8 + s.stats.idea * 0.32 + s.stats.skill * 0.18 + (farah ? 8 : 0));
  s.stats.reach = round1(4 + s.rung * 3 + (warmOrAbove(s, "leela") ? 4 : 0));
  s.stats.team = farah ? 3 : 2;
  s.stats.stake = farah ? 80 : 100;
  s.stats.share = round1(1.5 + s.rung * 0.5);
  s.stats.morale = 62;
  s.stats.trust = 60;
  s.people.farah.left = !farah && s.people.farah.rel <= -1;
  if (s.people.farah.left) s.rivals.halo.power += 5;
  if (s.flags.includes("exposed")) s.rivals.banyan.power -= 4;
  s.rivals.banyan.mood = clamp(Math.round((s.people.nisha.rel + s.people.kabir.rel) / 2), -3, 3);
  note(s, `Founded ${s.company}${farah ? " with Farah" : " alone"}.`);
  beginQuarter(s);
}

/** AI answer: arming people pays off slowly, replacing them at once, waiting not at all. */
export function stanceBoost(s: State) {
  if (s.act !== "era") return 1;
  return s.stance === "arm" ? 1 + Math.min(0.32, s.q * 0.045) : s.stance === "replace" ? 1.18 : 1;
}
export const overloaded = (s: State) => s.stats.share > s.stats.team * LOAD;
export const strength = (s: State) => (s.stats.product * 0.55 + s.stats.reach * 0.45) * stanceBoost(s);

export function strongest(s: State): RivalId {
  return RIVAL_IDS.filter((r) => s.rivals[r].alive).sort((a, b) => s.rivals[b].power - s.rivals[a].power)[0] ?? "halo";
}

export function buyPrice(s: State, r: RivalId) {
  return Math.round(60 + s.rivals[r].share * 8);
}

export function raiseCash(s: State) {
  const val = 110 + s.stats.share * 26 + s.stats.product * 2;
  return Math.round((val * (ROUNDS[s.rounds] ?? 0)) / 100);
}
/** Keeping the board to yourself costs this much of the price. */
export const OWN_TERMS = 0.8;
/** True once an investor sits on your board. Only then can a board vote happen. */
export const hasBoard = (s: State) => s.flags.includes("seat");
/** Investors on your board: one for each round sold at the top price. */
export const boardSeats = (s: State) => s.flags.filter((f) => f.startsWith("seat")).length;
/** Under this much trust the board votes on you, if you own less than half. More investors, less patience. */
export const boardVoteAt = (s: State) => 25 + 8 * Math.max(0, boardSeats(s) - 1);

/** Quarters of cash left at the current rate, or 99 when you are not losing money. */
export const runway = (s: State) => (forecast(s) < 0 ? Math.max(0, s.stats.cash) / -forecast(s) : 99);

/** Money in and out this coming quarter if nothing else happens. */
export function forecast(s: State) {
  const perHead = s.stance === "replace" ? 4.4 : s.stance === "arm" ? 6.2 : 5.5;
  return round1(s.stats.share * INCOME - (s.stats.team * perHead + 5));
}

function threaten(s: State) {
  if (s.threat) return;
  const p = s.act === "era" ? 0.55 : s.q < 3 ? 0 : 0.42;
  if (rand(s) >= p) return;
  const open = RIVAL_IDS.filter((r) => s.rivals[r].alive && s.rivals[r].rest <= 0 && s.rivals[r].pact <= 0 && s.rivals[r].mood < 2);
  if (!open.length) return;
  const from = pick(s, open);
  s.threat = { from, kind: pick(s, RIVALS[from].kinds), in: warmOrAbove(s, "tom") ? 2 : 1 };
}

function endCompanyQuarter(s: State) {
  s.flow = forecast(s);
  s.stats.cash = round1(s.stats.cash + s.flow);
  // market share drifts toward relative strength
  const alive = RIVAL_IDS.filter((r) => s.rivals[r].alive);
  const others = 26;
  const total = strength(s) + alive.reduce((n, r) => n + s.rivals[r].power, 0) + others;
  const morale = 0.85 + s.stats.morale / 400;
  s.stats.share = round1(s.stats.share + ((strength(s) / total) * 100 * morale - s.stats.share) * 0.22);
  for (const r of RIVAL_IDS) {
    const x = s.rivals[r];
    if (!x.alive) continue;
    x.share = round1(x.share + ((x.power / total) * 100 - x.share) * 0.2);
    x.rest = Math.max(0, x.rest - 1);
    x.pact = Math.max(0, x.pact - 1);
    const grow = s.act === "era" ? (r === "halo" ? 3 : r === "banyan" ? -2 : 0.5) : r === "paper" ? 1 : 0.5;
    x.power = round1(clamp(x.power + grow, 0, 100));
    if (x.share < 3 && s.q > 2) {
      x.alive = false;
      note(s, `${RIVALS[r].name} closed its doors.`);
    }
  }
  s.stats.product = round1(clamp(s.stats.product - (s.act === "era" ? (s.stance === "wait" ? 4 : 3) : 1.6), 0, 100));
  s.stats.reach = round1(clamp(s.stats.reach - (s.act === "era" ? 2.5 : 1.6), 0, 100));
  if (overloaded(s)) s.stats.morale = round1(clamp(s.stats.morale - 5, 0, 100));
  if (s.stance === "replace") s.stats.morale = round1(clamp(s.stats.morale - 2, 0, 100));
  if (s.stats.morale < QUIT_AT && s.stats.team > 2) {
    s.stats.team--;
    note(s, "Someone on your team quit.");
  }
  s.stats.heat = round1(clamp(s.stats.heat - 1.5, 0, 100));
  if (s.stats.heat >= 50) s.stats.reach = round1(clamp(s.stats.reach - 3, 0, 100));
  if (hasBoard(s)) s.stats.trust = round1(clamp(s.stats.trust + (s.flow >= 0 ? 4 : s.flow < -15 ? -8 : -4), 0, 100));
  if (s.threat) {
    s.threat.in--;
    if (s.threat.in <= 0) return land(s);
  }
  afterCompanyQuarter(s);
}

function land(s: State) {
  const t = s.threat!;
  s.threat = null;
  s.rivals[t.from].rest = 2;
  const a = ATTACKS[t.kind];
  if (s.shield) {
    note(s, `Stopped ${a.name} from ${RIVALS[t.from].name}.`);
    outcome(s, "Stopped it", `${RIVALS[t.from].name} tried ${a.name}. You were ready.`, {}, "block");
  } else {
    apply(s, a.fx);
    note(s, `${RIVALS[t.from].name} landed ${a.name}.`);
    outcome(s, "It landed", `${RIVALS[t.from].name} hit you with ${a.name}.`, a.fx, "hit");
  }
  s.flags.push("pending");
}

function afterCompanyQuarter(s: State) {
  if (s.stats.cash < 0) {
    if (!s.flags.includes("bridge")) {
      s.flags.push("bridge", "pending");
      const need = Math.round(-s.stats.cash + 30);
      apply(s, { cash: need, stake: -15, trust: -10 });
      outcome(s, "An emergency loan", "Payroll was four days away. Somebody lends you the money and takes a piece of the company. There is no second one.", { cash: need, stake: -15, trust: -10 }, "warn");
      note(s, "Took an emergency loan.");
      return;
    }
    note(s, "The money ran out.");
    return finish(s, "runway");
  }
  if (hasBoard(s) && s.stats.stake < 50 && s.stats.trust < boardVoteAt(s) && !s.flags.includes("boardvote")) {
    s.flags.push("boardvote");
    return startVote(s, "board");
  }
  if (s.act === "company" && (s.q >= CO_QUARTERS || s.stats.share >= 30)) {
    s.act = "era";
    s.q = 0;
    note(s, "The new era began.");
    for (const r of RIVAL_IDS) s.rivals[r].rest = 1;
    s.rivals.halo.power = clamp(s.rivals.halo.power + 14, 0, 100);
    return beginQuarter(s);
  }
  if (s.act === "era" && s.q === ERA_QUARTERS - 1 && !s.flags.includes("bid") && RIVAL_IDS.some((r) => s.rivals[r].alive)) {
    s.flags.push("bid");
    if (s.stats.stake >= 50) {
      outcome(s, "The bid", `${RIVALS[strongest(s)].name} offers to buy ${s.company}. You own more than half, so you only have to say no once.`, {}, "block");
      s.flags.push("pending");
      return;
    }
    return startVote(s, "bid");
  }
  if (s.act === "era" && s.q >= ERA_QUARTERS) {
    const top = s.stats.share >= LIVE_SHARE;
    return finish(s, top ? (s.stats.morale >= 55 ? "lights" : "skyline") : "standing");
  }
  beginQuarter(s);
}

/* ------------------------------ actions ------------------------------ */

export interface ActionInfo {
  id: string;
  label: string;
  help: string;
  fx: Fx;
  group: "work" | "people" | "company" | "fight" | "answer";
  target?: "person" | "rival";
  locked?: string | null;
}

const draft = (s: State) => {
  const m = 0.7 + s.stats.morale / 200;
  const arm = s.stance === "arm" ? 1.45 : s.stance === "replace" ? 1.2 : 1;
  // the last points are the hardest, and a bigger name at Banyan opens more doors
  const left = (v: number) => 1.3 - v / 100;
  const name = 0.8 + s.rung * 0.08;
  return {
    build: round1((3.4 + Math.min(14, s.stats.team) * 0.6) * m * arm * left(s.stats.product) * (0.9 + s.rung * 0.04)),
    sell: round1((3.6 + Math.min(14, s.stats.team) * 0.55) * m * left(s.stats.reach) * name),
  };
};

export function actions(s: State): ActionInfo[] {
  if (s.act === "job") {
    return [
      { id: "work", label: "Do good work", help: "Fills the Work part of your review.", group: "work", fx: { work: 9 + Math.round(s.stats.skill / 8), energy: -13 } },
      { id: "seen", label: "Be seen", help: "Demos, notes, and speaking in the room.", group: "work", fx: { seen: 9, energy: -9 } },
      { id: "learn", label: "Learn", help: "Makes every later piece of work better.", group: "work", fx: { skill: 8, energy: -7 } },
      { id: "side", label: "Side project", help: "Your own idea. It becomes your first product.", group: "work", fx: { idea: 10, energy: -10 } },
      { id: "rest", label: "Rest", help: "Below 15 energy you only get one action.", group: "work", fx: { energy: 26 } },
      { id: "help", label: "Help someone", help: "They like you more, and owe you a favour.", group: "people", target: "person", fx: { favours: 1, energy: -10 } },
      { id: "talk", label: "Spend time with someone", help: "They like you more. Warm people tell you things.", group: "people", target: "person", fx: { energy: -4 } },
      { id: "back", label: "Ask for backing", help: "They speak for you in the next review. Costs a favour.", group: "people", target: "person", fx: { favours: -1 }, locked: s.stats.favours >= 1 ? null : "Needs a favour" },
    ];
  }
  const d = draft(s);
  const raise = raiseCash(s);
  const sold = round1((s.stats.stake * (ROUNDS[s.rounds] ?? 0)) / 100);
  const noRaise = s.rounds >= ROUNDS.length ? "No rounds left" : hasBoard(s) && s.stats.trust < 30 ? "The board won't back it" : null;
  const list: ActionInfo[] = [
    { id: "build", label: "Build", help: "Makes the product better.", group: "company", fx: { product: d.build } },
    { id: "sell", label: "Sell", help: "More people hear about you.", group: "company", fx: { reach: d.sell, cash: 4 } },
    { id: "hire", label: "Hire two people", help: "Faster work, and more pay every quarter.", group: "company", fx: { team: 2, cash: -9 }, locked: s.stats.cash >= 9 ? null : "Needs ₹9L" },
    { id: "care", label: "Look after the team", help: "Morale changes how fast everything goes.", group: "company", fx: { morale: 12, cash: -4 }, locked: s.stats.cash >= 4 ? null : "Needs ₹4L" },
    { id: "raise", label: "Raise at the top price", help: hasBoard(s) ? "Most cash. One more investor on the board, and it loses patience sooner." : "Most cash. The investor takes a board seat, and a board can vote you out.", group: "company", fx: { cash: raise, stake: -sold }, locked: noRaise },
    { id: "raiseOwn", label: "Raise on your terms", help: "A fifth less cash for the same piece. No new board seat.", group: "company", fx: { cash: Math.round(raise * OWN_TERMS), stake: -sold }, locked: noRaise },
    { id: "trim", label: "Let two people go", help: "Saves pay. Everyone notices.", group: "company", fx: { team: -2, morale: -14 }, locked: s.stats.team > 3 ? null : "Team is too small" },
    { id: "undercut", label: "Price war", help: "Takes strength from a rival. Costs you margin.", group: "fight", target: "rival", fx: { cash: -22, heat: 5 }, locked: s.stats.cash >= 22 ? null : "Needs ₹22L" },
    { id: "poach", label: "Hire their best", help: "Their loss, your product. They will be angry.", group: "fight", target: "rival", fx: { cash: -18, product: 4, heat: 3 }, locked: s.stats.cash >= 18 ? null : "Needs ₹18L" },
    { id: "deal", label: "Make a pact", help: "No attacks for three quarters. They must not dislike you.", group: "fight", target: "rival", fx: { reach: -1 } },
    { id: "buy", label: "Buy a rival", help: "Only when they are weak. Most of their customers stay.", group: "fight", target: "rival", fx: { heat: 28 }, locked: s.stats.heat >= 40 ? "Regulators would block it" : null },
  ];
  if (s.threat && !s.shield) {
    ATTACKS[s.threat.kind].answers.forEach((a, i) =>
      list.unshift({ id: `answer${i}`, label: a.label, help: `Stops ${ATTACKS[s.threat!.kind].name} from ${RIVALS[s.threat!.from].name}.`, group: "answer", fx: a.fx, locked: a.locked?.(s) ?? ((a.fx.cash ?? 0) < 0 && s.stats.cash < -(a.fx.cash ?? 0) ? `Needs ₹${-(a.fx.cash ?? 0)}L` : null) }),
    );
  }
  return list;
}

/** Reason this target cannot be picked, or null. */
export function targetLocked(s: State, id: string, who: PersonId | RivalId): string | null {
  if (who in PEOPLE) {
    const p = s.people[who as PersonId];
    if (p.left) return "Has left";
    if (id === "back") return p.rel < 1 ? "Must be Warm" : s.backed.includes(who as PersonId) ? "Already backing you" : null;
    return null;
  }
  const r = s.rivals[who as RivalId];
  if (!r.alive) return "Closed";
  if (id === "deal") return r.pact > 0 ? "Pact in place" : r.mood < 0 ? "They dislike you" : null;
  if (id === "buy") {
    if (r.share > s.stats.share * 0.8) return "Too big to buy";
    return s.stats.cash >= buyPrice(s, who as RivalId) ? null : `Costs ₹${buyPrice(s, who as RivalId)}L`;
  }
  return null;
}

function doAction(s: State, id: string, who?: PersonId | RivalId) {
  const a = actions(s).find((x) => x.id === id);
  if (!a || a.locked || s.slots <= 0) return;
  if (a.target && (!who || targetLocked(s, id, who))) return;
  const fx: Fx = { ...a.fx };
  let text = a.help;
  let title = a.label;
  let sound: Outcome["sound"] | undefined;

  if (a.target === "person") {
    const p = who as PersonId;
    const n = PEOPLE[p].name;
    title = `${a.label}: ${n}`;
    if (id === "help") {
      fx.rel = { [p]: 1 };
      text = `${n} will remember it.`;
    } else if (id === "talk") {
      fx.rel = { [p]: s.people[p].rel < 2 ? 1 : 0 };
      const learns = s.people[p].rel >= 1 && !s.people[p].secret;
      if (learns) {
        fx.secret = p;
        text = SECRETS[p];
      } else text = `An hour with ${n}. Mostly not about work.`;
    } else {
      s.backed.push(p);
      text = `${n} will speak for you. That is worth ${PEOPLE[p].back} in the next review.`;
      sound = "gain";
    }
  } else if (a.target === "rival") {
    const r = who as RivalId;
    const n = RIVALS[r].name;
    title = `${a.label}: ${n}`;
    if (id === "undercut") {
      fx.power = { [r]: -7 };
      fx.mood = { [r]: -1 };
      text = `You take customers ${n} thought were safe.`;
    } else if (id === "poach") {
      fx.power = { [r]: -5 };
      fx.mood = { [r]: -2 };
      text = `Two of ${n}'s best start with you on Monday.`;
    } else if (id === "deal") {
      s.rivals[r].pact = 3;
      fx.mood = { [r]: 1 };
      text = `You and ${n} leave each other alone for a while.`;
      sound = "block";
    } else {
      const price = buyPrice(s, r);
      fx.cash = -price;
      fx.share = round1(s.rivals[r].share * 0.75);
      fx.reach = 8;
      fx.team = 3;
      s.rivals[r].alive = false;
      s.rivals[r].share = 0;
      s.rivals[r].power = 0;
      if (s.threat?.from === r) s.threat = null;
      text = `${n}'s sign comes down on Friday. Yours goes up on Monday.`;
      note(s, `Bought ${n}.`);
      sound = "promo";
    }
  } else if (id.startsWith("answer")) {
    s.shield = true;
    text = "You will be ready when it comes.";
    sound = "block";
  } else if (id === "raise" || id === "raiseOwn") {
    const own = `You now own ${Math.round(s.stats.stake + (fx.stake ?? 0))}% of ${s.company}.`;
    s.rounds++;
    if (id === "raise") {
      text = `The money is in by Thursday. ${own} ${hasBoard(s) ? "The board grows by one chair." : "The investor takes a seat on your board."}`;
      s.flags.push(hasBoard(s) ? `seat${boardSeats(s) + 1}` : "seat");
      s.stats.trust = Math.max(s.stats.trust, 55);
    } else {
      if (!s.flags.includes("own")) s.flags.push("own");
      text = `Less money, and it takes a month longer. ${own} ${hasBoard(s) ? "No new chair at the board table." : "The only chair at the board table is yours."}`;
    }
    note(s, `Raised ₹${fx.cash}L${id === "raise" ? " at the top price" : " on your own terms"}.`);
    sound = "cash";
  }

  if (s.stats.energy <= 0 && s.act === "job") text += " You are running on nothing.";
  apply(s, fx);
  s.slots--;
  if (s.phase !== "end") outcome(s, title, text, fx, sound);
  // burnout costs the rest of the quarter, and from the second time people notice. It never ends the game.
  if (s.act === "job" && s.stats.energy <= 0) {
    const again = s.flags.includes("burnt");
    if (!again) {
      s.flags.push("burnt");
      note(s, `Burned out in quarter ${s.q}.`);
    }
    s.slots = 0;
    const rest: Fx = again ? { energy: 20, seen: -4 } : { energy: 20 };
    apply(s, rest);
    outcome(s, "Burnout", again ? "Your desk again, and the same doctor. Two more weeks. People have started to plan around you." : "You wake up at your desk. The doctor says two weeks. The rest of this quarter is gone.", rest, "warn");
  }
}

const SECRETS: Record<PersonId, string> = {
  nisha: "Nisha was told to cut one person from the team. She keeps not doing it.",
  kabir: "Kabir's famous demo was Farah's work.",
  farah: "Farah has an offer letter in her drawer.",
  tom: "Tom knows the layoff date. It is quarter ten.",
  leela: "Leela is talking to a buyer. It is Halo.",
};

function choose(s: State, c: Choice, title: string) {
  if (c.locked?.(s)) return;
  const hit = c.odds === undefined || rand(s) < c.odds;
  const fx = hit ? c.fx : c.miss!.fx;
  const say = hit ? c.say : c.miss!.say;
  apply(s, fx);
  s.card = null;
  if (s.phase === "end") return;
  outcome(s, title, say, fx, fx.stance ? "era" : undefined);
}

/** After a result screen: where to go next. */
function proceed(s: State) {
  s.outcome = null;
  const i = s.flags.indexOf("pending");
  if (i >= 0) {
    s.flags.splice(i, 1);
    return s.act === "job" ? afterJobQuarter(s) : afterCompanyQuarter(s);
  }
  if (s.slots > 0) {
    s.phase = "plan";
    return;
  }
  endQuarter(s);
}

export function step(prev: State, a: Act): State {
  const s = structuredClone(prev);
  switch (a.t) {
    case "start":
      if (s.phase !== "title") return prev;
      s.name = a.name.trim().slice(0, 16) || "You";
      beginQuarter(s);
      return s;
    case "choose": {
      const c = s.card ? CARD[s.card] : null;
      if (s.phase !== "card" || !c?.choices[a.i]) return prev;
      choose(s, c.choices[a.i], c.title);
      return s;
    }
    case "next":
      if (s.phase === "result") proceed(s);
      else if (s.phase === "review") afterReview(s);
      else return prev;
      return s;
    case "do":
      if (s.phase !== "plan") return prev;
      doAction(s, a.id, a.who);
      return s;
    case "skip":
      if (s.phase !== "plan") return prev;
      s.slots = 0;
      endQuarter(s);
      return s;
    case "leave":
      if (s.act !== "job" || s.rung < 1 || s.phase !== "plan") return prev;
      note(s, `Left Banyan as ${RUNGS[s.rung]}.`);
      s.phase = "found";
      return s;
    case "found":
      if (s.phase !== "found") return prev;
      found(s, a.company);
      return s;
    case "vote":
      if (s.phase !== "vote") return prev;
      castVote(s, a.seat, a.how);
      return s;
  }
}
