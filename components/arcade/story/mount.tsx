"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const load = () => import("./game");
const StoryGame = dynamic(load, {
  ssr: false,
  loading: () => (
    <div className="lw-poster" aria-busy="true">
      <p className="lw-kicker">loading the story…</p>
    </div>
  ),
});

/** SSR'd poster; the game chunk loads only on Play (prefetched on hover/focus). */
export function StoryMount() {
  const [play, setPlay] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (play) box.current?.scrollIntoView({ block: "center" });
  }, [play]);
  if (play)
    return (
      <div ref={box}>
        <StoryGame />
      </div>
    );
  return (
    <div className="lw-poster">
      <div className="lw-poster-inner">
        <p className="lw-kicker">a small story game</p>
        <p className="lw-poster-title">The Long Way to OK</p>
        <p className="lw-poster-sub">Five people who write code, before AI and after.</p>
        <button
          type="button"
          className="lw-btn lw-btn-primary"
          onPointerEnter={() => void load()}
          onFocus={() => void load()}
          onClick={() => setPlay(true)}
        >
          Play
        </button>
        <p className="lw-poster-meta">About 3 minutes per person, 20 for all five · keyboard or touch · sound starts off</p>
      </div>
    </div>
  );
}
