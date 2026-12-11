import { useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { profile } from "../../content/profile";
import { Reveal } from "../motion/Reveal";
import { ProjectActionButton } from "../navigation/ProjectActionButton";

export function FoxHero() {
  const reduced = useReducedMotion();
  const visual = useRef<HTMLDivElement>(null);
  const target = useRef<number | null>(null);
  const current = useRef<number | null>(null);
  const [pose, setPose] = useState<number | null>(null);
  const id = useId().replace(/:/g, "");

  useEffect(() => {
    if (reduced) return;
    // Travel through neighbouring poses rather than jumping across the sequence.
    const timer = window.setInterval(() => {
      const next = target.current;
      if (next === current.current) return;
      if (next === null || current.current === null) current.current = next;
      else {
        const distance = (next - current.current + 16) % 16;
        current.current = (current.current + (distance <= 8 ? 1 : 15)) % 16;
      }
      setPose(current.current);
    }, 65);
    return () => window.clearInterval(timer);
  }, [reduced]);

  function followPointer(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const bounds = visual.current?.getBoundingClientRect();
    if (!bounds) return;
    const dx = event.clientX - (bounds.left + bounds.width * .43);
    const dy = event.clientY - (bounds.top + bounds.height * .35);
    target.current = Math.hypot(dx, dy) < 45 ? null
      : Math.round((Math.atan2(dx, -dy) + Math.PI * 2) / (Math.PI * 2) * 16) % 16;
  }

  function resetPointer() {
    target.current = null;
  }

  const activePose = reduced ? null : pose;
  const cellX = activePose === null ? 0 : activePose % 8 * 192;
  const cellY = activePose === null ? 0 : (9 + Math.floor(activePose / 8)) * 208;

  return (
    <section className="fox-hero" id="home" onPointerMove={followPointer} onPointerLeave={resetPointer}>
      <div className="fox-hero__aurora" aria-hidden="true" />
      <div className="container fox-hero__layout">
        <div className="fox-hero__copy">
          <Reveal><p className="fox-hero__identity">宋磊 / B 端产品经理</p></Reveal>
          <Reveal delay={.08}>
            <h1>梳理复杂业务，<br />设计可落地的产品。</h1>
          </Reveal>
          <Reveal delay={.16}><p className="fox-hero__intro">{profile.intro}</p></Reveal>
          <Reveal delay={.24} className="fox-hero__actions">
            <ProjectActionButton to="/#work">查看代表项目</ProjectActionButton>
          </Reveal>
          <Reveal delay={.3} className="fox-hero__domains"><span>金融支付</span><span>企业服务</span><span>研发背景</span></Reveal>
        </div>

        <div className="fox-hero__visual" ref={visual}>
          <div className="fox-hero__ground" aria-hidden="true" />
          <div className="fox-hero__character" data-pose={activePose ?? "neutral"}>
            <svg viewBox="0 0 192 208" role="img" aria-label="栖木小灵狐，随鼠标转头看向不同方向">
              <defs>
                <radialGradient id={`${id}-chest`}><stop offset="0" stopColor="white" /><stop offset="1" stopColor="black" /></radialGradient>
                <mask id={`${id}-breath-mask`}><ellipse cx="88" cy="126" rx="45" ry="39" fill={`url(#${id}-chest)`} /></mask>
                <g id={`${id}-pose`}>
                  <svg width="192" height="208" viewBox={`${cellX} ${cellY} 192 208`}><image href="/images/qimu/qi-mu-poses.webp" width="1536" height="2288" /></svg>
                </g>
              </defs>
              <use href={`#${id}-pose`} />
              <g mask={`url(#${id}-breath-mask)`}>
                <g transform="translate(88 126)">
                  <g>
                    {!reduced && <animateTransform attributeName="transform" type="scale" values="1 1;1.018 1.012;1 1" dur="4.4s" calcMode="spline" keyTimes="0;.5;1" keySplines=".42 0 .58 1;.42 0 .58 1" repeatCount="indefinite" />}
                    <use href={`#${id}-pose`} x="-88" y="-126" />
                  </g>
                </g>
              </g>
            </svg>
          </div>
          <div className="fox-hero__note"><span aria-hidden="true">✳</span><div><strong>你好，我是栖木。</strong><p>欢迎来看看宋磊的项目。</p></div></div>
          <span className="fox-hero__character-label" aria-hidden="true">栖木 · 我的原创小灵狐</span>
        </div>

        <Reveal delay={.32} className="fox-hero__facts">
          {profile.proof.map(item => <div key={item.label}><strong>{item.value}</strong><span>{item.label}</span></div>)}
        </Reveal>
        <a className="fox-hero__scroll" href="#career">向下了解我的经历 <span aria-hidden="true">↓</span></a>
      </div>
    </section>
  );
}
