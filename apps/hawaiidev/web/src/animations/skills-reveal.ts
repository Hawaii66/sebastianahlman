type SkillsRevealApi = {
  setRevealed: (open: boolean, immediate?: boolean) => void;
};

let api: SkillsRevealApi | null = null;
let open = false;

export function registerSkillsReveal(next: SkillsRevealApi | null) {
  api = next;
  if (next) next.setRevealed(open, true);
}

/** Hide the stack while the page is scrolling in from above. */
export function skillsRevealArm() {
  open = false;
  api?.setRevealed(false, true);
}

/** Play the stack fade once that page is the one on screen. */
export function skillsRevealEnter() {
  open = true;
  api?.setRevealed(true);
}

/** Show the stack immediately when returning from the page below. */
export function skillsRevealShow() {
  open = true;
  api?.setRevealed(true, true);
}

/** Returns true when the delta was used to start the skills reveal. */
export function skillsRevealHandleDelta(delta: number): boolean {
  if (!api) return false;
  if (delta > 0 && !open) {
    skillsRevealEnter();
    return true;
  }
  return false;
}
