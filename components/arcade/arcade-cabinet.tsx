"use client";

// Arcade hub: three big covers with arrow-key focus navigation. Picking a
// cover starts the classic game at once; "Learn mode" under each cover opens
// the level list, where each level bends a rule to teach one idea.

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { loadHigh } from "./engine";
import { getAudio } from "./games/audio";
import { Cover } from "./games/covers";
import { GAME_IDS, GAME_META, LEVELS } from "./games/levels";
import { LEARN } from "./games/concepts";
import { levelsCleared, loadProgress, nextLevel, PROGRESS_EVENT, starsEarned, starsPossible } from "./games/progress";
import type { Progress } from "./games/progress";
import { Progress as ProgressBar, Stars } from "./games/ui";
import type { MiniGameId } from "./types";
import "./games/arcade.css";

const PlayScreen = dynamic(() => import("./games/play-screen").then((m) => m.PlayScreen), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-bg text-[15px] font-bold text-muted" role="status">
      Loading…
    </div>
  ),
});

export function ArcadeCabinet({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState<{ id: MiniGameId; entry: "classic" | "learn" } | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [highs, setHighs] = useState<Record<MiniGameId, number>>({ stacker: 0, pingback: 0, route: 0 });
  const [focused, setFocused] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<MiniGameId | null>(null);

  const refresh = useCallback(() => {
    setProgress(loadProgress());
    setHighs({ stacker: loadHigh("stacker"), pingback: loadHigh("pingback"), route: loadHigh("route") });
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(PROGRESS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  const close = useCallback(() => {
    const id = returnFocus.current;
    setOpen(null);
    refresh();
    requestAnimationFrame(() => {
      if (id) listRef.current?.querySelector<HTMLElement>(`[data-game="${id}"]`)?.focus({ preventScroll: true });
    });
  }, [refresh]);

  const launch = (id: MiniGameId, entry: "classic" | "learn" = "classic") => {
    getAudio().ensure();
    getAudio().play("ui-select");
    returnFocus.current = id;
    setOpen({ id, entry });
  };

  const onKeys = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const n = GAME_IDS.length;
    let next = focused;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (focused + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (focused - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else return;
    e.preventDefault();
    if (next !== focused) getAudio().play("ui-move");
    setFocused(next);
    listRef.current?.querySelector<HTMLElement>(`[data-game="${GAME_IDS[next]}"]`)?.focus();
  };

  return (
    <div className={className}>
      <div ref={listRef} role="list" aria-label="Games" onKeyDown={onKeys} className="grid gap-6 md:grid-cols-3 md:gap-7">
        {GAME_IDS.map((id, i) => {
          const meta = GAME_META[id];
          const learnDone = progress ? levelsCleared(progress, id, "learn") : 0;
          const learnTotal = LEARN[id].length;
          const best = highs[id];
          return (
            <div key={id} role="listitem" className="min-w-0">
              <button
                type="button"
                data-game={id}
                tabIndex={i === focused ? 0 : -1}
                onFocus={() => setFocused(i)}
                onClick={() => launch(id)}
                aria-label={`Play ${meta.name}. ${meta.tagline}.${best > 0 ? ` Your best is ${best.toLocaleString()}.` : ""}`}
                className="arcade-card group block w-full text-left outline-none"
              >
                <div className="arcade-cover relative aspect-[16/10] overflow-hidden rounded-[16px] border-2 border-fg bg-card group-focus-visible:outline-4 group-focus-visible:outline-offset-4 group-focus-visible:outline-accent">
                  <Cover game={id} />
                  <span className="absolute bottom-3 left-3 rounded-full border-2 border-ink bg-sun px-4 py-1.5 text-[15px] font-bold text-ink shadow-[3px_3px_0_0_var(--ink)] transition-transform group-hover:-translate-y-0.5">
                    Play
                  </span>
                  {best > 0 ? (
                    <span className="absolute right-3 top-3 rounded-full border-2 border-ink bg-paper px-2.5 py-0.5 text-[12px] font-bold text-ink tabular-nums">
                      Best {best.toLocaleString()}
                    </span>
                  ) : null}
                </div>
                <h3 className="display-md mt-3 text-[26px] leading-tight text-fg">{meta.name}</h3>
                <p className="text-[15px] text-muted">{meta.tagline}.</p>
              </button>
              <button
                type="button"
                onClick={() => launch(id, "learn")}
                className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-left text-[14px] font-bold text-accent-text underline decoration-2 underline-offset-4 hover:text-fg"
              >
                Learn mode: {meta.learns.toLowerCase()}
                {learnDone > 0 ? (
                  <span className="font-medium text-muted tabular-nums">
                    {learnDone}/{learnTotal}
                  </span>
                ) : null}
              </button>
            </div>
          );
        })}
      </div>
      <p className="mt-5 text-[13px] text-muted">
        Each game opens full screen and starts right away. Esc or the Menu button takes you back. Scores stay in this browser.
      </p>

      {open ? <PlayScreen game={open.id} entry={open.entry} onClose={close} /> : null}
    </div>
  );
}
