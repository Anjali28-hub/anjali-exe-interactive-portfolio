import React, { useEffect } from 'react';
import { ArrowLeft, Check, Code2, X } from 'lucide-react';
import { PASTEL_THEMES, type ProjectLevel } from '../data/portfolioData';
import type { LevelProgressEntry } from '../utils/levelProgress';
import { LevelGameRunner } from './LevelGames';

interface ProjectModalProps {
  project: ProjectLevel | null;
  progress?: LevelProgressEntry;
  onLevelProgress: (projectId: string, score: number, cleared: boolean) => void;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  project,
  progress,
  onLevelProgress,
  onClose,
}) => {
  useEffect(() => {
    if (!project) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [project, onClose]);

  if (!project) return null;

  const theme = PASTEL_THEMES[project.tone];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-[#13111C]/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="pixel-card rounded-2xl bg-[#FDFBF7] dark:bg-[#1D192B] w-full max-w-3xl max-h-[94dvh] overflow-y-auto overscroll-contain flex flex-col"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Retro Window Top Bar */}
        <div
          className={`sticky top-0 z-10 px-3.5 py-2.5 sm:px-5 sm:py-3.5 border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/60 flex items-center justify-between gap-3 ${theme.surface}`}
        >
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="font-pixel text-[11px] sm:text-xs font-bold text-[#1D1B2A] dark:text-[#F4F1FA] whitespace-nowrap">
              {project.levelNumber.toUpperCase()}
            </span>
            <span className="text-[#6F6887] dark:text-[#A59EC0]" aria-hidden="true">
              ·
            </span>
            <span className={`text-xs font-semibold truncate ${theme.accentText}`}>
              {project.role}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project level"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#FFFFFF] dark:bg-[#2E2647] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn shrink-0 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Playable Level Game Experience */}
        <LevelGameRunner
          project={project}
          bestScore={progress?.bestScore ?? 0}
          isCleared={progress?.cleared ?? false}
          onLevelProgress={onLevelProgress}
          onBackToPortfolio={onClose}
        />

        {/* Preserved Project Details */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h3
              id="project-modal-title"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1D1B2A] dark:text-[#F4F1FA]"
            >
              {project.title}
            </h3>
            <p className="text-sm font-medium text-[#5A5370] dark:text-[#B9B2D1]">
              {project.category} · {project.year} · {project.technologies.join(' · ')}
            </p>
          </div>

          <p className="text-base text-[#3D3752] dark:text-[#D7D2E8] leading-relaxed">
            {project.fullStory}
          </p>

          <div className={`rounded-xl p-5 border-2 border-[#252136]/20 dark:border-[#C4B5FD]/25 ${theme.softBg}`}>
            <h4 className="font-pixel text-xs text-[#1D1B2A] dark:text-[#F4F1FA] mb-3">
              LEVEL HIGHLIGHTS
            </h4>
            <ul className="space-y-2.5">
              {project.highlights.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm sm:text-base text-[#2D283E] dark:text-[#E5E0F5]"
                >
                  <Check className="w-4 h-4 mt-1 shrink-0 text-[#126E47] dark:text-[#9CF3C8]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#FFE885] hover:bg-[#FFD952] text-[#1D1B2A] pixel-btn whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Portfolio</span>
            </button>

            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#FFFFFF] hover:bg-[#EFE7FF] dark:bg-[#241E38] dark:hover:bg-[#31294B] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn whitespace-nowrap shrink-0"
            >
              <Code2 className="w-4 h-4" aria-hidden="true" />
              <span>View Source</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
