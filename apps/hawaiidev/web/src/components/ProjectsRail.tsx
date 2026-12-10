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
  const slideRefs = useRef<Array<HTMLElement | null>>([]);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const nodes = slideRefs.current.filter(
      (node): node is HTMLElement => node !== null,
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

  const jumpTo = (index: number) => {
    const node = slideRefs.current[index];
    if (!node) return;
    noteProjectJump(index);
    scrollToElement(node);
    setActive(index);
  };

  return (
    <section className="projects-rail" aria-label={heading}>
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
              {index === 0 ? (
                <p className="projects-kicker">{heading}</p>
              ) : null}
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
