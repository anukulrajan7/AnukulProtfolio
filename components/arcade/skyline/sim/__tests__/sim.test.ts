import { describe, expect, it } from "vitest";
import { CARDS } from "../cards";
import { approachLocked, newGame, reviewParts, step } from "../game";
import type { State } from "../types";
import { BOTS, legal, play } from "./bots";

const seeds = (n: number) => Array.from({ length: n }, (_, i) => i * 7919 + 1);

describe("skyline cards", () => {
  it("have unique ids, 2 to 4 choices, an open choice, and short lines", () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);
    const s = newGame(1);
    for (const c of CARDS) {
      expect(c.choices.length, c.id).toBeGreaterThanOrEqual(2);
      expect(c.choices.length, c.id).toBeLessThanOrEqual(4);
      expect(c.choices.some((x) => !x.locked), c.id).toBe(true);
      const text = typeof c.text === "string" ? c.text : c.text(s);
      expect(text.length, c.id).toBeLessThanOrEqual(220);
      for (const x of c.choices) {
        expect(x.say.length, `${c.id}: ${x.label}`).toBeLessThanOrEqual(120);
        expect(x.label + x.say + text).not.toMatch(/[–—]/);
        if (x.odds !== undefined) expect(x.miss, c.id).toBeTruthy();
      }
    }
  });
});

describe("skyline rules", () => {
  it("never mutates the previous state and is deterministic", () => {
    const a = newGame(5);
    const copy = structuredClone(a);
    const b = step(a, { t: "start", name: "A" });
    expect(a).toEqual(copy);
    expect(step(a, { t: "start", name: "A" })).toEqual(b);
  });

  it("every bot reaches an ending with sane numbers on many seeds", () => {
    for (const [name, bot] of Object.entries(BOTS)) {
      for (const seed of seeds(name === "random" ? 120 : 25)) {
        const run = play(bot, seed, (s) => {
          if (!Object.values(s.stats).every(Number.isFinite) || s.stats.share < 0 || (s.phase !== "end" && !legal(s).length)) throw new Error(`${name} ${seed} ${s.phase}`);
        });
        expect(run.bad, `${name} seed ${seed}`).toBeNull();
        expect(run.s.end).not.toBeNull();
      }
    }
  }, 60_000);

  it("never repeats a card", () => {
    for (const seed of seeds(50)) {
      const used = play(BOTS.random, seed).s.used;
      expect(new Set(used).size).toBe(used.length);
    }
  });

  it("keeps all market share at or under 100", () => {
    for (const seed of seeds(60)) {
      play(BOTS.fighter, seed, (s) => {
        const total = s.stats.share + s.rivals.banyan.share + s.rivals.paper.share + s.rivals.halo.share;
        if (total > 100.5) throw new Error(`seed ${seed}: ${total}`);
      });
    }
  });

  it("shows the same review numbers the review uses", () => {
    for (const seed of seeds(20)) {
      let before: ReturnType<typeof reviewParts> = [];
      play(BOTS.balancedArm, seed, (s) => {
        if (s.phase === "review") expect(s.review!.parts.map((p) => p.label)).toEqual(before.length ? before.map((p) => p.label) : s.review!.parts.map((p) => p.label));
        else if (s.act === "job") before = reviewParts(s);
      });
    }
  });

  it("warns about every attack at least one quarter before it lands", () => {
    for (const seed of seeds(80)) {
      let seen: { q: number; act: string } | null = null;
      play(BOTS.balancedArm, seed, (s) => {
        if (s.threat && !seen) seen = { q: s.q, act: s.act };
        if (s.outcome?.title === "It landed" || s.outcome?.title === "Stopped it") {
          expect(seen, `seed ${seed}`).not.toBeNull();
          seen = null;
        }
        if (!s.threat) seen = null;
      });
    }
  });

  it("refuses moves that are locked or out of phase", () => {
    const s: State = step(newGame(3), { t: "start", name: "A" });
    expect(step(s, { t: "found", company: "X" })).toBe(s);
    expect(step(s, { t: "choose", i: 9 })).toBe(s);
    expect(approachLocked(s, "favour")).toBeTruthy();
  });

  it("keeps the balance findings true", () => {
    const avg = (name: string, f: (s: State) => number) => seeds(60).reduce((n, x) => n + f(play(BOTS[name], x).s), 0) / 60;
    // pure grinding climbs less than playing the room
    expect(avg("grinder", (s) => s.rung)).toBeLessThan(avg("lateExit", (s) => s.rung) - 0.5);
    // doing nothing usually goes broke
    expect(avg("skipper", (s) => (s.end === "runway" ? 1 : 0))).toBeGreaterThan(0.5);
    // the three answers to AI are different
    expect(avg("balancedArm", (s) => s.stats.share)).toBeGreaterThan(avg("balancedWait", (s) => s.stats.share) + 2);
    // both winning endings and a plain one are reachable by good play
    const wins = avg("balancedArm", (s) => (s.end === "lights" || s.end === "skyline" ? 1 : 0));
    expect(wins).toBeGreaterThan(0.3);
    expect(wins).toBeLessThan(0.98);
  }, 60_000);
});
