// Prints a balance table. Run with SKYLINE_BALANCE=1.
import { describe, it } from "vitest";
import { BOTS, play } from "./bots";

describe.runIf(process.env.SKYLINE_BALANCE)("skyline balance", () => {
  it("table", () => {
    const N = 150;
    const lines: string[] = [];
    for (const [name, bot] of Object.entries(BOTS)) {
      const ends: Record<string, number> = {};
      let share = 0, rung = 0, steps = 0, founded = 0, stake = 0, cash = 0, era = 0;
      for (let i = 0; i < N; i++) {
        const { s, steps: n } = play(bot, i * 104729 + 17);
        ends[s.end ?? "none"] = (ends[s.end ?? "none"] ?? 0) + 1;
        rung += s.rung; steps += n;
        if (s.company) { founded++; share += s.stats.share; stake += s.stats.stake; cash += s.stats.cash; }
        if (s.act === "era") era++;
      }
      const f = Math.max(1, founded);
      lines.push(`${name.padEnd(16)} rung ${(rung / N).toFixed(1)} founded ${Math.round((founded / N) * 100)}% era ${Math.round((era / N) * 100)}% share ${(share / f).toFixed(1)} stake ${(stake / f).toFixed(0)} cash ${(cash / f).toFixed(0)} steps ${(steps / N).toFixed(0)} | ${Object.entries(ends).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((v / N) * 100)}%`).join(", ")}`);
    }
    console.log("\n" + lines.join("\n"));
  }, 120_000);
});
