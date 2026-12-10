import {
  hawaiidevProjects,
  hawaiidevSite,
  hawaiidevSkillBento,
} from "@sebastianahlman/content";

export {
  type HawaiidevProject as Project,
  type HawaiidevProjectStatusKind as ProjectStatusKind,
  type SkillBento,
  type SkillCell,
  type SkillCellArea,
  type SkillItem,
} from "@sebastianahlman/content";

export const site = hawaiidevSite;
export const skillBento = hawaiidevSkillBento;
export const projects = hawaiidevProjects("en");
