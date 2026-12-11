import { useState, type CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import { profile } from "../../content/profile";
import { GlassCard } from "../liquid-glass/glass-card";

const rows = [profile.skills.slice(0, 4), profile.skills.slice(4, 9), profile.skills.slice(9)];

export function SkillMarquee() {
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  return (
    <div className="skill-stage" data-paused={paused}>
      <GlassCard live={!reduced && !paused} tint={.78} blur={3} className="skill-stage__glass">
        <div className="skill-stage__heading">
          <p className="eyebrow">能力</p>
          <button type="button" className="skill-stage__toggle" onClick={() => setPaused(value => !value)} aria-pressed={paused}>{paused ? "继续滚动" : "暂停滚动"}</button>
        </div>
        <div className="skill-marquee" role="group" aria-label="核心能力">
          {rows.map((skills, index) => (
            <div className="skill-marquee__viewport" key={index}>
              <div className="skill-marquee__track" style={{ "--skill-duration": `${34 + index * 8}s`, animationDirection: index === 1 ? "reverse" : "normal" } as CSSProperties}>
                {[0, 1].map(copy => (
                  <ul className="skill-marquee__group" aria-hidden={copy === 1 ? true : undefined} key={copy}>
                    {skills.map((skill, skillIndex) => <li className={`skill-marquee__pill skill-marquee__pill--${(index + skillIndex) % 4}`} key={skill}>{skill}</li>)}
                  </ul>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="certificate">PMP 项目管理认证 · 太原理工大学 · 计算机科学与技术本科</p>
      </GlassCard>
    </div>
  );
}
