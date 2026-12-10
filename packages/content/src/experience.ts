import { caseStudyHref, projectsById } from "./projects.ts";
import { todo } from "./todo.ts";
import type { Locale, Localized, Role, RoleLink, TimelineEntry } from "./types.ts";

type LocalizedRole = {
  org: string;
  role: Localized;
  href?: string;
  links?: Array<{ label: Localized; href: string }>;
  period: Localized;
  image?: string;
  imageAlt?: Localized;
};

const technicalRoles: LocalizedRole[] = [
  {
    org: "I-sektionen",
    role: {
      en: "Web group, main developer on the rewrite",
      sv: "Webbgrupp, huvudutvecklare för omskrivningen",
    },
    href: caseStudyHref("i-sektionen"),
    period: { en: "2026–present", sv: "2026–nu" },
    image: "/projects/i-sektionen.png",
    imageAlt: {
      en: "LiU building at Linköping University",
      sv: "LiU-byggnad vid Linköpings universitet",
    },
  },
  {
    org: "hawaiidev",
    role: todo,
    href: "https://hawaiidev.sh",
    period: { en: "Dec 2026–Jan 2027", sv: "dec 2026–jan 2027" },
  },
  {
    org: "sebastianahlman.se",
    role: todo,
    href: "https://sebastianahlman.se",
    period: { en: "Dec 2026–Jan 2027", sv: "dec 2026–jan 2027" },
  },
  {
    org: "Bene IT AB",
    role: {
      en: "CEO, CTO and co-owner, building Veckans 200",
      sv: "VD, CTO och delägare, bygger Veckans 200",
    },
    href: "https://hawaiidev.sh/projects",
    period: { en: "2024–present", sv: "2024–nu" },
  },
  {
    org: "LearningWell",
    role: {
      en: "TimeWell lead developer, Åkroken AR developer",
      sv: "Huvudutvecklare för TimeWell, utvecklare för AR-appen Åkroken",
    },
    period: { en: "2022–2024", sv: "2022–2024" },
    links: [
      {
        label: {
          en: "TimeWell lead developer",
          sv: "Huvudutvecklare för TimeWell",
        },
        href: caseStudyHref("timewell"),
      },
      {
        label: {
          en: "Åkroken AR developer",
          sv: "Utvecklare för AR-appen Åkroken",
        },
        href: caseStudyHref("akroken"),
      },
    ],
  },
  {
    org: "Enskilda Killer",
    role: {
      en: "Event coordinator and developer, still maintaining the site",
      sv: "Eventsamordnare och utvecklare, underhåller fortfarande sidan",
    },
    href: caseStudyHref("enskilda-killer"),
    period: { en: "2022–present", sv: "2022–nu" },
  },
];

const otherRoles: LocalizedRole[] = [
  {
    org: "Camfil",
    role: {
      en: "Production line worker in Trosa, summer 2026",
      sv: "Produktionsarbetare i Trosa, sommaren 2026",
    },
    period: { en: "Summer 2026", sv: "Sommaren 2026" },
  },
  {
    org: "SkiStar",
    role: {
      en: "Lift operator at Hundfjället and Tandådalen",
      sv: "Liftvärd på Hundfjället och Tandådalen",
    },
    period: { en: "Dec 2025–Apr 2026", sv: "dec 2025–apr 2026" },
  },
  {
    org: "SkiStar",
    role: {
      en: "Lift operator at Hundfjället and Tandådalen",
      sv: "Liftvärd på Hundfjället och Tandådalen",
    },
    period: { en: "Dec 2024–Apr 2025", sv: "dec 2024–apr 2025" },
  },
  {
    org: "NYSS",
    role: {
      en: "Sailing instructor and summer camp leader",
      sv: "Seglingsinstruktör och lägerledare",
    },
    period: { en: "2020–present", sv: "2020–nu" },
  },
];

function resolveRole(role: LocalizedRole, locale: Locale): Role {
  const links: RoleLink[] | undefined = role.links?.map((link) => ({
    label: link.label[locale],
    href: link.href,
  }));
  return {
    org: role.org,
    role: role.role[locale],
    href: role.href,
    links,
    period: role.period[locale],
    image: role.image,
    imageAlt: role.imageAlt?.[locale],
  };
}

export function experienceFor(locale: Locale): {
  technical: Role[];
  other: Role[];
} {
  return {
    technical: technicalRoles.map((role) => resolveRole(role, locale)),
    other: otherRoles.map((role) => resolveRole(role, locale)),
  };
}

type TimelineDef = {
  id: string;
  groupId?: string;
  title: Localized;
  detail: Localized;
  period: Localized;
  href?: string;
  links?: Array<{ label: Localized; href: string }>;
  image?: string;
  imageAlt: Localized;
};

const timelineDefs: TimelineDef[] = [
  {
    id: "lumo",
    groupId: "projects",
    title: projectsById.lumo.name,
    detail: projectsById.lumo.shortLine,
    period: projectsById.lumo.period,
    href: caseStudyHref("lumo"),
    image: projectsById.lumo.image,
    imageAlt: { en: "Lumo mark", sv: "Lumomärke" },
  },
  {
    id: "hawaiidev",
    title: projectsById.hawaiidev.name,
    detail: projectsById.hawaiidev.shortLine,
    period: projectsById.hawaiidev.period,
    href: projectsById.hawaiidev.url,
    imageAlt: todo,
  },
  {
    id: "sebastianahlman",
    title: projectsById.sebastianahlman.name,
    detail: projectsById.sebastianahlman.shortLine,
    period: projectsById.sebastianahlman.period,
    href: projectsById.sebastianahlman.url,
    imageAlt: todo,
  },
  {
    id: "i-sektionen",
    title: { en: "I-sektionen", sv: "I-sektionen" },
    detail: {
      en: "Web group, main developer on the rewrite",
      sv: "Webbgrupp, huvudutvecklare för omskrivningen",
    },
    period: { en: "2026–present", sv: "2026–nu" },
    href: caseStudyHref("i-sektionen"),
    image: "/projects/i-sektionen.png",
    imageAlt: {
      en: "LiU building at Linköping University",
      sv: "LiU-byggnad vid Linköpings universitet",
    },
  },
  {
    id: "studying",
    title: {
      en: "Linköping University",
      sv: "Linköpings universitet",
    },
    detail: {
      en: "Industrial Engineering and Management, year 1.",
      sv: "Industriell ekonomi, år 1.",
    },
    period: { en: "2026–present", sv: "2026–nu" },
    image: "/features/industriell-ekonomi.png",
    imageAlt: {
      en: "Industriell ekonomi seal at Linköping University",
      sv: "Sigill för industriell ekonomi vid Linköpings universitet",
    },
  },
  {
    id: "student-bostader",
    title: projectsById["student-bostader"].name,
    detail: projectsById["student-bostader"].shortLine,
    period: projectsById["student-bostader"].period,
    href: projectsById["student-bostader"].url,
    imageAlt: {
      en: "Student-bostader",
      sv: "Student-bostader",
    },
  },
  {
    id: "camfil",
    title: { en: "Camfil", sv: "Camfil" },
    detail: {
      en: "Production line worker in Trosa",
      sv: "Produktionsarbetare i Trosa",
    },
    period: { en: "Summer 2026", sv: "Sommaren 2026" },
    imageAlt: { en: "Camfil", sv: "Camfil" },
  },
  {
    id: "skistar-2025",
    title: { en: "SkiStar", sv: "SkiStar" },
    detail: {
      en: "Lift operator at Hundfjället and Tandådalen",
      sv: "Liftvärd på Hundfjället och Tandådalen",
    },
    period: { en: "Dec 2025–Apr 2026", sv: "dec 2025–apr 2026" },
    imageAlt: { en: "SkiStar", sv: "SkiStar" },
  },
  {
    id: "veckans-200",
    title: projectsById["veckans-200"].name,
    detail: projectsById["veckans-200"].shortLine,
    period: projectsById["veckans-200"].period,
    href: caseStudyHref("veckans-200"),
    imageAlt: { en: "Veckans 200", sv: "Veckans 200" },
  },
  {
    id: "skistar-2024",
    title: { en: "SkiStar", sv: "SkiStar" },
    detail: {
      en: "Lift operator at Hundfjället and Tandådalen",
      sv: "Liftvärd på Hundfjället och Tandådalen",
    },
    period: { en: "Dec 2024–Apr 2025", sv: "dec 2024–apr 2025" },
    imageAlt: { en: "SkiStar", sv: "SkiStar" },
  },
  {
    id: "reelly",
    title: projectsById.reelly.name,
    detail: projectsById.reelly.shortLine,
    period: projectsById.reelly.period,
    href: caseStudyHref("reelly"),
    imageAlt: { en: "Reelly", sv: "Reelly" },
  },
  {
    id: "learningwell",
    title: { en: "LearningWell", sv: "LearningWell" },
    detail: {
      en: "TimeWell lead developer, Åkroken AR developer",
      sv: "Huvudutvecklare för TimeWell, utvecklare för AR-appen Åkroken",
    },
    period: { en: "2022–2024", sv: "2022–2024" },
    links: [
      {
        label: {
          en: "TimeWell lead developer",
          sv: "Huvudutvecklare för TimeWell",
        },
        href: caseStudyHref("timewell"),
      },
      {
        label: {
          en: "Åkroken AR developer",
          sv: "Utvecklare för AR-appen Åkroken",
        },
        href: caseStudyHref("akroken"),
      },
    ],
    imageAlt: { en: "LearningWell", sv: "LearningWell" },
  },
  {
    id: "enskilda-killer",
    title: projectsById["enskilda-killer"].name,
    detail: {
      en: "Event coordinator and developer. School event site, still maintained, with about 400–500 people a year.",
      sv: "Eventsamordnare och utvecklare. Eventsida för skolan, fortfarande underhållen, med omkring 400–500 personer om året.",
    },
    period: projectsById["enskilda-killer"].period,
    href: caseStudyHref("enskilda-killer"),
    imageAlt: { en: "Enskilda Killer", sv: "Enskilda Killer" },
  },
  {
    id: "nyss",
    title: { en: "NYSS", sv: "NYSS" },
    detail: {
      en: "Sailing instructor and summer camp leader",
      sv: "Seglingsinstruktör och lägerledare",
    },
    period: { en: "2020–present", sv: "2020–nu" },
    imageAlt: { en: "NYSS", sv: "NYSS" },
  },
];

export function timelineFor(locale: Locale): TimelineEntry[] {
  return timelineDefs.map((entry) => ({
    id: entry.id,
    groupId: entry.groupId,
    title: entry.title[locale],
    detail: entry.detail[locale],
    period: entry.period[locale],
    href: entry.href,
    links: entry.links?.map((link) => ({
      label: link.label[locale],
      href: link.href,
    })),
    image: entry.image,
    imageAlt: entry.imageAlt[locale],
  }));
}
