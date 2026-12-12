import type { Localized } from "./types.ts";

export const skip: Localized = {
  en: "Skip to content",
  sv: "Hoppa till innehållet",
};

export const navLabel: Localized = {
  en: "Site",
  sv: "Webbplats",
};

export const githubLabel: Localized = {
  en: "GitHub",
  sv: "GitHub",
};

export const hawaiidevLabel: Localized = {
  en: "hawaiidev.sh",
  sv: "hawaiidev.sh",
};

export const cvLabel: Localized = {
  en: "CV",
  sv: "CV",
};

export const cvDownloadLabel: Localized = {
  en: "Download CV, PDF",
  sv: "Ladda ner CV, PDF",
};

export const downloadPdf: Localized = {
  en: "Download PDF",
  sv: "Ladda ner PDF",
};

export const contactLabel: Localized = {
  en: "Contact",
  sv: "Kontakt",
};

export const devWorkLabel: Localized = {
  en: "Projects and development work",
  sv: "Projekt och utvecklingsarbete",
};

export const allProjectsLabel: Localized = {
  en: "All projects →",
  sv: "Alla projekt →",
};

export const notFoundTitle: Localized = {
  en: "Page not found",
  sv: "Sidan hittades inte",
};

export const notFoundBack: Localized = {
  en: "Back home",
  sv: "Till startsidan",
};

export const headings = {
  about: { en: "About", sv: "Om" },
  now: { en: "Right now", sv: "Just nu" },
  experience: { en: "Experience", sv: "Erfarenhet" },
  technical: { en: "Technical", sv: "Tekniskt" },
  other: { en: "Other", sv: "Övrigt" },
  projects: { en: "Projects", sv: "Projekt" },
  skills: { en: "Skills", sv: "Kunskaper" },
  education: { en: "Education", sv: "Utbildning" },
  looking: { en: "Looking for", sv: "Söker" },
  outside: { en: "Outside work", sv: "Vid sidan av" },
  certificates: { en: "Certificates", sv: "Intyg" },
  beyond: { en: "Also", sv: "Också" },
  contact: { en: "Contact", sv: "Kontakt" },
  languages: { en: "Languages", sv: "Språk" },
} as const satisfies Record<string, Localized>;

export const hawaiidevUi = {
  brandAt: "@",
  brand: "hawaiidev",
  tagline: "First-year student @ LiU",
  program: "MSc in Industrial Engineering and Management",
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
  scrollLabel: "Scroll",
  stackHeading: "Tech stack",
  readMoreLabel: "Read more",
  visitLabel: "Visit",
} as const;
