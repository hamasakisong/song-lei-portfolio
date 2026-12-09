import { AnimatePresence } from "motion/react";
import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell";
import { PageTransition } from "../components/motion/PageTransition";
import { ReadingProgress } from "../components/motion/ReadingProgress";
import { HashScroll } from "../components/navigation/HashScroll";
import { AboutPage } from "../pages/AboutPage";
import { ExperiencePage } from "../pages/ExperiencePage";
import { HomePage } from "../pages/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { ProjectPage } from "../pages/ProjectPage";

export function App() {
  const location = useLocation();
  return (
    <SiteShell>
      <ReadingProgress />
      <HashScroll />
      <AnimatePresence mode="wait">
        <PageTransition key={location.pathname}>
          <RouteAccessibility />
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/projects/:slug" element={<ProjectPage />} />
            <Route path="/experience" element={<ExperiencePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </PageTransition>
      </AnimatePresence>
    </SiteShell>
  );
}

function RouteAccessibility() {
  const { pathname } = useLocation();
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLHeadingElement>("#main h1");
      document.title = pathname === "/" ? "宋磊｜B 端产品经理" : `${heading?.textContent ?? "页面未找到"}｜宋磊`;
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  return null;
}
