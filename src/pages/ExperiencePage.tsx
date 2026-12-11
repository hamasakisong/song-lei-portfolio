import { Reveal } from "../components/motion/Reveal";
import { experienceProject } from "../content/projects";
import { PrototypeLinks } from "../components/project/PrototypeLinks";

export function ExperiencePage() {
  const project = experienceProject;
  return (
    <article className="editorial-page">
      <header className="editorial-hero"><div className="container"><Reveal><h1>{project.title}</h1><p>{project.summary}</p></Reveal></div></header>
      <div className="container editorial-body">
        <Reveal className="experience-portfolio">
          <div className="experience-portfolio__heading"><h2>设计内容</h2></div>
          <div className="portfolio-evidence__grid">{project.portfolio.map((item, index) => <article key={item.title} className="portfolio-evidence__item"><span>0{index + 1}</span><h3>{item.title}</h3><p>{item.detail}</p></article>)}</div>
          {project.evidence.length > 0 ? <PrototypeLinks items={project.evidence} /> : <p className="experience-portfolio__note">当前网页展示核心内容；完整 PPT、Figma 原型与设计文档可在沟通中提供，用于进一步说明产品、业务与系统设计细节。</p>}
        </Reveal>
        <div className="editorial-list">
          {project.decisions.map((item, index) => <Reveal className="editorial-item" key={item.title}><span>0{index + 1}</span><div><h2>{item.title}</h2><p>{item.detail}</p></div></Reveal>)}
        </div>
      </div>
    </article>
  );
}
