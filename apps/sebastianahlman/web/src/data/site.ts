export type Locale = "en" | "sv";

export type RoleLink = {
  label: string;
  href: string;
};

export type Role = {
  org: string;
  role: string;
  href?: string;
  links?: RoleLink[];
  period?: string;
  image?: string;
  imageAlt?: string;
};

export type Project = {
  name: string;
  line: string;
  href: string;
  image?: string;
  imageAlt?: string;
  period?: string;
};

export type TimelineEntry = {
  id: string;
  group?: string;
  groupId?: string;
  title: string;
  detail: string;
  period?: string;
  href?: string;
  links?: RoleLink[];
  image?: string;
  imageAlt: string;
};

export type SkillItem = {
  name: string;
  /** simple-icons slug, when available */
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

export type NowFeature = {
  title: string;
  line: string;
  image: string;
  imageAlt: string;
  mark?: boolean;
  href?: string;
};

export type SiteContent = {
  name: string;
  intro: string;
  hero: string;
  role: string;
  builds: string;
  description: string;
  portraitAlt: string;
  skip: string;
  navLabel: string;
  email: string;
  github: string;
  githubLabel: string;
  hawaiidev: string;
  hawaiidevLabel: string;
  cvLabel: string;
  cvDownloadLabel: string;
  downloadPdf: string;
  contactLabel: string;
  devWorkLabel: string;
  allProjectsLabel: string;
  headings: {
    about: string;
    now: string;
    experience: string;
    technical: string;
    other: string;
    projects: string;
    skills: string;
    education: string;
    looking: string;
    outside: string;
    certificates: string;
    beyond: string;
    contact: string;
    languages: string;
  };
  about: string;
  now: NowFeature[];
  experience: {
    technical: Role[];
    other: Role[];
  };
  projects: Project[];
  timeline: TimelineEntry[];
  orbit: Project[];
  projectsIndex: string;
  skills: string;
  skillBento: SkillBento;
  education: Array<{ place: string; detail: string }>;
  lookingFor: string;
  outside: string;
  outsideBadges: Array<{
    label: string;
    icon?: string;
    image?: string;
    imageAlt?: string;
  }>;
  certificates: Array<{ mark: string; label: string }>;
  quote: { text: string; attribution: string };
  loveOfGame: string;
  displates: Array<{ src: string; alt: string }>;
  galleryLabel: string;
  languages: Array<{ name: string; level: string }>;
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

function skillBento(
  centerName: string,
  centerLine: string,
  titles: Record<SkillCellArea, string>,
): SkillBento {
  return {
    centerName,
    centerLine,
    cells: skillAreas.map((area) => ({
      area,
      title: titles[area],
      items: [...skillItems[area]],
    })),
  };
}

const orbit: Project[] = [
  {
    name: "lumo",
    line: "In production.",
    href: "https://hawaiidev.sh/projects/lumo",
    image: "/projects/lumo.png",
  },
  {
    name: "enskildakiller",
    line: "School event site, still maintained.",
    href: "https://hawaiidev.sh/projects/enskilda-killer",
  },
  {
    name: "veckans200",
    line: "Weekly grocery offers and a shopping list. In production on iOS.",
    href: "https://hawaiidev.sh/projects/veckans-200",
  },
  {
    name: "sebastianahlman",
    line: "Personal site.",
    href: "https://sebastianahlman.se",
  },
  {
    name: "hawaiidev",
    line: "Development work.",
    href: "https://hawaiidev.sh",
  },
  {
    name: "beneit",
    line: "Bene IT AB.",
    href: "https://hawaiidev.sh/projects",
  },
  {
    name: "iportalen",
    line: "I-sektionen portal. Rewrite in progress.",
    href: "https://i-portalen.se",
    image: "/projects/i-sektionen.png",
  },
];

const english: SiteContent = {
  name: "Sebastian Ahlman",
  intro:
    "Industrial engineering and management student and fullstack developer",
  hero: "Industrial engineering @ Linköping University",
  role: "Year 1 student and fullstack developer",
  builds: "I build",
  description:
    "Industrial engineering @ Linköping University. Year 1 student and fullstack developer.",
  portraitAlt: "Illustrated portrait of Sebastian Ahlman at a desk",
  skip: "Skip to content",
  navLabel: "Site",
  email: "hawaiilive@outlook.com",
  github: "https://github.com/Hawaii66",
  githubLabel: "GitHub",
  hawaiidev: "https://hawaiidev.sh",
  hawaiidevLabel: "hawaiidev.sh",
  cvLabel: "CV",
  cvDownloadLabel: "Download CV, PDF",
  downloadPdf: "Download PDF",
  contactLabel: "Contact",
  devWorkLabel: "See my development work → hawaiidev.sh",
  allProjectsLabel: "All projects →",
  headings: {
    about: "About",
    now: "Right now",
    experience: "Experience",
    technical: "Technical",
    other: "Other",
    projects: "Projects",
    skills: "Skills",
    education: "Education",
    looking: "Looking for",
    outside: "Outside work",
    certificates: "Certificates",
    beyond: "Also",
    contact: "Contact",
    languages: "Languages",
  },
  about:
    "I build fullstack products, from the interface to the data behind them. I study industrial engineering and management at Linköping University, and Lumo is in production.",
  now: [
    {
      title: "Industriell ekonomi",
      line: "Year 1 of Industrial Engineering and Management at Linköping University.",
      image: "/features/industriell-ekonomi.png",
      imageAlt: "Industriell ekonomi seal at Linköping University",
      mark: true,
    },
    {
      title: "Lumo",
      line: "AI-assisted studying. In production.",
      image: "/features/lumo.jpg",
      imageAlt: "Lumo product page",
      href: "https://hawaiidev.sh/projects/lumo",
    },
    {
      title: "I-portalen",
      line: "I-sektionen's portal. Main developer on the rewrite of the websites and servers.",
      image: "/features/iportalen.jpg",
      imageAlt: "I-portalen home page",
      href: "https://i-portalen.se",
    },
  ],
  experience: {
    technical: [
      {
        org: "I-sektionen",
        role: "Web group, main developer on the rewrite",
        href: "https://hawaiidev.sh/projects/i-sektionen",
        period: "2026–present",
        image: "/projects/i-sektionen.png",
        imageAlt: "LiU building at Linköping University",
      },
      {
        org: "Bene IT AB",
        role: "CEO, CTO and co-owner, building Veckans 200",
        href: "https://hawaiidev.sh/projects",
        period: "2024–present",
      },
      {
        org: "LearningWell",
        role: "TimeWell lead developer, Åkroken AR developer",
        period: "2022–2024",
        links: [
          {
            label: "TimeWell lead developer",
            href: "https://hawaiidev.sh/projects/timewell",
          },
          {
            label: "Åkroken AR developer",
            href: "https://hawaiidev.sh/projects/akroken",
          },
        ],
      },
      {
        org: "Enskilda Killer",
        role: "Event coordinator and developer, still maintaining the site",
        href: "https://hawaiidev.sh/projects/enskilda-killer",
        period: "2022–present",
      },
    ],
    other: [
      {
        org: "Camfil",
        role: "Production line worker in Trosa, summer 2026",
        period: "Summer 2026",
      },
      {
        org: "SkiStar",
        role: "Lift operator at Hundfjället and Tandådalen",
        period: "Dec 2025–Apr 2026",
      },
      {
        org: "SkiStar",
        role: "Lift operator at Hundfjället and Tandådalen",
        period: "Dec 2024–Apr 2025",
      },
      {
        org: "NYSS",
        role: "Sailing instructor and summer camp leader",
        period: "2020–present",
      },
    ],
  },
  projects: [
    {
      name: "Lumo",
      line: "AI-assisted studying. In production.",
      href: "https://hawaiidev.sh/projects/lumo",
      image: "/projects/lumo.png",
      imageAlt: "Lumo mark",
      period: "2026–present",
    },
    {
      name: "Veckans 200",
      line: "Weekly grocery offers and a shopping list. In production on iOS.",
      href: "https://hawaiidev.sh/projects/veckans-200",
      period: "2024–present",
    },
    {
      name: "I-sektionen rewrite",
      line: "Rewrite of the websites and servers with the web group. Still in progress.",
      href: "https://hawaiidev.sh/projects/i-sektionen",
      image: "/projects/i-sektionen.png",
      imageAlt: "LiU building at Linköping University",
      period: "2026–present",
    },
    {
      name: "Enskilda Killer",
      line: "School event site, still maintained, with about 400–500 people a year.",
      href: "https://hawaiidev.sh/projects/enskilda-killer",
      period: "2022–present",
    },
    {
      name: "Student-bostader",
      line: "Early student-housing search. No public site yet.",
      href: "https://github.com/Hawaii66/student-bostader",
      period: "In progress",
    },
  ],
  timeline: [
    {
      id: "lumo",
      groupId: "projects",
      title: "Lumo",
      detail: "AI-assisted studying. In production.",
      period: "2026–present",
      href: "https://hawaiidev.sh/projects/lumo",
      image: "/projects/lumo.png",
      imageAlt: "Lumo mark",
    },
    {
      id: "i-sektionen",
      title: "I-sektionen",
      detail: "Web group, main developer on the rewrite",
      period: "2026–present",
      href: "https://hawaiidev.sh/projects/i-sektionen",
      image: "/projects/i-sektionen.png",
      imageAlt: "LiU building at Linköping University",
    },
    {
      id: "studying",
      title: "Linköping University",
      detail: "Industrial Engineering and Management, year 1.",
      period: "2026–present",
      image: "/features/industriell-ekonomi.png",
      imageAlt: "Industriell ekonomi seal at Linköping University",
    },
    {
      id: "student-bostader",
      title: "Student-bostader",
      detail: "Early student-housing search. No public site yet.",
      period: "In progress",
      href: "https://github.com/Hawaii66/student-bostader",
      imageAlt: "Student-bostader",
    },
    {
      id: "camfil",
      title: "Camfil",
      detail: "Production line worker in Trosa",
      period: "Summer 2026",
      imageAlt: "Camfil",
    },
    {
      id: "skistar-2025",
      title: "SkiStar",
      detail: "Lift operator at Hundfjället and Tandådalen",
      period: "Dec 2025–Apr 2026",
      imageAlt: "SkiStar",
    },
    {
      id: "veckans-200",
      title: "Veckans 200",
      detail:
        "Weekly grocery offers and a shopping list. In production on iOS.",
      period: "2024–present",
      href: "https://hawaiidev.sh/projects/veckans-200",
      imageAlt: "Veckans 200",
    },
    {
      id: "skistar-2024",
      title: "SkiStar",
      detail: "Lift operator at Hundfjället and Tandådalen",
      period: "Dec 2024–Apr 2025",
      imageAlt: "SkiStar",
    },
    {
      id: "reelly",
      title: "Reelly",
      detail: "CTO and co-founder, company ended",
      period: "2024–2025",
      href: "https://hawaiidev.sh/projects/reelly",
      imageAlt: "Reelly",
    },
    {
      id: "learningwell",
      title: "LearningWell",
      detail: "TimeWell lead developer, Åkroken AR developer",
      period: "2022–2024",
      links: [
        {
          label: "TimeWell lead developer",
          href: "https://hawaiidev.sh/projects/timewell",
        },
        {
          label: "Åkroken AR developer",
          href: "https://hawaiidev.sh/projects/akroken",
        },
      ],
      imageAlt: "LearningWell",
    },
    {
      id: "enskilda-killer",
      title: "Enskilda Killer",
      detail:
        "Event coordinator and developer. School event site, still maintained, with about 400–500 people a year.",
      period: "2022–present",
      href: "https://hawaiidev.sh/projects/enskilda-killer",
      imageAlt: "Enskilda Killer",
    },
    {
      id: "nyss",
      title: "NYSS",
      detail: "Sailing instructor and summer camp leader",
      period: "2020–present",
      imageAlt: "NYSS",
    },
  ],
  orbit,
  projectsIndex: "https://hawaiidev.sh/projects",
  skills:
    "Works with TypeScript, Go, C#, Python, React, TanStack Router, Next.js, Astro, Zustand, Expo, React Native, Unity, Convex, Fastify, Express, Drizzle, Prisma, Zod, PostgreSQL, RabbitMQ, Supabase, Redis, Cloudflare, Railway, AWS, DigitalOcean, Stripe, Spotify, PostHog, Clerk, and OpenRouter.",
  skillBento: skillBento("Sebastian Ahlman", "Full-stack and mobile", {
    languages: "Languages",
    frontend: "Frontend",
    mobile: "Mobile and games",
    backend: "Backend",
    data: "Database",
    cloud: "Cloud and deploy",
    services: "Services",
    tools: "Tools and AI",
  }),
  education: [
    {
      place: "Linköping University",
      detail:
        "Industrial Engineering and Management, 2026–2031. Five-year programme in engineering, management, and economics.",
    },
    {
      place: "Nyköpings Enskilda Gymnasium",
      detail:
        "Naturvetenskapsprogrammet, 2021–2024. Vänskapspriset. Graduation project on AI and ethics.",
    },
  ],
  lookingFor:
    "Part-time work of about 10–20 hours a week, summer jobs, and internships. Linköping or remote during term, with Nyköping preferred in summer. Fullstack and mobile roles across a whole product.",
  outside: "Board games, water skiing in the summer, sailing, and 3D printing.",
  outsideBadges: [
    { label: "Board games", icon: "🎲" },
    { label: "Water skiing", icon: "🎿" },
    { label: "Sailing", icon: "⛵" },
    {
      label: "3D printing",
      image: "/beyond/bambu-a1.png",
      imageAlt: "Bambu Lab A1 3D printer",
    },
    { label: "B licence", icon: "🚗" },
    { label: "Drone pilot", icon: "🚁" },
    { label: "Boat licence", icon: "🚢" },
    { label: "Sailing leadership", icon: "🏅" },
  ],
  certificates: [
    { mark: "🚗", label: "B licence" },
    { mark: "🚁", label: "Drone pilot" },
    { mark: "🚢", label: "Boat licence" },
    { mark: "⛵", label: "Sailing leadership" },
  ],
  quote: {
    text: "I choose a lazy person to do a hard job. Because a lazy person will find an easy way to do it.",
    attribution: "Bill Gates",
  },
  loveOfGame: "For the love of the game",
  galleryLabel: "Displate gallery",
  displates: [
    {
      src: "/beyond/displate-1.jpg",
      alt: "Displate: there are 10 types of people in the world",
    },
    {
      src: "/beyond/displate-2.jpg",
      alt: "Displate: eat sleep code repeat",
    },
    {
      src: "/beyond/displate-3.jpg",
      alt: "Displate artwork 3",
    },
    {
      src: "/beyond/displate-4.jpg",
      alt: "Displate artwork 4",
    },
    {
      src: "/beyond/displate-5.jpg",
      alt: "Displate artwork 5",
    },
  ],
  languages: [
    { name: "Swedish", level: "native" },
    { name: "English", level: "fluent" },
  ],
};

const swedish: SiteContent = {
  name: "Sebastian Ahlman",
  intro: "Student inom industriell ekonomi och fullstackutvecklare",
  hero: "Industriell ekonomi @ Linköpings universitet",
  role: "Student år 1 och fullstackutvecklare",
  builds: "Jag bygger",
  description:
    "Industriell ekonomi @ Linköpings universitet. Student år 1 och fullstackutvecklare.",
  portraitAlt: "Illustrerat porträtt av Sebastian Ahlman vid ett skrivbord",
  skip: "Hoppa till innehållet",
  navLabel: "Webbplats",
  email: "hawaiilive@outlook.com",
  github: "https://github.com/Hawaii66",
  githubLabel: "GitHub",
  hawaiidev: "https://hawaiidev.sh",
  hawaiidevLabel: "hawaiidev.sh",
  cvLabel: "CV",
  cvDownloadLabel: "Ladda ner CV, PDF",
  downloadPdf: "Ladda ner PDF",
  contactLabel: "Kontakt",
  devWorkLabel: "Se mitt utvecklingsarbete → hawaiidev.sh",
  allProjectsLabel: "Alla projekt →",
  headings: {
    about: "Om",
    now: "Just nu",
    experience: "Erfarenhet",
    technical: "Tekniskt",
    other: "Övrigt",
    projects: "Projekt",
    skills: "Kunskaper",
    education: "Utbildning",
    looking: "Söker",
    outside: "Vid sidan av",
    certificates: "Intyg",
    beyond: "Också",
    contact: "Kontakt",
    languages: "Språk",
  },
  about:
    "Jag bygger fullstackprodukter, från gränssnittet till datan bakom. Jag läser industriell ekonomi vid Linköpings universitet, och Lumo är i produktion.",
  now: [
    {
      title: "Industriell ekonomi",
      line: "År 1 på industriell ekonomi vid Linköpings universitet.",
      image: "/features/industriell-ekonomi.png",
      imageAlt: "Sigill för industriell ekonomi vid Linköpings universitet",
      mark: true,
    },
    {
      title: "Lumo",
      line: "AI-stöd för plugg. I produktion.",
      image: "/features/lumo.jpg",
      imageAlt: "Produktsidan för Lumo",
      href: "https://hawaiidev.sh/projects/lumo",
    },
    {
      title: "I-portalen",
      line: "I-sektionens portal. Huvudutvecklare i omskrivningen av webbplatserna och servrarna.",
      image: "/features/iportalen.jpg",
      imageAlt: "I-portalens startsida",
      href: "https://i-portalen.se",
    },
  ],
  experience: {
    technical: [
      {
        org: "I-sektionen",
        role: "Webbgrupp, huvudutvecklare för omskrivningen",
        href: "https://hawaiidev.sh/projects/i-sektionen",
        period: "2026–nu",
        image: "/projects/i-sektionen.png",
        imageAlt: "LiU-byggnad vid Linköpings universitet",
      },
      {
        org: "Bene IT AB",
        role: "VD, CTO och delägare, bygger Veckans 200",
        href: "https://hawaiidev.sh/projects",
        period: "2024–nu",
      },
      {
        org: "LearningWell",
        role: "Huvudutvecklare för TimeWell, utvecklare för AR-appen Åkroken",
        period: "2022–2024",
        links: [
          {
            label: "Huvudutvecklare för TimeWell",
            href: "https://hawaiidev.sh/projects/timewell",
          },
          {
            label: "Utvecklare för AR-appen Åkroken",
            href: "https://hawaiidev.sh/projects/akroken",
          },
        ],
      },
      {
        org: "Enskilda Killer",
        role: "Eventsamordnare och utvecklare, underhåller fortfarande sidan",
        href: "https://hawaiidev.sh/projects/enskilda-killer",
        period: "2022–nu",
      },
    ],
    other: [
      {
        org: "Camfil",
        role: "Produktionsarbetare i Trosa, sommaren 2026",
        period: "Sommaren 2026",
      },
      {
        org: "SkiStar",
        role: "Liftvärd på Hundfjället och Tandådalen",
        period: "dec 2025–apr 2026",
      },
      {
        org: "SkiStar",
        role: "Liftvärd på Hundfjället och Tandådalen",
        period: "dec 2024–apr 2025",
      },
      {
        org: "NYSS",
        role: "Seglingsinstruktör och lägerledare",
        period: "2020–nu",
      },
    ],
  },
  projects: [
    {
      name: "Lumo",
      line: "AI-stöd för plugg. I produktion.",
      href: "https://hawaiidev.sh/projects/lumo",
      image: "/projects/lumo.png",
      imageAlt: "Lumomärke",
      period: "2026–nu",
    },
    {
      name: "Veckans 200",
      line: "Veckans materbjudanden och en inköpslista. I produktion på iOS.",
      href: "https://hawaiidev.sh/projects/veckans-200",
      period: "2024–nu",
    },
    {
      name: "Omskrivning av I-sektionen",
      line: "Omskrivning av webbplatserna och servrarna med webbgruppen. Fortfarande pågår.",
      href: "https://hawaiidev.sh/projects/i-sektionen",
      image: "/projects/i-sektionen.png",
      imageAlt: "LiU-byggnad vid Linköpings universitet",
      period: "2026–nu",
    },
    {
      name: "Enskilda Killer",
      line: "Eventsida för skolan, fortfarande underhållen, med omkring 400–500 personer om året.",
      href: "https://hawaiidev.sh/projects/enskilda-killer",
      period: "2022–nu",
    },
    {
      name: "Student-bostader",
      line: "Tidigt arbete på en söktjänst för studentbostäder. Ingen publik sida ännu.",
      href: "https://github.com/Hawaii66/student-bostader",
      period: "Pågår",
    },
  ],
  timeline: [
    {
      id: "lumo",
      groupId: "projects",
      title: "Lumo",
      detail: "AI-stöd för plugg. I produktion.",
      period: "2026–nu",
      href: "https://hawaiidev.sh/projects/lumo",
      image: "/projects/lumo.png",
      imageAlt: "Lumomärke",
    },
    {
      id: "i-sektionen",
      title: "I-sektionen",
      detail: "Webbgrupp, huvudutvecklare för omskrivningen",
      period: "2026–nu",
      href: "https://hawaiidev.sh/projects/i-sektionen",
      image: "/projects/i-sektionen.png",
      imageAlt: "LiU-byggnad vid Linköpings universitet",
    },
    {
      id: "studying",
      title: "Linköpings universitet",
      detail: "Industriell ekonomi, år 1.",
      period: "2026–nu",
      image: "/features/industriell-ekonomi.png",
      imageAlt: "Sigill för industriell ekonomi vid Linköpings universitet",
    },
    {
      id: "student-bostader",
      title: "Student-bostader",
      detail:
        "Tidigt arbete på en söktjänst för studentbostäder. Ingen publik sida ännu.",
      period: "Pågår",
      href: "https://github.com/Hawaii66/student-bostader",
      imageAlt: "Student-bostader",
    },
    {
      id: "camfil",
      title: "Camfil",
      detail: "Produktionsarbetare i Trosa",
      period: "Sommaren 2026",
      imageAlt: "Camfil",
    },
    {
      id: "skistar-2025",
      title: "SkiStar",
      detail: "Liftvärd på Hundfjället och Tandådalen",
      period: "dec 2025–apr 2026",
      imageAlt: "SkiStar",
    },
    {
      id: "veckans-200",
      title: "Veckans 200",
      detail: "Veckans materbjudanden och en inköpslista. I produktion på iOS.",
      period: "2024–nu",
      href: "https://hawaiidev.sh/projects/veckans-200",
      imageAlt: "Veckans 200",
    },
    {
      id: "skistar-2024",
      title: "SkiStar",
      detail: "Liftvärd på Hundfjället och Tandådalen",
      period: "dec 2024–apr 2025",
      imageAlt: "SkiStar",
    },
    {
      id: "reelly",
      title: "Reelly",
      detail: "CTO och medgrundare, bolaget avslutat",
      period: "2024–2025",
      href: "https://hawaiidev.sh/projects/reelly",
      imageAlt: "Reelly",
    },
    {
      id: "learningwell",
      title: "LearningWell",
      detail: "Huvudutvecklare för TimeWell, utvecklare för AR-appen Åkroken",
      period: "2022–2024",
      links: [
        {
          label: "Huvudutvecklare för TimeWell",
          href: "https://hawaiidev.sh/projects/timewell",
        },
        {
          label: "Utvecklare för AR-appen Åkroken",
          href: "https://hawaiidev.sh/projects/akroken",
        },
      ],
      imageAlt: "LearningWell",
    },
    {
      id: "enskilda-killer",
      title: "Enskilda Killer",
      detail:
        "Eventsamordnare och utvecklare. Eventsida för skolan, fortfarande underhållen, med omkring 400–500 personer om året.",
      period: "2022–nu",
      href: "https://hawaiidev.sh/projects/enskilda-killer",
      imageAlt: "Enskilda Killer",
    },
    {
      id: "nyss",
      title: "NYSS",
      detail: "Seglingsinstruktör och lägerledare",
      period: "2020–nu",
      imageAlt: "NYSS",
    },
  ],
  orbit,
  projectsIndex: "https://hawaiidev.sh/projects",
  skills:
    "Arbetar med TypeScript, Go, C#, Python, React, TanStack Router, Next.js, Astro, Zustand, Expo, React Native, Unity, Convex, Fastify, Express, Drizzle, Prisma, Zod, PostgreSQL, RabbitMQ, Supabase, Redis, Cloudflare, Railway, AWS, DigitalOcean, Stripe, Spotify, PostHog, Clerk och OpenRouter.",
  skillBento: skillBento("Sebastian Ahlman", "Fullstack och mobil", {
    languages: "Språk",
    frontend: "Frontend",
    mobile: "Mobil och spel",
    backend: "Backend",
    data: "Databas",
    cloud: "Moln och deploy",
    services: "Tjänster",
    tools: "Verktyg och AI",
  }),
  education: [
    {
      place: "Linköpings universitet",
      detail:
        "Industriell ekonomi, 2026–2031. Femårigt program i teknik, management och ekonomi.",
    },
    {
      place: "Nyköpings Enskilda Gymnasium",
      detail:
        "Naturvetenskapsprogrammet, 2021–2024. Vänskapspriset. Gymnasiearbete om AI och etik.",
    },
  ],
  lookingFor:
    "Deltid på omkring 10–20 timmar i veckan, sommarjobb och praktik. Linköping eller distans under terminen, med Nyköping i första hand på sommaren. Fullstack och mobil, över hela produkten.",
  outside: "Brädspel, vattenskidor på sommaren, segling och 3D-printing.",
  outsideBadges: [
    { label: "Brädspel", icon: "🎲" },
    { label: "Vattenskidor", icon: "🎿" },
    { label: "Segling", icon: "⛵" },
    {
      label: "3D-printing",
      image: "/beyond/bambu-a1.png",
      imageAlt: "Bambu Lab A1 3D-skrivare",
    },
    { label: "B-körkort", icon: "🚗" },
    { label: "Drönare", icon: "🚁" },
    { label: "Förarintyg", icon: "🚢" },
    { label: "Seglingsledarintyg", icon: "🏅" },
  ],
  certificates: [
    { mark: "🚗", label: "B-körkort" },
    { mark: "🚁", label: "Drönare" },
    { mark: "🚢", label: "Förarintyg" },
    { mark: "⛵", label: "Seglingsledarintyg" },
  ],
  quote: {
    text: "I choose a lazy person to do a hard job. Because a lazy person will find an easy way to do it.",
    attribution: "Bill Gates",
  },
  loveOfGame: "For the love of the game",
  galleryLabel: "Displate-galleri",
  displates: [
    {
      src: "/beyond/displate-1.jpg",
      alt: "Displate: there are 10 types of people in the world",
    },
    {
      src: "/beyond/displate-2.jpg",
      alt: "Displate: eat sleep code repeat",
    },
    {
      src: "/beyond/displate-3.jpg",
      alt: "Displate-verk 3",
    },
    {
      src: "/beyond/displate-4.jpg",
      alt: "Displate-verk 4",
    },
    {
      src: "/beyond/displate-5.jpg",
      alt: "Displate-verk 5",
    },
  ],
  languages: [
    { name: "Svenska", level: "modersmål" },
    { name: "Engelska", level: "flytande" },
  ],
};

export const content: Record<Locale, SiteContent> = {
  en: english,
  sv: swedish,
};

export function experienceTimeline(page: SiteContent): TimelineEntry[] {
  return page.timeline;
}

export const locales = ["en", "sv"] as const satisfies readonly Locale[];

/** Phone number for the CV PDF only. Do not render this in HTML. */
export const pdfOnly = {
  phone: "+46 70 545 31 10",
};
