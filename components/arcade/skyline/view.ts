// Turns the rules' State into what the canvas, the music and the HUD need.
import type { MusicMode } from "./audio";
import { PERSON_IDS, RIVALS, RIVAL_IDS, forecast } from "./sim/game";
import type { SceneView, State } from "./sim/types";

export const GOOD_ENDS = ["corner", "cheque", "lights", "skyline", "standing"];

/** 0 calm .. 1 crisis. */
export function tension(s: State): number {
  let t = 0;
  if (s.phase === "vote") t = 0.6;
  else if (s.act === "job") t = s.misses * 0.22 + (s.stats.energy < 25 ? 0.35 : 0) + (s.q % 2 === 0 ? 0.12 : 0.04) + s.rung * 0.04;
  else {
    const f = forecast(s);
    const left = f < 0 ? s.stats.cash / -f : 9;
    t = (s.act === "era" ? 0.32 : 0.15) + (s.threat ? 0.28 : 0) + (left < 2 ? 0.35 : left < 4 ? 0.15 : 0) + s.stats.heat / 250;
  }
  return Math.min(1, Math.max(0, t));
}

export function musicMode(s: State): MusicMode {
  if (s.phase === "title") return "title";
  if (s.phase === "vote") return "vote";
  if (s.end) return GOOD_ENDS.includes(s.end) ? "good" : "bad";
  return s.act;
}

export function sceneView(s: State, pulse: number, pulseKind: SceneView["pulseKind"], reduced: boolean): SceneView {
  return {
    mode: s.phase === "title" ? "title" : s.phase === "end" ? "end" : s.phase === "vote" ? "vote" : s.act,
    floor: s.rung,
    you: { name: s.company || s.name, share: s.stats.share, morale: s.stats.morale },
    people: PERSON_IDS.map((id) => ({ id, rel: s.people[id].rel, here: !s.people[id].left })),
    towers: [
      { id: "you" as const, name: s.company || "You", share: s.stats.share, alive: true, threat: false },
      ...RIVAL_IDS.map((id) => ({ id, name: RIVALS[id].name, share: s.rivals[id].share, alive: s.rivals[id].alive, threat: s.threat?.from === id })),
    ],
    seats: s.vote?.seats.map((x, i) => ({ name: x.name, lean: x.lean, target: s.vote!.next === i })) ?? [],
    tension: tension(s),
    ending: s.end,
    pulse,
    pulseKind,
    reduced,
  };
}
