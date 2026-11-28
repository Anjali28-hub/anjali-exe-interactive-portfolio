/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { ProjectModal } from './components/ProjectModal';
import { ProjectsSection } from './components/ProjectsSection';
import { SkillsSection } from './components/SkillsSection';
import type { ProjectLevel } from './data/portfolioData';
import {
  loadLevelProgress,
  saveLevelProgress,
  type LevelProgressMap,
} from './utils/levelProgress';

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const [selectedProject, setSelectedProject] = useState<ProjectLevel | null>(null);
  const [isPowerUpOpen, setIsPowerUpOpen] = useState(false);
  const [levelProgress, setLevelProgress] = useState<LevelProgressMap>(() =>
    loadLevelProgress()
  );

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('anjali-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage write errors in restricted environments
    }
  }, [isDark]);

  const handleToggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  const handleLevelProgress = useCallback(
    (projectId: string, score: number, cleared: boolean) => {
      setLevelProgress((prev) => {
        const existing = prev[projectId];
        const next: LevelProgressMap = {
          ...prev,
          [projectId]: {
            cleared: Boolean(existing?.cleared || cleared),
            bestScore: Math.max(existing?.bestScore ?? 0, score),
          },
        };
        saveLevelProgress(next);
        return next;
      });
    },
    []
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#1D1B2A] dark:bg-[#13111C] dark:text-[#F4F1FA] transition-colors duration-200">
      <Navbar isDark={isDark} onToggleTheme={handleToggleTheme} />

      <main className="flex-1">
        <HeroSection
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          isModalOpen={selectedProject !== null || isPowerUpOpen}
        />
        <ProjectsSection
          onSelectProject={setSelectedProject}
          levelProgress={levelProgress}
        />
        <SkillsSection onModalOpenChange={setIsPowerUpOpen} />
        <AboutSection />
        <ContactSection />
      </main>

      <Footer />

      <ProjectModal
        project={selectedProject}
        progress={selectedProject ? levelProgress[selectedProject.id] : undefined}
        onLevelProgress={handleLevelProgress}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
