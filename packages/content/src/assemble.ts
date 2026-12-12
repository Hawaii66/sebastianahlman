import { experienceFor, timelineFor } from "./experience.ts";
import {
  about,
  builds,
  certificatesFor,
  description,
  displatesFor,
  educationFor,
  galleryLabel,
  hero,
  intro,
  languagesFor,
  lookingFor,
  loveOfGame,
  outside,
  outsideBadgesFor,
  person,
  portraitAlt,
  quote,
  roleLine,
} from "./general.ts";
import { nowFor } from "./now.ts";
import {
  caseStudyHref,
  orbitEntries,
  projectsById,
  projectsIndex,
  siteProjectIds,
  statusLabel,
  hawaiidevRailIds,
  type ProjectId,
} from "./projects.ts";
import { buildSkillBento, skillsLine } from "./skills.ts";
import type {
  HawaiidevProject,
  HawaiidevSite,
  Locale,
  SiteContent,
  SiteProject,
} from "./types.ts";
import * as ui from "./ui.ts";

function projectImageAlt(id: ProjectId, locale: Locale): string {
  const project = projectsById[id];
  if (project.image) {
    return `${project.name[locale]}`;
  }
  return project.name[locale];
}

const directSiteHrefs = new Set<ProjectId>([
  "student-bostader",
  "hawaiidev",
  "sebastianahlman",
]);

function siteProjectFromId(id: ProjectId, locale: Locale): SiteProject {
  const project = projectsById[id];
  return {
    name: project.name[locale],
    line: project.shortLine[locale],
    href: directSiteHrefs.has(id)
      ? (project.url ?? caseStudyHref(id))
      : caseStudyHref(id),
    image: project.image,
    imageAlt: project.image ? projectImageAlt(id, locale) : undefined,
    period: project.period[locale],
  };
}

function headingsFor(locale: Locale): SiteContent["headings"] {
  return {
    about: ui.headings.about[locale],
    now: ui.headings.now[locale],
    experience: ui.headings.experience[locale],
    technical: ui.headings.technical[locale],
    other: ui.headings.other[locale],
    projects: ui.headings.projects[locale],
    skills: ui.headings.skills[locale],
    education: ui.headings.education[locale],
    looking: ui.headings.looking[locale],
    outside: ui.headings.outside[locale],
    certificates: ui.headings.certificates[locale],
    beyond: ui.headings.beyond[locale],
    contact: ui.headings.contact[locale],
    languages: ui.headings.languages[locale],
  };
}

export function buildSiteContent(locale: Locale): SiteContent {
  return {
    name: person.name,
    intro: intro[locale],
    hero: hero[locale],
    role: roleLine[locale],
    builds: builds[locale],
    description: description[locale],
    portraitAlt: portraitAlt[locale],
    skip: ui.skip[locale],
    navLabel: ui.navLabel[locale],
    email: person.email,
    github: person.github,
    githubLabel: ui.githubLabel[locale],
    hawaiidev: person.hawaiidev,
    hawaiidevLabel: ui.hawaiidevLabel[locale],
    cvLabel: ui.cvLabel[locale],
    cvDownloadLabel: ui.cvDownloadLabel[locale],
    downloadPdf: ui.downloadPdf[locale],
    contactLabel: ui.contactLabel[locale],
    devWorkLabel: ui.devWorkLabel[locale],
    allProjectsLabel: ui.allProjectsLabel[locale],
    notFoundTitle: ui.notFoundTitle[locale],
    notFoundBack: ui.notFoundBack[locale],
    headings: headingsFor(locale),
    about: about[locale],
    now: nowFor(locale),
    experience: experienceFor(locale),
    projects: siteProjectIds.map((id) => siteProjectFromId(id, locale)),
    timeline: timelineFor(locale),
    orbit: orbitEntries.map((entry) => ({
      name: entry.name,
      line: entry.line[locale],
      href: entry.href,
      image: entry.image,
    })),
    projectsIndex,
    skills: skillsLine[locale],
    skillBento: buildSkillBento(locale, person.name),
    education: educationFor(locale),
    lookingFor: lookingFor[locale],
    outside: outside[locale],
    outsideBadges: outsideBadgesFor(locale),
    certificates: certificatesFor(locale),
    quote: { text: quote.text, attribution: quote.attribution },
    loveOfGame,
    displates: displatesFor(locale),
    galleryLabel: galleryLabel[locale],
    languages: languagesFor(locale),
  };
}

export const content: Record<Locale, SiteContent> = {
  en: buildSiteContent("en"),
  sv: buildSiteContent("sv"),
};

export function experienceTimeline(page: SiteContent) {
  return page.timeline;
}

export const locales = ["en", "sv"] as const satisfies readonly Locale[];

export function toHawaiidevProject(
  id: ProjectId,
  locale: Locale = "en",
): HawaiidevProject {
  const project = projectsById[id];
  return {
    id: project.id,
    name: project.name[locale],
    line: project.shortLine[locale],
    status: statusLabel[project.status][locale],
    statusKind: project.status,
    image: project.image,
    imageAlt: project.image
      ? projectImageAlt(id, locale)
      : project.name[locale],
    readMore: `/projects/${project.id}`,
    visit: project.url,
  };
}

export function hawaiidevProjects(locale: Locale = "en"): HawaiidevProject[] {
  return hawaiidevRailIds.map((id) => toHawaiidevProject(id, locale));
}

export const hawaiidevSite: HawaiidevSite = {
  name: person.name,
  brandAt: ui.hawaiidevUi.brandAt,
  brand: ui.hawaiidevUi.brand,
  tagline: ui.hawaiidevUi.tagline,
  program: ui.hawaiidevUi.program,
  role: roleLine.en,
  email: person.email,
  github: person.github,
  personal: person.personal,
  terrain: { ...ui.hawaiidevUi.terrain },
  balls: { ...ui.hawaiidevUi.balls },
  flow: { ...ui.hawaiidevUi.flow },
  projectsHeading: ui.hawaiidevUi.projectsHeading,
  loveOfGame,
  scrollLabel: ui.hawaiidevUi.scrollLabel,
  stackHeading: ui.hawaiidevUi.stackHeading,
  readMoreLabel: ui.hawaiidevUi.readMoreLabel,
  visitLabel: ui.hawaiidevUi.visitLabel,
};

export const hawaiidevSkillBento = buildSkillBento("en", person.name);
