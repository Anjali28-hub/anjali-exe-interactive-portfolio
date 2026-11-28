export interface LevelProgressEntry {
  cleared: boolean;
  bestScore: number;
}

export type LevelProgressMap = Record<string, LevelProgressEntry>;

const STORAGE_KEY = 'anjali-level-progress-v1';

export function loadLevelProgress(): LevelProgressMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as LevelProgressMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLevelProgress(progress: LevelProgressMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage failures in restricted environments
  }
}
