import { projectsById } from "./projects.ts";
import { todo } from "./todo.ts";
import type { Locale, Localized, NowFeature } from "./types.ts";

type NowDef =
  | {
      kind: "feature";
      title: Localized;
      line: Localized;
      image?: string;
      imageAlt: Localized;
      mark?: boolean;
      href?: string;
    }
  | {
      kind: "project";
      projectId: keyof typeof projectsById;
      /** Optional feature image override (e.g. wider screenshot). */
      image?: string;
      imageAlt?: Localized;
      mark?: boolean;
    };

/** Right now: Industriell ekonomi, Lumo, Hawaiidev (replaces I-portalen). */
export const nowDefs: NowDef[] = [
  {
    kind: "feature",
    title: { en: "Industriell ekonomi", sv: "Industriell ekonomi" },
    line: {
      en: "Year 1 of Industrial Engineering and Management at Linköping University.",
      sv: "År 1 på industriell ekonomi vid Linköpings universitet.",
    },
    image: "/features/industriell-ekonomi.png",
    imageAlt: {
      en: "Industriell ekonomi seal at Linköping University",
      sv: "Sigill för industriell ekonomi vid Linköpings universitet",
    },
    mark: true,
  },
  {
    kind: "project",
    projectId: "lumo",
    image: "/features/lumo.jpg",
    imageAlt: {
      en: "Lumo product page",
      sv: "Produktsidan för Lumo",
    },
  },
  {
    kind: "project",
    projectId: "hawaiidev",
    imageAlt: todo,
  },
];

export function nowFor(locale: Locale): NowFeature[] {
  return nowDefs.map((def) => {
    if (def.kind === "feature") {
      return {
        title: def.title[locale],
        line: def.line[locale],
        image: def.image,
        imageAlt: def.imageAlt[locale],
        mark: def.mark,
        href: def.href,
      };
    }

    const project = projectsById[def.projectId];
    return {
      title: project.name[locale],
      line: project.shortLine[locale],
      image: def.image ?? project.image,
      imageAlt: (def.imageAlt ?? todo)[locale],
      mark: def.mark,
      href: project.url,
    };
  });
}
