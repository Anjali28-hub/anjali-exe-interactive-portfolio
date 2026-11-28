export type GameId =
  | 'turbo-kart'
  | 'drift-park'
  | 'grand-archery'
  | 'metro-express'
  | 'zen-pottery';

export type ThemePresetId =
  | 'default'
  | 'pastel-dream'
  | 'neon-glow'
  | 'sunset-paradise'
  | 'candy-pop'
  | 'midnight-galaxy'
  | 'tropical-vibes';

export interface ThemePalette {
  id: ThemePresetId;
  name: string;
  badgeHex: string;
  skyTop: string;
  skyBot: string;
  ground: string;
  road: string;
  curbA: string;
  curbB: string;
  accent: string;
}

export const THEME_PRESETS: ThemePalette[] = [
  {
    id: 'default',
    name: 'Classic Original',
    badgeHex: '#A6F0CC',
    skyTop: '#7DD3FC',
    skyBot: '#E0F2FE',
    ground: '#DCFAEB',
    road: '#3B364F',
    curbA: '#FFBBD9',
    curbB: '#FFFFFF',
    accent: '#FFE885',
  },
  {
    id: 'pastel-dream',
    name: 'Pastel Dream',
    badgeHex: '#D9C4FF',
    skyTop: '#EDE9FE',
    skyBot: '#FCE7F3',
    ground: '#F3E8FF',
    road: '#4C3D6E',
    curbA: '#F9A8D4',
    curbB: '#A7F3D0',
    accent: '#D9C4FF',
  },
  {
    id: 'neon-glow',
    name: 'Neon Glow',
    badgeHex: '#22D3EE',
    skyTop: '#090D16',
    skyBot: '#1E1B4B',
    ground: '#0F172A',
    road: '#1E293B',
    curbA: '#22D3EE',
    curbB: '#F43F5E',
    accent: '#22D3EE',
  },
  {
    id: 'sunset-paradise',
    name: 'Sunset Paradise',
    badgeHex: '#FB923C',
    skyTop: '#7C2D12',
    skyBot: '#FDBA74',
    ground: '#FEF3C7',
    road: '#44403C',
    curbA: '#FB7185',
    curbB: '#FDE047',
    accent: '#FB923C',
  },
  {
    id: 'candy-pop',
    name: 'Candy Pop',
    badgeHex: '#F472B6',
    skyTop: '#FBCFE8',
    skyBot: '#BAE6FD',
    ground: '#FFE4E6',
    road: '#500724',
    curbA: '#F472B6',
    curbB: '#FEF08A',
    accent: '#F472B6',
  },
  {
    id: 'midnight-galaxy',
    name: 'Midnight Galaxy',
    badgeHex: '#818CF8',
    skyTop: '#030712',
    skyBot: '#312E81',
    ground: '#111827',
    road: '#1F2937',
    curbA: '#818CF8',
    curbB: '#C084FC',
    accent: '#A78BFA',
  },
  {
    id: 'tropical-vibes',
    name: 'Tropical Vibes',
    badgeHex: '#34D399',
    skyTop: '#0EA5E9',
    skyBot: '#99F6E4',
    ground: '#ECFDF5',
    road: '#134E4A',
    curbA: '#F59E0B',
    curbB: '#34D399',
    accent: '#10B981',
  },
];

export type DifficultyLevel = 'easy' | 'normal' | 'hard';
export type FxIntensity = 'low' | 'medium' | 'high';
export type ControlPreference = 'auto' | 'keyboard' | 'touch';

export interface PersonalGameSettings {
  difficulty: DifficultyLevel;
  speedScale: 0.85 | 1 | 1.15;
  volume: number;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  vibrationEnabled: boolean;
  controlPref: ControlPreference;
  fxIntensity: FxIntensity;
}

export interface GameCustomConfig {
  theme: ThemePresetId;
  primaryColor: string;
  skin: string;
  secondaryStyle: string;
  effectColor: string;
  trailStyle: string;
  settings: PersonalGameSettings;
}

const DEFAULT_SETTINGS: PersonalGameSettings = {
  difficulty: 'normal',
  speedScale: 1,
  volume: 85,
  musicEnabled: false,
  sfxEnabled: true,
  vibrationEnabled: true,
  controlPref: 'auto',
  fxIntensity: 'medium',
};

export const DEFAULT_GAME_CONFIGS: Record<GameId, GameCustomConfig> = {
  'turbo-kart': {
    theme: 'default',
    primaryColor: 'default',
    skin: 'classic',
    secondaryStyle: 'sport',
    effectColor: '#FFE885',
    trailStyle: 'sparks',
    settings: { ...DEFAULT_SETTINGS },
  },
  'drift-park': {
    theme: 'default',
    primaryColor: 'default',
    skin: 'clean',
    secondaryStyle: 'alloy',
    effectColor: 'rgba(255, 248, 195, 0.2)',
    trailStyle: 'rubber',
    settings: { ...DEFAULT_SETTINGS },
  },
  'grand-archery': {
    theme: 'default',
    primaryColor: 'default',
    skin: 'classic',
    secondaryStyle: '#FB7185',
    effectColor: 'sparks',
    trailStyle: 'crisp',
    settings: { ...DEFAULT_SETTINGS },
  },
  'metro-express': {
    theme: 'default',
    primaryColor: 'default',
    skin: 'classic',
    secondaryStyle: 'warm',
    effectColor: '#FFE885',
    trailStyle: 'air',
    settings: { ...DEFAULT_SETTINGS },
  },
  'zen-pottery': {
    theme: 'default',
    primaryColor: 'default',
    skin: 'oak',
    secondaryStyle: 'satin',
    effectColor: '#FDE047',
    trailStyle: 'embers',
    settings: { ...DEFAULT_SETTINGS },
  },
};

const STORAGE_PREFIX = 'anjali-game-custom-v1-';

export function getThemePalette(themeId: ThemePresetId): ThemePalette {
  return THEME_PRESETS.find((t) => t.id === themeId) ?? THEME_PRESETS[0];
}

export function loadGameCustomConfig(gameId: GameId): GameCustomConfig {
  const def = DEFAULT_GAME_CONFIGS[gameId];
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + gameId);
    if (!raw) return structuredClone(def);
    const parsed = JSON.parse(raw) as Partial<GameCustomConfig>;
    return {
      theme: THEME_PRESETS.some((t) => t.id === parsed.theme) ? (parsed.theme as ThemePresetId) : def.theme,
      primaryColor: typeof parsed.primaryColor === 'string' ? parsed.primaryColor : def.primaryColor,
      skin: typeof parsed.skin === 'string' ? parsed.skin : def.skin,
      secondaryStyle: typeof parsed.secondaryStyle === 'string' ? parsed.secondaryStyle : def.secondaryStyle,
      effectColor: typeof parsed.effectColor === 'string' ? parsed.effectColor : def.effectColor,
      trailStyle: typeof parsed.trailStyle === 'string' ? parsed.trailStyle : def.trailStyle,
      settings: {
        difficulty:
          parsed.settings?.difficulty === 'easy' || parsed.settings?.difficulty === 'hard'
            ? parsed.settings.difficulty
            : 'normal',
        speedScale:
          parsed.settings?.speedScale === 0.85 || parsed.settings?.speedScale === 1.15
            ? parsed.settings.speedScale
            : 1,
        volume:
          typeof parsed.settings?.volume === 'number'
            ? Math.max(0, Math.min(100, parsed.settings.volume))
            : def.settings.volume,
        musicEnabled:
          typeof parsed.settings?.musicEnabled === 'boolean'
            ? parsed.settings.musicEnabled
            : def.settings.musicEnabled,
        sfxEnabled:
          typeof parsed.settings?.sfxEnabled === 'boolean'
            ? parsed.settings.sfxEnabled
            : def.settings.sfxEnabled,
        vibrationEnabled:
          typeof parsed.settings?.vibrationEnabled === 'boolean'
            ? parsed.settings.vibrationEnabled
            : def.settings.vibrationEnabled,
        controlPref:
          parsed.settings?.controlPref === 'keyboard' || parsed.settings?.controlPref === 'touch'
            ? parsed.settings.controlPref
            : 'auto',
        fxIntensity:
          parsed.settings?.fxIntensity === 'low' || parsed.settings?.fxIntensity === 'high'
            ? parsed.settings.fxIntensity
            : 'medium',
      },
    };
  } catch {
    return structuredClone(def);
  }
}

export function saveGameCustomConfig(gameId: GameId, config: GameCustomConfig): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + gameId, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function resetGameCustomConfig(gameId: GameId): GameCustomConfig {
  const fresh = structuredClone(DEFAULT_GAME_CONFIGS[gameId]);
  saveGameCustomConfig(gameId, fresh);
  return fresh;
}
