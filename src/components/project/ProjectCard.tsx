import { Link, useNavigate } from "react-router-dom";
import type { CSSProperties, MouseEvent } from "react";
import { useState } from "react";
import { flushSync } from "react-dom";
import type { ProjectRecord } from "../../content/projects";
import { Reveal } from "../motion/Reveal";
import { sweepFrom, sweepPage } from "../liquid-glass/glass-sweep";
import { navigationSweep } from "../navigation/navigationSweep";

export function ProjectCard({ project, featured = false }: { project: ProjectRecord; featured?: boolean }) {
  const [isHovered, setIsHovered] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const navigate = useNavigate();
  const href = project.variant === "experience" ? "/experience" : `/projects/${project.slug}`;

  function openCase(event: MouseEvent<HTMLAnchorElement>) {
    // Preserve the browser's open-in-new-tab and modified-click behaviour.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (isOpening) return;
    setIsOpening(true);
    const origin = sweepFrom(event.currentTarget, "center");
    const started = sweepPage({
      ...origin,
      at: event.detail ? { x: event.clientX, y: event.clientY } : origin.at,
      keep: undefined,
      under: null,
      colors: ["#15545c", "#187c88", "#78c6c5", "#e0f2ed"],
      tune: navigationSweep,
      work: Promise.resolve(),
      change: () => flushSync(() => { navigate(href); }),
    });
    if (!started) navigate(href);
  }
  return (
    <Reveal className={`project-card${featured ? " project-card--featured" : ""}`} delay={(project.order - 1) * .05}>
      <article style={{ "--card-order": project.order } as CSSProperties}>
        <Link
          className={`project-card__link${isHovered ? " project-card__link--hovered" : ""}`}
          to={href}
          aria-label={`查看${project.title}案例`}
          aria-busy={isOpening || undefined}
          aria-disabled={isOpening || undefined}
          onClick={openCase}
          onPointerEnter={() => setIsHovered(true)}
          onPointerLeave={() => setIsHovered(false)}
        >
          <span className="project-card__star-border" aria-hidden="true">
            <svg className="project-card__edge-path" width="100%" height="100%" focusable="false">
              <rect className="project-card__edge-light project-card__edge-light--forward" x="1.5" y="1.5" pathLength="100" />
              <rect className="project-card__edge-light project-card__edge-light--reverse" x="1.5" y="1.5" pathLength="100" />
            </svg>
          </span>
          <div className="project-card__top"><span>0{project.order}</span><span>{project.eyebrow}</span></div>
          {featured && <div className="project-card__workflow" aria-label="电子券核心流程"><span>活动配置</span><span>发券核销</span><span>资金结算</span></div>}
          <div className="project-card__content">
            <h3>{project.title}</h3>
            <p>{project.summary}</p>
            <div className="tag-list">{project.tags.slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}</div>
          </div>
          <span className="project-card__arrow">↗</span>
        </Link>
      </article>
    </Reveal>
  );
}
