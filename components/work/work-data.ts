import { projects, roles, type ProjectColor, type Role } from "@/lib/site-data";

/**
 * Everything the work pages need beyond the shared Role record.
 * Facts come from portfolio-notes/works.md. Day-job work stays at a public level.
 */

export type RoleVisual = "landing" | "dashboard" | "feed" | "workspace";

export interface RoleExtra {
  /** Tile colour, see --p-1..7 in globals.css. */
  color: ProjectColor;
  visual: RoleVisual;
  /** Short chapter name shown under the company. */
  chapter: string;
  /** Start month, used as the milestone date on the timeline. */
  start: string;
  /** Two or three words for the compact home teaser. */
  teaser: string;
  /** First person. What was hard, in plain words. */
  hardPart: string;
  /** One sentence that stuck. */
  lesson: string;
}

export const roleExtras: Record<string, RoleExtra> = {
  imeet: {
    color: 5,
    visual: "landing",
    chapter: "Learning to ship",
    start: "Apr 2023",
    teaser: "Company site and edtech UI",
    hardPart:
      "This was my first code that strangers would use. A page looked right at one width and fell apart at the next, so I spent a lot of time on responsive layouts and learned to ask the design team before guessing.",
    lesson: "Start with the phone, because that is where the layout breaks.",
  },
  echo: {
    color: 2,
    visual: "dashboard",
    chapter: "Charts, spreadsheets and internal tools",
    start: "Jul 2023",
    teaser: "Data dashboards",
    hardPart:
      "Charts are easy until the data shows up as a spreadsheet somebody exported by hand. I had to turn xlsx files into something Highcharts could draw, and keep the dashboard readable when the numbers changed shape.",
    lesson: "Most of my frontend work turned out to be cleaning up data.",
  },
  socialx: {
    color: 3,
    visual: "feed",
    chapter: "A frontend from zero",
    start: "Oct 2024",
    teaser: "Frontend from zero",
    hardPart:
      "There was no code to start from, so I decided everything from the folders to how a feed updates when someone you follow posts. Live updates were the toughest to get right. New posts, likes and follows arrive while you are scrolling, and the page must not jump.",
    lesson: "Decide how the data moves before drawing the screens.",
  },
  wokay: {
    color: 1,
    visual: "workspace",
    chapter: "Tasks, chat, notifications and a phone in a pocket",
    start: "Jan 2025",
    teaser: "Tasks, chat, notifications, live tracking",
    hardPart:
      "Problems here tend to show up only on a real phone. A task list has to stay fast however long it gets, and a dragged task has to land in the right status every time. A notification should reach the right person once, and location tracking can't be allowed to drain the battery.",
    lesson: "Test on real Android phones, and check what happens when nothing is going on as carefully as when a lot is.",
  },
};

export interface RoleEntry extends Role {
  extra: RoleExtra;
}

/** Roles in chronological order, each with its extras attached. */
export const roleEntries: RoleEntry[] = roles.map((r) => {
  const extra = roleExtras[r.id];
  if (!extra) throw new Error(`Missing work extras for role "${r.id}"`);
  return { ...r, extra };
});

/* ---------------------------------------------------------------------- */
/* Timeline events                                                          */
/* ---------------------------------------------------------------------- */

export type TimelineEvent =
  | { kind: "role"; id: string; date: string; role: RoleEntry }
  | { kind: "lane-start"; id: string; date: string; note: string }
  | { kind: "side"; id: string; date: string; projectId: string; what: string }
  | { kind: "mark"; id: string; date: string; title: string; what: string }
  | { kind: "now"; id: string; date: string };

function project(id: string) {
  const p = projects.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown project "${id}"`);
  return p;
}

export function projectFor(ev: Extract<TimelineEvent, { kind: "side" }>) {
  return project(ev.projectId);
}

const byId = Object.fromEntries(roleEntries.map((r) => [r.id, r]));

/**
 * The time flow. Dates come from works.md (role spans, first-commit and
 * release dates). Ordered oldest to newest; the main lane colour at each
 * point is the role that is active then.
 */
export const timelineEvents: TimelineEvent[] = [
  { kind: "role", id: "imeet", date: "Apr 2023", role: byId.imeet },
  { kind: "role", id: "echo", date: "Jul 2023", role: byId.echo },
  { kind: "role", id: "socialx", date: "Oct 2024", role: byId.socialx },
  { kind: "role", id: "wokay", date: "Jan 2025", role: byId.wokay },
  {
    kind: "lane-start",
    id: "lane-side",
    date: "2026",
    note: "nights and weekends",
  },
  {
    kind: "side",
    id: "ev-talktofriend",
    date: "Apr 2026",
    projectId: "talktofriend",
    what: "v0.1.0. Small rooms connect directly, and rooms of five and up go through a mediasoup server.",
  },
  {
    kind: "side",
    id: "ev-driveease",
    date: "Jun 2026",
    projectId: "driveease",
    what: "A tours and car-rental booking site for a Siliguri operator, live on Vercel.",
  },
  {
    kind: "side",
    id: "ev-talktofriend-go",
    date: "Jul 2026",
    projectId: "talktofriend",
    what: "A second media server in Go, tighter browser security, and a load test with 1,500 connections and zero errors.",
  },
  {
    kind: "side",
    id: "ev-paisaflow",
    date: "Aug 2026",
    projectId: "paisaflow",
    what: "An expense tracker in React Native that works offline. All data stays on the phone.",
  },
  {
    kind: "mark",
    id: "mark-tracking",
    date: "Sep 2026",
    title: "Geo module research starts at Wokay",
    what: "Device Tracker: a place to test live location on real phones, route with our own OSRM server, and work out what tracking costs per user.",
  },
  {
    kind: "side",
    id: "ev-essl",
    date: "Sep 2026",
    projectId: "essl-adms-gateway",
    what: "A Go service that talks to fingerprint machines over their ADMS protocol. First commit to live in two days.",
  },
  {
    kind: "side",
    id: "ev-post-room",
    date: "Oct 2026",
    projectId: "post-room",
    what: "An HR inbox helper in Rust that writes drafts and never sends on its own. Shipped.",
  },
  { kind: "now", id: "now", date: "Oct 2026" },
];

/* ---------------------------------------------------------------------- */
/* Growth strip                                                             */
/* ---------------------------------------------------------------------- */

export interface GrowthRow {
  label: string;
  /** 1-based index into roleEntries where this started. */
  from: 1 | 2 | 3 | 4;
  /** 1-based index where it ended. 4 means still going. */
  to: 1 | 2 | 3 | 4;
  ongoing?: boolean;
}

/** Derived from the role records and the 2026 side projects only. */
export const growthRows: GrowthRow[] = [
  { label: "React, Next.js and Tailwind UI", from: 1, to: 4, ongoing: true },
  { label: "Charts and spreadsheet data", from: 2, to: 2 },
  { label: "Owning a whole frontend", from: 3, to: 4, ongoing: true },
  { label: "Features that update live", from: 3, to: 4, ongoing: true },
  { label: "Notifications and live location", from: 4, to: 4, ongoing: true },
  { label: "Mobile: React Native, Android, iOS", from: 4, to: 4, ongoing: true },
  { label: "Go and Rust, on the side", from: 4, to: 4, ongoing: true },
];

/* ---------------------------------------------------------------------- */
/* Capabilities                                                             */
/* ---------------------------------------------------------------------- */

export type CapabilityIcon = "pulse" | "video" | "pin" | "plug" | "list" | "server";

export interface Capability {
  icon: CapabilityIcon;
  color: ProjectColor;
  title: string;
  evidence: string;
  proof: { label: string; href: string }[];
}

export const capabilities: Capability[] = [
  {
    icon: "pulse",
    color: 3,
    title: "Screens that update live",
    evidence:
      "At Social X I built feeds that update while you scroll. At Wokay I own the frontend of the task and chat modules.",
    proof: [
      { label: "Social X", href: "#socialx" },
      { label: "Wokay", href: "#wokay" },
    ],
  },
  {
    icon: "video",
    color: 5,
    title: "Video calls",
    evidence:
      "TalkToFriend is my own project, built on WebRTC. Up to four people connect directly, and from five the call goes through a mediasoup server. Load tested to 1,500 connections.",
    proof: [{ label: "TalkToFriend", href: "/projects#talktofriend" }],
  },
  {
    icon: "pin",
    color: 4,
    title: "Live location on real phones",
    evidence:
      "At Wokay I work on background tracking in React Native that goes easy on the battery of real Android phones. I used Device Tracker to research location sources, routes on our own OSRM server, and cost per user.",
    proof: [
      { label: "Wokay", href: "#wokay" },
    ],
  },
  {
    icon: "plug",
    color: 2,
    title: "Talking to odd devices",
    evidence:
      "I wrote a Go service that talks to fingerprint machines over their ADMS protocol. It saves every raw request and answers exactly the way the device expects. Live two days after the first commit.",
    proof: [{ label: "ADMS Device Gateway", href: "/projects#essl-adms-gateway" }],
  },
  {
    icon: "list",
    color: 6,
    title: "Lists that stay fast",
    evidence:
      "At Wokay I keep long task lists fast and drag-and-drop correct when teams make their own statuses. At Echo I built data dashboards. I also write about frontend performance.",
    proof: [
      { label: "Wokay", href: "#wokay" },
      { label: "Writing", href: "/blog" },
    ],
  },
  {
    icon: "server",
    color: 1,
    title: "Backends when the product needs one",
    evidence:
      "The device gateway is in Go. Post Room is in Rust, with 895 tests behind it. Most of it runs on SQLite. I can take a feature from the screen to the database.",
    proof: [
      { label: "Post Room", href: "/projects#post-room" },
      { label: "ADMS Device Gateway", href: "/projects#essl-adms-gateway" },
    ],
  },
];
