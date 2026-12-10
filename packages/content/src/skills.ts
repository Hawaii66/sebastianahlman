import type { Localized, SkillBento, SkillCellArea, SkillItem } from "./types.ts";

export const skillItems = {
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

export const skillAreas = [
  "languages",
  "frontend",
  "mobile",
  "backend",
  "data",
  "cloud",
  "services",
  "tools",
] as const satisfies readonly SkillCellArea[];

export const skillAreaTitles: Record<SkillCellArea, Localized> = {
  languages: { en: "Languages", sv: "Språk" },
  frontend: { en: "Frontend", sv: "Frontend" },
  mobile: { en: "Mobile and games", sv: "Mobil och spel" },
  backend: { en: "Backend", sv: "Backend" },
  data: { en: "Database", sv: "Databas" },
  cloud: { en: "Cloud and deploy", sv: "Moln och deploy" },
  services: { en: "Services", sv: "Tjänster" },
  tools: { en: "Tools and AI", sv: "Verktyg och AI" },
};

export const skillBentoCenterLine: Localized = {
  en: "Full-stack and mobile",
  sv: "Fullstack och mobil",
};

export function buildSkillBento(
  locale: "en" | "sv",
  centerName: string,
): SkillBento {
  return {
    centerName,
    centerLine: skillBentoCenterLine[locale],
    cells: skillAreas.map((area) => ({
      area,
      title: skillAreaTitles[area][locale],
      items: [...skillItems[area]],
    })),
  };
}

export const skillsLine: Localized = {
  en: "Works with TypeScript, Go, C#, Python, React, TanStack Router, Next.js, Astro, Zustand, Expo, React Native, Unity, Convex, Fastify, Express, Drizzle, Prisma, Zod, PostgreSQL, RabbitMQ, Supabase, Redis, Cloudflare, Railway, AWS, DigitalOcean, Stripe, Spotify, PostHog, Clerk, and OpenRouter.",
  sv: "Arbetar med TypeScript, Go, C#, Python, React, TanStack Router, Next.js, Astro, Zustand, Expo, React Native, Unity, Convex, Fastify, Express, Drizzle, Prisma, Zod, PostgreSQL, RabbitMQ, Supabase, Redis, Cloudflare, Railway, AWS, DigitalOcean, Stripe, Spotify, PostHog, Clerk och OpenRouter.",
};
