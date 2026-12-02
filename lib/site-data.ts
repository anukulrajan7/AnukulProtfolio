export const site = {
  name: "Anukul Raj",
  url: "https://anukulraj.com",
  email: "anukulraj2004@gmail.com",
  /** Hero photo. Swap for a bigger file (1200x1500 or more) when available. */
  photo: "/avatar.jpg",
  photoWidth: 400,
  photoHeight: 400,
  heroLine: "I build software that keeps working when the network doesn't.",
  heroSub:
    "I'm a Product Engineer 2 at Wokay in Hyderabad.",
  now: "Right now I work on live tracking by day, and on an email helper in Rust and a tool that connects to hardware by night.",
  github: "https://github.com/anukulrajan7",
  linkedin: "https://linkedin.com/in/anukul-raj-31b6a2193",
  x: "https://x.com/R01202183Raj",
};

export interface Stat {
  value: string;
  label: string;
  /** Where the number comes from. Not rendered; kept so the number stays honest. */
  source: string;
}

export const stats: Stat[] = [
  {
    value: "1,500",
    label: "people connected at once in a load test, with zero errors.",
    source: "talktofriend/README.md: Load tested: 1500 concurrent connections, 500 rooms, zero errors",
  },
  {
    value: "895",
    label: "automated tests behind the email helper.",
    source: "email-agents/README.md badge: tests 895 Rust / 306 web",
  },
  {
    value: "2 days",
    label: "from first commit to a live connection with a real device.",
    source: "ADMS Device Gateway git log: 2026-09-24 initial import + CI/CD, 2026-09-25 alerts",
  },
];

export interface Role {
  id: string;
  span: string;
  company: string;
  title: string;
  url?: string;
  current?: boolean;
  summary: string;
  points: string[];
  stack: string[];
}

export const roles: Role[] = [
  {
    id: "imeet",
    span: "Apr to Jul 2023",
    company: "iMeet Technologies",
    title: "Frontend Developer Intern",
    summary: "Company website and an edtech UI.",
    points: [
      "Built the company website and marketing pages.",
      "Built UI for an edtech platform in React, Next.js and Tailwind.",
      "Worked with the design team on responsive layouts.",
    ],
    stack: ["React", "Next.js", "Tailwind"],
  },
  {
    id: "echo",
    span: "Jul 2023 to May 2024",
    company: "Echo",
    title: "Frontend Engineer Intern",
    summary: "Data dashboards and internal tools.",
    points: [
      "Built data-visualisation dashboards with React, Material UI and Highcharts.",
      "Added spreadsheet import and export with the xlsx library.",
      "Looked after the company website and internal software tools.",
    ],
    stack: ["React", "Material UI", "Highcharts", "xlsx"],
  },
  {
    id: "socialx",
    span: "Oct to Dec 2024",
    company: "Social X",
    title: "Frontend Engineer",
    summary: "The whole frontend of a new social app.",
    points: [
      "Built the whole frontend for a social media startup, with no existing code to start from.",
      "Made feeds, profiles, following, and likes and posts that show up as they happen.",
      "Used Next.js, TypeScript and Tailwind.",
    ],
    stack: ["Next.js", "TypeScript", "Tailwind"],
  },
  {
    id: "wokay",
    span: "Jan 2025 to now",
    company: "Wokay",
    title: "Product Engineer 2",
    url: "https://www.wokay.com",
    current: true,
    summary: "Tasks, chat, notifications and live location in an app that teams use at work.",
    points: [
      "Own the frontend of the task module: long lists that stay fast, and drag-and-drop that puts a task in the right status even when teams make their own statuses.",
      "Own the chat module as well.",
      "Built the part of notifications that decides who should hear about what when something happens in tasks or chat.",
      "Now working on live location for field teams in the React Native app, in a way that goes easy on the battery of real Android phones.",
      "Field-visit screens for the workforce app.",
    ],
    stack: ["React", "TypeScript", "React Native", "Android", "iOS"],
  },
];

export type ProjectStatus = "live" | "active" | "built";

export type ProjectVisual =
  | "route-map"
  | "inbox"
  | "talktofriend"
  | "adms-flow"
  | "phone"
  | "driveease"
  | "terminal";

/** Index into the --p-1..7 tile palette. */
export type ProjectColor = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Project {
  id: string;
  name: string;
  year: string;
  status: ProjectStatus;
  access: "public" | "private";
  color: ProjectColor;
  visual: ProjectVisual;
  screenshot?: { src: string; alt: string; url: string };
  oneLine: string;
  what: string;
  details: string[];
  stack: string[];
  links?: { label: string; href: string }[];
  /** Set for work done for an employer: shown as a label, and the code stays theirs. */
  builtFor?: string;
}

export const projects: Project[] = [
  {
    id: "post-room",
    name: "Post Room",
    year: "Oct 2026",
    status: "live",
    access: "private",
    color: 3,
    visual: "inbox",
    oneLine: "An AI helper for an HR inbox. It writes drafts and never sends on its own.",
    what: "It reads HR email, works out what each one is about and hands it to the right helper. Timesheet emails become items to review and draft replies. Nothing goes out automatically. Helpers earn more freedom over time, a guard checks every outgoing action, and a log records it.",
    details: [
      "The to-do queue is a table in SQLite that a background task works through, so there is no separate queue server to look after.",
      "Every email that needs a reply gets a four-working-hour timer. If something is missing, the helper asks once, for exactly those items, so nobody is left without an answer.",
      "Login takes a password and a one-time code, and passwords are hashed with Argon2id. There were 895 Rust tests and 306 web tests at last count. I split the biggest modules (agents/tools, jobs/handlers) without changing what they do.",
      "The AI model's thinking mode is switched off, because one model spent its whole token budget thinking.",
    ],
    stack: ["Rust", "Axum", "SQLx", "SQLite", "Tokio", "React", "Vite", "TanStack Query", "GitHub Actions"],
  },
  {
    id: "talktofriend",
    name: "TalkToFriend",
    year: "Apr to Jul 2026",
    status: "live",
    access: "public",
    color: 5,
    visual: "talktofriend",
    screenshot: {
      src: "/projects/talktofriend.webp",
      alt: "TalkToFriend landing page: talk to your friends, not forms",
      url: "talktofriend.online",
    },
    oneLine: "Video calls with no sign-up and no tracking, up to 20 people.",
    what: "A room is a short word code like happy-tiger-42. Rooms have chat that stays with the room and cleans itself up, reactions, keyboard shortcuts, and screen share with a small floating preview of yourself. One script puts it on your own server. It started as a warm-up to learn WebRTC, the calling technology in browsers, and turned into a product.",
    details: [
      "With 2 to 4 people, the browsers talk to each other directly (a WebRTC mesh), so video costs the server nothing. At 5 or more the room switches to a media server (an SFU) automatically, as people join and leave.",
      "One setting picks the media server: mediasoup by default, or one in Go with Pion. Video is 1080p and drops to HD when needed, with caps of 2.5 Mbps for video and 64 kbps for audio. A dropped connection restarts itself (ICE restart), and people behind strict networks go through a relay (TURN) with signed logins (HMAC).",
      "Load tested to 1,500 connections at once across 500 rooms with zero errors. There are rate limits per IP and per socket, a strict content security policy, libraries served from its own server, and a Grafana dashboard on Prometheus metrics.",
      "Moved from better-sqlite3 to the SQLite built into Node, and removed an admin screen that crashed on Node 24.",
    ],
    stack: ["Node.js", "Socket.IO", "mediasoup", "Go", "Pion", "SQLite", "Alpine.js", "Docker"],
    links: [
      { label: "Open the app", href: "https://talktofriend.online" },
      { label: "View code on GitHub", href: "https://github.com/anukulrajan7/talktofriend" },
    ],
  },
  {
    id: "essl-adms-gateway",
    name: "ADMS Device Gateway",
    year: "Sep 2026",
    status: "live",
    access: "private",
    color: 2,
    visual: "adms-flow",
    oneLine: "A server that lets other apps talk to fingerprint machines.",
    what: "A Go service that speaks ADMS, the protocol these machines use to push data. It saves every request byte for byte, reads the events in it, answers exactly the way the device expects, and holds commands until the device asks for them. Other apps connect through webhooks and an API.",
    details: [
      "Every request is saved exactly as it arrived, and the saved traffic is replayed as tests.",
      "The server can never call the device. The device checks in on its own, so commands wait in a queue until it does.",
      "Other apps are told about device events through signed webhooks that retry if they fail.",
      "A live console shows traffic as it arrives, using server-sent events (SSE).",
    ],
    stack: ["Go", "PostgreSQL", "SSE", "Caddy", "Docker", "GitHub Actions"],
  },
  {
    id: "device-tracker",
    name: "Device Tracker",
    year: "Sep 2026 to now",
    status: "active",
    access: "private",
    builtFor: "Wokay",
    color: 4,
    visual: "route-map",
    oneLine: "Research for live location at Wokay, tested on real phones: tracking, routes and cost.",
    what: "I built this while researching Wokay's geo module, to answer the difficult questions before they reached the product. An Android test app sends locations in batches to a Go service. A dashboard shows each phone's path, the gaps in it, and the route matched to real roads.",
    details: [
      "The source of the location matters more than any filter. Android's fused location, which combines GPS with other signals, gave far steadier paths than raw GPS alone, so the product uses it.",
      "I run the map services on our own server so we don't pay per call: OSRM for routes and road matching, Photon for place search, VROOM for planning field visits.",
      "I worked out what live tracking costs per user at maximum usage, and which calls could be cached, batched or moved to our own server to stay inside the budget.",
    ],
    stack: ["Go", "SQLite", "Android", "OSRM", "Photon", "VROOM", "Docker"],
  },
  {
    id: "paisaflow",
    name: "PaisaFlow",
    year: "Aug 2026",
    status: "built",
    access: "private",
    color: 6,
    visual: "phone",
    oneLine: "An expense tracker that works offline. Android first.",
    what: "All data stays on the phone in SQLite, and the app works with no network at all. It picks up transactions from SMS, or you can paste them in. It also tracks people, salary, investments, savings and recurring payments, and it has an app lock.",
    details: [
      "Cloud sync (Supabase) and AI spending summaries (OpenRouter) are optional. Tracking works without them.",
      "Built in nine phases, with the ARCHITECTURE and DATABASE docs written before the code.",
    ],
    stack: ["React Native", "SQLite", "Supabase", "OpenRouter"],
  },
  {
    id: "driveease",
    name: "DriveEase",
    year: "Jun to Jul 2026",
    status: "live",
    access: "public",
    color: 1,
    visual: "driveease",
    screenshot: {
      src: "/projects/driveease.webp",
      alt: "DriveEase home page, branded Siliguri Holidays, with a hero over misty hills and a tour search",
      url: "driveease-hazel.vercel.app",
    },
    oneLine: "Booking site for a Siliguri travel operator: North East India tours and car rental.",
    what: "A marketing and booking site for a travel operator based in Siliguri. Tour packages across Sikkim, Darjeeling, Dooars, Meghalaya and Kaziranga, plus a car-rental fleet for airport transfers, hill-station cabs and multi-day road trips.",
    details: [
      "Built to be found in local search. Every page has a clear description, and tells search engines it is a local travel agency (TravelAgency / LocalBusiness structured data) and which areas it serves.",
      "Next.js 16 App Router with Tailwind v4, deployed on Vercel.",
    ],
    stack: ["Next.js 16", "Tailwind v4", "TypeScript", "Vercel"],
    links: [
      { label: "Open the site", href: "https://driveease-hazel.vercel.app" },
      { label: "View code on GitHub", href: "https://github.com/anukulrajan7/driveease" },
    ],
  },
  {
    id: "ai-dev-setup",
    name: "ai-dev-setup",
    year: "Apr 2026",
    status: "built",
    access: "public",
    color: 7,
    visual: "terminal",
    oneLine: "One script that helps Claude Code remember things between sessions.",
    what: "Claude Code forgets everything when it restarts. This script installs a tested set of open-source plugins and 15 hooks that fix that. They keep a searchable memory in SQLite, learn patterns from each session, stop it editing files it hasn't read or losing track in long sessions, and give it steps to follow: think, plan, build, review, ship. I put it together after trying 100+ tools.",
    details: [
      "There are three sizes, depending on how many tokens you want to spend: minimal (4 plugins), standard (7) and full (14). Every combination is tested automatically for conflicts. MIT licensed, with versioned releases.",
      "There are no commands to remember. The hooks load past notes when a session starts, save the state before the context is compacted, write wiki pages from big sessions, and block prompt injection and edits to files it hasn't read.",
      "Two related repos: ai-setup-generic does the same for Claude Code, Codex, Gemini, Cursor, Windsurf, Aider, Continue and Copilot. ai-setup-creative is for writers, designers, researchers and marketers.",
    ],
    stack: ["Python", "Shell", "Claude Code", "GitHub Actions"],
    links: [
      { label: "View code on GitHub", href: "https://github.com/anukulrajan7/ai-dev-setup" },
      { label: "ai-setup-generic", href: "https://github.com/anukulrajan7/ai-setup-generic" },
      { label: "ai-setup-creative", href: "https://github.com/anukulrajan7/ai-setup-creative" },
    ],
  },
];

export const selectedProjectIds = ["paisaflow", "post-room", "talktofriend", "essl-adms-gateway"];

export const liveProjectCount = projects.filter((p) => p.status === "live").length;

export interface HistoryEntry {
  when: string;
  what: string;
  href?: string;
}

export const history: HistoryEntry[] = [
  { when: "Apr 2023", what: "iMeet Technologies, intern. Company site and edtech UI.", href: "/work#imeet" },
  { when: "Jul 2023", what: "Echo, intern. Data dashboards.", href: "/work#echo" },
  { when: "Oct 2024", what: "Social X. The whole frontend of a new app.", href: "/work#socialx" },
  { when: "Jan 2025", what: "Wokay, Product Engineer 2. Task and chat modules.", href: "/work#wokay" },
  { when: "Apr 2026", what: "ai-dev-setup. Claude Code setup, three profiles, 15 hooks.", href: "#ai-dev-setup" },
  { when: "Apr 2026", what: "TalkToFriend v0.1.0. Video calls, direct for small rooms and through mediasoup for bigger ones.", href: "#talktofriend" },
  { when: "Jun 2026", what: "DriveEase. Tours and car-rental booking site, live on Vercel.", href: "#driveease" },
  { when: "Jul 2026", what: "TalkToFriend. A second media server in Go with Pion, tighter browser security, load test.", href: "#talktofriend" },
  { when: "Aug 2026", what: "PaisaFlow. An expense tracker that works offline.", href: "#paisaflow" },
  { when: "Sep 2026", what: "ADMS Device Gateway. Live in two days.", href: "#essl-adms-gateway" },
  { when: "Sep 2026", what: "Wokay. Work on tracking for field teams begins.", href: "/work#wokay" },
  { when: "Oct 2026", what: "Post Room. The HR inbox helper shipped.", href: "#post-room" },
];

export const education = {
  degree: "BCA",
  school: "IGNOU",
  span: "2021 to 2024",
};

export const skills = [
  "TypeScript",
  "React",
  "Next.js",
  "React Native",
  "Node.js",
  "Go",
  "Rust",
  "SQLite",
  "PostgreSQL",
  "WebRTC / mediasoup",
  "WebSockets / Socket.IO",
  "Android",
  "Docker",
  "GitHub Actions",
  "Tailwind",
];
