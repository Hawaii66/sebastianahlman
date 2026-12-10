type SkillsRevealApi = {
  setRevealed: (open: boolean, immediate?: boolean) => void;
};

let api: SkillsRevealApi | null = null;
let open = false;

export function registerSkillsReveal(next: SkillsRevealApi | null) {
  api = next;
  if (next) next.setRevealed(open, true);
}

export function skillsRevealPrepare(enteringFrom: "above" | "below") {
  open = enteringFrom === "below";
  api?.setRevealed(open, true);
}

/** Returns true when the delta was used to scrub the skills reveal. */
export function skillsRevealHandleDelta(delta: number): boolean {
  if (!api) return false;
  if (delta > 0 && !open) {
    open = true;
    api.setRevealed(true);
    return true;
  }
  if (delta < 0 && open) {
    open = false;
    api.setRevealed(false);
    return true;
  }
  return false;
}
