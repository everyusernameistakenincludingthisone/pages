import type { CreatorGroup } from './projects';

export type AccentId = 'cyan' | 'red' | 'yellow' | 'pink' | 'green' | 'purple';
export type PowerMode = 'fast' | 'balanced' | 'battery';
export type OrientationMode = 'auto' | 'landscape' | 'portrait';
export type NavTabId = 'overview' | 'featured' | 'archive' | 'faq' | 'settings';
export type CreatorTabId = 'all' | CreatorGroup;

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

export const DEFAULT_NAV_ORDER: NavTabId[] = [
  'overview',
  'featured',
  'archive',
  'faq',
  'settings',
];

export const DEFAULT_CREATOR_TAB_ORDER: CreatorTabId[] = ['all', 'ai', 'me', 'both'];

export const NAV_TAB_META: Record<NavTabId, { href: string; label: string }> = {
  overview: { href: '#top', label: 'Overview' },
  featured: { href: '#featured', label: 'Alive' },
  archive: { href: '#archive', label: 'Archive' },
  faq: { href: '#faq', label: 'FAQ' },
  settings: { href: '#settings', label: 'Settings' },
};

export interface UserPreferences {
  accent: AccentId;
  powerMode: PowerMode;
  orientation: OrientationMode;
  uiScale: number;
  textScale: number;
  navOrder: NavTabId[];
  creatorTabOrder: CreatorTabId[];
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  accent: 'cyan',
  powerMode: 'fast',
  orientation: 'auto',
  uiScale: 1,
  textScale: 1,
  navOrder: DEFAULT_NAV_ORDER,
  creatorTabOrder: DEFAULT_CREATOR_TAB_ORDER,
};

const STORAGE_KEY = 'agent69.preferences.v2';

export function isValidAccent(value: unknown): value is AccentId {
  return typeof value === 'string' && value in ACCENT_THEMES;
}

export function isValidPowerMode(value: unknown): value is PowerMode {
  return value === 'fast' || value === 'balanced' || value === 'battery';
}

export function isValidOrientation(value: unknown): value is OrientationMode {
  return value === 'auto' || value === 'landscape' || value === 'portrait';
}

export function clampScale(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Number(Math.max(min, Math.min(max, value)).toFixed(2));
}

export function normalizeOrder<T extends string>(
  input: unknown,
  defaults: readonly T[],
): T[] {
  if (!Array.isArray(input)) return [...defaults];
  const validSet = new Set<T>(defaults);
  const seen = new Set<T>();
  const out: T[] = [];
  for (const item of input) {
    if (typeof item === 'string' && validSet.has(item as T) && !seen.has(item as T)) {
      seen.add(item as T);
      out.push(item as T);
    }
  }
  for (const item of defaults) {
    if (!seen.has(item)) {
      out.push(item);
    }
  }
  return out;
}

export function reorderItems<T>(list: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return [...list];
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function normalizePreferences(raw: Partial<Record<string, unknown>>): UserPreferences {
  return {
    accent: isValidAccent(raw.accent) ? raw.accent : DEFAULT_PREFERENCES.accent,
    powerMode: isValidPowerMode(raw.powerMode) ? raw.powerMode : DEFAULT_PREFERENCES.powerMode,
    orientation: isValidOrientation(raw.orientation)
      ? raw.orientation
      : DEFAULT_PREFERENCES.orientation,
    uiScale: clampScale(raw.uiScale, 0.85, 1.2, DEFAULT_PREFERENCES.uiScale),
    textScale: clampScale(raw.textScale, 0.85, 1.3, DEFAULT_PREFERENCES.textScale),
    navOrder: normalizeOrder<NavTabId>(raw.navOrder, DEFAULT_NAV_ORDER),
    creatorTabOrder: normalizeOrder<CreatorTabId>(raw.creatorTabOrder, DEFAULT_CREATOR_TAB_ORDER),
  };
}

export function loadPreferences(): UserPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem('agent69.preferences.v1');
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return normalizePreferences(parsed);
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

export function applyPreferencesToDocument(prefs: UserPreferences): void {
  if (typeof document === 'undefined') return;
  const theme = ACCENT_THEMES[prefs.accent];
  const root = document.documentElement;
  root.style.setProperty('--accent', theme.hex);
  root.style.setProperty('--accent-rgb', theme.rgb);
  root.style.setProperty('--accent-contrast', theme.contrastHex);
  root.style.setProperty('--ui-scale', String(prefs.uiScale));
  root.style.setProperty('--text-scale', String(prefs.textScale));
  root.style.fontSize = `${Math.round(prefs.textScale * 100)}%`;
  root.classList.toggle('reduce-motion', prefs.powerMode === 'battery');
}

export function applyAccentToDocument(accentId: AccentId): void {
  if (typeof document === 'undefined') return;
  const theme = ACCENT_THEMES[accentId];
  const root = document.documentElement;
  root.style.setProperty('--accent', theme.hex);
  root.style.setProperty('--accent-rgb', theme.rgb);
  root.style.setProperty('--accent-contrast', theme.contrastHex);
}
