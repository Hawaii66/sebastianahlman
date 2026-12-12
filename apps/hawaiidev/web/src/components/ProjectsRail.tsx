import { useEffect, useRef, useState } from "react";
import { noteProjectJump, scrollToElement } from "../animations";
import type { Project } from "../data/site";

type Props = {
  projects: Project[];
  heading: string;
  readMoreLabel: string;
  visitLabel: string;
};

export default function ProjectsRail({
  projects,
  heading,
  readMoreLabel,
  visitLabel,
}: Props) {
  const introRef = useRef<HTMLElement | null>(null);
  const slideRefs = useRef<Array<HTMLElement | null>>([]);
  const [active, setActive] = useState<number | "header">("header");
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const nodes = [
      introRef.current,
      ...slideRefs.current.slice(0, projects.length),
    ].filter((node): node is HTMLElement => node !== null);
    if (nodes.length === 0) return;

    const ratios = new Map<Element, number>();
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          ratios.set(
            record.target,
            record.isIntersecting ? record.intersectionRatio : 0,
          );
        }
        let best: Element | null = null;
        let bestRatio = 0;
        for (const [element, ratio] of ratios) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = element;
          }
        }
        if (!best) return;
        const indexAttr = best.getAttribute("data-index");
        if (indexAttr === "header") {
          setActive("header");
          return;
        }
        const index = Number(indexAttr);
        if (!Number.isNaN(index)) setActive(index);
      },
      { rootMargin: "-35% 0px -35% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] },
    );

    for (const node of nodes) observer.observe(node);

    const visible = new Set<Element>();
    const visibility = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          if (record.isIntersecting && record.intersectionRatio >= 0.4) {
            visible.add(record.target);
          } else {
            visible.delete(record.target);
          }
        }
        setInView(visible.size > 0);
      },
      { threshold: [0, 0.4, 0.7, 1] },
    );
    for (const node of nodes) visibility.observe(node);

    return () => {
      observer.disconnect();
      visibility.disconnect();
    };
  }, [projects.length]);

  const jumpTo = (index: number | "header") => {
    const node =
      index === "header" ? introRef.current : slideRefs.current[index];
    if (!node) return;
    noteProjectJump(index);
    scrollToElement(node);
    setActive(index);
  };

  return (
    <section className="projects-rail" aria-label={heading}>
      <section
        ref={introRef}
        id="projects"
        className="projects-intro snap-panel"
        data-index="header"
        aria-labelledby="projects-heading"
      >
        <h2 id="projects-heading" className="projects-intro-title">
          {heading}
        </h2>
      </section>
      {projects.map((project, index) => (
        <article
          key={project.id}
          id={`project-${project.id}`}
          className={
            index % 2 === 1
              ? "project-slide project-slide--flip snap-panel"
              : "project-slide snap-panel"
          }
          data-index={index}
          ref={(node) => {
            slideRefs.current[index] = node;
          }}
        >
          <div className="project-slide-inner">
            <div className="project-copy">
              <p
                className={`project-status project-status--${project.statusKind}`}
              >
                <span className="project-status-dot" aria-hidden="true" />
                {project.status}
              </p>
              <h2 className="project-name">{project.name}</h2>
              <p className="project-line">{project.line}</p>
              <div className="project-actions">
                {project.readMore ? (
                  <a className="button button--solid" href={project.readMore}>
                    {readMoreLabel}
                  </a>
                ) : null}
                {project.visit ? (
                  <a
                    className="button"
                    href={project.visit}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {visitLabel}
                  </a>
                ) : null}
              </div>
            </div>
            <div className="project-media">
              {project.image ? (
                <img
                  src={project.image}
                  alt={project.imageAlt}
                  loading="lazy"
                />
              ) : (
                <span className="project-media-empty">Art soon</span>
              )}
            </div>
          </div>
        </article>
      ))}

      <nav
        className={
          inView ? "projects-timeline is-visible" : "projects-timeline"
        }
        aria-label={heading}
      >
        <ol className="projects-timeline-list">
          <li>
            <button
              type="button"
              className={
                active === "header"
                  ? "projects-timeline-item is-active"
                  : "projects-timeline-item"
              }
              aria-current={active === "header" ? "true" : undefined}
              onClick={() => jumpTo("header")}
            >
              <span className="projects-timeline-mark" aria-hidden="true" />
              <span className="projects-timeline-label">{heading}</span>
            </button>
          </li>
          {projects.map((project, index) => (
            <li key={project.id}>
              <button
                type="button"
                className={
                  index === active
                    ? "projects-timeline-item is-active"
                    : "projects-timeline-item"
                }
                aria-current={index === active ? "true" : undefined}
                onClick={() => jumpTo(index)}
              >
                <span className="projects-timeline-mark" aria-hidden="true" />
                <span className="projects-timeline-label">{project.name}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </section>
  );
}
