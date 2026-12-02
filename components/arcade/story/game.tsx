"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "./engine/audio";
import { clearSave, loadMemory, loadPrefs, loadSave } from "./engine/save";
import { LOOKS } from "./engine/rig";
import { Phone } from "./world/map";
import { buildHome } from "./world/scenes";
import { Game } from "./story/core";
import { GROUPS, runSlice } from "./story/script";
import { freshRun, KEEPSAKES, PEOPLE, type Ui } from "./story/types";
import { Bubble, Card, Controls, Hud, KeepIcon, KeepsakeToast, Prompt, Settings, Transcript, useUi } from "./ui/overlay";

const selScreen = (s: Ui) => s.screen;
const selPaused = (s: Ui) => s.paused;
const selPrefs = (s: Ui) => s.prefs;
const selEnd = (s: Ui) => s.end;
const selHasSave = (s: Ui) => s.hasSave;

export default function StoryGame() {
  const rootRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [g, setG] = useState<Game | null>(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const root = rootRef.current!;
    const save = loadSave();
    const game = new Game(canvasRef.current!, hostRef.current!, root, loadPrefs(), !!save && save.checkpoint !== "done");
    // title backdrop: the home desk at night
    game.setScene(buildHome(), 330); // desk sits right of the title text
    game.world.laptop = "code";
    game.env.evening = 1;
    game.env.light = false;
    game.you.anim = "type";
    game.you.y = 289;
    game.you.x = 474;
    game.you.posture = 0.2;
    game.tab.visible = false;
    setG(game);
    const ro = new ResizeObserver(() => setCompact(root.clientWidth < 700));
    ro.observe(root);
    const wake = () => audio.resume();
    root.addEventListener("pointerdown", wake);
    root.addEventListener("keydown", wake);
    // dev hook for scripted QA runs
    (window as unknown as { __story?: Game }).__story = game;
    return () => {
      ro.disconnect();
      root.removeEventListener("pointerdown", wake);
      root.removeEventListener("keydown", wake);
      game.destroy();
    };
  }, []);

  return (
    <section ref={rootRef} className="lw" tabIndex={-1} aria-label="The Long Way to OK, a story game" data-compact={compact ? "1" : "0"}>
      {g ? <Shell g={g} compact={compact} rootRef={rootRef} /> : null}
      <div ref={hostRef} className="lw-stage" data-hud={g ? "1" : "0"}>
        <canvas ref={canvasRef} className="lw-canvas" role="img" aria-label={g?.scene?.describe ?? "The game world"} />
        {g ? <StageLayer g={g} compact={compact} /> : null}
      </div>
      {g ? <BottomLayer g={g} compact={compact} /> : null}
    </section>
  );
}

function Shell({ g, compact, rootRef }: { g: Game; compact: boolean; rootRef: React.RefObject<HTMLElement | null> }) {
  const screen = useUi(g, selScreen);
  const prefs = useUi(g, selPrefs);
  useEffect(() => {
    rootRef.current?.setAttribute("data-text", prefs.textSize);
  }, [prefs.textSize, rootRef]);
  useEffect(() => {
    // The Motion setting covers the interface too, not only the canvas.
    rootRef.current?.setAttribute("data-motion", g.reduced ? "reduced" : "full");
  }, [prefs.motion, g, rootRef]);
  useKeepFocus(g, rootRef);
  void compact;
  if (screen !== "play") return null;
  return <Hud g={g} onPause={() => g.setPaused(true)} />;
}

/**
 * Clicking a choice removes the button that had focus, which drops focus to <body> and
 * kills the keyboard. If the game owned focus, hand it back to the game.
 */
function useKeepFocus(g: Game, rootRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let owned = root.contains(document.activeElement);
    const onFocus = (e: FocusEvent) => {
      owned = root.contains(e.target as Node);
    };
    const onPointer = (e: PointerEvent) => {
      owned = root.contains(e.target as Node);
    };
    document.addEventListener("focusin", onFocus);
    document.addEventListener("pointerdown", onPointer, true);
    const unsub = g.ui.sub(() => {
      requestAnimationFrame(() => {
        const { screen, paused } = g.ui.get();
        if (owned && screen === "play" && !paused && document.activeElement === document.body) root.focus({ preventScroll: true });
      });
    });
    return () => {
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("pointerdown", onPointer, true);
      unsub();
    };
  }, [g, rootRef]);
}

/** Keeps Tab inside an open dialog. */
function trapTab(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key !== "Tab") return;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input:not([disabled])")];
  if (!items.length) return;
  const edge = e.shiftKey ? items[0] : items[items.length - 1];
  if (document.activeElement !== edge) return;
  e.preventDefault();
  (e.shiftKey ? items[items.length - 1] : items[0]).focus();
}

function StageLayer({ g, compact }: { g: Game; compact: boolean }) {
  const screen = useUi(g, selScreen);
  const paused = useUi(g, selPaused);
  return (
    <div className="lw-layer">
      {screen === "play" ? (
        <>
          {!compact ? <Bubble g={g} anchored /> : null}
          <Prompt g={g} />
          <KeepsakeToast g={g} />
          <Card g={g} />
          <Transcript g={g} />
          {!compact ? <Controls g={g} compact={false} /> : null}
        </>
      ) : null}
      {screen === "title" ? <Title g={g} /> : null}
      {screen === "pick" ? <Picker g={g} /> : null}
      {screen === "end" ? <End g={g} /> : null}
      {paused && screen === "play" ? <Pause g={g} /> : null}
    </div>
  );
}

function BottomLayer({ g, compact }: { g: Game; compact: boolean }) {
  const screen = useUi(g, selScreen);
  if (!compact || screen !== "play") return null;
  return <Controls g={g} compact />;
}

type Mode = "new" | "continue" | { only: string } | "finale";

function start(g: Game, mode: Mode) {
  g.resetScripts();
  g.fresh = true;
  g.taught = false;
  g.phone = new Phone();
  let from = "prologue";
  let only: string | undefined;
  const save = mode === "continue" ? loadSave() : null;
  if (save && save.checkpoint !== "done") {
    g.run = { flags: save.flags, ledger: save.ledger, keepsakes: save.keepsakes, people: save.people, chai: save.chai, understanding: save.understanding, name: save.name };
    g.phone.fixes = save.fixes ?? [];
    from = save.checkpoint;
    only = save.only;
  } else {
    clearSave();
    g.run = freshRun();
    if (mode === "finale") {
      from = "finale";
      g.run.keepsakes = [...loadMemory().kept];
    } else if (typeof mode === "object") {
      from = GROUPS[mode.only][0];
      only = mode.only;
    }
  }
  g.ui.set({ screen: "play", keepsakes: [...g.run.keepsakes], end: null, paused: false });
  g.root.focus({ preventScroll: true });
  void runSlice(g, from, only);
}

/** Small portraits in the same colours the rig draws each person with. */
const FACES: Record<string, { body: string; skin: string }> = Object.fromEntries(
  (
    [
      ["meera", "manager"],
      ["sen", "sen"],
      ["ravi", "walker"],
      ["zoya", "zoya"],
      ["anukul", "you"],
    ] as const
  ).map(([id, kind]) => [id, { body: LOOKS[kind].body, skin: LOOKS[kind].skin }]),
);

function Face({ id }: { id: string }) {
  const f = FACES[id];
  return (
    <svg className="lw-face" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M5 40c0-9 6-13 15-13s15 4 15 13z" fill={f.body} stroke="#121217" strokeWidth="2.5" />
      <circle cx="20" cy="17" r="11" fill={f.skin} stroke="#121217" strokeWidth="2.5" />
      <path d="M9 16C9 8 14 5 20 5s11 3 11 11c-7-3-15-3-22 0z" fill="#121217" />
      <path d="M16 18v2M24 18v2" stroke="#121217" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function Picker({ g }: { g: Game }) {
  const [mem] = useState(loadMemory);
  const all = PEOPLE.every((p) => mem.played.includes(p.id));
  return (
    <div className="lw-title lw-pick">
      <div className="lw-title-card lw-pick-card">
        <h2 className="lw-modal-h">Who do you want to be?</h2>
        <div className="lw-pick-grid">
          {PEOPLE.map((p, i) => {
            const played = mem.played.includes(p.id);
            return (
              <button key={p.id} type="button" className="lw-pick-item" onClick={() => start(g, { only: p.id })} autoFocus={i === 0}>
                <Face id={p.id} />
                <span className="lw-pick-name">{p.name}</span>
                <span className="lw-pick-years">{p.years}</span>
                <span className="lw-pick-line">{p.line}</span>
                {played ? <span className="lw-pick-done">✓ Played</span> : null}
              </button>
            );
          })}
        </div>
        <div className="lw-title-actions">
          <button type="button" className="lw-btn lw-btn-primary" onClick={() => start(g, "new")}>
            Play the whole story
          </button>
          <button type="button" className="lw-btn lw-btn-ghost" disabled={!all} onClick={() => start(g, "finale")}>
            {all ? "Finale" : "Finale · play all 5 first"}
          </button>
          <button type="button" className="lw-btn lw-btn-ghost" onClick={() => g.ui.set({ screen: "title" })}>
            Back
          </button>
        </div>
      </div>
    </div>
  );
}

function Title({ g }: { g: Game }) {
  const prefs = useUi(g, selPrefs);
  const hasSave = useUi(g, selHasSave);
  const [opts, setOpts] = useState(false);
  const go = useCallback(() => start(g, "continue"), [g]);
  return (
    <div className="lw-title">
      <div className="lw-title-card">
        <p className="lw-kicker">a small story game</p>
        <h2 className="lw-title-h">The Long Way to OK</h2>
        <p className="lw-title-sub">Five developers. Before AI, and after.</p>
        <p className="lw-note">Pick a person and play their story. Each one takes about 3 minutes.</p>
        <div className="lw-title-actions">
          {hasSave ? (
            <button type="button" className="lw-btn lw-btn-primary" onClick={go} autoFocus>
              Continue
            </button>
          ) : null}
          <button type="button" className={`lw-btn ${hasSave ? "lw-btn-ghost" : "lw-btn-primary"}`} onClick={() => g.ui.set({ screen: "pick" })} autoFocus={!hasSave}>
            {hasSave ? "New run" : "Play"}
          </button>
          <button type="button" className="lw-btn lw-btn-ghost" aria-pressed={prefs.sound} onClick={() => g.setPrefs({ ...prefs, sound: !prefs.sound })}>
            {prefs.sound ? "Sound on" : "Sound off"}
          </button>
          <button type="button" className="lw-btn lw-btn-ghost" aria-expanded={opts} onClick={() => setOpts((o) => !o)}>
            Options
          </button>
        </div>
        {opts ? <Settings g={g} prefs={prefs} /> : null}
        <p className="lw-controls-help">Move: A / D or arrow keys. Use: E. On a phone: tap to walk, tap things to use them.</p>
      </div>
    </div>
  );
}

function Pause({ g }: { g: Game }) {
  const prefs = useUi(g, selPrefs);
  const resume = () => {
    g.setPaused(false);
    g.root.focus({ preventScroll: true });
  };
  return (
    <div className="lw-modal" role="dialog" aria-modal="true" aria-label="Paused" onKeyDown={trapTab}>
      <div className="lw-modal-card">
        <h2 className="lw-modal-h">Paused</h2>
        <div className="lw-title-actions">
          <button type="button" className="lw-btn lw-btn-primary" onClick={resume} autoFocus>
            Resume
          </button>
          <button
            type="button"
            className="lw-btn lw-btn-ghost"
            onClick={() => {
              g.setPaused(false);
              start(g, "continue");
            }}
          >
            Restart this part
          </button>
          <button
            type="button"
            className="lw-btn lw-btn-ghost"
            onClick={() => {
              g.resetScripts();
              g.ui.set({ screen: "title", paused: false });
            }}
          >
            Title screen
          </button>
          <button
            type="button"
            className="lw-btn lw-btn-ghost"
            onClick={() => {
              g.resetScripts();
              g.ui.set({ screen: "pick", paused: false });
            }}
          >
            Switch person
          </button>
          <Link className="lw-btn lw-btn-ghost" href="/arcade">
            Leave
          </Link>
        </div>
        <Settings g={g} prefs={prefs} />
        <p className="lw-controls-help">Esc also resumes. The game saves at the start of each part.</p>
      </div>
    </div>
  );
}

function End({ g }: { g: Game }) {
  const e = useUi(g, selEnd);
  if (!e) return null;
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  return (
    <div className="lw-modal lw-end">
      <div className="lw-modal-card lw-end-card">
        <p className="lw-kicker">the end</p>
        <h2 className="lw-modal-h">OK.</h2>
        <div className="lw-ledger">
          <p>
            You accepted {plural(e.accepted, "suggestion")}. {e.wrong} {e.wrong === 1 ? "was" : "were"} wrong. You caught {e.caught}.
          </p>
          <p className="lw-ledger-sub">
            You looked closer {plural(e.inspected, "time")}. {e.honest ? "Your map says unknown where it should." : "Your map still has a line through a lake."}
          </p>
          <ul className="lw-end-keeps">
            {KEEPSAKES.map((k) => (
              <li key={k.id} data-have={e.keepsakes.includes(k.id) ? "1" : "0"}>
                <KeepIcon id={k.id} /> {e.keepsakes.includes(k.id) ? k.meaning : "Not this time."}
              </li>
            ))}
          </ul>
        </div>
        <div className="lw-what">
          <p className="lw-kicker">What happened in real life</p>
          <p>
            I work at Wokay, on tasks, chat, notifications and live location. I keep task lists smooth past a thousand items. The map says unknown when it
            doesn&apos;t know, because I&apos;d rather show a gap than a wrong line that looks sure.
          </p>
          <Link href="/work" className="lw-link">
            See the work page
          </Link>
        </div>
        <p className="lw-note">Thanks for playing. Five developers, one question: what do you do?</p>
        <div className="lw-title-actions">
          <button type="button" className="lw-btn lw-btn-primary" onClick={() => start(g, "new")} autoFocus>
            Play again
          </button>
          <button type="button" className="lw-btn lw-btn-ghost" onClick={() => g.ui.set({ screen: "pick" })}>
            Choose a person
          </button>
          <Link className="lw-btn lw-btn-ghost" href="/arcade">
            Back to the arcade
          </Link>
        </div>
      </div>
    </div>
  );
}
