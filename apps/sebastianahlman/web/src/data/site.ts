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
};

export type Project = {
  name: string;
  line: string;
  href: string;
  image?: string;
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
  orbit: Project[];
  projectsIndex: string;
  skills: string;
  education: Array<{ place: string; detail: string }>;
  lookingFor: string;
  outside: string;
  certificates: string[];
  languages: Array<{ name: string; level: string }>;
};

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
  intro: "Industrial engineering and management student and fullstack developer",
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
    contact: "Contact",
    languages: "Languages",
  },
  about:
    "I build fullstack products, from the interface to the data behind them. I study industrial engineering and management at Linköping University, and Lumo is in production.",
  now: [
    {
      title: "Industriell ekonomi",
      line: "Year 1 of Industrial Engineering and Management. Current courses are linear algebra, calculus, and industrial economics.",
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
      },
      {
        org: "Bene IT AB",
        role: "CEO, CTO and co-owner, building Veckans 200",
        href: "https://hawaiidev.sh/projects",
      },
      {
        org: "Reelly",
        role: "CTO and co-founder, company ended",
        href: "https://hawaiidev.sh/projects/reelly",
      },
      {
        org: "LearningWell",
        role: "TimeWell lead developer, Åkroken AR developer",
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
      },
    ],
    other: [
      { org: "Camfil", role: "Production line worker in Trosa, summer 2026" },
      {
        org: "SkiStar",
        role: "Lift operator at Hundfjället and Tandådalen, two seasons",
      },
      {
        org: "NYSS",
        role: "Sailing instructor and summer camp leader",
      },
    ],
  },
  projects: [
    {
      name: "Lumo",
      line: "AI-assisted studying. In production.",
      href: "https://hawaiidev.sh/projects/lumo",
      image: "/projects/lumo.png",
    },
    {
      name: "Veckans 200",
      line: "Weekly grocery offers and a shopping list. In production on iOS.",
      href: "https://hawaiidev.sh/projects/veckans-200",
    },
    {
      name: "I-sektionen rewrite",
      line: "Rewrite of the websites and servers with the web group. Still in progress.",
      href: "https://hawaiidev.sh/projects/i-sektionen",
      image: "/projects/i-sektionen.png",
    },
    {
      name: "Enskilda Killer",
      line: "School event site, still maintained, with about 400–500 people a year.",
      href: "https://hawaiidev.sh/projects/enskilda-killer",
    },
    {
      name: "Student-bostader",
      line: "Early student-housing search. No public site yet.",
      href: "https://github.com/Hawaii66/student-bostader",
    },
  ],
  orbit,
  projectsIndex: "https://hawaiidev.sh/projects",
  skills:
    "Works with TypeScript, React, Next.js, React Native, Expo, Go, Convex, Prisma, PostgreSQL, and Supabase.",
  education: [
    {
      place: "Linköping University",
      detail:
        "Industrial Engineering and Management, 2026–2031. Five-year programme in engineering, management, and economics. Current courses include linear algebra, calculus, and industrial economics.",
    },
    {
      place: "NEG",
      detail:
        "Naturvetenskapsprogrammet, 2021–2024. Vänskapspriset. Graduation project on AI and ethics.",
    },
  ],
  lookingFor:
    "Part-time work of about 10–20 hours a week, summer jobs, and internships. Linköping or remote during term, with Nyköping preferred in summer. Fullstack and mobile roles across a whole product.",
  outside:
    "Board games, non-fiction, water skiing in the summer, and sailing. Interested in becoming more involved with LiU Water and Wind.",
  certificates: [
    "B licence",
    "Boat licence",
    "Sailing leadership certificate",
    "Drone pilot certificate for drones up to 25 kg",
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
    contact: "Kontakt",
    languages: "Språk",
  },
  about:
    "Jag bygger fullstackprodukter, från gränssnittet till datan bakom. Jag läser industriell ekonomi vid Linköpings universitet, och Lumo är i produktion.",
  now: [
    {
      title: "Industriell ekonomi",
      line: "År 1 på industriell ekonomi. Läser linjär algebra, envariabelanalys och industriell ekonomi.",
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
      },
      {
        org: "Bene IT AB",
        role: "VD, CTO och delägare, bygger Veckans 200",
        href: "https://hawaiidev.sh/projects",
      },
      {
        org: "Reelly",
        role: "CTO och medgrundare, bolaget avslutat",
        href: "https://hawaiidev.sh/projects/reelly",
      },
      {
        org: "LearningWell",
        role: "Huvudutvecklare för TimeWell, utvecklare för AR-appen Åkroken",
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
      },
    ],
    other: [
      { org: "Camfil", role: "Produktionsarbetare i Trosa, sommaren 2026" },
      {
        org: "SkiStar",
        role: "Liftvärd på Hundfjället och Tandådalen, två säsonger",
      },
      { org: "NYSS", role: "Seglingsinstruktör och lägerledare" },
    ],
  },
  projects: [
    {
      name: "Lumo",
      line: "AI-stöd för plugg. I produktion.",
      href: "https://hawaiidev.sh/projects/lumo",
      image: "/projects/lumo.png",
    },
    {
      name: "Veckans 200",
      line: "Veckans materbjudanden och en inköpslista. I produktion på iOS.",
      href: "https://hawaiidev.sh/projects/veckans-200",
    },
    {
      name: "Omskrivning av I-sektionen",
      line: "Omskrivning av webbplatserna och servrarna med webbgruppen. Fortfarande pågår.",
      href: "https://hawaiidev.sh/projects/i-sektionen",
      image: "/projects/i-sektionen.png",
    },
    {
      name: "Enskilda Killer",
      line: "Eventsida för skolan, fortfarande underhållen, med omkring 400–500 personer om året.",
      href: "https://hawaiidev.sh/projects/enskilda-killer",
    },
    {
      name: "Student-bostader",
      line: "Tidigt arbete på en söktjänst för studentbostäder. Ingen publik sida ännu.",
      href: "https://github.com/Hawaii66/student-bostader",
    },
  ],
  orbit,
  projectsIndex: "https://hawaiidev.sh/projects",
  skills:
    "Arbetar med TypeScript, React, Next.js, React Native, Expo, Go, Convex, Prisma, PostgreSQL och Supabase.",
  education: [
    {
      place: "Linköpings universitet",
      detail:
        "Industriell ekonomi, 2026–2031. Femårigt program i teknik, management och ekonomi. Läser nu linjär algebra, envariabelanalys och industriell ekonomi.",
    },
    {
      place: "NEG",
      detail:
        "Naturvetenskapsprogrammet, 2021–2024. Vänskapspriset. Gymnasiearbete om AI och etik.",
    },
  ],
  lookingFor:
    "Deltid på omkring 10–20 timmar i veckan, sommarjobb och praktik. Linköping eller distans under terminen, med Nyköping i första hand på sommaren. Fullstack och mobil, över hela produkten.",
  outside:
    "Brädspel, facklitteratur, vattenskidor på sommaren och segling. Vill engagera mig mer i LiU Water and Wind.",
  certificates: [
    "B-körkort",
    "Förarintyg",
    "Seglingsledarintyg",
    "Drönarcertifikat för drönare upp till 25 kg",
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

export const locales = ["en", "sv"] as const satisfies readonly Locale[];

/** Phone number for the CV PDF only. Do not render this in HTML. */
export const pdfOnly = {
  phone: "+46 70 545 31 10",
};
