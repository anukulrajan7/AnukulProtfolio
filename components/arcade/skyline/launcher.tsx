import Link from "next/link";

/** Skyline tile for /arcade. Server-safe, does not load the game. */
export function SkylineLauncher({ className = "" }: { className?: string }) {
  return (
    <div className={`card overflow-hidden md:grid md:grid-cols-12 ${className}`}>
      <div className="bg-sun text-ink p-6 md:p-8 md:col-span-8">
        <p className="hand text-[1.3rem]">a career and company game</p>
        <h2 className="display text-[2.2rem] md:text-[3.2rem]">Skyline</h2>
        <p className="mt-3 max-w-[52ch] text-[1.05rem]">
          Join a company on floor one. Climb, deal with the people, then leave and build your own. When AI changes the
          city, fight to keep it standing.
        </p>
        <Link href="/arcade/skyline" className="btn btn-ghost !border-ink !text-ink hover:!bg-ink hover:!text-paper mt-6">
          Play Skyline
        </Link>
      </div>
      <div className="p-6 md:p-8 md:col-span-4 grid content-center gap-2">
        <p className="label">About 30 minutes, with sound</p>
        <p>Three acts and seven endings. The people you meet at work come back later.</p>
      </div>
    </div>
  );
}
