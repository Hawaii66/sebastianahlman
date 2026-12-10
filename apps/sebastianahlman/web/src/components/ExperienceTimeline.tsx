import { useEffect, useRef, useState } from "react";
import type { TimelineEntry } from "../data/site";
import "./experience-timeline.css";

type Props = {
  entries: TimelineEntry[];
};

const relFor = (href: string) =>
  href.startsWith("http") ? "noreferrer" : undefined;

export default function ExperienceTimeline({ entries }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const nodes = itemRefs.current.filter(
      (node): node is HTMLLIElement => node !== null,
    );
    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (records) => {
        const visible = records
          .filter((record) => record.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const index = Number(visible.target.getAttribute("data-index"));
        if (!Number.isNaN(index)) setActive(index);
      },
      { rootMargin: "-40% 0px -40% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] },
    );

    for (const node of nodes) observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const rail = listRef.current;
    if (!rail) return;

    const update = () => {
      const dots = rail.querySelectorAll<HTMLElement>(".timeline-dot");
      const first = dots[0]?.getBoundingClientRect();
      const last = dots[dots.length - 1]?.getBoundingClientRect();
      if (!first || !last) return;
      const railBox = rail.getBoundingClientRect();
      const firstCenter = first.top + first.height / 2 - railBox.top;
      const lastCenter = last.top + last.height / 2 - railBox.top;
      const tip = Math.min(
        lastCenter,
        Math.max(firstCenter, window.innerHeight * 0.45 - railBox.top),
      );
      rail.style.setProperty("--track-top", `${firstCenter}px`);
      rail.style.setProperty(
        "--track-height",
        `${Math.max(0, lastCenter - firstCenter)}px`,
      );
      rail.style.setProperty("--beam-top", `${firstCenter}px`);
      rail.style.setProperty(
        "--beam-height",
        `${Math.max(0, tip - firstCenter)}px`,
      );
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const current = entries[active] ?? entries[0];

  return (
    <div className="experience-layout">
      <div className="timeline-rail" ref={listRef}>
        <span className="timeline-track" aria-hidden="true" />
        <span className="timeline-beam" aria-hidden="true" />
        <ol className="timeline">
          {entries.map((entry, index) => {
            const isActive = index === active;
            return (
              <li
                key={entry.id}
                id={entry.groupId}
                className={
                  isActive ? "timeline-item is-active" : "timeline-item"
                }
                data-index={index}
                aria-current={isActive ? "true" : undefined}
                ref={(node) => {
                  itemRefs.current[index] = node;
                }}
                onFocus={() => setActive(index)}
              >
                <span
                  className={
                    index <= active ? "timeline-dot is-on" : "timeline-dot"
                  }
                  aria-hidden="true"
                />
                <div className="timeline-stage timeline-stage-inline">
                  {entry.image ? (
                    <img src={entry.image} alt={entry.imageAlt} />
                  ) : null}
                </div>
                <div className="timeline-copy">
                  {entry.period ? (
                    <p className="timeline-period">{entry.period}</p>
                  ) : null}
                  {entry.href ? (
                    <a
                      className="timeline-title"
                      href={entry.href}
                      rel={relFor(entry.href)}
                    >
                      {entry.title}
                    </a>
                  ) : (
                    <p className="timeline-title">{entry.title}</p>
                  )}
                  {entry.links ? (
                    <p className="timeline-detail">
                      {entry.links.map((link, linkIndex) => (
                        <span key={link.href}>
                          {linkIndex > 0 ? ", " : null}
                          <a href={link.href} rel={relFor(link.href)}>
                            {link.label}
                          </a>
                        </span>
                      ))}
                    </p>
                  ) : (
                    <p className="timeline-detail">{entry.detail}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="experience-visual">
        <div
          className="timeline-stage"
          aria-hidden={current?.image ? undefined : true}
        >
          {entries.map((entry, index) =>
            entry.image ? (
              <img
                key={entry.id}
                src={entry.image}
                alt={index === active ? entry.imageAlt : ""}
                className={index === active ? "is-shown" : undefined}
                aria-hidden={index === active ? undefined : true}
              />
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
}
