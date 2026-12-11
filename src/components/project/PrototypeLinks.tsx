import { GlassButton } from "../liquid-glass/glass-button";

export function PrototypeLinks({ items }: { items: readonly { href: string; label: string }[] }) {
  return <div className="portfolio-evidence__links">{items.map(item => (
    <GlassButton asChild key={item.href} size="lg" tint={.1} className="prototype-link"
      icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6" /></svg>}>
      <a href={item.href} target="_blank" rel="noreferrer">{item.label}</a>
    </GlassButton>
  ))}</div>;
}
