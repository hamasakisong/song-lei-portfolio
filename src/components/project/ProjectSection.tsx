import type { ReactNode } from "react";
import { Reveal } from "../motion/Reveal";
import type { PortfolioItem } from "../../content/projects";

export function ProjectSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Reveal className="case-section">
      <div className="case-section__label"><h2>{title}</h2></div>
      <div className="case-section__content">{children}</div>
    </Reveal>
  );
}

export function ProjectDetails({ items }: { items: PortfolioItem[] }) {
  return (
    <div className="decision-grid">
      {items.map((item) => (
        <div className="decision" key={item.title}>
          <h3>{item.title}</h3>
          <p>{item.detail}</p>
        </div>
      ))}
    </div>
  );
}
