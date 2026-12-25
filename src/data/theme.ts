export type AccentId = 'cyan' | 'red' | 'yellow' | 'pink' | 'green' | 'purple';
export type PowerMode = 'fast' | 'balanced' | 'battery';
export type OrientationMode = 'auto' | 'landscape' | 'portrait';

export interface AccentTheme {
  id: AccentId;
  label: string;
  hex: string;
  rgb: string;
  contrastHex: string;
  threeHex: number;
}

export const ACCENT_THEMES: Record<AccentId, AccentTheme> = {
  cyan: {
    id: 'cyan',
    label: 'Cyan',
    hex: '#00F0FF',
    rgb: '0, 240, 255',
    contrastHex: '#000000',
    threeHex: 0x00f0ff,
  },
  red: {
    id: 'red',
    label: 'Red',
    hex: '#FF2A4B',
    rgb: '255, 42, 75',
    contrastHex: '#FFFFFF',
    threeHex: 0xff2a4b,
  },
  yellow: {
    id: 'yellow',
    label: 'Yellow',
    hex: '#FACC15',
    rgb: '250, 204, 21',
    contrastHex: '#000000',
    threeHex: 0xfacc15,
  },
  pink: {
    id: 'pink',
    label: 'Pink',
    hex: '#FF2EC4',
    rgb: '255, 46, 196',
    contrastHex: '#000000',
    threeHex: 0xff2ec4,
  },
  green: {
    id: 'green',
    label: 'Green',
    hex: '#22FF66',
    rgb: '34, 255, 102',
    contrastHex: '#000000',
    threeHex: 0x22ff66,
  },
  purple: {
    id: 'purple',
    label: 'Purple',
    hex: '#A855F7',
    rgb: '168, 85, 247',
    contrastHex: '#FFFFFF',
    threeHex: 0xa855f7,
  },
};

export const ACCENT_LIST: AccentTheme[] = Object.values(ACCENT_THEMES);

export interface UserPreferences {
  accent: AccentId;
  powerMode: PowerMode;
  orientation: OrientationMode;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  accent: 'cyan',
  powerMode: 'fast',
  orientation: 'auto',
};

const STORAGE_KEY = 'agent69.preferences.v1';

export function isValidAccent(value: unknown): value is AccentId {
  return typeof value === 'string' && value in ACCENT_THEMES;
}

export function isValidPowerMode(value: unknown): value is PowerMode {
  return value === 'fast' || value === 'balanced' || value === 'battery';
}

export function isValidOrientation(value: unknown): value is OrientationMode {
  return value === 'auto' || value === 'landscape' || value === 'portrait';
}

export function loadPreferences(): UserPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      accent: isValidAccent(parsed.accent) ? parsed.accent : DEFAULT_PREFERENCES.accent,
      powerMode: isValidPowerMode(parsed.powerMode) ? parsed.powerMode : DEFAULT_PREFERENCES.powerMode,
      orientation: isValidOrientation(parsed.orientation) ? parsed.orientation : DEFAULT_PREFERENCES.orientation,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function applyAccentToDocument(accentId: AccentId): void {
  if (typeof document === 'undefined') return;
  const theme = ACCENT_THEMES[accentId];
  const root = document.documentElement;
  root.style.setProperty('--accent', theme.hex);
  root.style.setProperty('--accent-rgb', theme.rgb);
  root.style.setProperty('--accent-contrast', theme.contrastHex);
}
