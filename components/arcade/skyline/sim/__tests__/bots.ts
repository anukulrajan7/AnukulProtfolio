// Simulated players for tests and balance runs.
import { CARD } from "../cards";
import { PERSON_IDS, RIVAL_IDS, actions, approachLocked, newGame, step, strongest, targetLocked } from "../game";
import type { Act, Approach, PersonId, RivalId, State } from "../types";

export type Bot = (s: State, r: () => number) => Act;

export function rng(seed: number) {
  let x = seed >>> 0;
  return () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let t = Math.imul(x ^ (x >>> 15), x | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Every legal move right now. */
export function legal(s: State): Act[] {
  switch (s.phase) {
    case "title": return [{ t: "start", name: "Bot" }];
    case "card": return CARD[s.card!].choices.map((c, i) => ({ c, i })).filter((x) => !x.c.locked?.(s)).map((x) => ({ t: "choose", i: x.i }));
    case "result":
    case "review": return [{ t: "next" }];
    case "found": return [{ t: "found", company: "Botco" }];
    case "vote": {
      const out: Act[] = [];
      s.vote!.seats.forEach((_, seat) => (["numbers", "promise", "favour", "pressure"] as Approach[]).forEach((how) => { if (!approachLocked(s, how)) out.push({ t: "vote", seat, how }); }));
      return out;
    }
    case "plan": {
      const out: Act[] = [{ t: "skip" }];
      if (s.act === "job" && s.rung >= 1) out.push({ t: "leave" });
      for (const a of actions(s)) {
        if (a.locked) continue;
        if (!a.target) out.push({ t: "do", id: a.id });
        else for (const w of a.target === "person" ? PERSON_IDS : RIVAL_IDS) if (!targetLocked(s, a.id, w)) out.push({ t: "do", id: a.id, who: w });
      }
      return out;
    }
    default: return [];
  }
}

export const randomBot: Bot = (s, r) => { const l = legal(s); return l[Math.floor(r() * l.length)]; };

const can = (s: State, id: string, who?: PersonId | RivalId) =>
  legal(s).some((a) => a.t === "do" && a.id === id && a.who === who);
const first = (s: State, list: [string, (PersonId | RivalId)?][]): Act => {
  for (const [id, who] of list) if (can(s, id, who)) return { t: "do", id, who };
  return { t: "skip" };
};
const BEST: Record<string, Approach> = { logic: "numbers", people: "promise", money: "favour", careful: "numbers", bold: "promise" };
function voteWell(s: State): Act {
  const v = s.vote!;
  const open = v.seats.map((x, i) => ({ x, i })).filter((o) => o.x.lean < 2).sort((a, b) => Math.abs(a.x.lean - 0.4) - Math.abs(b.x.lean - 0.4));
  const t = open[0] ?? { x: v.seats[0], i: 0 };
  const how = BEST[t.x.kind];
  return { t: "vote", seat: t.i, how: approachLocked(s, how) ? "numbers" : how };
}

export interface Plan { leaveAt?: number; stay?: boolean; stance: 0 | 1 | 2; job: (s: State) => Act; co: (s: State) => Act }
export function planned(p: Plan): Bot {
  return (s) => {
    const l = legal(s);
    if (s.phase === "vote") return voteWell(s);
    if (s.phase === "card") {
      if (s.card === "erademo") return { t: "choose", i: p.stance };
      if (s.card === "tree" && p.stay && l.some((a) => a.t === "choose" && a.i === 0)) return { t: "choose", i: 0 };
      if (s.card === "tree") return { t: "choose", i: 1 };
      const safe = l.filter((a) => a.t === "choose" && !CARD[s.card!].choices[a.i].fx.end);
      return safe[0];
    }
    if (s.phase === "plan") {
      if (s.act === "job") return p.leaveAt && s.q >= p.leaveAt && s.rung >= 1 ? { t: "leave" } : p.job(s);
      return p.co(s);
    }
    return l[0];
  };
}

export const jobBalanced = (s: State): Act => {
  if (s.stats.energy < 32) return { t: "do", id: "rest" };
  if (s.people.nisha.rel < 2) return { t: "do", id: "help", who: "nisha" };
  if (s.people.farah.rel < 1) return { t: "do", id: "help", who: "farah" };
  if (s.people.leela.rel < 1) return { t: "do", id: "talk", who: "leela" };
  if (s.q % 2 === 0 && s.stats.favours > 0 && can(s, "back", "leela")) return { t: "do", id: "back", who: "leela" };
  return first(s, s.stats.work < 24 ? [["work"]] : s.stats.seen < 16 ? [["seen"]] : [["side"]]);
};
const jobWork = (s: State): Act => (s.stats.energy < 25 ? { t: "do", id: "rest" } : { t: "do", id: "work" });
const answerFirst = (s: State): Act | null => {
  for (const id of ["answer0", "answer1"]) if (s.threat && !s.shield && can(s, id)) return { t: "do", id };
  return null;
};
const coBalanced = (s: State): Act =>
  answerFirst(s) ?? (s.stats.cash < 25 && can(s, "raise") ? { t: "do", id: "raise" }
    : s.stats.morale < 50 ? first(s, [["care"], ["build"]])
    : s.stats.team < 7 && s.stats.cash > 45 ? first(s, [["hire"]])
    : s.stats.product <= s.stats.reach ? { t: "do", id: "build" } : { t: "do", id: "sell" });
const coFight = (s: State): Act => {
  const r = strongest(s);
  return answerFirst(s) ?? first(s, [["buy", "paper"], ["buy", "banyan"], ["buy", "halo"], ...(s.stats.cash > 60 ? ([["poach", r], ["undercut", r]] as [string, RivalId][]) : []), ...(s.stats.cash < 25 ? ([["raise"]] as [string][]) : []), ...(s.stats.product <= s.stats.reach ? ([["build"], ["sell"]] as [string][]) : ([["sell"], ["build"]] as [string][]))]);
};
const coRaise = (s: State): Act =>
  can(s, "raise") ? { t: "do", id: "raise" } : answerFirst(s) ?? (s.stats.cash > 30 && s.stats.team < 14 ? first(s, [["hire"]]) : s.stats.product <= s.stats.reach ? { t: "do", id: "build" } : { t: "do", id: "sell" });
const only = (id: string) => (s: State): Act => first(s, [[id], ["build"]]);

export const BOTS: Record<string, Bot> = {
  random: randomBot,
  balancedArm: planned({ leaveAt: 10, stance: 1, job: jobBalanced, co: coBalanced }),
  balancedReplace: planned({ leaveAt: 10, stance: 0, job: jobBalanced, co: coBalanced }),
  balancedWait: planned({ leaveAt: 10, stance: 2, job: jobBalanced, co: coBalanced }),
  fighter: planned({ leaveAt: 10, stance: 1, job: jobBalanced, co: coFight }),
  raiser: planned({ leaveAt: 10, stance: 1, job: jobBalanced, co: coRaise }),
  quickExit: planned({ leaveAt: 3, stance: 1, job: jobBalanced, co: coBalanced }),
  lateExit: planned({ stance: 1, job: jobBalanced, co: coBalanced }),
  climber: planned({ stay: true, stance: 1, job: jobBalanced, co: coBalanced }),
  grinder: planned({ stance: 1, job: jobWork, co: coBalanced }),
  buildOnly: planned({ leaveAt: 10, stance: 1, job: jobBalanced, co: only("build") }),
  sellOnly: planned({ leaveAt: 10, stance: 1, job: jobBalanced, co: only("sell") }),
  skipper: planned({ leaveAt: 10, stance: 2, job: jobBalanced, co: () => ({ t: "skip" }) }),
};

export interface Run { s: State; steps: number; bad: string | null }
export function play(bot: Bot, seed: number, onStep?: (s: State, a: Act) => void): Run {
  const r = rng(seed ^ 0x5bd1e995);
  let s = newGame(seed);
  for (let i = 0; i < 900; i++) {
    if (s.phase === "end") return { s, steps: i, bad: null };
    const a = bot(s, r);
    if (!a) return { s, steps: i, bad: `no move in ${s.phase}` };
    const n = step(s, a);
    if (n === s) return { s, steps: i, bad: `refused ${JSON.stringify(a)} in ${s.phase}` };
    onStep?.(n, a);
    s = n;
  }
  return { s, steps: 900, bad: "never ended" };
}
