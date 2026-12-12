export type Locale = "en" | "sv";

export type Localized = {
  en: string;
  sv: string;
};

export type StackItem = {
  text: string;
  icon?: string;
};

export type ProjectStatus = "live" | "development" | "archived";

export type Project = {
  id: string;
  name: Localized;
  shortLine: Localized;
  /** Markdown body. Extra case-study detail lives here. */
  longDesc: Localized;
  role: Localized;
  period: Localized;
  status: ProjectStatus;
  url?: string;
  image?: string;
  stack: StackItem[];
};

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

/** Locale-resolved project card used by sebastianahlman CV / orbit. */
export type SiteProject = {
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
  image?: string;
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
  notFoundTitle: string;
  notFoundBack: string;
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
  projects: SiteProject[];
  timeline: TimelineEntry[];
  orbit: SiteProject[];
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

export type HawaiidevProjectStatusKind = ProjectStatus;

export type HawaiidevProject = {
  id: string;
  name: string;
  line: string;
  status: string;
  statusKind: HawaiidevProjectStatusKind;
  image?: string;
  imageAlt: string;
  readMore?: string;
  visit?: string;
};

export type HawaiidevSite = {
  name: string;
  brandAt: string;
  brand: string;
  tagline: string;
  program: string;
  role: string;
  email: string;
  github: string;
  personal: string;
  terrain: { title: string; line: string };
  balls: { title: string; line: string };
  flow: { title: string; line: string };
  projectsHeading: string;
  loveOfGame: string;
  scrollLabel: string;
  stackHeading: string;
  readMoreLabel: string;
  visitLabel: string;
};
