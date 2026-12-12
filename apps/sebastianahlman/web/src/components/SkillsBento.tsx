import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { IconName } from "tech-stack-icons";
import StackIcon from "tech-stack-icons";
import type { SkillBento, SkillCellArea } from "../data/site";
import "./skills-bento.css";

gsap.registerPlugin(ScrollTrigger);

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

const CELL_SCROLL_PX = 220;

type Props = {
  bento: SkillBento;
};

function useResolvedTheme(): "light" | "dark" {
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark")
      ? "dark"
      : "light",
  );

  useEffect(() => {
    const root = document.documentElement;
    const sync = () =>
      setTheme(root.classList.contains("dark") ? "dark" : "light");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return theme;
}

export default function SkillsBento({ bento }: Props) {
  const rootRef = useRef<HTMLUListElement>(null);
  const theme = useResolvedTheme();
  const iconVariant = theme === "dark" ? "dark" : "light";

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const section = root.closest<HTMLElement>("#skills") ?? root;
    const cells = CLOCKWISE_ORDER.map((area) =>
      root.querySelector<HTMLElement>(`.skills-cell--${area}`),
    ).filter((el): el is HTMLElement => el !== null);

    if (cells.length === 0) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      gsap.set(cells, { clearProps: "all" });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(cells, { autoAlpha: 0, y: 28, scale: 0.96 });

      const tl = gsap.timeline({
        defaults: { ease: "power2.out" },
        scrollTrigger: {
          trigger: section,
          start: "center center",
          end: () => `+=${cells.length * CELL_SCROLL_PX}`,
          pin: true,
          scrub: 0.35,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      for (const cell of cells) {
        tl.to(cell, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 1,
        });
      }
    }, section);

    return () => ctx.revert();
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
                    <StackIcon
                      name={item.logo as IconName}
                      variant={iconVariant}
                    />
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
