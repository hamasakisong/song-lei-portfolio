import { Reveal } from "../components/motion/Reveal";
import { experienceProject } from "../content/projects";
import { PrototypeLinks } from "../components/project/PrototypeLinks";
import { ProjectSection, ProjectDetails } from "../components/project/ProjectSection";

export function ExperiencePage() {
  const project = experienceProject;
  return (
    <article className="editorial-page">
      <header className="editorial-hero"><div className="container"><Reveal><h1>{project.title}</h1><p>{project.summary}</p></Reveal></div></header>
      <div className="container editorial-body case-narrative experience-narrative">
        <ProjectSection title="设计背景"><p>{project.problem}</p></ProjectSection>
        <ProjectSection title="我的角色"><p>{project.role}</p></ProjectSection>
        <ProjectSection title="业务范围"><div className="constraint-grid">{project.constraints.map((item) => <div key={item}>{item}</div>)}</div></ProjectSection>
        <Reveal className="experience-portfolio">
          <div className="experience-portfolio__heading"><h2>设计内容</h2></div>
          <div className="portfolio-evidence__grid">{project.portfolio.map((item, index) => <article key={item.title} className="portfolio-evidence__item"><span>0{index + 1}</span><h3>{item.title}</h3><p>{item.detail}</p></article>)}</div>
        </Reveal>
        <ProjectSection title="关键业务设计"><ProjectDetails items={project.decisions} /></ProjectSection>
        <ProjectSection title="业务难点与处理"><ProjectDetails items={project.difficulties} /></ProjectSection>
        <ProjectSection title="设计与验证成果"><ul className="outcome-list">{project.outcome.map((item) => <li key={item}>{item}</li>)}</ul></ProjectSection>
        {project.evidence.length > 0 && <ProjectSection title="查看原型"><PrototypeLinks items={project.evidence} /></ProjectSection>}
        <ProjectSection title="设计体会"><blockquote>{project.reflection}</blockquote></ProjectSection>
      </div>
    </article>
  );
}
