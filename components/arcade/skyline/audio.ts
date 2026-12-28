// Skyline sound, all synthesised in WebAudio. No files, no dependencies.
// Buses: music 0.30, effects 0.55, voice 0.40, room 0.30 into a compressor.
export type Sfx = "pick" | "card" | "gain" | "loss" | "promo" | "fail" | "secret" | "warn" | "hit" | "block" | "cash" | "seatWin" | "seatLose" | "era" | "win" | "lose";
export type MusicMode = "title" | "job" | "company" | "era" | "vote" | "good" | "bad";

type Room = "office" | "street" | "server";
type Lead = "pluck" | "brass" | "keys";

interface Cfg {
  tempo: number;
  pc: number;
  minor: boolean;
  prog: [number, number[]][];
  motif: number[];
  motifNotes: number;
  motifEvery: number;
  lead: Lead;
  play: boolean;
  bass: boolean;
  kick: number[];
  drone: boolean;
  arp16: boolean;
  heart: boolean;
  padGain: number;
}

interface Part {
  f: number;
  to?: number;
  type?: OscillatorType;
  amp?: number;
  det?: number;
}

interface VoiceOpts {
  bus: GainNode;
  t: number;
  dur: number;
  gain: number;
  attack?: number;
  rel?: number;
  lp?: number;
  music?: boolean;
}

const M7 = [0, 4, 7, 11];
const m7 = [0, 3, 7, 10];
const D7 = [0, 4, 7, 10];

const BASE: Cfg = {
  tempo: 72,
  pc: 2,
  minor: true,
  prog: [
    [0, m7],
    [5, D7],
    [0, m7],
    [7, m7],
  ],
  motif: [0, 3, 7, 5],
  motifNotes: 4,
  motifEvery: 4,
  lead: "keys",
  play: false,
  bass: false,
  kick: [],
  drone: false,
  arp16: false,
  heart: false,
  padGain: 0.05,
};

const FMAJ: [number, number[]][] = [
  [0, M7],
  [4, m7],
  [5, M7],
  [7, D7],
];

const CFG: Record<Exclude<MusicMode, "vote">, Cfg> = {
  title: { ...BASE, motifEvery: 8 },
  job: { ...BASE, tempo: 84, lead: "pluck", play: true, bass: true },
  company: { ...BASE, tempo: 100, pc: 5, minor: false, prog: FMAJ, motif: [0, 4, 7, 5], lead: "brass", play: true, bass: true, kick: [0, 8] },
  era: {
    ...BASE,
    tempo: 116,
    pc: 9,
    prog: [
      [0, m7],
      [-4, M7],
      [-2, D7],
      [3, M7],
    ],
    motifNotes: 3,
    lead: "pluck",
    play: true,
    bass: true,
    kick: [0, 6, 8, 14],
    drone: true,
    arp16: true,
  },
  good: { ...BASE, pc: 5, minor: false, prog: FMAJ, motif: [0, 4, 7, 5] },
  bad: { ...BASE, tempo: 60, prog: [[0, m7]], motifNotes: 2 },
};

const ROOM: Record<Exclude<MusicMode, "vote">, Room> = {
  title: "office",
  job: "office",
  company: "street",
  era: "server",
  good: "street",
  bad: "office",
};

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const clamp01 = (v: number) => (v > 1 ? 1 : v > 0 ? v : 0);
const motifBase = (pc: number) => 60 + pc + (pc < 7 ? 12 : 0);

interface RoomState {
  gain: GainNode;
  srcs: AudioScheduledSourceNode[];
  nodes: AudioNode[];
}

export class SkylineAudio {
  private ac: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus!: GainNode;
  private duckGain!: GainNode;
  private fxBus!: GainNode;
  private voiceBus!: GainNode;
  private roomBus!: GainNode;
  private noise: AudioBuffer | null = null;

  private enabled = false;
  private musicVol = 0.6;
  private fxVol = 0.8;
  private tension = 0;
  private pending: MusicMode = "title";
  private applied: MusicMode | null = null;
  private lastAct: Cfg = CFG.title;
  private cfg: Cfg = CFG.title;
  private keyCfg: Cfg = CFG.title;
  private roomKind: Room = "office";
  private room: RoomState | null = null;

  private timer = 0;
  private nextStep = 0;
  private step = 0;
  private bar = 0;
  private silentUntil = 0;
  private active = 0;
  private duckTimer = 0;
  private timeouts = new Set<number>();

  get on(): boolean {
    return this.enabled && !!this.ac;
  }

  /** Must be called inside a user gesture when turning on. Safe to call repeatedly. */
  setEnabled(on: boolean): void {
    try {
      this.enabled = on;
      if (on) {
        this.ensure();
        const ac = this.ac;
        if (!ac || !this.master) return;
        this.wake(ac);
        this.master.gain.setTargetAtTime(1, ac.currentTime, 0.05);
        this.startMusic();
        this.applyRoom();
      } else if (this.ac && this.master) {
        this.master.gain.setTargetAtTime(0, this.ac.currentTime, 0.05);
        this.stopMusic();
        this.clearRoom();
        window.clearTimeout(this.duckTimer);
      }
    } catch {
      /* audio is optional */
    }
  }

  /** 0..1 each */
  setVolumes(v: { music: number; effects: number }): void {
    this.musicVol = clamp01(v.music);
    this.fxVol = clamp01(v.effects);
    this.applyVolumes();
  }

  setMode(m: MusicMode): void {
    this.pending = m;
    if (m !== "vote") {
      this.keyCfg = CFG[m];
      this.roomKind = ROOM[m];
      this.applyRoom();
    }
  }

  setTension(t: number): void {
    this.tension = clamp01(t);
  }

  sfx(k: Sfx): void {
    if (!this.on) return;
    try {
      this.playSfx(k);
    } catch {
      /* audio is optional */
    }
  }

  /** one short blip, called per few characters of speech; ducks music to 45% while called, releases 400 ms after the last call */
  say(pitch: number): void {
    if (!this.on || !this.ac) return;
    try {
      const f = (300 + Math.random() * 60) * pitch;
      this.tone(this.voiceBus, this.ac.currentTime, f, f * 1.03, 0.05, 0.12, "triangle");
      this.setDuck(true);
      window.clearTimeout(this.duckTimer);
      this.duckTimer = window.setTimeout(() => this.setDuck(false), 400);
    } catch {
      /* audio is optional */
    }
  }

  suspend(): void {
    try {
      if (this.ac && this.ac.state === "running") void this.ac.suspend().catch(() => undefined);
    } catch {
      /* audio is optional */
    }
  }

  resume(): void {
    try {
      const ac = this.ac;
      if (!ac || !this.enabled) return;
      this.wake(ac);
      if (this.nextStep < ac.currentTime) this.realign(ac.currentTime);
    } catch {
      /* audio is optional */
    }
  }

  destroy(): void {
    try {
      this.stopMusic();
      window.clearTimeout(this.duckTimer);
      this.timeouts.forEach((id) => window.clearTimeout(id));
      this.timeouts.clear();
      this.enabled = false;
      const ac = this.ac;
      this.ac = null;
      this.master = null;
      this.room = null;
      if (ac) void ac.close().catch(() => undefined);
    } catch {
      /* audio is optional */
    }
  }

  /* ---------------- setup ---------------- */

  private wake(ac: AudioContext) {
    const state: string = ac.state;
    if (state !== "running") void ac.resume().catch(() => undefined);
  }

  private ensure() {
    if (this.ac || typeof window === "undefined") return;
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ac = new Ctor();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 20;
      comp.ratio.value = 4;
      comp.attack.value = 0.01;
      comp.release.value = 0.2;
      const master = ac.createGain();
      master.gain.value = 0;
      master.connect(comp);
      comp.connect(ac.destination);
      const bus = (to: AudioNode) => {
        const n = ac.createGain();
        n.connect(to);
        return n;
      };
      this.duckGain = bus(master);
      this.musicBus = bus(this.duckGain);
      this.fxBus = bus(master);
      this.voiceBus = bus(master);
      this.roomBus = bus(master);
      const len = ac.sampleRate * 2;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      let b = 0;
      for (let i = 0; i < len; i++) {
        b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = b * 3.5;
      }
      this.noise = buf;
      this.master = master;
      this.ac = ac;
      this.applyVolumes(true);
    } catch {
      this.ac = null;
      this.master = null;
    }
  }

  private applyVolumes(instant = false) {
    const ac = this.ac;
    if (!ac) return;
    const set = (g: GainNode, v: number) => {
      if (instant) g.gain.value = v;
      else g.gain.setTargetAtTime(v, ac.currentTime, 0.05);
    };
    set(this.musicBus, 0.3 * this.musicVol);
    set(this.fxBus, 0.55 * this.fxVol);
    set(this.voiceBus, 0.4 * this.fxVol);
    set(this.roomBus, 0.3 * this.fxVol);
  }

  private setDuck(on: boolean) {
    const ac = this.ac;
    if (!ac) return;
    const p = this.duckGain.gain;
    p.cancelScheduledValues(ac.currentTime);
    p.setTargetAtTime(on ? 0.45 : 1, ac.currentTime, on ? 0.03 : 0.15);
  }

  /* ---------------- voices ---------------- */

  private multi(o: VoiceOpts, parts: Part[]) {
    const ac = this.ac;
    if (!ac) return;
    if (this.active + parts.length > (o.music ? 18 : 24)) return;
    const { t, dur, gain } = o;
    const a = Math.max(0.008, o.attack ?? 0.01);
    const end = t + Math.max(dur, a + 0.02);
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + a);
    if (o.rel) env.gain.setValueAtTime(gain, Math.max(t + a, end - o.rel));
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    const nodes: AudioNode[] = [env];
    if (o.lp) {
      const f = ac.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = o.lp;
      env.connect(f);
      f.connect(o.bus);
      nodes.push(f);
    } else {
      env.connect(o.bus);
    }
    let left = parts.length;
    for (const p of parts) {
      const osc = ac.createOscillator();
      osc.type = p.type ?? "sine";
      osc.frequency.setValueAtTime(p.f, t);
      if (p.to && p.to !== p.f) osc.frequency.exponentialRampToValueAtTime(Math.max(20, p.to), end);
      if (p.det) osc.detune.value = p.det;
      const pg = ac.createGain();
      pg.gain.value = p.amp ?? 1;
      osc.connect(pg);
      pg.connect(env);
      this.active++;
      osc.onended = () => {
        this.active--;
        left--;
        this.drop(osc);
        this.drop(pg);
        if (left === 0) nodes.forEach((n) => this.drop(n));
      };
      osc.start(t);
      osc.stop(end + 0.05);
    }
  }

  private drop(n: AudioNode) {
    try {
      n.disconnect();
    } catch {
      /* already disconnected */
    }
  }

  private tone(bus: GainNode, t: number, f0: number, f1: number, dur: number, gain: number, type: OscillatorType = "sine", attack = 0.01, music = false) {
    this.multi({ bus, t, dur, gain, attack, music }, [{ f: f0, to: f1, type }]);
  }

  private keys(bus: GainNode, t: number, midi: number, dur: number, gain: number, music = false) {
    const f = hz(midi);
    this.multi({ bus, t, dur, gain, attack: 0.015, lp: 1600, music }, [
      { f },
      { f: f * 1.003, amp: 0.5 },
      { f: f * 2, amp: 0.22 },
    ]);
  }

  private noiseBurst(bus: GainNode, t: number, type: BiquadFilterType, f0: number, f1: number, dur: number, gain: number, q = 1, attack = 0.01, music = false) {
    const ac = this.ac;
    if (!ac || !this.noise) return;
    if (this.active + 1 > (music ? 18 : 24)) return;
    const a = Math.max(0.008, attack);
    const end = t + Math.max(dur, a + 0.02);
    const s = ac.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, end);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    s.connect(f);
    f.connect(g);
    g.connect(bus);
    this.active++;
    s.onended = () => {
      this.active--;
      this.drop(s);
      this.drop(f);
      this.drop(g);
    };
    s.start(t, Math.random() * 1.5);
    s.stop(end + 0.05);
  }

  /* ---------------- sound effects ---------------- */

  /** A sung "faa" that falls away: a breath of noise, then a saw voice through three vowel filters. For things going wrong. */
  private faa(t: number, gain = 0.5) {
    const ac = this.ac;
    if (!ac || this.active + 2 > 24) return;
    this.noiseBurst(this.fxBus, t, "highpass", 2800, 2200, 0.12, gain * 0.3, 0.7, 0.02);
    const start = t + 0.08;
    const end = start + 0.9;
    const osc = ac.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(370, start);
    osc.frequency.setValueAtTime(370, start + 0.16);
    osc.frequency.exponentialRampToValueAtTime(115, end);
    const wob = ac.createOscillator();
    wob.frequency.value = 6.5;
    const depth = ac.createGain();
    depth.gain.value = 8;
    wob.connect(depth);
    depth.connect(osc.frequency);
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + 0.04);
    env.gain.setValueAtTime(gain, start + 0.5);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    const nodes: AudioNode[] = [osc, wob, depth, env];
    // the three resonances of an open "aa"
    for (const [f, q, amp] of [[760, 6, 1], [1180, 8, 0.6], [2600, 8, 0.15]]) {
      const band = ac.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = f;
      band.Q.value = q;
      const g = ac.createGain();
      g.gain.value = amp;
      osc.connect(band);
      band.connect(g);
      g.connect(env);
      nodes.push(band, g);
    }
    env.connect(this.fxBus);
    this.active += 2;
    osc.onended = () => {
      this.active -= 2;
      nodes.forEach((n) => this.drop(n));
    };
    osc.start(start);
    wob.start(start);
    osc.stop(end + 0.05);
    wob.stop(end + 0.05);
  }

  private silence() {
    const ac = this.ac;
    if (!ac) return;
    this.silentUntil = ac.currentTime + 2 * (240 / this.cfg.tempo);
  }

  private playSfx(k: Sfx) {
    const ac = this.ac!;
    const fx = this.fxBus;
    const now = ac.currentTime;
    const kc = this.keyCfg;
    const base = kc.pc >= 7 ? 60 + kc.pc : 72 + kc.pc;
    const pent = kc.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
    const tn = (at: number, f0: number, f1: number, dur: number, g: number, type: OscillatorType = "sine", attack = 0.01) => this.tone(fx, now + at, f0, f1, dur, g, type, attack);
    switch (k) {
      case "pick": {
        const f = hz(base + pent[Math.floor(Math.random() * pent.length)]);
        tn(0, f, f, 0.12, 0.14, "triangle");
        break;
      }
      case "card":
        this.noiseBurst(fx, now, "bandpass", 1400, 500, 0.2, 0.25, 0.8);
        break;
      case "gain":
        tn(0, hz(base + pent[0]), hz(base + pent[0]), 0.18, 0.13);
        tn(0.09, hz(base + pent[2]), hz(base + pent[2]), 0.24, 0.13);
        break;
      case "loss":
        tn(0, hz(base + 7), hz(base), 0.4, 0.14, "triangle");
        break;
      case "promo": {
        const mb = motifBase(kc.pc);
        kc.motif.forEach((iv, i) => this.keys(fx, now + i * 0.16, mb + iv, i === 3 ? 0.9 : 0.4, 0.1));
        const f = hz(base + 7);
        this.multi({ bus: fx, t: now + 0.66, dur: 1.3, gain: 0.07, attack: 0.01 }, [{ f }, { f: f * 2.76, amp: 0.3 }]);
        this.silence();
        break;
      }
      case "fail":
        tn(0, 95, 60, 0.14, 0.22);
        this.noiseBurst(fx, now, "lowpass", 300, 300, 0.06, 0.12);
        this.faa(now + 0.16);
        this.silence();
        break;
      case "secret":
        this.noiseBurst(fx, now, "bandpass", 2400, 2400, 0.8, 0.18, 3, 0.25);
        tn(0.25, 1760, 1760, 0.9, 0.035);
        tn(0.4, 2349, 2349, 0.8, 0.03);
        break;
      case "warn":
        tn(0, 110, 104, 0.28, 0.3, "sine", 0.012);
        tn(0.34, 98, 92, 0.32, 0.3, "sine", 0.012);
        break;
      case "hit":
        tn(0, 130, 45, 0.25, 0.26);
        this.noiseBurst(fx, now, "highpass", 3000, 3000, 0.03, 0.2);
        tn(0.03, 2600, 2400, 0.05, 0.04);
        break;
      case "block":
        this.noiseBurst(fx, now, "bandpass", 1800, 1800, 0.03, 0.3, 2);
        tn(0.02, hz(base - 12), hz(base - 12), 0.45, 0.09);
        tn(0.02, hz(base - 5), hz(base - 5), 0.45, 0.09);
        break;
      case "cash":
        [1319, 1568, 1976].forEach((f, i) => tn(i * 0.08, f, f, 0.18, 0.07 - i * 0.01, "triangle"));
        break;
      case "seatWin":
        tn(0, hz(base), hz(base), 0.2, 0.13);
        tn(0.11, hz(base + 7), hz(base + 7), 0.28, 0.13);
        break;
      case "seatLose":
        tn(0, hz(base + 7), hz(base + 7), 0.2, 0.13, "triangle");
        tn(0.11, hz(base), hz(base), 0.32, 0.13, "triangle");
        break;
      case "era":
        this.noiseBurst(fx, now, "bandpass", 200, 2800, 2.4, 0.5, 1.2, 2.1);
        tn(0, 80, 700, 2.3, 0.08, "sine", 2.1);
        break;
      case "win":
        [65, 69, 72, 77].forEach((m, i) => this.keys(fx, now + i * 0.14, m, 0.8, 0.1));
        [53, 65, 69, 72].forEach((m) => this.keys(fx, now + 0.7, m, 1.8, 0.08));
        break;
      case "lose":
        this.faa(now);
        [74, 69, 65, 62].forEach((m, i) => this.keys(fx, now + 1 + i * 0.3, m, 0.6, 0.1));
        [50, 57, 62].forEach((m) => this.keys(fx, now + 2.2, m, 2, 0.09));
        this.silence();
        break;
    }
  }

  /* ---------------- room tone ---------------- */

  private applyRoom() {
    if (!this.on || !this.ac) return;
    if (this.room && this.roomKindBuilt === this.roomKind) return;
    this.clearRoom();
    this.buildRoom(this.roomKind);
  }

  private roomKindBuilt: Room | null = null;

  private clearRoom() {
    const ac = this.ac;
    const r = this.room;
    this.room = null;
    this.roomKindBuilt = null;
    if (!ac || !r) return;
    r.gain.gain.cancelScheduledValues(ac.currentTime);
    r.gain.gain.setTargetAtTime(0, ac.currentTime, 0.3);
    const id = window.setTimeout(() => {
      this.timeouts.delete(id);
      r.srcs.forEach((s) => {
        try {
          s.stop();
        } catch {
          /* already stopped */
        }
      });
      r.nodes.forEach((n) => this.drop(n));
    }, 1800);
    this.timeouts.add(id);
  }

  private buildRoom(kind: Room) {
    const ac = this.ac!;
    const g = ac.createGain();
    g.gain.value = 0.0001;
    g.connect(this.roomBus);
    g.gain.setTargetAtTime(1, ac.currentTime, 0.6);
    const srcs: AudioScheduledSourceNode[] = [];
    const nodes: AudioNode[] = [g];
    const hiss = (freq: number, gain: number, q = 0.7, type: BiquadFilterType = "lowpass") => {
      const s = ac.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      s.playbackRate.value = 0.8 + Math.random() * 0.2;
      const f = ac.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const vg = ac.createGain();
      vg.gain.value = gain;
      s.connect(f);
      f.connect(vg);
      vg.connect(g);
      s.start();
      srcs.push(s);
      nodes.push(s, f, vg);
      return { f, vg };
    };
    const hum = (freq: number, gain: number, type: OscillatorType = "sine") => {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      const vg = ac.createGain();
      vg.gain.value = gain;
      o.connect(vg);
      vg.connect(g);
      o.start();
      srcs.push(o);
      nodes.push(o, vg);
      return vg;
    };
    const lfo = (param: AudioParam, rate: number, depth: number) => {
      const o = ac.createOscillator();
      o.frequency.value = rate;
      const vg = ac.createGain();
      vg.gain.value = depth;
      o.connect(vg);
      vg.connect(param);
      o.start();
      srcs.push(o);
      nodes.push(o, vg);
    };
    if (kind === "office") {
      hiss(500, 0.35);
      const fan = hum(60, 0.03);
      lfo(fan.gain, 0.7, 0.01);
      hum(120, 0.01, "triangle");
    } else if (kind === "street") {
      const t = hiss(380, 0.5);
      lfo(t.f.frequency, 0.08, 120);
      hiss(1800, 0.12, 0.3);
    } else {
      hum(100, 0.025);
      hum(200, 0.01, "triangle");
      const w = hiss(700, 0.35, 1);
      lfo(w.f.frequency, 0.1, 250);
    }
    this.room = { gain: g, srcs, nodes };
    this.roomKindBuilt = kind;
  }

  /* ---------------- music ---------------- */

  private startMusic() {
    const ac = this.ac;
    if (this.timer || !ac) return;
    this.realign(ac.currentTime + 0.1);
    const p = this.duckGain.gain;
    p.cancelScheduledValues(ac.currentTime);
    p.setValueAtTime(0.0001, ac.currentTime);
    p.linearRampToValueAtTime(1, ac.currentTime + (this.pending === "title" ? 1.5 : 0.5));
    this.timer = window.setInterval(() => this.tick(), 25);
  }

  private stopMusic() {
    window.clearInterval(this.timer);
    this.timer = 0;
  }

  private realign(t: number) {
    this.nextStep = t;
    this.step = 0;
  }

  private tick() {
    const ac = this.ac;
    if (!ac || !this.enabled) return;
    const state: string = ac.state;
    if (state !== "running") return;
    const now = ac.currentTime;
    if (this.nextStep < now - 0.05) this.realign(now + 0.05);
    while (this.nextStep < now + 0.1) {
      this.playStep(this.nextStep);
    }
  }

  private resolve(m: MusicMode): Cfg {
    if (m === "vote") {
      return { ...this.lastAct, play: false, bass: false, kick: [], drone: true, arp16: false, heart: true, padGain: 0.03, motifNotes: 0 };
    }
    this.lastAct = CFG[m];
    return CFG[m];
  }

  private playStep(t: number) {
    if (this.step === 0 && this.applied !== this.pending) {
      this.cfg = this.resolve(this.pending);
      this.applied = this.pending;
      this.bar = 0;
    }
    const c = this.cfg;
    const stepLen = 60 / c.tempo / 4;
    if (t >= this.silentUntil) this.layers(c, this.step, t, stepLen);
    this.nextStep = t + stepLen;
    this.step++;
    if (this.step === 16) {
      this.step = 0;
      this.bar++;
    }
  }

  private layers(c: Cfg, s: number, t: number, stepLen: number) {
    const mus = this.musicBus;
    const beat = stepLen * 4;
    const barLen = beat * 4;
    const [off, iv] = c.prog[this.bar % c.prog.length];
    const root = 48 + c.pc + off;
    const chord = iv.map((i) => root + i);
    const motifBar = c.motifNotes > 0 && this.bar % c.motifEvery === 0;

    if (s === 0) {
      for (const m of chord) {
        const f = hz(m);
        this.multi({ bus: mus, t, dur: barLen * 0.95, gain: c.padGain, attack: 0.06, rel: 0.7, lp: 1600, music: true }, [{ f }, { f: f * 1.004, type: "triangle", amp: 0.4 }]);
      }
      if (c.drone || this.tension >= 0.75) {
        const f = hz(36 + c.pc + off);
        this.multi({ bus: mus, t, dur: barLen * 1.03, gain: 0.06, attack: 0.4, rel: 0.5, music: true }, [{ f }, { f: f * 1.5, amp: 0.5 }]);
      }
      if (motifBar) this.motif(c, t, beat);
    }

    if (c.bass && (s === 0 || s === 8)) {
      const f = hz(root - 12);
      this.multi({ bus: mus, t, dur: beat * 1.8, gain: 0.16, attack: 0.012, music: true }, [{ f }, { f: f * 2, amp: 0.2 }]);
    }

    if (c.kick.includes(s)) {
      this.tone(mus, t, 140, 42, 0.22, 0.16, "sine", 0.008, true);
    }

    if (c.play && this.tension >= 0.3) {
      const hatStep = c.arp16 ? s % 2 === 1 : s % 4 === 2;
      if (hatStep) this.noiseBurst(mus, t, "highpass", 6000, 6000, 0.05, 0.03, 0.7, 0.008, true);
    }

    if (c.play && this.tension >= 0.5 && !(motifBar && s < c.motifNotes * 4)) {
      if (c.arp16 || s % 2 === 0) {
        const idx = c.arp16 ? s % chord.length : (s / 2 + this.bar) % chord.length;
        this.multi({ bus: mus, t, dur: 0.18, gain: 0.03, attack: 0.008, lp: 1800, music: true }, [{ f: hz(chord[idx] + 12), type: "square" }]);
      }
    }

    if (c.heart && s % 4 === 0) {
      this.tone(mus, t, 70, 42, 0.18, 0.2, "sine", 0.01, true);
      this.tone(mus, t + beat * 0.28, 64, 40, 0.16, 0.12, "sine", 0.01, true);
    }
  }

  private motif(c: Cfg, t: number, beat: number) {
    const mb = motifBase(c.pc);
    const last = c.motifNotes - 1;
    for (let i = 0; i < c.motifNotes; i++) {
      const at = t + i * beat;
      const m = mb + c.motif[i];
      const dur = i === last && c.motifNotes === 4 && c.lead === "keys" ? beat * 2 : beat * 0.95;
      if (c.lead === "brass") {
        const f = hz(m);
        this.multi({ bus: this.musicBus, t: at, dur, gain: 0.06, attack: 0.04, lp: 1400, music: true }, [
          { f, type: "sawtooth", det: -7 },
          { f, type: "sawtooth", det: 7 },
        ]);
      } else if (c.lead === "pluck") {
        const f = hz(m);
        this.multi({ bus: this.musicBus, t: at, dur: beat * 0.7, gain: 0.1, attack: 0.008, lp: 2200, music: true }, [{ f, type: "square" }, { f: f * 2, type: "triangle", amp: 0.3 }]);
      } else {
        this.keys(this.musicBus, at, m, dur, 0.1, true);
      }
    }
  }
}
