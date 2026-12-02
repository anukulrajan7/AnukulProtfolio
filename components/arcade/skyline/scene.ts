import { C, LINE } from "../story/engine/palette";
import { Sketch, glow, inkCircle, inkPoly, inkRect, label } from "../story/engine/ink";
import { Rng, clamp, damp, lerp, smooth } from "../story/engine/rng";
import { Loop } from "../story/engine/loop";
import type { PersonId, SceneView } from "./sim/types";

const W = 640;
const H = 400;
const GROUND = 342;
const LIFT_SECONDS = 1.2;

type TowerView = SceneView["towers"][number];
type TowerId = TowerView["id"];
type StreetKind = "morning" | "afternoon" | "night" | "dawn";
type Who = PersonId | "you";

interface Pal {
  top: string;
  bot: string;
  far: string;
  walk: string;
  road: string;
  line: string;
  text: string;
  off: string;
  shade: string | null;
}

interface StreetStatic {
  far: Path2D;
  stars: Path2D;
  ground: Sketch;
}

interface TowerAnim {
  share: number;
  h: number;
}

const PAL: Record<StreetKind, Pal> = {
  morning: { top: "#CDE6F7", bot: "#F8F3E4", far: "#D3E3EE", walk: C.surface, road: "#CFCEC6", line: C.ink, text: C.ink, off: "#CFE5F4", shade: null },
  afternoon: { top: "#FBE3AE", bot: "#F7B48A", far: "#E7A57E", walk: "#F1DDBE", road: "#D2B390", line: C.ink, text: C.ink, off: "#F6D9B8", shade: "rgba(255,160,70,0.12)" },
  night: { top: "#14162A", bot: "#2E2A58", far: "#1F2142", walk: "#242848", road: "#171A30", line: "#080912", text: C.surface, off: "#2B2F5C", shade: "rgba(22,24,43,0.5)" },
  dawn: { top: "#7F818B", bot: "#CBCAC6", far: "#8B8D96", walk: "#A3A3AB", road: "#8A8A93", line: C.ink, text: C.ink, off: "#707280", shade: "rgba(70,72,84,0.3)" },
};

const TITLE_TOWERS: TowerView[] = [
  { id: "banyan", name: "Banyan", share: 45, alive: true, threat: false },
  { id: "paper", name: "Paperplane", share: 31, alive: true, threat: false },
  { id: "halo", name: "Halo Labs", share: 20, alive: true, threat: false },
  { id: "you", name: "You", share: 6.5, alive: true, threat: false },
];

const FILL: Record<TowerId, string> = { banyan: C.sky, paper: C.coral, halo: C.lilac, you: C.cobaltLight };
const TOWER_W: Record<TowerId, number> = { banyan: 112, paper: 90, halo: 124, you: 64 };

const NAMES: Record<PersonId, string> = { nisha: "Nisha", kabir: "Kabir", farah: "Farah", tom: "Tom", leela: "Leela" };
const BODY: Record<Who, string> = { nisha: "#5B6B7C", kabir: "#A66A4A", farah: "#7C8F6E", tom: "#8A8F98", leela: "#3B3F4C", you: C.cobalt };
const SKIN_AT: Record<Who, number> = { nisha: 1, kabir: 0, farah: 1, tom: 2, leela: 0, you: 1 };
const PX: Record<PersonId, number> = { farah: 160, kabir: 360, nisha: 460, tom: 560, leela: 560 };
const PLAYER_X = 260;
const DESK_XS = [160, 260, 360, 460, 560];
const BADGE = [C.surface2, C.sky, C.mint, C.sun, C.lilac];

const CLOUDS = [
  { x: 60, y: 60, s: 1, v: 5 },
  { x: 300, y: 104, s: 0.8, v: 3 },
  { x: 520, y: 48, s: 1.2, v: 4 },
  { x: 190, y: 160, s: 0.7, v: 2 },
];

const rowBottom = (i: number) => 388 - 64 * i;

function personFloor(id: PersonId, f: number): number {
  switch (id) {
    case "kabir":
    case "farah":
      return f;
    case "nisha":
      return Math.min(4, f + 1);
    case "tom":
      return 2;
    default:
      return 4;
  }
}

function moodWord(rel: number): string {
  if (rel <= -3) return "Furious";
  if (rel < 0) return "Cold";
  if (rel === 0) return "Neutral";
  if (rel < 3) return "Warm";
  return "Ally";
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function targetHeight(t: TowerView): number {
  if (!t.alive) return 44;
  const base = clamp(56 + 4.3 * (Number.isFinite(t.share) ? t.share : 0), 56, 290);
  return t.id === "halo" ? base * 0.78 : base;
}

function face(ctx: CanvasRenderingContext2D, x: number, y: number, rel: number) {
  ctx.save();
  ctx.fillStyle = C.ink;
  ctx.strokeStyle = C.ink;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x - 3.6, y - 1.5, 1.2, 0, Math.PI * 2);
  ctx.arc(x + 3.6, y - 1.5, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.4;
  if (rel < 0) {
    const a = Math.min(3, -rel) * 0.9;
    ctx.beginPath();
    ctx.moveTo(x - 6.5, y - 5 - a);
    ctx.lineTo(x - 1.5, y - 5 + a);
    ctx.moveTo(x + 6.5, y - 5 - a);
    ctx.lineTo(x + 1.5, y - 5 + a);
    ctx.stroke();
  }
  if (rel >= 2) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = C.coral;
    ctx.beginPath();
    ctx.arc(x - 6, y + 2.5, 1.8, 0, Math.PI * 2);
    ctx.arc(x + 6, y + 2.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.beginPath();
  ctx.moveTo(x - 4.2, y + 5);
  ctx.quadraticCurveTo(x, y + 5 + clamp(rel, -3, 3) * 1.4, x + 4.2, y + 5);
  ctx.stroke();
  ctx.restore();
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string = C.ink) {
  const w = text.length * 6.3 + 12;
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillRect(x - w / 2, y - 7, w, 14);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x - w / 2, y - 7, w, 14);
  label(ctx, text, x, y + 0.5, { size: 11, weight: 700, align: "center", color });
}

function buildPerson(id: Who): Sketch {
  const s = new Sketch(100 + id.charCodeAt(0) * 3 + id.length);
  const skin = C.skin[SKIN_AT[id]];
  const body = BODY[id];
  if (id === "leela") {
    s.poly([[-11, -26], [11, -26], [15, 0], [-15, 0]], { fill: body });
    s.line(0, -26, -4, -12, { lw: 1.6 });
    s.line(0, -26, 4, -12, { lw: 1.6 });
  } else {
    s.rect(-10, -26, 20, 26, 6, { fill: body });
  }
  if (id === "you") {
    s.line(-6, -26, 0, -20, { stroke: C.paper, lw: 2 });
    s.line(6, -26, 0, -20, { stroke: C.paper, lw: 2 });
  }
  if (id === "nisha") s.rect(-11, -46, 22, 16, 4, { fill: C.ink });
  if (id === "farah") {
    s.poly([[-11, -33], [-10, -44], [0, -48], [10, -44], [11, -33], [9, -27], [0, -25], [-9, -27]], { fill: "#E09FBF" });
  }
  s.circle(0, -36, id === "farah" ? 8 : 9, { fill: skin });
  switch (id) {
    case "nisha":
      s.rect(-10, -46, 20, 6, 2, { fill: C.ink });
      break;
    case "kabir":
      s.poly([[-9, -40], [-8, -45], [-2, -48], [6, -48], [10, -43], [9, -39], [4, -42], [-3, -42]], { fill: C.ink });
      break;
    case "farah":
      s.poly([[-8.5, -40], [-6, -43.5], [0, -45], [6, -43.5], [8.5, -40], [0, -42]], { fill: "#E09FBF" });
      break;
    case "tom":
      s.poly([[-9, -39], [-7, -44], [0, -45.5], [7, -44], [9, -39], [0, -41.5]], { fill: C.ink });
      s.circle(-4, -37, 3.6, { stroke: C.ink, lw: 1.6 });
      s.circle(4, -37, 3.6, { stroke: C.ink, lw: 1.6 });
      s.line(-0.5, -37, 0.5, -37, { lw: 1.6 });
      break;
    case "leela":
      s.poly([[-9, -39], [-8, -45], [0, -46], [8, -45], [9, -39], [0, -42]], { fill: C.ink });
      break;
    default:
      s.poly([[-9, -39], [-7, -44.5], [0, -46], [7, -44.5], [9, -39], [0, -41.5]], { fill: C.ink });
  }
  return s;
}

function buildJobBack(): Sketch {
  const s = new Sketch(11);
  s.rect(24, 68, 592, 320, 0, { fill: C.surface });
  s.rect(16, 46, 608, 22, 0, { fill: C.sky });
  for (let i = 0; i < 5; i++) {
    const top = rowBottom(i) - 64;
    for (let k = 0; k < 6; k++) s.rect(116 + k * 80, top + 8, 60, 28, 0, { fill: "#DDEFFB", lw: 2 });
  }
  s.rect(56, 68, 52, 320, 0, { fill: C.surface2 });
  s.line(62, 68, 62, 388, { lw: 2 });
  s.line(102, 68, 102, 388, { lw: 2 });
  s.rect(0, 388, W, 12, 0, { fill: C.surface2 });
  return s;
}

function buildJobFront(): Sketch {
  const s = new Sketch(12);
  for (let i = 0; i < 5; i++) {
    const bot = rowBottom(i);
    s.rect(58, bot - 50, 48, 46, 0, { fill: "#CFCDC2", lw: 2 });
    for (let d = 0; d < DESK_XS.length; d++) {
      if (i === 0 && d > 2) continue;
      const cx = DESK_XS[d];
      s.rect(cx - 28, bot - 16, 56, 12, 2, { fill: "#E8D9BE" });
      s.rect(cx + 12, bot - 26, 14, 10, 1, { fill: C.ink, lw: 1.6 });
    }
  }
  for (let i = 0; i <= 5; i++) s.line(24, i === 5 ? 68 : rowBottom(i), 616, i === 5 ? 68 : rowBottom(i), { lw: 4 });
  s.poly([[497, 372], [523, 372], [519, 386], [501, 386]], { fill: "#C9774A" });
  s.rect(507, 348, 6, 26, 1, { fill: "#7A5230", lw: 1.8 });
  s.circle(494, 346, 12, { fill: C.mint });
  s.circle(526, 346, 12, { fill: C.mint });
  s.circle(510, 338, 17, { fill: C.mint });
  return s;
}

function buildCorner(): Sketch {
  const s = new Sketch(13);
  s.rect(60, 40, 520, 200, 0, { stroke: C.ink, lw: 5 });
  s.line(320, 40, 320, 240, { lw: 3 });
  s.line(60, 140, 580, 140, { lw: 3 });
  s.rect(0, 300, W, 100, 0, { fill: "#B9A58A" });
  s.line(0, 300, W, 300, { lw: 4 });
  s.rect(110, 262, 190, 22, 3, { fill: "#E8D9BE" });
  s.rect(122, 284, 10, 40, 0, { fill: "#C9B58E" });
  s.rect(278, 284, 10, 40, 0, { fill: "#C9B58E" });
  s.rect(220, 238, 40, 24, 2, { fill: C.ink, lw: 2 });
  s.poly([[452, 340], [512, 340], [504, 390], [460, 390]], { fill: "#C9774A" });
  s.rect(477, 250, 10, 92, 2, { fill: "#7A5230", lw: 2 });
  s.circle(482, 220, 46, { fill: C.mint });
  s.circle(440, 258, 30, { fill: C.mint });
  s.circle(526, 256, 32, { fill: C.mint });
  s.circle(482, 270, 28, { fill: C.mint });
  return s;
}

function buildFigure(col: string): Sketch {
  const edge = "#C9C8E0";
  const s = new Sketch(40 + col.length);
  s.rect(-15, -44, 30, 36, 5, { fill: "#2A2D4C", stroke: edge, lw: 2 });
  s.rect(-17, -9, 34, 9, 3, { fill: "#2A2D4C", stroke: edge, lw: 2 });
  s.rect(-10, -30, 20, 26, 6, { fill: col });
  s.circle(0, -38, 9, { fill: C.skin[1] });
  return s;
}

function cloudPath(): Path2D {
  const p = new Path2D();
  const parts: [number, number, number][] = [[0, 0, 16], [18, -6, 20], [38, 0, 15], [20, 6, 18]];
  for (const [x, y, r] of parts) {
    p.moveTo(x + r, y);
    p.arc(x, y, r, 0, Math.PI * 2);
  }
  return p;
}

export class Scene {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private loop: Loop;
  private ro: ResizeObserver | null = null;
  private scale = 1;
  private view: SceneView | null = null;

  private clock = 0;
  private tAbs = 0;
  private drift = 0;
  private fade = 1;
  private tension = 0;
  private morale = 0;

  private floorF = 0;
  private liftFrom = 0;
  private liftTo = 0;
  private liftT = 1;

  private fxKind: "promo" | "hit" | "block" | "none" = "none";
  private fxT = 0;
  private fxDur = 1;

  private anchorOn = false;
  private anchorX = 0;
  private anchorTop = 0;
  private anchorW = 0;
  private anchorH = 0;

  private anims = new Map<string, TowerAnim>();
  private pstate: Record<PersonId, { floor: number; alpha: number }> = {
    nisha: { floor: -1, alpha: 0 },
    kabir: { floor: -1, alpha: 0 },
    farah: { floor: -1, alpha: 0 },
    tom: { floor: -1, alpha: 0 },
    leela: { floor: -1, alpha: 0 },
  };
  private seatSign: number[] = [];
  private seatPop: number[] = [];

  private streets: Partial<Record<StreetKind, StreetStatic>> = {};
  private grads: Partial<Record<string, CanvasGradient>> = {};
  private persons: Partial<Record<Who, Sketch>> = {};
  private figs: Partial<Record<string, Sketch>> = {};
  private jobBack: Sketch | null = null;
  private jobFront: Sketch | null = null;
  private corner: Sketch | null = null;
  private cloud: Path2D | null = null;
  private diag: Path2D | null = null;
  private votePath: Path2D | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.loop = new Loop(
      (dt) => this.update(dt),
      () => this.render(),
    );
    this.resize();
    if (typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(canvas);
    }
  }

  setView(v: SceneView): void {
    const old = this.view;
    this.view = v;
    if (!old) {
      this.snap(v);
    } else {
      if (v.mode !== old.mode) this.fade = v.reduced ? 1 : 0;
      if (v.pulse > old.pulse && v.pulseKind !== "none") this.trigger(v.pulseKind);
      if (v.floor !== old.floor) {
        this.liftFrom = this.floorF;
        this.liftTo = v.floor;
        this.liftT = v.reduced ? 1 : 0;
        if (v.reduced) this.floorF = v.floor;
      }
      if (v.reduced) this.snap(v);
    }
    if (!this.loop.running) this.render();
  }

  start(): void {
    this.loop.start();
  }

  stop(): void {
    this.loop.stop();
  }

  destroy(): void {
    this.loop.stop();
    this.ro?.disconnect();
    this.ro = null;
    this.view = null;
  }

  private resize() {
    const cssW = this.canvas.clientWidth || this.canvas.getBoundingClientRect().width || W;
    const dpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2);
    const pw = Math.max(1, Math.round(cssW * dpr));
    const ph = Math.max(1, Math.round((pw * H) / W));
    if (this.canvas.width !== pw) this.canvas.width = pw;
    if (this.canvas.height !== ph) this.canvas.height = ph;
    this.canvas.style.height = `${(cssW * H) / W}px`;
    this.scale = pw / W;
    if (!this.loop.running) this.render();
  }

  private trigger(kind: "promo" | "hit" | "block") {
    this.fxKind = kind;
    this.fxDur = kind === "promo" ? 1.2 : kind === "hit" ? 0.7 : 1;
    this.fxT = this.fxDur;
  }

  private towerList(v: SceneView): readonly TowerView[] {
    return v.towers.length > 0 ? v.towers : TITLE_TOWERS;
  }

  private anim(t: TowerView): TowerAnim {
    let a = this.anims.get(t.id);
    if (!a) {
      a = { share: t.share, h: targetHeight(t) };
      this.anims.set(t.id, a);
    }
    return a;
  }

  private snap(v: SceneView) {
    this.floorF = v.floor;
    this.liftFrom = v.floor;
    this.liftTo = v.floor;
    this.liftT = 1;
    this.fade = 1;
    this.tension = v.tension;
    this.morale = v.you.morale;
    for (const t of this.towerList(v)) {
      const a = this.anim(t);
      a.share = t.share;
      a.h = targetHeight(t);
    }
    for (const p of v.people) {
      const st = this.pstate[p.id];
      st.floor = personFloor(p.id, v.floor);
      st.alpha = 1;
    }
    this.syncSeats(v, true);
  }

  private syncSeats(v: SceneView, snap: boolean) {
    const n = v.seats.length;
    this.seatSign.length = n;
    this.seatPop.length = n;
    for (let i = 0; i < n; i++) {
      const s = Math.sign(v.seats[i].lean);
      if (this.seatSign[i] === undefined) {
        this.seatSign[i] = s;
        this.seatPop[i] = 0;
      } else if (this.seatSign[i] !== s) {
        this.seatSign[i] = s;
        this.seatPop[i] = snap ? 0 : 1;
      }
    }
  }

  private update(dt: number) {
    const v = this.view;
    if (!v) return;
    this.tAbs += dt;
    if (this.fxT > 0) this.fxT = Math.max(0, this.fxT - dt);
    if (v.reduced) {
      this.snap(v);
      return;
    }
    this.clock += dt;
    this.drift += dt * 7;
    if (this.fade < 1) this.fade = Math.min(1, this.fade + dt / 0.5);
    if (this.liftT < 1) {
      this.liftT = Math.min(1, this.liftT + dt / LIFT_SECONDS);
      this.floorF = lerp(this.liftFrom, this.liftTo, smooth(this.liftT));
      if (this.liftT >= 1) this.floorF = this.liftTo;
    }
    const k = damp(0.07, dt);
    this.tension += (v.tension - this.tension) * k;
    this.morale += (v.you.morale - this.morale) * k;
    for (const t of this.towerList(v)) {
      const a = this.anim(t);
      a.share += (t.share - a.share) * k;
      a.h += (targetHeight(t) - a.h) * k;
    }
    for (const p of v.people) {
      const st = this.pstate[p.id];
      const target = personFloor(p.id, v.floor);
      if (st.floor !== target) {
        st.alpha -= dt * 6;
        if (st.alpha <= 0) {
          st.floor = target;
          st.alpha = 0;
        }
      } else if (st.alpha < 1) {
        st.alpha = Math.min(1, st.alpha + dt * 4);
      }
    }
    this.syncSeats(v, false);
    for (let i = 0; i < this.seatPop.length; i++) if (this.seatPop[i] > 0) this.seatPop[i] = Math.max(0, this.seatPop[i] - dt * 3);
  }

  private grad(ctx: CanvasRenderingContext2D, key: string, top: string, bot: string, h: number): CanvasGradient {
    let g = this.grads[key];
    if (!g) {
      g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, top);
      g.addColorStop(1, bot);
      this.grads[key] = g;
    }
    return g;
  }

  private render() {
    const ctx = this.ctx;
    const v = this.view;
    if (!ctx || !v || this.canvas.width <= 0) return;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    this.anchorOn = false;
    switch (v.mode) {
      case "title":
        this.drawStreet(ctx, v, "morning", false);
        break;
      case "company":
        this.drawStreet(ctx, v, "afternoon", true);
        break;
      case "era":
        this.drawStreet(ctx, v, "night", true);
        break;
      case "job":
        this.drawJob(ctx, v);
        break;
      case "vote":
        this.drawVote(ctx, v);
        break;
      case "end":
        this.drawEnd(ctx, v);
        break;
    }
    this.drawFx(ctx, v);
    this.drawTension(ctx);
    if (this.fade < 1) {
      ctx.globalAlpha = 1 - this.fade;
      ctx.fillStyle = C.surface;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }

  private drawTension(ctx: CanvasRenderingContext2D) {
    const t = clamp(this.tension, 0, 1);
    if (t < 0.02) return;
    if (!this.diag) {
      const p = new Path2D();
      for (let x = 100; x < 900; x += 190) {
        p.moveTo(x, 0);
        p.lineTo(x + 70, 0);
        p.lineTo(x - 90, H);
        p.lineTo(x - 160, H);
        p.closePath();
      }
      this.diag = p;
    }
    ctx.fillStyle = C.ink;
    ctx.globalAlpha = t * 0.14;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = t * 0.06;
    ctx.save();
    ctx.translate(Math.sin(this.clock * 0.15) * 30 - 40, 0);
    ctx.fill(this.diag);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  private street(ctx: CanvasRenderingContext2D, kind: StreetKind): StreetStatic {
    let st = this.streets[kind];
    if (st) return st;
    const pal = PAL[kind];
    const rng = new Rng(kind.length * 977 + kind.charCodeAt(0));
    const far = new Path2D();
    for (let x = -4; x < W; ) {
      const w = rng.range(20, 46);
      const h = rng.range(40, 130);
      far.rect(x, GROUND - h, w, h);
      x += w + rng.range(0, 4);
    }
    const stars = new Path2D();
    for (let i = 0; i < 40; i++) stars.rect(rng.range(4, W - 4), rng.range(4, 210), 2, 2);
    const ground = new Sketch(77 + kind.length);
    ground.line(0, GROUND, W, GROUND, { stroke: pal.line, lw: 3 });
    ground.line(0, 372, W, 372, { stroke: pal.line, lw: 2 });
    for (let x = 10; x < W; x += 56) ground.line(x, 396, x + 24, 396, { stroke: pal.line, lw: 2 });
    st = { far, stars, ground };
    this.streets[kind] = st;
    void ctx;
    return st;
  }

  private drawStreet(ctx: CanvasRenderingContext2D, v: SceneView, kind: StreetKind, shares: boolean, endKind?: SceneView["ending"]) {
    const pal = PAL[kind];
    const st = this.street(ctx, kind);
    const night = kind === "night";
    ctx.fillStyle = this.grad(ctx, "sky-" + kind, pal.top, pal.bot, GROUND);
    ctx.fillRect(0, 0, W, GROUND);
    if (night) {
      ctx.fillStyle = C.surface;
      ctx.globalAlpha = 0.8;
      ctx.fill(st.stars);
      ctx.globalAlpha = 1;
      glow(ctx, 120, 120, 200, C.lilac, 0.22);
      glow(ctx, 540, 90, 220, C.mint, 0.16);
      inkCircle(ctx, 3, 84, 64, 14, { fill: "#E9E6FF", stroke: null });
    } else if (kind === "morning") {
      glow(ctx, 520, 120, 150, "#FFE9A8", 0.25);
      inkCircle(ctx, 4, 520, 120, 24, { fill: "#FFF0BD", stroke: null });
    } else if (kind === "afternoon") {
      glow(ctx, 540, 190, 190, C.sun, 0.25);
      inkCircle(ctx, 5, 540, 190, 34, { fill: "#FFD76E", stroke: null });
    }
    if (kind !== "night") {
      if (!this.cloud) this.cloud = cloudPath();
      ctx.fillStyle = kind === "afternoon" ? "#FFE9C9" : kind === "dawn" ? "#B5B6BB" : C.paper;
      ctx.globalAlpha = kind === "afternoon" ? 0.7 : 0.9;
      const motion = v.reduced ? 0 : this.drift;
      for (const c of CLOUDS) {
        const x = ((c.x + motion * c.v * 0.3) % (W + 160)) - 80;
        ctx.save();
        ctx.translate(x, c.y);
        ctx.scale(c.s, c.s);
        ctx.fill(this.cloud);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = pal.far;
    ctx.fill(st.far);
    ctx.fillStyle = pal.walk;
    ctx.fillRect(0, GROUND, W, 30);
    ctx.fillStyle = pal.road;
    ctx.fillRect(0, 372, W, 28);
    st.ground.draw(ctx);

    const list = this.towerList(v);
    const n = list.length;
    let frac = 0.3;
    let min = 0;
    let youFrac = this.morale / 100;
    let youMin = 3;
    if (kind === "afternoon") frac = 0.45;
    else if (kind === "night" && !endKind) frac = 0.85;
    if (endKind) {
      if (endKind === "lights") frac = youFrac = 0.9;
      else if (endKind === "skyline") frac = youFrac = 0.1;
      else if (endKind === "runway" || endKind === "shown") {
        frac = 0;
        youFrac = 0;
        youMin = 1;
      } else frac = 0.5; // your own windows keep showing morale
      if (endKind !== "runway" && endKind !== "shown") youMin = 0;
    } else if (kind === "morning") {
      youFrac = 0.2;
    }
    for (let i = 0; i < n; i++) {
      const t = list[i];
      const a = this.anim(t);
      const cx = ((i + 0.5) * W) / n;
      const w = Math.min(TOWER_W[t.id], (W / n) * 0.78);
      const h = Math.max(30, a.h);
      const isYou = t.id === "you";
      const dx = isYou && this.fxKind === "hit" && this.fxT > 0 && !v.reduced ? Math.sin(this.tAbs * 70) * 4 * (this.fxT / this.fxDur) : 0;
      ctx.save();
      ctx.translate(dx, 0);
      this.drawTower(ctx, v, t.id, cx, w, h, isYou ? youFrac : frac, isYou ? youMin : min, !t.alive, t.threat, pal);
      ctx.restore();
      if (isYou) {
        this.anchorOn = true;
        this.anchorX = cx + dx;
        this.anchorTop = GROUND - h;
        this.anchorW = w;
        this.anchorH = h;
      }
      label(ctx, t.name, cx, GROUND + 15, { size: 12, font: "display", weight: 700, align: "center", color: pal.text });
      if (!t.alive) label(ctx, "closed", cx, GROUND + 40, { size: 12, font: "mono", weight: 700, align: "center", color: pal.text });
      else if (shares) label(ctx, `${Math.round(a.share)}%`, cx, GROUND + 40, { size: 12, font: "mono", weight: 700, align: "center", color: pal.text });
    }
  }

  private windows(ctx: CanvasRenderingContext2D, cx: number, w: number, h: number, frac: number, minLit: number, pal: Pal) {
    const cols = Math.max(1, Math.floor((w - 12) / 15));
    const rows = Math.max(0, Math.floor((h - 32) / 17));
    const total = cols * rows;
    if (total === 0) return;
    const count = clamp(Math.max(minLit, Math.round(frac * total)), 0, total);
    let stride = 7;
    while (gcd(stride, total) !== 1) stride += 2;
    const cw = (w - 12) / cols;
    const x0 = cx - w / 2 + 6 + (cw - 8) / 2;
    const yb = GROUND - 24;
    for (let pass = 0; pass < 2; pass++) {
      const litPass = pass === 1;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const lit = (i * stride) % total < count;
          if (lit !== litPass) continue;
          ctx.rect(x0 + c * cw, yb - (r + 1) * 17 + 4, 8, 10);
        }
      }
      ctx.fillStyle = litPass ? C.sun : pal.off;
      ctx.fill();
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = litPass ? 1.8 : 1;
      ctx.stroke();
    }
  }

  private drawTower(
    ctx: CanvasRenderingContext2D,
    v: SceneView,
    id: TowerId,
    cx: number,
    w: number,
    h: number,
    frac: number,
    minLit: number,
    dead: boolean,
    threat: boolean,
    pal: Pal,
  ) {
    const top = GROUND - h;
    const l = cx - w / 2;
    const r = cx + w / 2;
    const motion = v.reduced ? 0 : this.clock;
    ctx.fillStyle = C.shadow;
    ctx.beginPath();
    ctx.ellipse(cx + 8, GROUND + 3, w * 0.55, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    if (id === "paper") {
      ctx.moveTo(l, GROUND);
      ctx.lineTo(r, GROUND);
      ctx.lineTo(cx + w * 0.27, top);
      ctx.lineTo(cx - w * 0.27, top);
    } else {
      ctx.rect(l, top, w, h);
    }
    ctx.closePath();
    ctx.fillStyle = dead ? "#A5A5AD" : FILL[id];
    ctx.fill();
    if (pal.shade) {
      ctx.fillStyle = pal.shade;
      ctx.fill();
    }
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = LINE;
    ctx.stroke();

    ctx.fillStyle = C.ink;
    ctx.fillRect(cx - 6, GROUND - 14, 12, 14);

    if (dead) {
      ctx.strokeStyle = "#7A5230";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(l + 6, GROUND - 6);
      ctx.lineTo(r - 6, top + 8);
      ctx.moveTo(l + 6, top + 8);
      ctx.lineTo(r - 6, GROUND - 6);
      ctx.stroke();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      return;
    }

    if (id === "you") {
      ctx.fillStyle = C.cobalt;
      ctx.fillRect(l, top, 4, h);
      ctx.fillRect(r - 4, top, 4, h);
      ctx.fillRect(l, GROUND - 8, w, 8);
      ctx.fillRect(l - 2, top - 6, w + 4, 8);
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(l - 2, top - 6, w + 4, 8);
    }

    this.windows(ctx, cx, id === "paper" ? w * 0.5 : id === "you" ? w - 8 : w, h, frac, minLit, pal);

    ctx.strokeStyle = C.ink;
    ctx.fillStyle = C.ink;
    if (id === "banyan") {
      ctx.fillStyle = C.surface;
      ctx.fillRect(l - 3, top - 5, w + 6, 6);
      ctx.lineWidth = 2;
      ctx.strokeRect(l - 3, top - 5, w + 6, 6);
      ctx.fillStyle = "#7A5230";
      ctx.fillRect(cx - 2.5, top - 22, 5, 17);
      ctx.strokeRect(cx - 2.5, top - 22, 5, 17);
      ctx.fillStyle = C.mint;
      ctx.beginPath();
      ctx.arc(cx, top - 28, 12, 0, Math.PI * 2);
      ctx.arc(cx - 11, top - 21, 8, 0, Math.PI * 2);
      ctx.arc(cx + 11, top - 21, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (id === "paper") {
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(cx - w * 0.27, top - 16, w * 0.54, 16);
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 10, top - 16);
      ctx.lineTo(cx - 10, top - 48);
      ctx.moveTo(cx - 30, top - 46);
      ctx.lineTo(cx + 24, top - 46);
      ctx.stroke();
      ctx.fillRect(cx - 34, top - 48, 8, 6);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + 18, top - 46);
      ctx.lineTo(cx + 18, top - 24);
      ctx.stroke();
      ctx.fillRect(cx + 15, top - 24, 6, 5);
    } else if (id === "halo") {
      const hum = 1 + 0.1 * Math.sin(motion * 1.8);
      const rx = w * 0.36 * hum;
      const cy = top - 16;
      if (pal === PAL.night) glow(ctx, cx, cy, 70, C.lilac, 0.25);
      if (pal === PAL.night && !v.reduced) {
        const ph = (this.clock * 0.5) % 1;
        ctx.globalAlpha = (1 - ph) * 0.5;
        ctx.strokeStyle = C.lilacDark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * (1 + ph * 0.6), 9 * (1 + ph * 0.6), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, 9, 0, 0, Math.PI * 2);
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = C.lilac;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      const wave = Math.sin(motion * 3) * 2;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, top - 6);
      ctx.lineTo(cx, top - 40);
      ctx.stroke();
      inkPoly(ctx, 7, [[cx, top - 40], [cx + 24, top - 34 + wave], [cx, top - 26]], { fill: C.cobalt, stroke: C.ink, lw: 2 });
      if (pal === PAL.night) glow(ctx, cx, top + h * 0.5, 90, C.mint, 0.16);
    }

    if (threat) {
      const sx = cx - 17;
      const sy = top + 8;
      inkRect(ctx, 21, sx, sy, 34, 28, 0, { fill: C.surface, stroke: C.ink, lw: 2.5 });
      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, sy, 34, 28);
      ctx.clip();
      ctx.strokeStyle = C.coral;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = -4; x < 40; x += 9) {
        ctx.moveTo(sx + x + 6, sy);
        ctx.lineTo(sx + x - 2, sy + 5);
        ctx.moveTo(sx + x + 6, sy + 23);
        ctx.lineTo(sx + x - 2, sy + 28);
      }
      ctx.stroke();
      ctx.restore();
      label(ctx, "!", sx + 17, sy + 14.5, { size: 15, weight: 900, align: "center", color: C.ink });
    }
  }

  private personSketch(id: Who): Sketch {
    let s = this.persons[id];
    if (!s) {
      s = buildPerson(id);
      this.persons[id] = s;
    }
    return s;
  }

  private drawJob(ctx: CanvasRenderingContext2D, v: SceneView) {
    if (!this.jobBack) this.jobBack = buildJobBack();
    if (!this.jobFront) this.jobFront = buildJobFront();
    ctx.fillStyle = "#DDEFFB";
    ctx.fillRect(0, 0, W, H);
    this.jobBack.draw(ctx);
    label(ctx, "BANYAN", 320, 57, { size: 13, font: "display", weight: 800, align: "center" });
    for (let i = 0; i < 5; i++) {
      const bot = rowBottom(i);
      const lit = clamp(1 - Math.abs(i - this.floorF), 0, 1);
      ctx.fillStyle = C.sun;
      ctx.globalAlpha = 0.22 * lit;
      ctx.fillRect(112, bot - 64, 504, 64);
      ctx.fillStyle = C.ink;
      ctx.globalAlpha = 0.08 * (1 - lit);
      ctx.fillRect(112, bot - 64, 504, 64);
    }
    ctx.globalAlpha = 1;

    const lifting = this.liftT < 1;
    const shakeX = this.fxKind === "hit" && this.fxT > 0 && !v.reduced ? Math.sin(this.tAbs * 70) * 3 * (this.fxT / this.fxDur) : 0;
    const youY = rowBottom(lifting ? this.floorF : v.floor) - 4;
    const youX = lifting ? 82 : PLAYER_X + shakeX;

    for (const p of v.people) {
      const st = this.pstate[p.id];
      if (!p.here || st.floor < 0 || st.alpha <= 0.01) continue;
      const y0 = rowBottom(st.floor) - 4;
      ctx.globalAlpha = st.alpha;
      this.personSketch(p.id).draw(ctx, PX[p.id], y0);
      face(ctx, PX[p.id], y0 - 36, Math.round(clamp(p.rel, -3, 3)));
      ctx.globalAlpha = 1;
    }
    if (!lifting) this.drawPlayer(ctx, v, youX, youY);

    this.jobFront.draw(ctx);

    for (let i = 0; i < 5; i++) label(ctx, String(i + 1), 40, rowBottom(i) - 32, { size: 12, font: "mono", weight: 700, align: "center" });

    const cabinY = rowBottom(this.floorF) - 50;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(82, 68);
    ctx.lineTo(82, cabinY);
    ctx.stroke();
    ctx.fillStyle = "#F4EFE0";
    ctx.fillRect(60, cabinY, 44, 46);
    ctx.lineWidth = LINE;
    ctx.strokeRect(60, cabinY, 44, 46);
    if (lifting) this.drawPlayer(ctx, v, youX, youY);

    if (!lifting) {
      const bob = v.reduced ? 0 : Math.sin(this.clock * 18) * 1.5;
      ctx.fillStyle = C.skin[1];
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(PLAYER_X - 7, youY - 12 + bob, 3, 0, Math.PI * 2);
      ctx.arc(PLAYER_X + 7, youY - 12 - bob, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const p of v.people) {
      const st = this.pstate[p.id];
      if (!p.here || st.floor < 0 || st.alpha <= 0.01) continue;
      const y0 = rowBottom(st.floor) - 4;
      ctx.globalAlpha = st.alpha;
      pill(ctx, PX[p.id], y0 - 54, `${NAMES[p.id]} · ${moodWord(Math.round(p.rel))}`);
      ctx.globalAlpha = 1;
    }
    pill(ctx, youX, youY - 54, v.you.name || "You", C.cobalt);

    this.anchorOn = true;
    this.anchorX = youX;
    this.anchorTop = youY - 48;
    this.anchorW = 30;
    this.anchorH = 50;

    if (this.fxKind === "promo" && this.fxT > 0) {
      const p = 1 - this.fxT / this.fxDur;
      const swing = v.reduced ? 0 : Math.sin(this.tAbs * 30) * 0.45 * (1 - p);
      ctx.save();
      ctx.translate(40, 82);
      ctx.rotate(swing);
      ctx.beginPath();
      ctx.arc(0, -1, 9, Math.PI, 0);
      ctx.lineTo(11, 8);
      ctx.lineTo(-11, 8);
      ctx.closePath();
      ctx.fillStyle = C.sun;
      ctx.fill();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 11, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = C.ink;
      ctx.fill();
      ctx.restore();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(40, 82, 17, Math.PI * 1.15, Math.PI * 1.4);
      ctx.arc(40, 82, 17, Math.PI * 1.6, Math.PI * 1.85);
      ctx.stroke();
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, v: SceneView, x: number, y0: number) {
    this.personSketch("you").draw(ctx, x, y0);
    const rung = clamp(Math.round(v.floor), 0, 4);
    ctx.fillStyle = BADGE[rung];
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.5;
    ctx.fillRect(x + 1, y0 - 21, 8, 10);
    ctx.strokeRect(x + 1, y0 - 21, 8, 10);
    face(ctx, x, y0 - 36, 1);
  }

  private drawVote(ctx: CanvasRenderingContext2D, v: SceneView) {
    ctx.fillStyle = this.grad(ctx, "vote", "#0B0C17", "#181A2E", H);
    ctx.fillRect(0, 0, W, H);
    if (!this.votePath) {
      const p = new Path2D();
      p.ellipse(320, 300, 300, 120, 0, 0, Math.PI * 2);
      this.votePath = p;
    }
    ctx.fillStyle = "#1E2038";
    ctx.fill(this.votePath);
    ctx.strokeStyle = "#3A3D5E";
    ctx.lineWidth = 2;
    ctx.stroke(this.votePath);

    const n = v.seats.length;
    for (let i = 0; i < n; i++) {
      const seat = v.seats[i];
      const th = Math.PI * (1.1 + 0.8 * (n === 1 ? 0.5 : i / (n - 1)));
      const x = 320 + Math.cos(th) * 255;
      const fy = 300 + Math.sin(th) * 150;
      const sign = Math.sign(seat.lean);
      const col = sign > 0 ? C.mint : sign < 0 ? C.coral : "#B9B9C3";
      const key = sign > 0 ? "p" : sign < 0 ? "n" : "z";
      let fig = this.figs[key];
      if (!fig) {
        fig = buildFigure(col);
        this.figs[key] = fig;
      }

      ctx.strokeStyle = "#C9C8E0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, fy - 100);
      ctx.stroke();
      ctx.fillStyle = C.sun;
      ctx.globalAlpha = seat.target ? 0.18 : 0.1;
      ctx.beginPath();
      ctx.moveTo(x - 10, fy - 88);
      ctx.lineTo(x + 10, fy - 88);
      ctx.lineTo(x + 52, fy + 6);
      ctx.lineTo(x - 52, fy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      glow(ctx, x, fy - 84, 70, C.sun, seat.target ? 0.3 : 0.2);
      ctx.fillStyle = "#E8E3D0";
      ctx.strokeStyle = "#C9C8E0";
      ctx.beginPath();
      ctx.moveTo(x - 6, fy - 100);
      ctx.lineTo(x + 6, fy - 100);
      ctx.lineTo(x + 14, fy - 88);
      ctx.lineTo(x - 14, fy - 88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      fig.draw(ctx, x, fy);
      face(ctx, x, fy - 38, sign * 2);

      const pop = v.reduced ? 0 : this.seatPop[i] ?? 0;
      const br = 11 * (1 + 0.35 * pop);
      inkCircle(ctx, 31 + i, x, fy - 66, br, { fill: col, stroke: C.ink, lw: 2 });
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (sign > 0) {
        ctx.moveTo(x - 5, fy - 66);
        ctx.lineTo(x - 1.5, fy - 61.5);
        ctx.lineTo(x + 5.5, fy - 71);
      } else if (sign < 0) {
        ctx.moveTo(x - 4.5, fy - 70.5);
        ctx.lineTo(x + 4.5, fy - 61.5);
        ctx.moveTo(x + 4.5, fy - 70.5);
        ctx.lineTo(x - 4.5, fy - 61.5);
      } else {
        ctx.moveTo(x - 5, fy - 66);
        ctx.lineTo(x + 5, fy - 66);
      }
      ctx.stroke();

      label(ctx, seat.name, x, fy + 14, { size: 11, weight: 700, align: "center", color: C.surface });
      label(ctx, sign > 0 ? "Leans yes" : sign < 0 ? "Leans no" : "Undecided", x, fy + 27, { size: 11, align: "center", color: "#C9C8E0" });

      if (seat.target) {
        const bob = v.reduced ? 0 : Math.sin(this.clock * 3) * 3;
        const ay = fy + 38 + bob;
        inkPoly(ctx, 51, [[x, ay], [x + 10, ay + 12], [x + 4, ay + 12], [x + 4, ay + 24], [x - 4, ay + 24], [x - 4, ay + 12], [x - 10, ay + 12]], { fill: C.sun, stroke: C.ink, lw: 2 });
        label(ctx, "they're working on", x, fy + 72, { size: 11, weight: 700, align: "center", color: C.sun });
      }
    }
  }

  private drawEnd(ctx: CanvasRenderingContext2D, v: SceneView) {
    const e = v.ending;
    if (e === "corner") {
      this.drawCorner(ctx, v);
    } else if (e === "runway" || e === "shown") {
      this.drawStreet(ctx, v, "dawn", true, e);
    } else {
      this.drawStreet(ctx, v, "night", true, e ?? "standing");
    }
  }

  private drawCorner(ctx: CanvasRenderingContext2D, v: SceneView) {
    if (!this.corner) this.corner = buildCorner();
    const night = this.street(ctx, "night");
    ctx.fillStyle = "#E9E4D6";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(60, 40, 520, 200);
    ctx.clip();
    ctx.fillStyle = this.grad(ctx, "corner-sky", PAL.night.top, PAL.night.bot, 240);
    ctx.fillRect(60, 40, 520, 200);
    ctx.fillStyle = C.surface;
    ctx.globalAlpha = 0.8;
    ctx.fill(night.stars);
    ctx.globalAlpha = 1;
    ctx.translate(0, -102);
    ctx.fillStyle = PAL.night.far;
    ctx.fill(night.far);
    ctx.restore();
    this.corner.draw(ctx);
    ctx.save();
    ctx.translate(360, 330);
    ctx.scale(1.6, 1.6);
    this.personSketch("you").draw(ctx, 0, 0);
    ctx.restore();
    face(ctx, 360, 330 - 36 * 1.6, 1);
    label(ctx, v.you.name || "You", 360, 346, { size: 12, weight: 700, align: "center" });
  }

  private drawFx(ctx: CanvasRenderingContext2D, v: SceneView) {
    if (this.fxT <= 0 || !this.anchorOn) return;
    const p = v.reduced ? 0.3 : 1 - this.fxT / this.fxDur;
    const a = clamp(1 - p, 0, 1);
    const ax = this.anchorX;
    const cy = this.anchorTop + this.anchorH * 0.5;
    if (this.fxKind === "promo" && !v.reduced) {
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 12; i++) {
        const ang = i * 0.5236 + (i % 2) * 0.2;
        const r = this.anchorW * 0.5 + 10 + 34 * p;
        const x = ax + Math.cos(ang) * r;
        const y = this.anchorTop + Math.sin(ang) * r * 0.8;
        ctx.globalAlpha = a;
        ctx.strokeStyle = i % 2 ? C.sun : C.mint;
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x + 4, y);
        ctx.moveTo(x, y - 4);
        ctx.lineTo(x, y + 4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (this.fxKind === "hit") {
      ctx.lineWidth = 3;
      ctx.globalAlpha = a;
      for (let k = 0; k < 7; k++) {
        const x = ax + (k - 3) * this.anchorW * 0.16 - p * 18;
        const y = this.anchorTop - 8 + (k % 3) * 14 + p * 30;
        ctx.strokeStyle = k % 2 ? C.coral : C.ink;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 9, y + 13);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (this.fxKind === "block") {
      const grow = v.reduced ? 1 : 0.9 + 0.1 * Math.min(1, p * 4);
      const sw = Math.max(44, this.anchorW * 1.25) * grow;
      const sh = Math.min(this.anchorH + 30, 200) * grow;
      const sy = cy - 4;
      inkPoly(
        ctx,
        61,
        [[ax - sw / 2, sy - sh / 2], [ax + sw / 2, sy - sh / 2], [ax + sw / 2, sy + sh * 0.1], [ax, sy + sh / 2], [ax - sw / 2, sy + sh * 0.1]],
        { fill: "rgba(61,220,151,0.3)", stroke: C.cobalt, lw: 4, alpha: Math.min(1, a * 1.5) },
      );
    }
  }
}
