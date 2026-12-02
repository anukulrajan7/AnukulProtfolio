"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const load = () => import("./game");
const SkylineGame = dynamic(load, {
  ssr: false,
  loading: () => (
    <div className="sk-poster" aria-busy="true">
      <p>loading the city…</p>
    </div>
  ),
});

/** Poster on the server; the game loads only when someone presses Play. */
export function SkylineMount() {
  const [play, setPlay] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (play) box.current?.scrollIntoView({ block: "center" });
  }, [play]);
  if (play)
    return (
      <div ref={box}>
        <SkylineGame />
      </div>
    );
  return (
    <div className="sk-poster">
      <svg className="sk-poster-art" viewBox="30 20 600 205" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
        <g stroke="#121217" strokeWidth="3">
          <rect x="60" y="50" width="130" height="180" fill="#8ED1FC" />
          <path d="M250 230V95l45-30 45 30v135z" fill="#FF5B38" />
          <rect x="400" y="140" width="110" height="90" fill="#C3B5FF" />
          <rect x="545" y="110" width="48" height="120" fill="#2E3BF0" />
          <path d="M569 110V80h26l-8 8 8 8h-26" fill="#FFC83D" />
        </g>
        <g fill="#FFC83D" stroke="#121217" strokeWidth="2">
          {[0, 1, 2].map((i) => (
            <rect key={i} x={555 + (i % 2) * 17} y={122 + i * 28} width="11" height="14" />
          ))}
        </g>
      </svg>
      <div className="sk-poster-in">
        <p className="sk-poster-h">Skyline</p>
        <p>Start on floor one. Finish with your name on the tallest tower, or don&apos;t.</p>
        <button type="button" className="sk-btn sk-primary" onPointerEnter={() => void load()} onFocus={() => void load()} onClick={() => setPlay(true)}>
          Play
        </button>
        <p className="sk-small">About 30 minutes · saves as you go · mouse, keyboard or touch</p>
      </div>
    </div>
  );
}
