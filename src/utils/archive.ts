import {
  INITIAL_FAQS,
  INITIAL_PROJECTS,
  type CreatorGroup,
  type FaqItem,
  type ProjectItem,
  type ProjectStatus,
} from '../data/projects';
import {
  normalizePreferences,
  type UserPreferences,
} from '../data/theme';

export interface ArchiveBundle {
  schema: 'agent69-archive-v1';
  exportedAt: string;
  preferences: UserPreferences;
  projects: ProjectItem[];
  faqs: FaqItem[];
}

export function serializeArchive(
  projects: readonly ProjectItem[],
  preferences: UserPreferences,
  faqs: readonly FaqItem[] = INITIAL_FAQS,
): string {
  const bundle: ArchiveBundle = {
    schema: 'agent69-archive-v1',
    exportedAt: new Date().toISOString(),
    preferences,
    projects: [...projects],
    faqs: [...faqs],
  };
  return JSON.stringify(bundle, null, 2);
}

function isCreatorGroup(val: unknown): val is CreatorGroup {
  return val === 'ai' || val === 'me' || val === 'both';
}

function isProjectStatus(val: unknown): val is ProjectStatus {
  return val === 'alive' || val === 'dead';
}

export type ParseArchiveResult =
  | { ok: true; projects: ProjectItem[]; faqs: FaqItem[]; preferences: UserPreferences }
  | { ok: false; error: string };

export function parseArchiveImport(rawJson: string): ParseArchiveResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Archive payload must be a JSON object.' };
  }

  const record = parsed as Record<string, unknown>;
  if (record.schema !== 'agent69-archive-v1') {
    return { ok: false, error: 'Unsupported archive schema. Expected agent69-archive-v1.' };
  }

  if (!Array.isArray(record.projects) || record.projects.length === 0) {
    return { ok: false, error: 'Archive must contain a non-empty projects array.' };
  }

  const validatedProjects: ProjectItem[] = [];
  for (let i = 0; i < record.projects.length; i += 1) {
    const item = record.projects[i];
    if (!item || typeof item !== 'object') {
      return { ok: false, error: `Project entry #${i + 1} is invalid.` };
    }
    const obj = item as Record<string, unknown>;
    if (
      typeof obj.id !== 'string' ||
      !obj.id.trim() ||
      typeof obj.name !== 'string' ||
      !obj.name.trim() ||
      !isCreatorGroup(obj.creator) ||
      !isProjectStatus(obj.status) ||
      typeof obj.platform !== 'string' ||
      typeof obj.tagline !== 'string' ||
      typeof obj.description !== 'string'
    ) {
      return { ok: false, error: `Project entry #${i + 1} is missing required fields.` };
    }

    validatedProjects.push({
      id: obj.id.trim(),
      index: typeof obj.index === 'number' && Number.isFinite(obj.index) ? obj.index : i + 1,
      name: obj.name.trim(),
      creator: obj.creator,
      status: obj.status,
      platform: obj.platform,
      tagline: obj.tagline,
      description: obj.description,
      causeOfDeath: typeof obj.causeOfDeath === 'string' ? obj.causeOfDeath : undefined,
    });
  }

  let validatedFaqs: FaqItem[] = [...INITIAL_FAQS];
  if (Array.isArray(record.faqs) && record.faqs.length > 0) {
    const nextFaqs: FaqItem[] = [];
    for (let i = 0; i < record.faqs.length; i += 1) {
      const f = record.faqs[i];
      if (f && typeof f === 'object') {
        const obj = f as Record<string, unknown>;
        if (
          typeof obj.id === 'string' &&
          obj.id.trim() &&
          typeof obj.question === 'string' &&
          obj.question.trim() &&
          typeof obj.answer === 'string' &&
          obj.answer.trim()
        ) {
          nextFaqs.push({
            id: obj.id.trim(),
            question: obj.question.trim(),
            answer: obj.answer.trim(),
          });
        }
      }
    }
    if (nextFaqs.length > 0) {
      validatedFaqs = nextFaqs;
    }
  }

  const rawPrefs = (record.preferences && typeof record.preferences === 'object'
    ? record.preferences
    : {}) as Record<string, unknown>;

  const preferences = normalizePreferences(rawPrefs);

  return { ok: true, projects: validatedProjects, faqs: validatedFaqs, preferences };
}

export function loadStoredProjects(): ProjectItem[] {
  if (typeof window === 'undefined') return INITIAL_PROJECTS;
  try {
    const raw = window.localStorage.getItem('agent69.projects.v2');
    if (!raw) return INITIAL_PROJECTS;
    const parsed = parseArchiveImport(raw);
    if (parsed.ok) return parsed.projects;
    return INITIAL_PROJECTS;
  } catch {
    return INITIAL_PROJECTS;
  }
}

export function saveStoredProjects(
  projects: readonly ProjectItem[],
  prefs: UserPreferences,
  faqs: readonly FaqItem[] = INITIAL_FAQS,
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('agent69.projects.v2', serializeArchive(projects, prefs, faqs));
  } catch {
    // Ignore storage errors
  }
}
