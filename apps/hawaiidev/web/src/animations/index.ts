import { gsap } from "gsap";
import { Observer } from "gsap/Observer";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import {
  skillsRevealArm,
  skillsRevealEnter,
  skillsRevealHandleDelta,
  skillsRevealShow,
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

/** Keep snap index in sync when the project timeline jumps. */
export function noteProjectJump(projectIndex: number | "header") {
  const panels = snapPanels();
  const target = panels.find((panel) => {
    if (projectIndex === "header") {
      return panel.classList.contains("projects-intro");
    }
    return (
      panel.classList.contains("project-slide") &&
      panel.getAttribute("data-index") === String(projectIndex)
    );
  });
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
      if (delta > 0) skillsRevealArm();
      else skillsRevealShow();
    }
    scrollToElement(target).eventCallback("onComplete", () => {
      locked = false;
      if (isSkillsPanel(target) && delta > 0) {
        skillsRevealEnter();
        coolUntil = performance.now() + 1700;
        return;
      }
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
  const identity = root.querySelector<HTMLElement>(".hero-flow-identity");
  const links = Array.from(
    root.querySelectorAll<HTMLElement>(".hero-flow-links a"),
  );
  const rule = root.querySelector<HTMLElement>(".hero-flow-rule");
  const art = root.querySelector<HTMLElement>(".hero-flow-art");
  const scroll = root.querySelector<HTMLElement>(".hero-scroll");
  const lines = Array.from(root.querySelectorAll<HTMLElement>(".hero-type"));
  const intro = document.documentElement.classList.contains("hero-intro");

  const reveal = () => {
    document.documentElement.classList.remove("hero-intro");
    if (identity) gsap.set(identity, { clearProps: "opacity" });
    if (links.length) gsap.set(links, { clearProps: "opacity,transform" });
    if (rule) gsap.set(rule, { clearProps: "opacity" });
    if (art) gsap.set(art, { clearProps: "opacity" });
    if (scroll) gsap.set(scroll, { clearProps: "opacity,transform" });
  };

  if (!intro || prefersReducedMotion()) {
    reveal();
    return () => {};
  }

  for (const line of lines) line.textContent = "";
  if (links.length) gsap.set(links, { y: -12 });
  if (scroll) gsap.set(scroll, { y: -6 });

  const tl = gsap.timeline({ delay: 0.05 });

  if (identity) {
    tl.to(identity, { opacity: 1, duration: 0.4, ease: "power2.out" });
  }

  tl.addLabel("type", identity ? "+=0.04" : 0);
  if (rule) tl.set(rule, { opacity: 1 }, "type");

  lines.forEach((line, index) => {
    const text = line.dataset.text ?? "";
    const state = { n: 0 };
    tl.to(
      state,
      {
        n: text.length,
        duration: Math.max(0.2, text.length * 0.011),
        ease: "none",
        onStart: () => line.classList.add("is-typing"),
        onUpdate: () => {
          line.textContent = text.slice(0, Math.round(state.n));
        },
        onComplete: () => {
          line.classList.remove("is-typing");
          line.textContent = text;
        },
      },
      index === 0 ? "type" : "+=0.05",
    );
    if (index === 1) tl.addLabel("msc", "<");
    if (index === 2) tl.addLabel("written", ">");
  });

  if (links.length) {
    tl.to(
      links,
      {
        opacity: 1,
        y: 0,
        duration: 0.4,
        stagger: 0.08,
        ease: "power2.out",
      },
      "type",
    );
  }

  if (art) {
    tl.to(art, { opacity: 1, duration: 0.65, ease: "power1.out" }, "msc+=0.75");
  }

  if (scroll) {
    tl.to(
      scroll,
      {
        opacity: 1,
        y: 0,
        duration: 0.55,
        ease: "power2.out",
        onStart: () => scroll.classList.add("is-shown"),
      },
      "written+=3",
    );
  }

  tl.eventCallback("onComplete", reveal);

  return () => {
    tl.kill();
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
