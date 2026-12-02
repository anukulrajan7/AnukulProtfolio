import type { Metadata } from "next";
import { ArcadeCabinet } from "@/components/arcade/arcade-cabinet";
import { SkylineLauncher } from "@/components/arcade/skyline/launcher";
import { StoryLauncher } from "@/components/arcade/story/story-launcher";
import { SectionHeading } from "@/components/ui/section-label";

export const metadata: Metadata = {
  title: "Arcade",
  description:
    "A career and company game, a story game about five developers, plus three arcade games with levels, stars and an endless mode: a block stacker, a space shooter and a GPS-trail snake. All in plain TypeScript.",
};

export default function ArcadePage() {
  return (
    <section>
      <SectionHeading as="h1" size="lg" name="Games I made for fun" />
      <p className="mt-4 max-w-[60ch] text-muted text-[1.05rem]">
        A career game, a story about five developers, and three arcade games for procrastinating properly. I wrote them in
        plain TypeScript with no game libraries. Your saves stay in your browser.
      </p>

      <SkylineLauncher className="mt-10" />
      <StoryLauncher className="mt-6" />

      <SectionHeading name="Free play" aside="three games · 8 levels each · endless mode" className="mt-16" />
      <ArcadeCabinet className="mt-6" />
    </section>
  );
}
