import { gsap } from "gsap";
import { Observer } from "gsap/Observer";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import {
  skillsRevealHandleDelta,
  skillsRevealPrepare,
} from "./skills-reveal";

let pluginsReady = false;

function ensurePlugins() {
  if (pluginsReady || typeof window === "undefined") return;
  gsap.registerPlugin(Observer, ScrollToPlugin);
  pluginsReady = true;
}

const SECTION_SELECTOR = ".snap-panel";
const SCROLL_DURATION = 0.75;

function isSkillsPanel(panel: HTMLElement | undefined) {
  return Boolean(
    panel?.classList.contains("stack-section") || panel?.id === "skills",
  );
}

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function scrollToElement(
  target: Element | string | number,
  duration = SCROLL_DURATION,
) {
  ensurePlugins();
  return gsap.to(window, {
    duration: prefersReducedMotion() ? 0 : duration,
    scrollTo: { y: target, autoKill: false },
    ease: "power2.inOut",
    overwrite: "auto",
  });
}

function snapPanels(root: ParentNode = document) {
  return Array.from(root.querySelectorAll<HTMLElement>(SECTION_SELECTOR));
}

function centeredPanelIndex(panels: HTMLElement[]) {
  const mid = window.innerHeight * 0.5;
  let best = -1;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let index = 0; index < panels.length; index += 1) {
    const rect = panels[index]?.getBoundingClientRect();
    if (!rect) continue;
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) continue;
    const center = rect.top + rect.height / 2;
    const dist = Math.abs(center - mid);
    if (dist < bestDist) {
      bestDist = dist;
      best = index;
    }
  }
  return best;
}

let sectionSnapIndex = 0;

/** Keep snap index in sync when project timeline buttons jump. */
export function noteProjectJump(projectIndex: number) {
  const panels = snapPanels();
  const target = panels.find(
    (panel) =>
      panel.classList.contains("project-slide") &&
      panel.getAttribute("data-index") === String(projectIndex),
  );
  if (!target) return;
  const index = panels.indexOf(target);
  if (index >= 0) sectionSnapIndex = index;
}

/** Full-page snap across hero, terrain, projects, and stack. */
export function initSectionSnap(root: ParentNode = document) {
  ensurePlugins();
  if (prefersReducedMotion()) return () => {};

  let locked = false;
  let coolUntil = 0;
  const panels = () => snapPanels(root);
  const initial = centeredPanelIndex(panels());
  sectionSnapIndex = initial >= 0 ? initial : 0;

  const goto = (index: number, delta: number) => {
    const list = panels();
    const target = list[index];
    if (!target) return false;
    locked = true;
    sectionSnapIndex = index;
    coolUntil = performance.now() + 520;
    if (isSkillsPanel(target)) {
      skillsRevealPrepare(delta > 0 ? "above" : "below");
    }
    scrollToElement(target).eventCallback("onComplete", () => {
      locked = false;
      coolUntil = performance.now() + 280;
    });
    return true;
  };

  const handleDelta = (delta: number) => {
    if (locked) return true;
    const now = performance.now();
    if (now < coolUntil) return true;

    const list = panels();
    if (list.length === 0) return false;

    const centered = centeredPanelIndex(list);
    if (centered >= 0 && Math.abs(centered - sectionSnapIndex) > 1) {
      sectionSnapIndex = centered;
    }

    const current = list[sectionSnapIndex];
    if (isSkillsPanel(current) && skillsRevealHandleDelta(delta)) {
      coolUntil = performance.now() + 1750;
      return true;
    }

    const next = sectionSnapIndex + delta;
    if (next < 0 || next >= list.length) return true;
    return goto(next, delta);
  };

  const onWheel = (event: WheelEvent) => {
    if (event.ctrlKey) return;
    if (Math.abs(event.deltaY) < 10) return;
    event.preventDefault();
    if (locked || performance.now() < coolUntil) return;
    handleDelta(event.deltaY > 0 ? 1 : -1);
  };

  window.addEventListener("wheel", onWheel, { passive: false });

  const touch = Observer.create({
    target: window,
    type: "touch",
    tolerance: 30,
    preventDefault: true,
    onDown() {
      handleDelta(1);
    },
    onUp() {
      handleDelta(-1);
    },
  });

  return () => {
    window.removeEventListener("wheel", onWheel);
    touch.kill();
  };
}

export function initHeroMotion(root: ParentNode = document) {
  ensurePlugins();
  if (prefersReducedMotion()) return () => {};

  const copy = root.querySelector<HTMLElement>(".hero-copy");
  const art = root.querySelector<HTMLElement>(".hero-art");
  const tweens: gsap.core.Tween[] = [];

  if (copy) {
    gsap.set(copy, { opacity: 0, y: 14 });
    tweens.push(
      gsap.to(copy, {
        opacity: 1,
        y: 0,
        duration: 0.7,
        ease: "power2.out",
      }),
    );
  }

  if (art) {
    gsap.set(art, { opacity: 0 });
    tweens.push(
      gsap.to(art, {
        opacity: 1,
        duration: 0.9,
        delay: 0.18,
        ease: "power1.out",
      }),
    );
  }

  return () => {
    for (const tween of tweens) tween.kill();
  };
}

export function initTerrainPanMotion(root: ParentNode = document) {
  ensurePlugins();
  if (prefersReducedMotion()) return () => {};

  const icon = root.querySelector<HTMLElement>(".terrain-pan-icon");
  if (!icon) return () => {};

  gsap.set(icon, { opacity: 0.45, scale: 1, transformOrigin: "50% 50%" });
  const tween = gsap.to(icon, {
    opacity: 0.85,
    scale: 1.04,
    duration: 1.4,
    ease: "sine.inOut",
    yoyo: true,
    repeat: -1,
  });

  return () => tween.kill();
}

/** Boot all page animations. Add new scene inits here as the site grows. */
export function initSiteAnimations(root: ParentNode = document) {
  ensurePlugins();
  const cleanups = [
    initHeroMotion(root),
    initTerrainPanMotion(root),
    initSectionSnap(root),
  ];

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}

export { gsap };
