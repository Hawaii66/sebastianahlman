import { useEffect, useRef } from "react";
import gsap from "gsap";
import type { IconName } from "tech-stack-icons";
import StackIcon from "tech-stack-icons";
import { registerSkillsReveal } from "../animations/skills-reveal";
import type { SkillBento, SkillCellArea } from "../data/site";
import "./skills-bento.css";

/** Clockwise from top-left around the 3×3 ring. Center name stays visible. */
const CLOCKWISE_ORDER: SkillCellArea[] = [
  "languages",
  "frontend",
  "mobile",
  "data",
  "tools",
  "services",
  "cloud",
  "backend",
];

type Props = {
  bento: SkillBento;
};

export default function SkillsBento({ bento }: Props) {
  const rootRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const cells = CLOCKWISE_ORDER.map((area) =>
      root.querySelector<HTMLElement>(`.skills-cell--${area}`),
    ).filter((el): el is HTMLElement => el !== null);

    if (cells.length === 0) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      gsap.set(cells, { clearProps: "all" });
      registerSkillsReveal(null);
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(cells, { autoAlpha: 0, y: 28, scale: 0.96 });

      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "power2.out" },
      });

      tl.to(cells, {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.55,
        stagger: 0.16,
      });

      registerSkillsReveal({
        setRevealed: (shouldOpen, immediate = false) => {
          if (immediate) {
            tl.pause();
            tl.progress(shouldOpen ? 1 : 0);
            return;
          }
          if (shouldOpen) {
            tl.play(0);
          } else {
            tl.reverse();
          }
        },
      });
    }, root);

    return () => {
      registerSkillsReveal(null);
      ctx.revert();
    };
  }, []);

  return (
    <ul className="skills-bento" ref={rootRef}>
      {bento.cells.map((cell) => (
        <li key={cell.area} className={`skills-cell skills-cell--${cell.area}`}>
          <h3 className="skills-cell-title">{cell.title}</h3>
          <ul className="skills-logos">
            {cell.items.map((item) => (
              <li key={item.name} className="skills-logo" title={item.name}>
                {item.logo ? (
                  <span className="skills-logo-icon">
                    <StackIcon name={item.logo as IconName} variant="dark" />
                  </span>
                ) : (
                  <span className="skills-logo-mark" aria-hidden="true">
                    {item.name.slice(0, 1)}
                  </span>
                )}
                <span className="skills-logo-name">{item.name}</span>
              </li>
            ))}
          </ul>
        </li>
      ))}
      <li className="skills-cell skills-cell--center" aria-hidden="true">
        <p className="skills-center-name">{bento.centerName}</p>
        <p className="skills-center-line">{bento.centerLine}</p>
      </li>
    </ul>
  );
}
