import type { Metadata } from "next";
import { SkylineMount } from "@/components/arcade/skyline/mount";
import "@/components/arcade/skyline/skyline.css";

export const metadata: Metadata = {
  title: "Skyline",
  description:
    "A game about getting a job, climbing, office politics, and building a company that survives the arrival of AI. Drawn and scored in code with plain TypeScript.",
  alternates: { canonical: "/arcade/skyline" },
};

export default function SkylinePage() {
  return (
    <section>
      <p className="label">Arcade · strategy</p>
      <h1 className="display-md text-[2.2rem] md:text-[3rem] mt-1">Skyline</h1>
      <p className="mt-3 max-w-[60ch] text-muted">
        Get a job, climb, and learn how the place really decides things. Then build your own company and keep it
        standing when AI arrives. People remember how you treated them.
      </p>
      <div className="mt-8">
        <SkylineMount />
      </div>
    </section>
  );
}
