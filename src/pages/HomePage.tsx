import { profile } from "../content/profile";
import { Reveal } from "../components/motion/Reveal";
import { ProjectGallery } from "../components/project/ProjectGallery";
import { FoxHero } from "../components/home/FoxHero";
import { ProjectActionButton } from "../components/navigation/ProjectActionButton";

const method = [
  ["理解现场", "角色、问题、目标与约束"],
  ["建立模型", "流程、规则、状态与数据"],
  ["规划取舍", "范围、优先级、风险与节奏"],
  ["推动落地", "协作、验收、复盘与迭代"],
];

export function HomePage() {
  return (
    <>
      <FoxHero />

      <section className="career-section" id="career">
        <div className="container">
          <Reveal className="career-heading"><h2>项目经历</h2></Reveal>
          <div className="career-list">
            {profile.career.map((item, index) => (
              <Reveal className="career-item" key={item.role} delay={index * .05}>
                <span>{item.period}</span><h3>{item.role}</h3><p>{item.detail}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section work-section" id="work">
        <div className="container">
          <Reveal className="section-heading">
            <h2 className="work-heading__title">精选案例</h2>
          </Reveal>
          <ProjectGallery />
        </div>
      </section>

      <section className="section method-section" id="method">
        <div className="container method-layout">
          <Reveal><h2>工作方法</h2></Reveal>
          <div className="method-grid">
            {method.map(([title, detail], index) => (
              <Reveal className="method-step" key={title} delay={index * .06}>
                <span>0{index + 1}</span><h3>{title}</h3><p>{detail}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section experience-invite">
        <div className="container experience-layout">
          <Reveal><h2>SaaS 设计实践</h2></Reveal>
          <Reveal delay={.08}>
            <p>根据支付项目经验，整理商户准入、交易、退款、结算和对账流程，形成一套收单运营后台设计。</p>
            <ProjectActionButton to="/experience" className="experience-invite__button">查看收单 SaaS 设计</ProjectActionButton>
          </Reveal>
        </div>
      </section>
    </>
  );
}
