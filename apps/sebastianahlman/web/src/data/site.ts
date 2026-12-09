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
};

export type SiteContent = {
  name: string;
  intro: string;
  hero: string;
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
  about: string[];
  now: string[];
  experience: {
    technical: Role[];
    other: Role[];
  };
  projects: Project[];
  projectsIndex: string;
  skills: string;
  education: Array<{ place: string; detail: string }>;
  lookingFor: string;
  outside: string;
  certificates: string[];
  languages: Array<{ name: string; level: string }>;
};

const english: SiteContent = {
  name: "Sebastian Ahlman",
  intro: "Industrial engineering student and developer",
  hero: "Industrial engineering student at Linköping University and developer",
  description:
    "Industrial engineering student at Linköping University and developer.",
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
  about: [
    "I chose industrial engineering and management because the useful problems sit between a product and the organisation around it: what to build, what it costs, and whether it holds together. At Linköping University I am starting with maths and economics.",
    "I like working across a whole product. The interface, the data, and what happens after release are one job, and the result gets worse when they are handed off in pieces.",
    "I co-own Bene IT AB. The company, the product, and the decisions after it ships stay in the same place.",
  ],
  now: [
    "Industrial Engineering and Management at Linköping University",
    "Main developer in the I-sektionen web group",
    "Lumo, in production",
    "Veckans 200, in production",
  ],
  experience: {
    technical: [
      {
        org: "I-sektionen",
        role: "Web group, main developer",
        href: "https://hawaiidev.sh/projects/i-sektionen",
      },
      {
        org: "Bene IT AB",
        role: "CEO, CTO and co-owner",
        href: "https://hawaiidev.sh/projects",
      },
      {
        org: "Reelly",
        role: "CTO and co-founder, archived",
        href: "https://hawaiidev.sh/projects/reelly",
      },
      {
        org: "LearningWell",
        role: "TimeWell lead developer, Åkroken developer",
        links: [
          {
            label: "TimeWell lead developer",
            href: "https://hawaiidev.sh/projects/timewell",
          },
          {
            label: "Åkroken developer",
            href: "https://hawaiidev.sh/projects/akroken",
          },
        ],
      },
      {
        org: "Enskilda Killer",
        role: "Event coordinator and developer",
        href: "https://hawaiidev.sh/projects/enskilda-killer",
      },
    ],
    other: [
      { org: "Camfil", role: "Production line worker" },
      { org: "SkiStar", role: "Lift operator, two seasons" },
      {
        org: "NYSS",
        role: "Sailing instructor and summer camp leader",
      },
    ],
  },
  projects: [
    {
      name: "Lumo",
      line: "In production.",
      href: "https://hawaiidev.sh/projects/lumo",
    },
    {
      name: "Veckans 200",
      line: "Weekly grocery offers and a shopping list. In production.",
      href: "https://hawaiidev.sh/projects/veckans-200",
    },
    {
      name: "I-sektionen rewrite",
      line: "A rewrite of the I-sektionen websites.",
      href: "https://hawaiidev.sh/projects/i-sektionen",
    },
    {
      name: "Enskilda Killer",
      line: "School event site, still maintained.",
      href: "https://hawaiidev.sh/projects/enskilda-killer",
    },
  ],
  projectsIndex: "https://hawaiidev.sh/projects",
  skills:
    "Works with TypeScript, React, Go, Next.js, React Native, and Supabase.",
  education: [
    {
      place: "Linköping University",
      detail:
        "Industrial Engineering and Management, 2026–2031. Focused on maths and economics.",
    },
    {
      place: "NEG",
      detail: "Naturvetenskap. Vänskapspriset.",
    },
  ],
  lookingFor:
    "Part-time work of 10–20 hours a week, summer jobs, and internships. Linköping or remote, with Nyköping preferred in summer.",
  outside:
    "Board games, non-fiction, water skiing, LiU Water and Wind, and sailing.",
  certificates: [
    "B licence",
    "Boat licence",
    "Sailing leadership certificate",
    "Drone pilot certificate",
  ],
  languages: [
    { name: "Swedish", level: "native" },
    { name: "English", level: "fluent" },
  ],
};

const swedish: SiteContent = {
  name: "Sebastian Ahlman",
  intro: "Student inom industriell ekonomi och utvecklare",
  hero: "Student inom industriell ekonomi vid Linköpings universitet och utvecklare",
  description:
    "Student inom industriell ekonomi vid Linköpings universitet och utvecklare.",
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
  about: [
    "Jag valde industriell ekonomi för att de meningsfulla problemen sitter mellan en produkt och organisationen runt den: vad som ska byggas, vad det kostar och om det håller ihop. På Linköpings universitet börjar jag med matematik och ekonomi.",
    "Jag gillar att arbeta med en hel produkt. Gränssnittet, datan och det som händer efter lansering är ett jobb, och resultatet blir sämre när de delas upp.",
    "Jag är delägare i Bene IT AB. Bolaget, produkten och besluten efter att den har skeppats stannar på samma ställe.",
  ],
  now: [
    "Industriell ekonomi vid Linköpings universitet",
    "Huvudutvecklare i I-sektionens webbgrupp",
    "Lumo, i produktion",
    "Veckans 200, i produktion",
  ],
  experience: {
    technical: [
      {
        org: "I-sektionen",
        role: "Webbgrupp, huvudutvecklare",
        href: "https://hawaiidev.sh/projects/i-sektionen",
      },
      {
        org: "Bene IT AB",
        role: "VD, CTO och delägare",
        href: "https://hawaiidev.sh/projects",
      },
      {
        org: "Reelly",
        role: "CTO och medgrundare, arkiverat",
        href: "https://hawaiidev.sh/projects/reelly",
      },
      {
        org: "LearningWell",
        role: "Huvudutvecklare för TimeWell, utvecklare för Åkroken",
        links: [
          {
            label: "Huvudutvecklare för TimeWell",
            href: "https://hawaiidev.sh/projects/timewell",
          },
          {
            label: "Utvecklare för Åkroken",
            href: "https://hawaiidev.sh/projects/akroken",
          },
        ],
      },
      {
        org: "Enskilda Killer",
        role: "Eventsamordnare och utvecklare",
        href: "https://hawaiidev.sh/projects/enskilda-killer",
      },
    ],
    other: [
      { org: "Camfil", role: "Produktionsarbetare" },
      { org: "SkiStar", role: "Liftvärd, två säsonger" },
      { org: "NYSS", role: "Seglingsinstruktör och lägerledare" },
    ],
  },
  projects: [
    {
      name: "Lumo",
      line: "I produktion.",
      href: "https://hawaiidev.sh/projects/lumo",
    },
    {
      name: "Veckans 200",
      line: "Veckans materbjudanden och en inköpslista. I produktion.",
      href: "https://hawaiidev.sh/projects/veckans-200",
    },
    {
      name: "Omskrivning av I-sektionen",
      line: "En omskrivning av I-sektionens webbplatser.",
      href: "https://hawaiidev.sh/projects/i-sektionen",
    },
    {
      name: "Enskilda Killer",
      line: "Eventsidan för skolan, fortfarande underhållen.",
      href: "https://hawaiidev.sh/projects/enskilda-killer",
    },
  ],
  projectsIndex: "https://hawaiidev.sh/projects",
  skills:
    "Arbetar med TypeScript, React, Go, Next.js, React Native och Supabase.",
  education: [
    {
      place: "Linköpings universitet",
      detail:
        "Industriell ekonomi, 2026–2031. Inriktning mot matematik och ekonomi.",
    },
    {
      place: "NEG",
      detail: "Naturvetenskap. Vänskapspriset.",
    },
  ],
  lookingFor:
    "Deltid på 10–20 timmar i veckan, sommarjobb och praktik. Linköping eller distans, med Nyköping i första hand på sommaren.",
  outside:
    "Brädspel, facklitteratur, vattenskidor, LiU Water and Wind och segling.",
  certificates: [
    "B-körkort",
    "Förarintyg",
    "Seglingsledarintyg",
    "Drönarcertifikat",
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
