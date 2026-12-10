import { todo, todoMd } from "./todo.ts";
import type { Project } from "./types.ts";

const projectsByIdData = {
  lumo: {
    id: "lumo",
    name: { en: "Lumo", sv: "Lumo" },
    shortLine: {
      en: "AI-assisted studying. In production.",
      sv: "AI-stöd för plugg. I produktion.",
    },
    longDesc: {
      en: "AI-assisted studying with course rooms, PDF problem extraction, and chat help. Built for how I actually study.\n\nTODO",
      sv: "AI-stöd för plugg med kursrum, PDF-uppgiftsextraktion och chatthjälp. Byggd för hur jag faktiskt pluggar.\n\nTODO",
    },
    role: {
      en: "Creator and developer",
      sv: "Skapare och utvecklare",
    },
    period: { en: "2026–present", sv: "2026–nu" },
    status: "live",
    url: "https://lumo.hawaiidev.sh",
    image: "/projects/lumo.png",
    stack: [],
  },
  "veckans-200": {
    id: "veckans-200",
    name: { en: "Veckans 200", sv: "Veckans 200" },
    shortLine: {
      en: "Weekly grocery offers and a shopping list. In production on iOS.",
      sv: "Veckans materbjudanden och en inköpslista. I produktion på iOS.",
    },
    longDesc: {
      en: "Weekly grocery offers and a shared shopping list across Swedish chains. Built through Bene IT AB.\n\nTODO",
      sv: "Veckans materbjudanden och en delad inköpslista över svenska kedjor. Byggs genom Bene IT AB.\n\nTODO",
    },
    role: {
      en: "CEO, CTO and co-owner at Bene IT AB",
      sv: "VD, CTO och delägare på Bene IT AB",
    },
    period: { en: "2024–present", sv: "2024–nu" },
    status: "live",
    url: "https://veckans200.se",
    stack: [],
  },
  "i-sektionen": {
    id: "i-sektionen",
    name: {
      en: "I-sektionen rewrite",
      sv: "Omskrivning av I-sektionen",
    },
    shortLine: {
      en: "Rewrite of the websites and servers with the web group. Still in progress.",
      sv: "Omskrivning av webbplatserna och servrarna med webbgruppen. Fortfarande pågår.",
    },
    longDesc: {
      en: "Main developer on the rewrite of I-sektionen’s websites and servers with the web group.\n\nTODO",
      sv: "Huvudutvecklare i omskrivningen av I-sektionens webbplatser och servrar med webbgruppen.\n\nTODO",
    },
    role: {
      en: "Web group, main developer on the rewrite",
      sv: "Webbgrupp, huvudutvecklare för omskrivningen",
    },
    period: { en: "2026–present", sv: "2026–nu" },
    status: "development",
    url: "https://i-portalen.se",
    image: "/projects/i-sektionen.png",
    stack: [],
  },
  "student-bostader": {
    id: "student-bostader",
    name: { en: "Student-bostader", sv: "Student-bostader" },
    shortLine: {
      en: "Early student-housing search. No public site yet.",
      sv: "Tidigt arbete på en söktjänst för studentbostäder. Ingen publik sida ännu.",
    },
    longDesc: {
      en: "Student housing search with filtering and map context. Early work, no public site yet.\n\nTODO",
      sv: "Söktjänst för studentbostäder med filtrering och kartkontext. Tidigt arbete, ingen publik sida ännu.\n\nTODO",
    },
    role: todo,
    period: { en: "In progress", sv: "Pågår" },
    status: "development",
    url: "https://github.com/Hawaii66/student-bostader",
    stack: [],
  },
  "enskilda-killer": {
    id: "enskilda-killer",
    name: { en: "Enskilda Killer", sv: "Enskilda Killer" },
    shortLine: {
      en: "School event site, still maintained, with about 400–500 people a year.",
      sv: "Eventsida för skolan, fortfarande underhållen, med omkring 400–500 personer om året.",
    },
    longDesc: {
      en: "School event platform still used each year by about 400–500 people. I keep maintaining it.\n\nTODO",
      sv: "Eventplattform för skolan som fortfarande används varje år av omkring 400–500 personer. Jag underhåller den.\n\nTODO",
    },
    role: {
      en: "Event coordinator and developer, still maintaining the site",
      sv: "Eventsamordnare och utvecklare, underhåller fortfarande sidan",
    },
    period: { en: "2022–present", sv: "2022–nu" },
    status: "live",
    url: "https://enskildakiller.se",
    stack: [],
  },
  hawaiidev: {
    id: "hawaiidev",
    name: { en: "hawaiidev", sv: "hawaiidev" },
    shortLine: todo,
    longDesc: todoMd,
    role: todo,
    period: { en: "Dec 2026–Jan 2027", sv: "dec 2026–jan 2027" },
    status: "live",
    url: "https://hawaiidev.sh",
    stack: [],
  },
  sebastianahlman: {
    id: "sebastianahlman",
    name: { en: "sebastianahlman.se", sv: "sebastianahlman.se" },
    shortLine: todo,
    longDesc: todoMd,
    role: todo,
    period: { en: "Dec 2026–Jan 2027", sv: "dec 2026–jan 2027" },
    status: "live",
    url: "https://sebastianahlman.se",
    stack: [],
  },
  timewell: {
    id: "timewell",
    name: { en: "TimeWell", sv: "TimeWell" },
    shortLine: {
      en: "Lead developer at LearningWell.",
      sv: "Huvudutvecklare på LearningWell.",
    },
    longDesc: todoMd,
    role: {
      en: "TimeWell lead developer",
      sv: "Huvudutvecklare för TimeWell",
    },
    period: { en: "2022–2024", sv: "2022–2024" },
    status: "archived",
    stack: [],
  },
  akroken: {
    id: "akroken",
    name: { en: "Åkroken", sv: "Åkroken" },
    shortLine: {
      en: "AR app developer at LearningWell.",
      sv: "AR-apputvecklare på LearningWell.",
    },
    longDesc: todoMd,
    role: {
      en: "Åkroken AR developer",
      sv: "Utvecklare för AR-appen Åkroken",
    },
    period: { en: "2022–2024", sv: "2022–2024" },
    status: "archived",
    stack: [],
  },
  reelly: {
    id: "reelly",
    name: { en: "Reelly", sv: "Reelly" },
    shortLine: {
      en: "CTO and co-founder, company ended.",
      sv: "CTO och medgrundare, bolaget avslutat.",
    },
    longDesc: todoMd,
    role: {
      en: "CTO and co-founder",
      sv: "CTO och medgrundare",
    },
    period: { en: "2024–2025", sv: "2024–2025" },
    status: "archived",
    stack: [],
  },
} satisfies Record<string, Project>;

export type ProjectId = keyof typeof projectsByIdData;

export const projectsById: Record<ProjectId, Project> = projectsByIdData;

export const projects: Project[] = Object.values(projectsById);

/** Project ids shown on sebastianahlman CV / projects list. */
export const siteProjectIds: ProjectId[] = [
  "lumo",
  "veckans-200",
  "i-sektionen",
  "enskilda-killer",
  "student-bostader",
  "hawaiidev",
  "sebastianahlman",
];

/** Project ids on the hawaiidev.sh projects rail. */
export const hawaiidevRailIds: ProjectId[] = [
  "lumo",
  "veckans-200",
  "i-sektionen",
  "student-bostader",
  "enskilda-killer",
  "hawaiidev",
  "sebastianahlman",
];

export type OrbitEntry = {
  id: ProjectId | "beneit" | "iportalen";
  /** Short label used in the hero orbit. */
  name: string;
  href: string;
  line: { en: string; sv: string };
  image?: string;
};

/** Hero orbit entries (shared English display names). */
export const orbitEntries: OrbitEntry[] = [
  {
    id: "lumo",
    name: "lumo",
    href: "https://hawaiidev.sh/projects/lumo",
    line: {
      en: "In production.",
      sv: "I produktion.",
    },
    image: "/projects/lumo.png",
  },
  {
    id: "enskilda-killer",
    name: "enskildakiller",
    href: "https://hawaiidev.sh/projects/enskilda-killer",
    line: {
      en: "School event site, still maintained.",
      sv: "Eventsida för skolan, fortfarande underhållen.",
    },
  },
  {
    id: "veckans-200",
    name: "veckans200",
    href: "https://hawaiidev.sh/projects/veckans-200",
    line: {
      en: "Weekly grocery offers and a shopping list. In production on iOS.",
      sv: "Veckans materbjudanden och en inköpslista. I produktion på iOS.",
    },
  },
  {
    id: "sebastianahlman",
    name: "sebastianahlman",
    href: "https://sebastianahlman.se",
    line: todo,
  },
  {
    id: "hawaiidev",
    name: "hawaiidev",
    href: "https://hawaiidev.sh",
    line: todo,
  },
  {
    id: "beneit",
    name: "beneit",
    href: "https://hawaiidev.sh/projects",
    line: {
      en: "Bene IT AB.",
      sv: "Bene IT AB.",
    },
  },
  {
    id: "iportalen",
    name: "iportalen",
    href: "https://i-portalen.se",
    line: {
      en: "I-sektionen portal. Rewrite in progress.",
      sv: "I-sektionens portal. Omskrivning pågår.",
    },
    image: "/projects/i-sektionen.png",
  },
];

export const projectsIndex = "https://hawaiidev.sh/projects";

export const caseStudyBase = "https://hawaiidev.sh/projects";

export function caseStudyHref(id: string): string {
  return `${caseStudyBase}/${id}`;
}

export const statusLabel: Record<
  Project["status"],
  { en: string; sv: string }
> = {
  live: { en: "Live", sv: "Live" },
  development: { en: "Under development", sv: "Under utveckling" },
  archived: { en: "Archived", sv: "Arkiverad" },
};
