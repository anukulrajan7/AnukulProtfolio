import Link from "next/link";

/** Skyline tile for /arcade. Server-safe, does not load the game. */
export function SkylineLauncher({ className = "" }: { className?: string }) {
  return (
    <div className={`card overflow-hidden md:grid md:grid-cols-12 ${className}`}>
      <div className="bg-sun text-ink p-6 md:p-8 md:col-span-8">
        <h2 className="display text-[2.2rem] md:text-[3.2rem]">Skyline</h2>
        <p className="mt-3 max-w-[52ch] text-[1.05rem]">
          A career and company game. Join a company on floor one. Climb, deal with the people, then leave and build your own. When AI changes the
          city, fight to keep it standing.
        </p>
        <Link href="/arcade/skyline" className="btn btn-ghost !border-ink !text-ink hover:!bg-ink hover:!text-paper mt-6">
          Play Skyline
        </Link>
      </div>
      <div className="p-6 md:p-8 md:pb-0 md:col-span-4 flex flex-col justify-between gap-6">
        <div className="grid gap-2">
          <p className="label">About 30 minutes, with sound</p>
          <p>Three acts and seven endings. The people you meet at work come back later, and no two games deal the same events.</p>
        </div>
        {/* four towers, sized like market share in the game; yours is the small one with the flag */}
        <svg className="hidden md:block w-full h-auto" viewBox="0 0 320 124" aria-hidden="true">
          <g stroke="var(--c-fg)" strokeWidth="2.5" strokeLinejoin="round">
            <rect x="14" y="22" width="70" height="102" fill="var(--p-6)" />
            <path d="M112 124V56l26-18 26 18v68z" fill="var(--p-3)" />
            <rect x="192" y="76" width="62" height="48" fill="var(--p-5)" />
            <rect x="276" y="62" width="28" height="62" fill="var(--p-1)" />
            <path d="M290 62V40h17l-5 6 5 6h-17" fill="var(--p-2)" />
          </g>
          <g fill="var(--p-2)" stroke="var(--ink)" strokeWidth="1.5">
            <rect x="281" y="70" width="7" height="9" />
            <rect x="292" y="86" width="7" height="9" />
            <rect x="281" y="102" width="7" height="9" />
          </g>
        </svg>
      </div>
    </div>
  );
}
