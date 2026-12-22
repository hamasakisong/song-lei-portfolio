import { useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { GlassActionButton } from "../liquid-glass/glass-action-button";
import { navigationSweep } from "./navigationSweep";

const TEAL = ["#15545c", "#187c88", "#78c6c5", "#e0f2ed"];

export function ProjectActionButton({ to, children, className = "" }: { to: "/#work" | "/experience"; children: string; className?: string }) {
  const navigate = useNavigate();
  const stopWatching = useRef<() => void>(() => {});
  useEffect(() => () => stopWatching.current(), []);

  function openDestination() {
    navigate(to);
    if (to !== "/#work") return;
    stopWatching.current();
    const scrollToCases = () => {
      const section = document.getElementById("work");
      const heading = section?.querySelector("h2");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      section?.scrollIntoView({ behavior: "instant", block: "start" });
    };
    // View transitions suppress scrolling while the wave covers the old page.
    // Set the destination after the kit removes its active-wave marker.
    const root = document.documentElement;
    if (!root.hasAttribute("data-sweep")) {
      requestAnimationFrame(scrollToCases);
      return;
    }
    const observer = new MutationObserver(() => {
      if (root.hasAttribute("data-sweep")) return;
      observer.disconnect();
      requestAnimationFrame(scrollToCases);
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-sweep"] });
    stopWatching.current = () => observer.disconnect();
  }
  return (
    <GlassActionButton
      size="lg"
      material="clear"
      tint={.1}
      className={`portfolio-action-button ${className}`}
      pendingLabel="正在打开"
      successLabel={children}
      resetAfter={200}
      onAction={() => undefined}
      sweep={{
        from: "center",
        colors: TEAL,
        tune: navigationSweep,
        change: openDestination,
      }}
    >
      {children}
    </GlassActionButton>
  );
}
