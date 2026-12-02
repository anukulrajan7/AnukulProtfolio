// Skyline rules: shared types. No screen code in sim/.
export type PersonId = "nisha" | "kabir" | "farah" | "tom" | "leela";
export type RivalId = "banyan" | "paper" | "halo";
export type ActId = "job" | "company" | "era";
export type Phase = "title" | "card" | "result" | "plan" | "review" | "found" | "vote" | "end";
export type EndId = "corner" | "runway" | "shown" | "cheque" | "lights" | "skyline" | "standing";
export type Stance = "replace" | "arm" | "wait";
export type AttackKind = "suit" | "price" | "poach" | "copy";

/** Plain numbers a choice can move. */
export type StatKey =
  | "work" | "seen" | "energy" | "money" | "skill" | "idea" | "favours"
  | "cash" | "product" | "reach" | "team" | "morale" | "share" | "stake" | "trust" | "heat";

export interface Fx extends Partial<Record<StatKey, number>> {
  rel?: Partial<Record<PersonId, number>>;
  /** Rival attitude to you, -3..3. */
  mood?: Partial<Record<RivalId, number>>;
  /** Rival strength. */
  power?: Partial<Record<RivalId, number>>;
  secret?: PersonId;
  flag?: string;
  stance?: Stance;
  /** Sells the company: goes straight to an ending. */
  end?: EndId;
}

export interface Choice {
  label: string;
  say: string;
  fx: Fx;
  /** Chance of `fx`; otherwise `miss` applies. Always shown to the player. */
  odds?: number;
  miss?: { fx: Fx; say: string };
  /** Reason this is locked, or null when it is open. */
  locked?: (s: State) => string | null;
}

export interface Card {
  id: string;
  act: ActId;
  who: PersonId | RivalId | "you" | "city";
  title: string;
  text: string | ((s: State) => string);
  /** Fixed quarter of the act. Otherwise it goes in the bag. */
  at?: number;
  when?: (s: State) => boolean;
  choices: Choice[];
}

export interface Chip {
  label: string;
  v: number;
  good: boolean;
}

export interface Outcome {
  title: string;
  text: string;
  chips: Chip[];
  sound: "gain" | "loss" | "promo" | "fail" | "secret" | "warn" | "hit" | "block" | "cash" | "card" | "era";
}

export type SeatKind = "logic" | "people" | "money" | "careful" | "bold";
export type Approach = "numbers" | "promise" | "favour" | "pressure";

export interface Seat {
  name: string;
  kind: SeatKind;
  lean: number;
}

export interface Vote {
  why: "director" | "board" | "bid";
  against: string;
  seats: Seat[];
  round: number;
  rounds: number;
  /** Seat the other side works on at the end of this round. */
  next: number;
  note: string;
}

export interface Threat {
  from: RivalId;
  kind: AttackKind;
  /** Quarters left before it lands. */
  in: number;
}

export interface Review {
  parts: { label: string; v: number; max: number }[];
  total: number;
  bar: number;
  passed: boolean;
}

export interface State {
  v: 1;
  seed: number;
  rng: number;
  name: string;
  company: string;
  act: ActId;
  q: number;
  phase: Phase;
  slots: number;
  stats: Record<StatKey, number>;
  rung: number;
  misses: number;
  bossMood: number;
  backed: PersonId[];
  people: Record<PersonId, { rel: number; secret: boolean; spent: boolean; left: boolean }>;
  rivals: Record<RivalId, { share: number; power: number; mood: number; alive: boolean; rest: number; pact: number }>;
  rounds: number;
  stance: Stance | null;
  threat: Threat | null;
  shield: boolean;
  /** Last quarter's cash change, for the runway readout. */
  flow: number;
  used: string[];
  flags: string[];
  card: string | null;
  outcome: Outcome | null;
  review: Review | null;
  vote: Vote | null;
  end: EndId | null;
  log: string[];
}

export type Act =
  | { t: "start"; name: string }
  | { t: "choose"; i: number }
  | { t: "next" }
  | { t: "do"; id: string; who?: PersonId | RivalId }
  | { t: "skip" }
  | { t: "leave" }
  | { t: "found"; company: string }
  | { t: "vote"; seat: number; how: Approach };

/** What the canvas needs. Kept apart from State so drawing can be tested alone. */
export interface SceneView {
  mode: "title" | "job" | "company" | "era" | "vote" | "end";
  /** Act 1 rung, 0..4. */
  floor: number;
  you: { name: string; share: number; morale: number };
  people: { id: PersonId; rel: number; here: boolean }[];
  towers: { id: RivalId | "you"; name: string; share: number; alive: boolean; threat: boolean }[];
  seats: { name: string; lean: number; target: boolean }[];
  /** 0 calm .. 1 crisis. */
  tension: number;
  ending: EndId | null;
  /** Increases by one each time something should flash. */
  pulse: number;
  pulseKind: "promo" | "hit" | "block" | "none";
  reduced: boolean;
}
