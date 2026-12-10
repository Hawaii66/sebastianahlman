export type SkillItem = {
  name: string;
  logo?: string;
};

export type SkillCellArea =
  | "languages"
  | "frontend"
  | "mobile"
  | "backend"
  | "data"
  | "cloud"
  | "services"
  | "tools";

export type SkillCell = {
  area: SkillCellArea;
  title: string;
  items: SkillItem[];
};

export type SkillBento = {
  centerName: string;
  centerLine: string;
  cells: SkillCell[];
};

export type ProjectStatusKind = "live" | "development" | "archived";

export type Project = {
  id: string;
  name: string;
  line: string;
  status: string;
  statusKind: ProjectStatusKind;
  image?: string;
  imageAlt: string;
  readMore?: string;
  visit?: string;
};

export const site = {
  name: "Sebastian Ahlman",
  brandAt: "@",
  brand: "hawaiidev",
  tagline: "First-year student @ LiU",
  program: "MSc in Industrial Engineering and Management",
  role: "Fullstack developer",
  email: "hawaiilive@outlook.com",
  github: "https://github.com/Hawaii66",
  personal: "https://sebastianahlman.se",
  terrain: {
    title: "Terrain Boids",
    line: "Procedural terrain biome height generation with live simulated boids",
  },
  balls: {
    title: "Ball Fill",
    line: "Deterministic verlet simulation",
  },
  flow: {
    title: "Balancing Flow",
    line: "Autoscaling discrete-event process graph that grows capacity at bottlenecks",
  },
  projectsHeading: "Projects",
  stackHeading: "Tech stack",
  readMoreLabel: "Read more",
  visitLabel: "Visit",
};

const skillItems = {
  languages: [
    { name: "TypeScript", logo: "typescript" },
    { name: "Go", logo: "go" },
    { name: "C#", logo: "csharp" },
    { name: "Python", logo: "python" },
  ],
  frontend: [
    { name: "React", logo: "react" },
    { name: "TanStack Router", logo: "tanstack" },
    { name: "Next.js", logo: "nextjs" },
    { name: "Astro", logo: "astro" },
    { name: "Zustand", logo: "zustand" },
  ],
  mobile: [
    { name: "Expo", logo: "expo" },
    { name: "React Native", logo: "reactnative" },
    { name: "Unity", logo: "unity" },
    { name: "EAS", logo: "expo" },
    { name: "Apple" },
  ],
  backend: [
    { name: "Convex", logo: "convex" },
    { name: "Fastify", logo: "fastify" },
    { name: "Express", logo: "expressjs" },
    { name: "Drizzle", logo: "drizzle" },
    { name: "Prisma", logo: "prisma" },
    { name: "Zod", logo: "zod" },
  ],
  data: [
    { name: "PostgreSQL", logo: "postgresql" },
    { name: "RabbitMQ", logo: "rabbitmq" },
    { name: "Supabase", logo: "supabase" },
    { name: "Redis", logo: "redis" },
  ],
  cloud: [
    { name: "Cloudflare", logo: "cloudflare" },
    { name: "Railway", logo: "railway" },
    { name: "AWS", logo: "aws" },
    { name: "DigitalOcean", logo: "digitalocean" },
  ],
  services: [
    { name: "Stripe", logo: "stripe" },
    { name: "Spotify" },
    { name: "PostHog", logo: "posthog" },
    { name: "Clerk", logo: "clerk" },
    { name: "OpenRouter", logo: "openrouter" },
  ],
  tools: [
    { name: "Cursor", logo: "cursor" },
    { name: "Git", logo: "git" },
    { name: "Neovim", logo: "neovim" },
    { name: "VS Code", logo: "vscode" },
    { name: "MCP", logo: "mcp" },
    { name: "T3 Code" },
  ],
} as const satisfies Record<SkillCellArea, SkillItem[]>;

const skillAreas = [
  "languages",
  "frontend",
  "mobile",
  "backend",
  "data",
  "cloud",
  "services",
  "tools",
] as const satisfies readonly SkillCellArea[];

const skillTitles: Record<SkillCellArea, string> = {
  languages: "Languages",
  frontend: "Frontend",
  mobile: "Mobile and games",
  backend: "Backend",
  data: "Database",
  cloud: "Cloud and deploy",
  services: "Services",
  tools: "Tools and AI",
};

export const skillBento: SkillBento = {
  centerName: "Sebastian Ahlman",
  centerLine: "Full-stack and mobile",
  cells: skillAreas.map((area) => ({
    area,
    title: skillTitles[area],
    items: [...skillItems[area]],
  })),
};

export const projects: Project[] = [
  {
    id: "lumo",
    name: "Lumo",
    line: "AI-assisted studying with course rooms, PDF problem extraction, and chat help. Built for how I actually study.",
    status: "Live",
    statusKind: "live",
    image: "/projects/lumo.png",
    imageAlt: "Lumo product",
    readMore: "/projects/lumo",
    visit: "https://lumo.hawaiidev.sh",
  },
  {
    id: "veckans-200",
    name: "Veckans 200",
    line: "Weekly grocery offers and a shared shopping list across Swedish chains. Built through Bene IT AB.",
    status: "Live",
    statusKind: "live",
    imageAlt: "Veckans 200",
    readMore: "/projects/veckans-200",
    visit: "https://veckans200.se",
  },
  {
    id: "i-sektionen",
    name: "I-sektionen rewrite",
    line: "Main developer on the rewrite of I-sektionen’s websites and servers with the web group.",
    status: "Under development",
    statusKind: "development",
    image: "/projects/i-sektionen.png",
    imageAlt: "I-sektionen portal",
    readMore: "/projects/i-sektionen",
    visit: "https://i-portalen.se",
  },
  {
    id: "student-bostader",
    name: "Student-bostader",
    line: "Student housing search with filtering and map context. Early work, no public site yet.",
    status: "Under development",
    statusKind: "development",
    imageAlt: "Student-bostader",
    readMore: "/projects/student-bostader",
  },
  {
    id: "enskilda-killer",
    name: "Enskilda Killer",
    line: "School event platform still used each year by about 400–500 people. I keep maintaining it.",
    status: "Live",
    statusKind: "live",
    imageAlt: "Enskilda Killer",
    readMore: "/projects/enskilda-killer",
    visit: "https://enskildakiller.se",
  },
];
