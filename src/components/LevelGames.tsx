import React from 'react';
import type { ProjectLevel } from '../data/portfolioData';
import { GrandArcheryGame } from './games/GrandArcheryGame';
import { MetroExpressGame } from './games/MetroExpressGame';
import { TurboKartGame } from './games/TurboKartGame';
import { ZenPotteryGame } from './games/ZenPotteryGame';

interface LevelGamesProps {
  project: ProjectLevel;
  bestScore: number;
  isCleared: boolean;
  onLevelProgress: (projectId: string, score: number, cleared: boolean) => void;
  onBackToPortfolio: () => void;
}

export const LevelGameRunner: React.FC<LevelGamesProps> = ({
  project,
  bestScore,
  isCleared,
  onLevelProgress,
  onBackToPortfolio,
}) => {
  const handleProgress = (score: number, cleared: boolean) => {
    onLevelProgress(project.id, score, cleared);
  };

  if (project.id === 'creative-playground') {
    return (
      <TurboKartGame
        project={project}
        bestScore={bestScore}
        isCleared={isCleared}
        onProgress={handleProgress}
        onBackToPortfolio={onBackToPortfolio}
      />
    );
  }

  if (project.id === 'pixel-perfect-dreams') {
    return (
      <GrandArcheryGame
        project={project}
        bestScore={bestScore}
        isCleared={isCleared}
        onProgress={handleProgress}
        onBackToPortfolio={onBackToPortfolio}
      />
    );
  }

  if (project.id === 'mission-big-ideas') {
    return (
      <MetroExpressGame
        project={project}
        bestScore={bestScore}
        isCleared={isCleared}
        onProgress={handleProgress}
        onBackToPortfolio={onBackToPortfolio}
      />
    );
  }

  return (
    <ZenPotteryGame
      project={project}
      bestScore={bestScore}
      isCleared={isCleared}
      onProgress={handleProgress}
      onBackToPortfolio={onBackToPortfolio}
    />
  );
};
