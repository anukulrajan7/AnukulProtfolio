import Link from "next/link";

/**
 * Story tile for /arcade. The game itself lives at /arcade/story.
 * (Kept as a server-safe component so /arcade can import it without loading the game.)
 */
export function StoryLauncher({ className = "" }: { className?: string }) {
  return (
    <div className={`card overflow-hidden md:grid md:grid-cols-12 ${className}`}>
      <div className="bg-accent text-on-accent p-6 md:p-8 md:col-span-8">
        <h2 className="display text-[2.2rem] md:text-[3.2rem]">The Long Way to OK</h2>
        <p className="mt-3 max-w-[52ch] text-on-accent-soft text-[1.05rem]">
          A short story game. Play five developers, before AI and after. Look around, talk to people, and decide what to do when Tab, an AI
          helper, offers a shortcut.
        </p>
        <Link href="/arcade/story" className="btn btn-sun mt-6">
          Play the story
        </Link>
      </div>
      <div className="p-6 md:p-8 md:pb-0 md:col-span-4 flex flex-col justify-between gap-6">
        <div className="grid gap-2">
          <p className="label">About 3 minutes per person, 20 for all five</p>
          <p>Pick one person or play them all. Keyboard or touch.</p>
        </div>
        {/* the five developers, and the Tab key that keeps offering */}
        <svg className="hidden md:block w-full h-auto" viewBox="0 0 320 104" aria-hidden="true">
          <g stroke="var(--c-fg)" strokeWidth="2.5" strokeLinejoin="round">
            {["var(--p-2)", "var(--p-3)", "var(--p-4)", "var(--p-5)", "var(--p-6)"].map((fill, i) => (
              <g key={fill} transform={`translate(${6 + i * 50} ${i % 2 ? 6 : 0})`}>
                <path d="M0 104c0-17 8-25 22-25s22 8 22 25z" fill={fill} />
                <circle cx="22" cy="56" r="15" fill="var(--paper)" />
              </g>
            ))}
            <rect x="266" y="60" width="48" height="32" rx="7" fill="var(--p-1)" transform="rotate(-8 290 76)" />
          </g>
          <text x="290" y="81" textAnchor="middle" transform="rotate(-8 290 76)" fill="var(--paper)" fontSize="14" fontWeight="700" fontFamily="var(--font-mono)">
            tab
          </text>
        </svg>
      </div>
    </div>
  );
}
