import { useState } from "react";
import { GlassTabs } from "../liquid-glass/glass-tabs";
import { caseProjects } from "../../content/projects";
import { ProjectCard } from "./ProjectCard";

const filters = ["全部", "支付产品", "企业应用"] as const;
type Filter = typeof filters[number];
const enterprise = new Set(["home-information-management-system"]);

export function ProjectGallery() {
  const [filter, setFilter] = useState<Filter>("全部");
  const visible = caseProjects.filter((project) => filter === "全部" || (filter === "企业应用" ? enterprise.has(project.slug) : !enterprise.has(project.slug)));
  return <>
    <div className="gallery-toolbar">
      <GlassTabs aria-label="案例分类" size="lg" value={filter} onValueChange={setFilter}
        options={filters.map((item) => ({value: item, label: item}))}
        className="portfolio-glass-tabs" highlightClassName="bg-white" />
    </div>
    <div className="project-grid">{visible.map((project) => <ProjectCard key={project.slug} project={project} featured={project.slug === "payment"} />)}</div>
  </>;
}
