import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  PASTEL_THEMES,
  projectsData,
  type ProjectCategory,
  type ProjectLevel,
} from '../data/portfolioData';
import { PixelImage } from './PixelImage';
import { ScrollReveal } from './ScrollReveal';
import type { LevelProgressMap } from '../utils/levelProgress';

interface ProjectsSectionProps {
  onSelectProject: (project: ProjectLevel) => void;
  levelProgress: LevelProgressMap;
}

const FILTER_OPTIONS: Array<'All' | ProjectCategory> = [
  'All',
  'Design',
  'Code',
  'Experimental',
];

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  onSelectProject,
  levelProgress,
}) => {
  const [activeFilter, setActiveFilter] = useState<'All' | ProjectCategory>('All');

  const filteredProjects =
    activeFilter === 'All'
      ? projectsData
      : projectsData.filter((project) => project.category === activeFilter);

  const clearedCount = projectsData.filter((p) => levelProgress[p.id]?.cleared).length;

  return (
    <section id="levels" className="py-16 sm:py-20 lg:py-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
            <div className="space-y-3 max-w-2xl">
              <p className="font-pixel text-xs sm:text-sm tracking-wide text-[#5B35B5] dark:text-[#D5C2FF]">
                SELECT STAGE{clearedCount > 0 ? ` · ${clearedCount}/${projectsData.length} CLEARED` : ''}
              </p>
              <h2
                className="font-display font-extrabold tracking-tight text-[#1D1B2A] dark:text-[#F4F1FA]"
                style={{ fontSize: 'clamp(1.85rem, 3.6vw, 3rem)', textWrap: 'balance' }}
              >
                Projects as Game Levels
              </h2>
              <p className="text-base sm:text-lg text-[#4A445E] dark:text-[#C9C3DC] leading-relaxed">
                Each project is built like a playable world—combining thoughtful UX, expressive visuals, and crisp frontend craft.
              </p>
            </div>

            {/* Interactive Stage Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter projects by category"
              className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#F3EEF9] dark:bg-[#1D192B] border-2 border-[#252136] dark:border-[#C4B5FD]/50 self-start md:self-auto"
            >
              {FILTER_OPTIONS.map((category) => {
                const isActive = activeFilter === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(category)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8] ${
                      isActive
                        ? 'bg-[#FFE885] text-[#1D1B2A] border-2 border-[#252136] dark:bg-[#D9C4FF] dark:text-[#13111C] dark:border-[#13111C]'
                        : 'text-[#4A445E] dark:text-[#C9C3DC] hover:text-[#1D1B2A] dark:hover:text-white border-2 border-transparent'
                    }`}
                  >
                    {category === 'All' ? 'All Levels' : category}
                  </button>
                );
              })}
            </div>
          </div>
        </ScrollReveal>

        {/* Responsive 2-Column Game Level Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7 lg:gap-8">
          {filteredProjects.map((project, index) => {
            const theme = PASTEL_THEMES[project.tone];
            const progress = levelProgress[project.id];
            return (
              <ScrollReveal key={project.id} delayMs={index * 70}>
                <article className="pixel-card pixel-card-interactive rounded-2xl bg-[#FFFFFF] dark:bg-[#1D192B] overflow-hidden flex flex-col h-full group">
                  {/* Top Level Bar */}
                  <div
                    className={`px-5 py-3 border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/50 flex items-center justify-between gap-4 ${theme.surface}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-pixel text-xs font-bold text-[#1D1B2A] dark:text-[#F4F1FA] whitespace-nowrap">
                        {project.levelNumber.toUpperCase()}
                      </span>
                      <span className="text-[#6F6887] dark:text-[#A59EC0]" aria-hidden="true">
                        ·
                      </span>
                      <span className={`text-xs font-semibold ${theme.accentText} whitespace-nowrap`}>
                        {project.category}
                      </span>
                    </div>

                    <span className="font-pixel text-[11px] text-[#4A445E] dark:text-[#C9C3DC] whitespace-nowrap">
                      {progress?.cleared ? `CLEARED · ${project.year}` : project.year}
                    </span>
                  </div>

                  {/* Level Thumbnail */}
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    aria-label={`Open details for ${project.levelNumber}: ${project.title}`}
                    className="relative aspect-[4/3] w-full overflow-hidden border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/40 bg-[#F7F3FF] dark:bg-[#151221] block text-left focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#6D3FD8]"
                  >
                    <PixelImage
                      src={project.thumbnail}
                      alt={`${project.title} preview artwork`}
                      title={project.title}
                      tone={project.tone}
                      className="w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    />
                  </button>

                  {/* Level Content */}
                  <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-5">
                    <div className="space-y-2.5">
                      <h3 className="font-display text-2xl font-bold tracking-tight text-[#1D1B2A] dark:text-[#F4F1FA]">
                        {project.title}
                      </h3>
                      <p className="text-sm sm:text-base text-[#4A445E] dark:text-[#C9C3DC] leading-relaxed">
                        {project.shortDescription}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#252136]/12 dark:border-[#C4B5FD]/15 flex flex-wrap items-center justify-between gap-4">
                      {/* Technologies Used (Clean Unboxed Typography) */}
                      <p className="text-xs sm:text-sm font-medium text-[#5A5370] dark:text-[#B9B2D1]">
                        {project.technologies.join(' · ')}
                      </p>

                      <button
                        type="button"
                        onClick={() => onSelectProject(project)}
                        className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold ${theme.iconBg} text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8]`}
                      >
                        <span>View Project</span>
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
