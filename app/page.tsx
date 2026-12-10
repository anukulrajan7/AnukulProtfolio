import Link from "next/link";
import { getBlogPosts } from "@/lib/blog";
import { projects, roles, selectedProjectIds, site } from "@/lib/site-data";
import { formatLongDate } from "@/lib/format";
import { HeroPhoto } from "@/components/hero-photo";
import { ProjectCard } from "@/components/project-card";
import { WorkList } from "@/components/work-list";
import { SectionHeading } from "@/components/ui/section-label";
import { HandNote } from "@/components/hand-note";
import { FindMe } from "@/components/find-me";

const postBands = ["bg-p1", "bg-p2", "bg-p3", "bg-p4", "bg-p5", "bg-p6"];

export default function Home() {
  const posts = getBlogPosts()
    .sort((a, b) => new Date(b.metadata.date).getTime() - new Date(a.metadata.date).getTime())
    .slice(0, 3);

  const selected = selectedProjectIds
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => p !== undefined);

  return (
    <div className="space-y-16 md:space-y-20">
      {/* Hero */}
      <section className="grid grid-cols-12 gap-x-6 gap-y-12 md:gap-y-10 pt-2 md:pt-8">
        <div className="col-span-12 md:col-span-7 order-2 md:order-1">
          <HandNote className="rise text-accent-text" style={{ "--i": 0 } as React.CSSProperties} size="lg">
            hi, I&apos;m Anukul
          </HandNote>
          <h1
            className="display mt-3 text-[2.75rem] sm:text-[3.4rem] md:text-[clamp(3rem,5.1vw,4.75rem)] max-w-[15ch] rise"
            style={{ "--i": 1 } as React.CSSProperties}
          >
            Product engineer in Hyderabad.
          </h1>
          <p
            className="mt-7 max-w-[46ch] text-[1.15rem] md:text-[1.25rem] leading-[1.5] text-muted rise"
            style={{ "--i": 2 } as React.CSSProperties}
          >
            {site.heroSub}
          </p>
          <div className="mt-8 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 rise" style={{ "--i": 3 } as React.CSSProperties}>
            <Link href="/projects" className="btn btn-primary">
              See what I&apos;ve built
            </Link>
            <a href={`mailto:${site.email}`} className="btn btn-ghost">
              Email me
            </a>
            <a
              href="/resume.pdf"
              target="_blank"
              rel="noopener"
              className="text-[15px] font-medium text-muted underline decoration-2 decoration-border underline-offset-4 hover:text-fg hover:decoration-fg transition-colors sm:ml-2"
            >
              Résumé (PDF)
            </a>
          </div>

          <p className="mt-5 text-[15px] font-medium text-fg rise" style={{ "--i": 4 } as React.CSSProperties}>
            Open to new roles.
          </p>

          <div className="mt-8 max-w-[44ch] rise" style={{ "--i": 5 } as React.CSSProperties}>
            <p className="sticky-note inline-block px-5 py-4 text-[15.5px] leading-snug">{site.now}</p>
          </div>
        </div>

        <div className="col-span-12 md:col-span-5 order-1 md:order-2 md:pt-6 pb-16 md:pb-6">
          <HeroPhoto className="md:ml-auto md:max-w-[360px]" />
        </div>
      </section>

      {/* Things I've built */}
      <section id="projects">
        <SectionHeading
          name="Things I've built"
          aside={
            <Link href="/projects" className="hover:text-fg transition-colors underline decoration-2 underline-offset-4">
              All {projects.length} projects
            </Link>
          }
        />
        <p className="mt-3 text-muted max-w-[52ch]">
          Side projects I run myself, outside my day job.
        </p>
        <ul className="mt-10 grid gap-x-8 gap-y-14 md:grid-cols-2">
          {selected.map((p, i) => (
            <ProjectCard key={p.id} project={p} featured={i === 0} />
          ))}
        </ul>
      </section>

      {/* About, in plain voice */}
      <section id="about" className="md:grid md:grid-cols-12 md:gap-8">
        <div className="md:col-span-5">
          <SectionHeading name="A bit about me" />
        </div>
        <div className="mt-6 md:mt-2 md:col-span-7 space-y-5 text-[1.1rem] leading-relaxed max-w-[58ch]">
          <p>
            I&apos;ve been paid to write software for about three years. The first two were mostly React. In the last
            year I&apos;ve done more Go, Rust and Android than I planned for.
          </p>
          <p>
            The part of the job I like most is the failure cases: what the app does when a phone loses signal, when a
            device keeps retrying, or when an email must not go out twice.
          </p>
          <p>
            At Wokay I own the task and chat modules, and I built the part that decides who gets which notification.
            Now I work on live location tracking in React Native. My evenings go to the projects above.
          </p>
          <p className="text-muted">
            Email is the best way to reach me:{" "}
            <a href={`mailto:${site.email}`} className="text-accent-text font-medium underline decoration-2 underline-offset-4 hover:text-fg transition-colors">
              {site.email}
            </a>
          </p>
        </div>
      </section>

      {/* Where I've worked */}
      <section id="work">
        <SectionHeading
          name="Where I've worked"
          aside={
            <Link href="/work" className="hover:text-fg transition-colors underline decoration-2 underline-offset-4">
              More about each job
            </Link>
          }
        />
        <p className="mt-3 text-muted max-w-[52ch]">
          Intern in April 2023, Product Engineer 2 at Wokay now. Along the way the work moved from React screens to
          chat, notifications and live location on phones.
        </p>
        <WorkList roles={roles} className="mt-10" />
      </section>

      {/* Writing */}
      {posts.length > 0 ? (
        <section id="writing">
          <SectionHeading
            name="Writing"
            aside={
              <Link href="/blog" className="hover:text-fg transition-colors underline decoration-2 underline-offset-4">
                All posts
              </Link>
            }
          />
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {posts.map((post, i) => (
              <li key={post.slug} className="card overflow-hidden">
                <Link href={`/blog/${post.slug}`} className="group block h-full">
                  <span aria-hidden className={`block h-3 ${postBands[i % postBands.length]}`} />
                  <div className="p-6">
                    <time className="label" dateTime={post.metadata.date}>
                      {formatLongDate(post.metadata.date)}
                    </time>
                    <h3 className="display-md text-[1.35rem] mt-3 group-hover:text-accent transition-colors">
                      {post.metadata.title}
                    </h3>
                    <p className="mt-3 text-[15px] text-muted line-clamp-3">{post.metadata.summary}</p>
                    <span className="label block mt-5">{post.metadata.readingTime}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : undefined}

      <FindMe />

    </div>
  );
}
