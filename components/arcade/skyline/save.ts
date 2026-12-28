import { CARD } from "./sim/cards";
import type { State } from "./sim/types";

const SAVE_KEY = "arcade:skyline:v1";
const PREFS_KEY = "arcade:skyline:prefs:v1";
const ENDS_KEY = "arcade:skyline:endings";

export interface Prefs {
  sound: boolean;
  music: number;
  effects: number;
  motion: "auto" | "reduce";
}
export const defaultPrefs: Prefs = { sound: false, music: 0.6, effects: 0.8, motion: "auto" };

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* private mode or full disk: the game still plays */
  }
}

/** A saved game, or null if there is none or it does not look right. */
export function loadGame(): State | null {
  const s = read(SAVE_KEY) as State | null;
  if (!s || s.v !== 1 || !s.stats || !s.people || !s.rivals || !Array.isArray(s.flags) || s.phase === "end" || s.phase === "title") return null;
  if (!Object.values(s.stats).every((n) => Number.isFinite(n))) return null;
  if (s.phase === "card" && !(s.card && CARD[s.card])) return null;
  if ((s.phase === "result" && !s.outcome) || (s.phase === "vote" && !s.vote) || (s.phase === "review" && !s.review)) return null;
  // saves from before rounds had two kinds: every round then came with a board seat
  if (s.rounds > 0 && !s.flags.includes("seat") && !s.flags.includes("own")) s.flags.push("seat");
  return s;
}
export const saveGame = (s: State) => write(SAVE_KEY, s);
export function clearGame() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function loadPrefs(): Prefs {
  const p = read(PREFS_KEY) as Partial<Prefs> | null;
  const vol = (v: unknown, d: number) => (typeof v === "number" && v >= 0 && v <= 1 ? v : d);
  return {
    sound: p?.sound === true,
    music: vol(p?.music, defaultPrefs.music),
    effects: vol(p?.effects, defaultPrefs.effects),
    motion: p?.motion === "reduce" ? "reduce" : "auto",
  };
}
export const savePrefs = (p: Prefs) => write(PREFS_KEY, p);

export function loadEndings(): string[] {
  const l = read(ENDS_KEY);
  return Array.isArray(l) ? l.filter((x): x is string => typeof x === "string") : [];
}
export const addEnding = (id: string) => write(ENDS_KEY, [...new Set([...loadEndings(), id])]);
