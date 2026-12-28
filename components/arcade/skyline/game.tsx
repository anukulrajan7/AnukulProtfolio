"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SkylineAudio } from "./audio";
import { addEnding, clearGame, loadEndings, loadGame, loadPrefs, saveGame, savePrefs, type Prefs } from "./save";
import { Scene } from "./scene";
import { CARD } from "./sim/cards";
import {
  ATTACKS, BARS, ERA_QUARTERS, LIVE_SHARE, PEOPLE, QUIT_AT, PERSON_IDS, RIVALS, RIVAL_IDS, RUNGS,
  actQuarters, actions, approachLocked, attitude, boardVoteAt, buyPrice, chips, forecast, hasBoard, newGame, overloaded, reviewParts, runway, step, targetLocked, wants,
  type ActionInfo,
} from "./sim/game";
import type { Act, Approach, Chip, Choice, EndId, Fx, PersonId, RivalId, SceneView, State } from "./sim/types";
import { musicMode, sceneView, tension } from "./view";

type Send = (a: Act) => void;

const ENDINGS: Record<EndId, { title: string; line: string; text: string }> = {
  corner: { title: "Corner Office", line: "The view is good. The tree needs water.", text: "You stayed, and the lift went all the way up." },
  runway: { title: "Out of Runway", line: "You keep the badge. It still opens nothing.", text: "There was nothing left to run on." },
  shown: { title: "Shown Out", line: "They kept the name. It was yours.", text: "The room voted, and it did not go your way." },
  cheque: { title: "The Cheque", line: "More money than floor one ever imagined. Quiet, though.", text: "You sold." },
  lights: { title: "Skyline, Lights On", line: "Every window is somebody. You know most of their names.", text: "You built the tallest tower in the city, and people still want to work in it." },
  skyline: { title: "Skyline", line: "Tallest in the city. Mostly dark.", text: "You won the city. Fewer people are in it with you." },
  standing: { title: "Still Standing", line: "Not the whole skyline. Open in the morning.", text: "The new era came and you are still here." },
};
/** Shown for endings not found yet. Says where to look, not what happens. */
const HINTS: Record<EndId, string> = {
  corner: "Stay where you started.",
  runway: "Run out of something.",
  shown: "Lose a vote.",
  cheque: "Say yes to a number.",
  lights: "Win, and keep your people.",
  skyline: "Win, whatever it costs.",
  standing: "Last until the end.",
};
const END_IDS = Object.keys(ENDINGS) as EndId[];
const HOW: { id: Approach; label: string; help: string }[] = [
  { id: "numbers", label: "Show the numbers", help: "Works on people who want evidence." },
  { id: "promise", label: "Make a promise", help: "Works on people who care about the team." },
  { id: "favour", label: "Call in a favour", help: "Costs one favour." },
  { id: "pressure", label: "Apply pressure", help: "Uses a secret, or adds heat once you run a company." },
];
const FACES: Record<PersonId, { body: string; skin: string }> = {
  // same colours as scene.ts
  nisha: { body: "#5B6B7C", skin: "#C98E62" },
  kabir: { body: "#A66A4A", skin: "#F2C9A0" },
  farah: { body: "#7C8F6E", skin: "#C98E62" },
  tom: { body: "#8A8F98", skin: "#8A5A3C" },
  leela: { body: "#3B3F4C", skin: "#F2C9A0" },
};

const num = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
const signed = (v: number) => `${v > 0 ? "+" : "−"}${num(Math.abs(v))}`;

export default function SkylineGame() {
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const audio = useRef<SkylineAudio | null>(null);
  const pulse = useRef<{ n: number; kind: SceneView["pulseKind"] }>({ n: 0, kind: "none" });
  const [s, setS] = useState<State>(() => newGame(Date.now() >>> 0));
  const live = useRef(s);
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [menu, setMenu] = useState(false);
  const [compact, setCompact] = useState(false);
  const [sysReduce, setSysReduce] = useState(false);
  const reduced = prefs.motion === "reduce" || sysReduce;

  useEffect(() => {
    const el = root.current!;
    const a = new SkylineAudio();
    const sc = new Scene(canvas.current!);
    audio.current = a;
    scene.current = sc;
    sc.start();
    const ro = new ResizeObserver(() => setCompact(el.clientWidth < 820));
    ro.observe(el);
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => setSysReduce(mq.matches);
    onMq();
    mq.addEventListener("change", onMq);
    const wake = () => a.resume();
    const vis = () => (document.hidden ? (a.suspend(), sc.stop()) : (a.resume(), sc.start()));
    el.addEventListener("pointerdown", wake);
    el.addEventListener("keydown", wake);
    document.addEventListener("visibilitychange", vis);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", onMq);
      el.removeEventListener("pointerdown", wake);
      el.removeEventListener("keydown", wake);
      document.removeEventListener("visibilitychange", vis);
      a.destroy();
      sc.destroy();
    };
  }, []);

  useEffect(() => {
    scene.current?.setView(sceneView(s, pulse.current.n, pulse.current.kind, reduced));
    audio.current?.setMode(musicMode(s));
    audio.current?.setTension(tension(s));
  }, [s, reduced]);

  useEffect(() => {
    audio.current?.setVolumes({ music: prefs.music, effects: prefs.effects });
  }, [prefs]);

  const put = useCallback((next: State) => {
    live.current = next;
    setS(next);
    // the pressed button is usually gone now: keep the keyboard inside the game
    requestAnimationFrame(() => {
      panel.current?.scrollTo({ top: 0 });
      panel.current?.focus({ preventScroll: true });
    });
  }, []);

  const send = useCallback<Send>(
    (act) => {
      const prev = live.current;
      const next = step(prev, act);
      if (next === prev) return;
      const a = audio.current;
      let kind: SceneView["pulseKind"] = "none";
      if (next.end && !prev.end) {
        addEnding(next.end);
        clearGame();
        a?.sfx(musicMode(next) === "good" ? "win" : "lose");
      } else {
        if (next.phase !== "title") saveGame(next);
        if (next.outcome && next.outcome !== prev.outcome && next.phase === "result") {
          a?.sfx(next.outcome.sound);
          if (next.outcome.sound === "promo" || next.outcome.sound === "hit" || next.outcome.sound === "block") kind = next.outcome.sound;
        } else if (next.phase === "review") a?.sfx(next.review!.passed ? "gain" : "fail");
        else if (act.t === "vote" && prev.vote && next.vote) {
          a?.sfx(next.vote.seats[act.seat].lean >= prev.vote.seats[act.seat].lean ? "seatWin" : "seatLose");
        } else if (next.threat && !prev.threat) a?.sfx("warn");
        else if (next.phase === "card") a?.sfx("card");
        else a?.sfx("pick");
      }
      if (kind !== "none") pulse.current = { n: pulse.current.n + 1, kind };
      put(next);
    },
    [put],
  );

  const setPref = useCallback((p: Prefs) => {
    setPrefs(p);
    savePrefs(p);
    audio.current?.setVolumes({ music: p.music, effects: p.effects });
    if (audio.current && audio.current.on !== p.sound) audio.current.setEnabled(p.sound);
  }, []);

  const begin = (sound: boolean, saved: State | null, name: string) => {
    setPref({ ...prefs, sound });
    if (saved) {
      audio.current?.sfx("card");
      put(saved);
    } else {
      clearGame();
      live.current = newGame(Date.now() >>> 0);
      send({ t: "start", name });
    }
    // the HUD has just appeared, so the game got taller
    requestAnimationFrame(() => root.current?.scrollIntoView({ block: root.current.offsetHeight > innerHeight ? "start" : "center" }));
  };
  const restart = () => {
    setMenu(false);
    put(newGame(Date.now() >>> 0));
  };

  // a voice blip pattern for whoever is speaking on a new card
  const cardId = s.phase === "card" ? s.card : null;
  useEffect(() => {
    if (!cardId) return;
    const who = CARD[cardId].who;
    const pitch = who in PEOPLE ? PEOPLE[who as PersonId].pitch : 0.9;
    let n = 0;
    const t = setInterval(() => {
      audio.current?.say(pitch * (1 + ((n * 7) % 5) * 0.02));
      if (++n >= 9) clearInterval(t);
    }, 85);
    return () => clearInterval(t);
  }, [cardId]);

  // however the menu closes, keys go back to the game
  const menuWasOpen = useRef(false);
  useEffect(() => {
    if (menuWasOpen.current && !menu) panel.current?.focus({ preventScroll: true });
    menuWasOpen.current = menu;
  }, [menu]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      if (s.phase !== "title") setMenu((m) => !m);
      e.preventDefault();
      return;
    }
    const tag = (e.target as HTMLElement).tagName;
    if (menu || tag === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) {
      const b = panel.current?.querySelectorAll<HTMLButtonElement>("[data-pick]")[Number(e.key) - 1];
      if (b && !b.disabled) {
        e.preventDefault();
        b.click();
      }
    } else if (e.key === "Enter" && tag !== "BUTTON" && tag !== "A") {
      panel.current?.querySelector<HTMLButtonElement>("[data-enter]")?.click();
    }
  };

  return (
    <section ref={root} className="sk" aria-label="Skyline, a career and company game" data-compact={compact ? "1" : "0"} data-act={s.act} data-motion={reduced ? "reduced" : "full"} onKeyDown={onKey}>
      {s.phase !== "title" ? <Hud s={s} prefs={prefs} setPref={setPref} onMenu={() => setMenu(true)} /> : null}
      <div className="sk-body">
        <div className="sk-scene" data-sky={sky(s)}>
          <canvas ref={canvas} className="sk-canvas" role="img" aria-label={describe(s)} />
          {s.threat && s.phase !== "end" ? <Threat s={s} /> : null}
        </div>
        <div ref={panel} className="sk-panel" tabIndex={-1} inert={menu}>
          <div key={`${s.act}${s.q}${s.phase}${s.slots}${s.vote?.round ?? ""}`} className="sk-enter">
            {s.phase === "title" ? <Title begin={begin} /> : null}
            {s.phase === "card" && s.card ? <CardView s={s} send={send} /> : null}
            {s.phase === "result" ? <ResultView s={s} send={send} /> : null}
            {s.phase === "plan" ? <Plan s={s} send={send} /> : null}
            {s.phase === "review" ? <ReviewView s={s} send={send} /> : null}
            {s.phase === "found" ? <Found s={s} send={send} /> : null}
            {s.phase === "vote" ? <VoteView s={s} send={send} /> : null}
            {s.phase === "end" ? <End s={s} again={restart} /> : null}
          </div>
        </div>
      </div>
      {menu ? <Menu s={s} prefs={prefs} setPref={setPref} close={() => setMenu(false)} restart={restart} /> : null}
    </section>
  );
}

/** Colours the space above and below the canvas. */
function sky(s: State) {
  if (s.phase === "end") return s.end === "runway" || s.end === "shown" ? "dawn" : s.end === "corner" ? "corner" : "era";
  return s.phase === "title" || s.phase === "vote" ? s.phase : s.act;
}

function describe(s: State): string {
  if (s.phase === "title") return "Four towers at early morning.";
  if (s.phase === "vote") return "A dark room with one lamp for each person voting.";
  if (s.phase === "end") return "The city skyline.";
  if (s.act === "job") return `A cutaway of the Banyan tower. You are on floor ${s.rung + 1} of 5.`;
  const rivals = RIVAL_IDS.filter((r) => s.rivals[r].alive).map((r) => `${RIVALS[r].name} ${Math.round(s.rivals[r].share)}%`);
  return `A street of towers sized by market share. ${s.company} ${Math.round(s.stats.share)}%, ${rivals.join(", ")}.`;
}

/* ------------------------------ small parts ------------------------------ */

function Chips({ list, max = 6 }: { list: Chip[]; max?: number }) {
  if (!list.length) return null;
  return (
    <span className="sk-chips">
      {list.slice(0, max).map((c) => (
        <span key={c.label} className="sk-chip" data-good={c.good ? "1" : "0"}>
          <span aria-hidden="true">{c.v > 0 ? "▲" : "▼"}</span> {c.label} {c.label.endsWith("secret") ? "learned" : signed(c.v)}
        </span>
      ))}
    </span>
  );
}

function Meter({ label, v, max = 100, text, warn }: { label: string; v: number; max?: number; text?: string; warn?: boolean }) {
  const pct = Math.max(0, Math.min(100, (v / max) * 100));
  return (
    <div className="sk-meter" data-warn={warn ? "1" : "0"}>
      <span className="sk-meter-l">{label}</span>
      <span className="sk-meter-v">{warn ? "! " : ""}{text ?? Math.round(v)}</span>
      <span className="sk-meter-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
    </div>
  );
}

function Face({ id }: { id: PersonId }) {
  const f = FACES[id];
  return (
    <svg className="sk-face" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M4 40c0-9 6-13 16-13s16 4 16 13z" fill={f.body} stroke="#121217" strokeWidth="2.5" />
      <circle cx="20" cy="17" r="10.5" fill={f.skin} stroke="#121217" strokeWidth="2.5" />
      {id === "nisha" ? <path d="M9 24V15C9 8 14 5 20 5s11 3 11 10v9l-4-2v-9H13v9z" fill="#121217" /> : null}
      {id === "kabir" ? <path d="M10 14c1-9 8-11 13-9 5-3 9 2 7 9-6-4-13-4-20 0z" fill="#121217" /> : null}
      {id === "farah" ? <path d="M8 30V16C8 8 13 4 20 4s12 4 12 12v14l-5-5 2-9c-4-6-14-6-18 0l2 9z" fill="#2E3BF0" stroke="#121217" strokeWidth="2" /> : null}
      {id === "tom" ? <path d="M10 13c2-7 18-7 20 0M11 18h8m2 0h8M15 18a3 3 0 100 .1M25 18a3 3 0 100 .1" fill="none" stroke="#121217" strokeWidth="2.5" /> : null}
      {id === "leela" ? <path d="M10 15C9 4 31 4 30 15c-5-5-15-5-20 0zM6 40l6-13 8 9 8-9 6 13" fill="#121217" fillOpacity=".92" /> : null}
      <path d="M16 18v2M24 18v2" stroke="#121217" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function Endings({ found, now }: { found: string[]; now?: EndId }) {
  const n = END_IDS.filter((id) => found.includes(id)).length;
  return (
    <div className="sk-ends-box">
      <h3 className="sk-sub">Endings found: {n} of {END_IDS.length}</h3>
      <ul className="sk-ends">
        {END_IDS.map((id) =>
          found.includes(id) ? (
            <li key={id} data-found="1">
              <span aria-hidden="true">✓</span> {ENDINGS[id].title}{id === now ? " (this one)" : ""}
            </li>
          ) : (
            <li key={id} data-found="0">
              <span aria-hidden="true">?</span> <span className="sk-sr">Not found yet: </span>{HINTS[id]}
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

/* ------------------------------ HUD ------------------------------ */

function Hud({ s, prefs, setPref, onMenu }: { s: State; prefs: Prefs; setPref: (p: Prefs) => void; onMenu: () => void }) {
  const st = s.stats;
  const flow = s.act === "job" ? 0 : forecast(s);
  const left = flow < 0 ? st.cash / -flow : 99;
  return (
    <header className="sk-hud">
      <div className="sk-hud-top">
        <p className="sk-hud-title">
          <b>{s.act === "job" ? "Act 1 · The job" : s.act === "company" ? "Act 2 · The company" : "Act 3 · The new era"}</b>
          <span>
            {s.phase === "end" ? "The end" : s.phase === "found" ? "Between jobs" : `Quarter ${Math.max(1, s.q)} of ${actQuarters(s)}`}
            {s.act === "job" ? ` · ${RUNGS[s.rung]}` : ` · ${s.company}`}
          </span>
        </p>
        <div className="sk-hud-btns">
          <button type="button" className="sk-hbtn" aria-pressed={prefs.sound} onClick={() => setPref({ ...prefs, sound: !prefs.sound })}>
            {prefs.sound ? "Sound on" : "Sound off"}
          </button>
          <button type="button" className="sk-hbtn" onClick={onMenu}>Menu</button>
        </div>
      </div>
      {s.phase === "end" ? null : s.act === "job" ? (
        <div className="sk-meters">
          <Meter label="Energy" v={st.energy} warn={st.energy < 20} />
          <Meter label="Work" v={st.work} max={30} text={`${Math.round(st.work)}/30`} />
          <Meter label="Seen" v={st.seen} max={25} text={`${Math.round(st.seen)}/25`} />
          <Meter label="Skill" v={st.skill} />
          <Meter label="Your idea" v={st.idea} />
          <Meter label="Favours" v={st.favours} max={6} />
          <Meter label="Savings" v={st.money} max={120} text={`₹${num(st.money)}L`} />
        </div>
      ) : (
        <div className="sk-meters">
          <Meter label="Cash" v={st.cash} max={250} text={`₹${Math.round(st.cash)}L`} warn={left < 3} />
          <Meter label="Next quarter" v={50 + flow / 2} text={`${flow >= 0 ? "+" : "−"}₹${Math.abs(Math.round(flow))}L`} warn={left < 3} />
          <Meter label="Market share" v={st.share} max={LIVE_SHARE} text={`${num(st.share)} of ${LIVE_SHARE}%`} />
          <Meter label="Product" v={st.product} />
          <Meter label="Reach" v={st.reach} />
          <Meter label="Morale" v={st.morale} warn={st.morale < 35} />
          <Meter label="Team" v={st.team} max={20} warn={overloaded(s)} />
          <Meter label="You own" v={st.stake} text={`${Math.round(st.stake)}%`} warn={st.stake < 50} />
          {hasBoard(s) ? <Meter label="Board trust" v={st.trust} warn={st.trust < boardVoteAt(s) + 10} /> : null}
          <Meter label="Heat" v={st.heat} warn={st.heat >= 40} />
        </div>
      )}
    </header>
  );
}

function Threat({ s }: { s: State }) {
  const t = s.threat!;
  return (
    <p className="sk-threat" role="status">
      <b>! {RIVALS[t.from].name}</b> is preparing {ATTACKS[t.kind].name}. {s.shield ? "You are ready for it." : t.in <= 1 ? "It lands when this quarter ends." : `It lands in ${t.in} quarters.`}
    </p>
  );
}

/* ------------------------------ screens ------------------------------ */

function Title({ begin }: { begin: (sound: boolean, saved: State | null, name: string) => void }) {
  const [saved] = useState(loadGame);
  const [seen] = useState(loadEndings);
  const [name, setName] = useState("");
  return (
    <div className="sk-title">
      <h2 className="sk-h">Skyline</h2>
      <p className="sk-text">You start on floor one of someone else&apos;s tower. What happens after that depends on your work, and on people.</p>
      {saved ? (
        <div className="sk-col">
          <button type="button" className="sk-btn sk-primary" onClick={() => begin(true, saved, "")}>Continue with sound</button>
          <button type="button" className="sk-btn" onClick={() => begin(false, saved, "")}>Continue without sound</button>
          <p className="sk-small">
            Saved: {saved.act === "job" ? RUNGS[saved.rung] : saved.company}, quarter {saved.q}. Starting again replaces it.
          </p>
        </div>
      ) : null}
      <label className="sk-label">
        Your name
        <input className="sk-input" name="player" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} placeholder="You" autoComplete="off" />
      </label>
      <div className="sk-col">
        <button type="button" className={`sk-btn ${saved ? "" : "sk-primary"}`} onClick={() => begin(true, null, name)}>{saved ? "New game with sound" : "Play with sound"}</button>
        <button type="button" className="sk-btn" onClick={() => begin(false, null, name)}>{saved ? "New game without sound" : "Play without sound"}</button>
      </div>
      <div className="sk-how">
        <h3 className="sk-sub">How it works</h3>
        <ol className="sk-list sk-steps">
          <li>One turn is three months. Something happens, then you pick two things to do.</li>
          <li>Every button shows what it will change before you press it. Green goes up, red goes down.</li>
          <li>Every second turn your work is reviewed. Score enough and you go up a floor.</li>
          <li>Later you can leave and start a company. Nothing ends the game early while you have a job.</li>
        </ol>
      </div>
      <p className="sk-small">Number keys pick, Enter goes on, Esc opens the menu.</p>
      {seen.length ? <Endings found={seen} /> : null}
    </div>
  );
}

function CardView({ s, send }: { s: State; send: Send }) {
  const c = CARD[s.card!];
  const text = typeof c.text === "string" ? c.text : c.text(s);
  const person = c.who in PEOPLE ? (c.who as PersonId) : null;
  return (
    <>
      <div className="sk-who">
        {person ? <Face id={person} /> : null}
        <div>
          <p className="sk-kicker">{person ? `${PEOPLE[person].name} · ${attitude(s.people[person].rel)}` : c.who === "city" ? "In the city" : c.who === "you" ? "You" : RIVALS[c.who as RivalId].name}</p>
          <h2 className="sk-h">{c.title}</h2>
        </div>
      </div>
      <p className="sk-text">{text}</p>
      <div className="sk-col">
        {c.choices.map((ch, i) => (
          <ChoiceBtn key={ch.label} n={i + 1} c={ch} s={s} onClick={() => send({ t: "choose", i })} />
        ))}
      </div>
    </>
  );
}

function ChoiceBtn({ n, c, s, onClick }: { n: number; c: Choice; s: State; onClick: () => void }) {
  const lock = c.locked?.(s) ?? null;
  return (
    <button type="button" data-pick className="sk-choice" disabled={!!lock} onClick={onClick}>
      <span className="sk-n" aria-hidden="true">{n}</span>
      <span className="sk-choice-in">
        <span className="sk-choice-l">{c.label}</span>
        {lock ? <span className="sk-lock">Locked: {lock}</span> : null}
        {c.odds !== undefined ? <span className="sk-lock">{Math.round(c.odds * 100)}% chance it works</span> : null}
        {c.fx.end ? <span className="sk-lock">This ends the game</span> : null}
        <Chips list={chips(c.fx)} />
      </span>
    </button>
  );
}

function ResultView({ s, send }: { s: State; send: Send }) {
  const o = s.outcome!;
  return (
    <>
      <p className="sk-kicker">{o.sound === "promo" ? "Going up" : o.sound === "warn" ? "Careful" : "What happened"}</p>
      <h2 className="sk-h">{o.title}</h2>
      <p className="sk-text">{o.text}</p>
      <Chips list={o.chips} max={10} />
      <button type="button" data-enter className="sk-btn sk-primary sk-next" onClick={() => send({ t: "next" })}>Go on</button>
    </>
  );
}

const TABS: Record<string, { id: string; label: string; groups: ActionInfo["group"][] }[]> = {
  job: [
    { id: "work", label: "Your work", groups: ["work"] },
    { id: "people", label: "People", groups: ["people"] },
  ],
  company: [
    { id: "company", label: "Your company", groups: ["company"] },
    { id: "fight", label: "Rivals", groups: ["answer", "fight"] },
  ],
};

function Plan({ s, send }: { s: State; send: Send }) {
  const tabs = TABS[s.act === "job" ? "job" : "company"];
  const list = useMemo(() => actions(s), [s]);
  const danger = list.some((a) => a.group === "answer");
  const [tab, setTab] = useState(danger ? "fight" : tabs[0].id);
  const [aim, setAim] = useState<ActionInfo | null>(null);
  const [sure, setSure] = useState(false);
  const shown = list.filter((a) => tabs.find((t) => t.id === tab)!.groups.includes(a.group));
  const left = s.act === "job" ? 99 : runway(s);

  if (aim) {
    const ids: (PersonId | RivalId)[] = aim.target === "person" ? PERSON_IDS : RIVAL_IDS;
    return (
      <>
        <p className="sk-kicker">{aim.label}</p>
        <h2 className="sk-h">{aim.target === "person" ? "Who?" : "Which company?"}</h2>
        <div className="sk-col">
          {ids.map((id, i) => {
            const lock = targetLocked(s, aim.id, id);
            const p = aim.target === "person" ? (id as PersonId) : null;
            const r = p ? null : (id as RivalId);
            return (
              <button key={id} type="button" data-pick className="sk-choice" disabled={!!lock} onClick={() => send({ t: "do", id: aim.id, who: id })}>
                <span className="sk-n" aria-hidden="true">{i + 1}</span>
                {p ? <Face id={p} /> : null}
                <span className="sk-choice-in">
                  <span className="sk-choice-l">{p ? PEOPLE[p].name : RIVALS[r!].name}</span>
                  <span className="sk-help">
                    {p
                      ? `${PEOPLE[p].job} · ${attitude(s.people[p].rel)}${s.people[p].secret ? " · you know a secret" : ""}${aim.id === "back" ? ` · worth +${PEOPLE[p].back}` : ""}`
                      : `${num(s.rivals[r!].share)}% share · strength ${Math.round(s.rivals[r!].power)} · ${attitude(s.rivals[r!].mood)}${aim.id === "buy" && s.rivals[r!].alive ? ` · ₹${buyPrice(s, r!)}L` : ""}`}
                  </span>
                  {lock ? <span className="sk-lock">Locked: {lock}</span> : null}
                </span>
              </button>
            );
          })}
        </div>
        <button type="button" className="sk-btn" onClick={() => setAim(null)}>Back</button>
      </>
    );
  }

  return (
    <>
      <p className="sk-kicker">Your quarter</p>
      <h2 className="sk-h">{s.slots === 1 ? "One thing left to do" : `Pick ${s.slots} things to do`}</h2>
      {s.act === "job" ? <ReviewBar s={s} /> : s.stats.morale < QUIT_AT && s.stats.team > 2 ? <p className="sk-note">! Morale is so low that one person leaves every quarter. Look after the team.</p> : overloaded(s) ? <p className="sk-note">! Too much work for this team. Morale falls 5 each quarter until you hire.</p> : null}
      {coach(s) ? <p className="sk-note sk-coach">{coach(s)}</p> : null}
      {s.act !== "job" && left < 3 ? (
        <p className="sk-note">! {left < 1 ? "The money runs out this quarter" : `Money for about ${Math.floor(left)} more ${Math.floor(left) === 1 ? "quarter" : "quarters"}`}. Sell, raise money, or let two people go.{s.flags.includes("bridge") ? " The emergency loan is already used." : ""}</p>
      ) : null}
      {s.act !== "job" && hasBoard(s) && s.stats.stake < 50 && s.stats.trust < boardVoteAt(s) + 10 && !s.flags.includes("boardvote") ? (
        <p className="sk-note">! Board trust is {Math.round(s.stats.trust)}. Under {boardVoteAt(s)} they vote on replacing you. It rises in any quarter you do not lose money.</p>
      ) : null}
      <div className="sk-tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="sk-tab" onClick={() => setTab(t.id)}>
            {t.label}{t.id === "fight" && danger ? " !" : ""}
          </button>
        ))}
      </div>
      <div className="sk-col">
        {shown.map((a, i) => (
          <button key={a.id} type="button" data-pick className="sk-choice" data-answer={a.group === "answer" ? "1" : "0"} disabled={!!a.locked} onClick={() => (a.target ? setAim(a) : send({ t: "do", id: a.id }))}>
            <span className="sk-n" aria-hidden="true">{i + 1}</span>
            <span className="sk-choice-in">
              <span className="sk-choice-l">{a.label}</span>
              <span className="sk-help">{a.help}</span>
              {a.locked ? <span className="sk-lock">Locked: {a.locked}</span> : <Chips list={chips(a.fx as Fx)} />}
              {!a.locked && s.act === "job" && s.stats.energy + (a.fx.energy ?? 0) <= 0 ? <span className="sk-lock">! Too tired: this would burn you out and end your quarter. Rest first.</span> : null}
            </span>
          </button>
        ))}
      </div>
      <div className="sk-row">
        <button type="button" className="sk-btn" onClick={() => send({ t: "skip" })}>End the quarter early</button>
        {s.act === "job" && s.rung >= 1 ? (
          <button type="button" className="sk-btn" onClick={() => (sure ? send({ t: "leave" }) : setSure(true))}>
            {sure ? "Sure? You can't come back" : "Leave and start a company"}
          </button>
        ) : null}
      </div>
    </>
  );
}

/** One plain line for the first turns of each act. Gone once the player has seen how it goes. */
function coach(s: State): string | null {
  if (s.act === "job" && s.rung === 0 && s.q <= 2)
    return s.slots === 2
      ? "Start here: Do good work and Be seen both count in your review. Help someone to make a friend who will speak for you."
      : "One more. Keep an eye on Energy: under 15 you only get one thing a turn, so Rest before then.";
  if (s.act === "company" && s.q <= 2) return `Now it is your money. Build makes the product better, Sell finds customers, and both grow your market share. Reach ${LIVE_SHARE}% and you win.`;
  if (s.act === "era" && s.q <= 1) return `Rivals get stronger every turn now. Hold ${LIVE_SHARE}% of the market when quarter ${ERA_QUARTERS} ends and the skyline is yours.`;
  return null;
}

function ReviewBar({ s }: { s: State }) {
  if (s.rung >= 4) return <p className="sk-note">You are a Director. Build your idea, your savings and your friendships until you leave.</p>;
  const parts = reviewParts(s);
  const total = parts.reduce((n, p) => n + p.v, 0);
  const bar = BARS[s.rung];
  return (
    <div className="sk-review">
      <p>
        <b>{s.q % 2 === 0 ? "Review at the end of this quarter" : "Review next quarter"}:</b> {total} of {bar} needed for {RUNGS[s.rung + 1]}
        {s.rung === 3 ? ", then a vote" : ""}
        {s.misses ? ` · ${s.misses} missed` : ""}
      </p>
      <Parts parts={parts} />
    </div>
  );
}

function Parts({ parts }: { parts: { label: string; v: number; max: number }[] }) {
  return (
    <ul className="sk-parts">
      {parts.map((p) => (
        <li key={p.label}>
          <span>{p.label}</span>
          <b>{p.v > 0 ? `+${p.v}` : p.v < 0 ? `−${-p.v}` : "0"}</b>
          <span className="sk-parts-max">of {p.max}</span>
        </li>
      ))}
    </ul>
  );
}

function ReviewView({ s, send }: { s: State; send: Send }) {
  const r = s.review!;
  const toVote = r.passed && s.rung === 3;
  return (
    <>
      <p className="sk-kicker">Your review</p>
      <h2 className="sk-h">{toVote ? "They will vote on it" : r.passed ? "You're going up" : "Not this time"}</h2>
      <p className="sk-text">
        You scored {r.total}. You needed {r.bar}. {r.passed ? (toVote ? "Director is decided by a room of five." : "Nisha turns the page round so you can see it.") : s.misses >= 3 ? "One more like this and you are out." : "Half of your work still counts next time."}
      </p>
      <Parts parts={r.parts} />
      <button type="button" data-enter className="sk-btn sk-primary sk-next" onClick={() => send({ t: "next" })}>{toVote ? "Walk into the room" : "Go on"}</button>
    </>
  );
}

function Found({ s, send }: { s: State; send: Send }) {
  const [name, setName] = useState("");
  const fired = s.flags.includes("fired");
  const farah = s.people.farah.rel >= 1;
  const lines = [
    farah ? "Farah is coming with you. She takes a fifth of the company." : s.people.farah.rel <= -1 ? "Farah is going to Halo. She did not say goodbye." : "Nobody is coming with you yet.",
    s.people.tom.rel >= 1 ? "Tom will warn you about attacks a quarter earlier." : null,
    s.people.leela.rel >= 1 ? "Leela will open doors, and sit on your side of the table." : null,
    s.flags.includes("exposed") ? "Nisha will run Banyan's response. She fights fair." : "Kabir will run Banyan's response.",
  ].filter(Boolean) as string[];
  return (
    <>
      <p className="sk-kicker">{fired ? "Let go" : "You hand back the badge"}</p>
      <h2 className="sk-h">What will you call it?</h2>
      <p className="sk-text">{fired ? "Nisha walks you to the lift herself. You have savings, an idea and a list of names." : "Floor one looks smaller on the way out."}</p>
      <ul className="sk-list">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      <form onSubmit={(e) => { e.preventDefault(); send({ t: "found", company: name }); }}>
        <label className="sk-label">
          Company name
          <input className="sk-input" name="company" value={name} maxLength={18} onChange={(e) => setName(e.target.value)} placeholder="Floor One" autoComplete="off" />
        </label>
        <p className="sk-note">Reach {LIVE_SHARE}% of the market by the end of the new era and the skyline is yours.</p>
        <button type="submit" className="sk-btn sk-primary sk-next">Rent one floor</button>
      </form>
    </>
  );
}

function VoteView({ s, send }: { s: State; send: Send }) {
  const v = s.vote!;
  const [seat, setSeat] = useState<number | null>(null);
  const yes = v.seats.filter((x) => x.lean > 0).length;
  const need = Math.floor(v.seats.length / 2) + 1;
  return (
    <>
      <p className="sk-kicker">The vote · round {v.round} of {v.rounds}</p>
      <h2 className="sk-h">{v.why === "director" ? "Director, or not yet" : v.why === "board" ? "They want a new boss" : `${v.against} wants to buy you`}</h2>
      <p className="sk-text">{v.note || `You need ${need} of ${v.seats.length} seats. Each round you work on one, and ${v.against} works on another.`}</p>
      <p className="sk-note"><b>{yes} with you</b>, {need} needed. Next they work on {v.seats[v.next].name}.</p>
      {seat === null ? (
        <div className="sk-col">
          {v.seats.map((x, i) => (
            <button key={x.name} type="button" data-pick className="sk-choice" onClick={() => setSeat(i)}>
              <span className="sk-n" aria-hidden="true">{i + 1}</span>
              <span className="sk-choice-in">
                <span className="sk-choice-l">{x.name}</span>
                <span className="sk-help">{x.lean > 0 ? "✓ With you" : x.lean < 0 ? "✕ Against you" : "– Undecided"}{Math.abs(x.lean) === 2 ? ", firmly" : ""} · {wants(x.kind)}</span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <p className="sk-note">{v.seats[seat].name} {wants(v.seats[seat].kind)}.</p>
          <div className="sk-col">
            {HOW.map((h, i) => {
              const lock = approachLocked(s, h.id);
              return (
                <button key={h.id} type="button" data-pick className="sk-choice" disabled={!!lock} onClick={() => send({ t: "vote", seat, how: h.id })}>
                  <span className="sk-n" aria-hidden="true">{i + 1}</span>
                  <span className="sk-choice-in">
                    <span className="sk-choice-l">{h.label}</span>
                    <span className="sk-help">{lock ? `Locked: ${lock}` : h.help}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" className="sk-btn" onClick={() => setSeat(null)}>Back</button>
        </>
      )}
    </>
  );
}

function End({ s, again }: { s: State; again: () => void }) {
  const e = ENDINGS[s.end!];
  const [seen] = useState(loadEndings);
  return (
    <>
      <p className="sk-kicker">The end</p>
      <h2 className="sk-h">{e.title}</h2>
      <p className="sk-text">{e.text}</p>
      <p className="sk-last">{e.line}</p>
      {s.company ? (
        <p className="sk-note">{s.company}: {num(s.stats.share)}% of the market, {Math.round(s.stats.stake)}% yours, {s.stats.team} people, morale {Math.round(s.stats.morale)}.</p>
      ) : (
        <p className="sk-note">You left as {RUNGS[s.rung]} after {s.q} quarters.</p>
      )}
      <div className="sk-row">
        <button type="button" data-enter className="sk-btn sk-primary" onClick={again}>Play again</button>
        <Link className="sk-btn" href="/arcade">Back to the arcade</Link>
      </div>
      <h3 className="sk-sub">How it went</h3>
      <ul className="sk-list">{s.log.filter((l) => !l.startsWith("Stopped")).slice(-10).map((l, i) => <li key={i}>{l}</li>)}</ul>
      <Endings found={[...seen, s.end!]} now={s.end!} />
    </>
  );
}

/* ------------------------------ menu ------------------------------ */

function trapTab(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key !== "Tab") return;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input:not([disabled])")];
  if (!items.length) return;
  const edge = e.shiftKey ? items[0] : items[items.length - 1];
  if (document.activeElement !== edge) return;
  e.preventDefault();
  (e.shiftKey ? items[items.length - 1] : items[0]).focus();
}

function Menu({ s, prefs, setPref, close, restart }: { s: State; prefs: Prefs; setPref: (p: Prefs) => void; close: () => void; restart: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <div className="sk-modal" role="dialog" aria-modal="true" aria-label="Menu" onKeyDown={trapTab}>
      <div className="sk-modal-card">
        <h2 className="sk-h">Menu</h2>
        <button type="button" className="sk-btn sk-primary" onClick={close} autoFocus>Back to the game</button>
        <button type="button" className="sk-btn" aria-pressed={prefs.sound} onClick={() => setPref({ ...prefs, sound: !prefs.sound })}>{prefs.sound ? "Sound is on" : "Sound is off"}</button>
        {(["music", "effects"] as const).map((k) => (
          <label key={k} className="sk-slide">
            {k === "music" ? "Music" : "Effects and voices"}
            <input type="range" name={k} min={0} max={100} value={Math.round(prefs[k] * 100)} onChange={(e) => setPref({ ...prefs, [k]: Number(e.target.value) / 100 })} />
          </label>
        ))}
        <button type="button" className="sk-btn" aria-pressed={prefs.motion === "reduce"} onClick={() => setPref({ ...prefs, motion: prefs.motion === "reduce" ? "auto" : "reduce" })}>
          {prefs.motion === "reduce" ? "Less motion: on" : "Less motion: follow my device"}
        </button>
        <h3 className="sk-sub">People</h3>
        <ul className="sk-people">
          {PERSON_IDS.map((p) => (
            <li key={p}>
              <Face id={p} />
              <span><b>{PEOPLE[p].name}</b> {attitude(s.people[p].rel)}{s.people[p].secret ? ", secret known" : ""}</span>
            </li>
          ))}
        </ul>
        {s.log.length ? (
          <>
            <h3 className="sk-sub">So far</h3>
            <ul className="sk-list">{s.log.slice(-6).map((l, i) => <li key={i}>{l}</li>)}</ul>
          </>
        ) : null}
        <div className="sk-row">
          <button type="button" className="sk-btn" onClick={() => (sure ? restart() : setSure(true))}>{sure ? "Sure? Go to the title" : "Title screen"}</button>
          <Link className="sk-btn" href="/arcade">Leave</Link>
        </div>
        <p className="sk-small">Your game is saved after every choice.</p>
      </div>
    </div>
  );
}
