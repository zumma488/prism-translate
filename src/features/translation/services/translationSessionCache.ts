import type {
  AppStatus,
  LanguageConfig,
  TranslationResult,
  TranslationTaskView,
} from '@/types';

export type TranslationCacheMode = 'simple' | 'compare';

export interface TranslationDraftCacheEntry {
  version: 1;
  inputText: string;
  updatedAt: string;
}

export interface SnapshotLanguageConfig {
  name: string;
  nativeName?: string;
  code: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export interface SimpleTranslationStructureSnapshot {
  sourceLanguage: string;
  sourceLanguageLabel: string;
  targetLanguage: string;
  targetLanguageLabel: string;
  targetLanguageConfig: SnapshotLanguageConfig;
  modelKey: string;
  modelId: string;
  modelName: string;
  providerId: string;
  providerName: string;
}

export interface CompareTranslationTaskSnapshot {
  taskKey: string;
  language: string;
  languageLabel: string;
  languageConfig: SnapshotLanguageConfig;
  modelKey: string;
  modelId: string;
  modelName: string;
  providerId: string;
  providerName: string;
}

export interface CompareTranslationStructureSnapshot {
  targetLanguages: Array<{
    language: string;
    languageLabel: string;
    languageConfig: SnapshotLanguageConfig;
  }>;
  languageModels: Record<string, string[]>;
  activeModelKey: string;
  tasks: CompareTranslationTaskSnapshot[];
}

export type TranslationStructureSnapshot =
  | SimpleTranslationStructureSnapshot
  | CompareTranslationStructureSnapshot;

export interface TranslationSnapshotCacheEntry {
  version: 1;
  id: string;
  mode: TranslationCacheMode;
  createdAt: string;
  updatedAt: string;
  inputText: string;
  status: AppStatus;
  taskViews: TranslationTaskView[];
  translations: TranslationResult[];
  structureSnapshot: TranslationStructureSnapshot;
}

export const SIMPLE_TRANSLATION_DRAFT_STORAGE_KEY =
  'prism-simple-translation-draft-v1';
export const COMPARE_TRANSLATION_DRAFT_STORAGE_KEY =
  'prism-compare-translation-draft-v1';
export const SIMPLE_TRANSLATION_SNAPSHOTS_STORAGE_KEY =
  'prism-simple-translation-snapshots-v1';
export const COMPARE_TRANSLATION_SNAPSHOTS_STORAGE_KEY =
  'prism-compare-translation-snapshots-v1';

function getDraftStorageKey(mode: TranslationCacheMode) {
  return mode === 'simple'
    ? SIMPLE_TRANSLATION_DRAFT_STORAGE_KEY
    : COMPARE_TRANSLATION_DRAFT_STORAGE_KEY;
}

function getSnapshotsStorageKey(mode: TranslationCacheMode) {
  return mode === 'simple'
    ? SIMPLE_TRANSLATION_SNAPSHOTS_STORAGE_KEY
    : COMPARE_TRANSLATION_SNAPSHOTS_STORAGE_KEY;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDraftEntry(value: unknown): value is TranslationDraftCacheEntry {
  return (
    isObject(value) &&
    value.version === 1 &&
    typeof value.inputText === 'string' &&
    typeof value.updatedAt === 'string'
  );
}

function isSnapshotEntry(
  value: unknown,
  mode: TranslationCacheMode,
): value is TranslationSnapshotCacheEntry {
  return (
    isObject(value) &&
    value.version === 1 &&
    value.mode === mode &&
    typeof value.id === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string' &&
    typeof value.inputText === 'string' &&
    Array.isArray(value.taskViews) &&
    Array.isArray(value.translations) &&
    isObject(value.structureSnapshot)
  );
}

export function loadTranslationDraft(
  mode: TranslationCacheMode,
): TranslationDraftCacheEntry | null {
  try {
    const raw = localStorage.getItem(getDraftStorageKey(mode));
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as unknown;
    return isDraftEntry(parsed) ? parsed : null;
  } catch (error) {
    console.error('Failed to load translation draft', error);
    return null;
  }
}

export function persistTranslationDraft(
  mode: TranslationCacheMode,
  inputText: string,
  now = new Date(),
) {
  const entry: TranslationDraftCacheEntry = {
    version: 1,
    inputText,
    updatedAt: now.toISOString(),
  };

  localStorage.setItem(getDraftStorageKey(mode), JSON.stringify(entry));
}

export function loadTranslationSnapshots(mode: TranslationCacheMode) {
  try {
    const raw = localStorage.getItem(getSnapshotsStorageKey(mode));
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((entry) => isSnapshotEntry(entry, mode))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    console.error('Failed to load translation snapshots', error);
    return [];
  }
}

export function persistTranslationSnapshot(
  mode: TranslationCacheMode,
  snapshot: Omit<TranslationSnapshotCacheEntry, 'version' | 'mode'>,
  limit: number,
) {
  const normalizedLimit = Math.max(1, Math.trunc(limit));
  const entry: TranslationSnapshotCacheEntry = {
    ...snapshot,
    version: 1,
    mode,
  };
  const existing = loadTranslationSnapshots(mode).filter(
    (item) => item.id !== entry.id,
  );
  const nextEntries = [entry, ...existing]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, normalizedLimit);

  localStorage.setItem(
    getSnapshotsStorageKey(mode),
    JSON.stringify(nextEntries),
  );

  return nextEntries;
}

export function trimTranslationSnapshots(
  mode: TranslationCacheMode,
  limit: number,
) {
  const normalizedLimit = Math.max(1, Math.trunc(limit));
  const nextEntries = loadTranslationSnapshots(mode).slice(0, normalizedLimit);
  localStorage.setItem(
    getSnapshotsStorageKey(mode),
    JSON.stringify(nextEntries),
  );
  return nextEntries;
}

export function createTranslationSnapshotId(mode: TranslationCacheMode) {
  const randomPart =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);

  return `${mode}-${Date.now()}-${randomPart}`;
}

export function toSnapshotLanguageConfig(
  config: LanguageConfig,
): SnapshotLanguageConfig {
  return {
    name: config.name,
    nativeName: config.nativeName,
    code: config.code,
    color: config.color,
    bgColor: config.bgColor,
    borderColor: config.borderColor,
  };
}

export function getSnapshotSummary(entry: TranslationSnapshotCacheEntry) {
  const normalized = entry.inputText.trim().replace(/\s+/g, ' ');
  return normalized.length > 42 ? `${normalized.slice(0, 42)}...` : normalized;
}
