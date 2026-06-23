import { describe, expect, it } from 'vitest';
import { AppStatus } from '@/types';
import {
  COMPARE_TRANSLATION_DRAFT_STORAGE_KEY,
  COMPARE_TRANSLATION_SNAPSHOTS_STORAGE_KEY,
  SIMPLE_TRANSLATION_DRAFT_STORAGE_KEY,
  SIMPLE_TRANSLATION_SNAPSHOTS_STORAGE_KEY,
  loadTranslationDraft,
  loadTranslationSnapshots,
  persistTranslationDraft,
  persistTranslationSnapshot,
  trimTranslationSnapshots,
  type TranslationSnapshotCacheEntry,
} from './translationSessionCache';

function createSnapshot(
  id: string,
  inputText: string,
  updatedAt: string,
): Omit<TranslationSnapshotCacheEntry, 'version' | 'mode'> {
  return {
    id,
    createdAt: updatedAt,
    updatedAt,
    inputText,
    status: AppStatus.SUCCESS,
    taskViews: [
      {
        taskKey: 'French:openai:gpt-4o',
        language: 'French',
        modelKey: 'openai:gpt-4o',
        modelName: 'GPT-4o',
        providerName: 'OpenAI',
        status: 'success',
        retryCount: 0,
      },
    ],
    translations: [
      {
        language: 'French',
        code: 'fr',
        text: 'Bonjour',
        tone: 'neutral',
        confidence: 95,
      },
    ],
    structureSnapshot: {
      sourceLanguage: 'English',
      sourceLanguageLabel: 'English',
      targetLanguage: 'French',
      targetLanguageLabel: 'Francais / French',
      targetLanguageConfig: {
        name: 'French',
        nativeName: 'Francais',
        code: 'fr',
        color: '#0ea5e9',
        bgColor: '#e0f2fe',
        borderColor: '#bae6fd',
      },
      modelKey: 'openai:gpt-4o',
      modelId: 'gpt-4o',
      modelName: 'GPT-4o',
      providerId: 'openai',
      providerName: 'OpenAI',
    },
  };
}

describe('translationSessionCache', () => {
  it('stores one draft per mode with only input text metadata', () => {
    persistTranslationDraft('simple', 'hello', new Date('2026-06-23T00:00:00Z'));
    persistTranslationDraft('compare', 'bonjour', new Date('2026-06-23T00:01:00Z'));

    expect(loadTranslationDraft('simple')).toEqual({
      version: 1,
      inputText: 'hello',
      updatedAt: '2026-06-23T00:00:00.000Z',
    });
    expect(loadTranslationDraft('compare')).toEqual({
      version: 1,
      inputText: 'bonjour',
      updatedAt: '2026-06-23T00:01:00.000Z',
    });
  });

  it('keeps only the most recent snapshot when limit is one', () => {
    persistTranslationSnapshot(
      'simple',
      createSnapshot('one', 'first', '2026-06-23T00:00:00.000Z'),
      1,
    );
    persistTranslationSnapshot(
      'simple',
      createSnapshot('two', 'second', '2026-06-23T00:01:00.000Z'),
      1,
    );

    expect(loadTranslationSnapshots('simple').map((entry) => entry.id)).toEqual([
      'two',
    ]);
  });

  it('keeps the most recent N snapshots and trims when requested', () => {
    persistTranslationSnapshot(
      'compare',
      createSnapshot('one', 'first', '2026-06-23T00:00:00.000Z'),
      3,
    );
    persistTranslationSnapshot(
      'compare',
      createSnapshot('two', 'second', '2026-06-23T00:01:00.000Z'),
      3,
    );
    persistTranslationSnapshot(
      'compare',
      createSnapshot('three', 'third', '2026-06-23T00:02:00.000Z'),
      2,
    );

    expect(loadTranslationSnapshots('compare').map((entry) => entry.id)).toEqual([
      'three',
      'two',
    ]);

    trimTranslationSnapshots('compare', 1);

    expect(loadTranslationSnapshots('compare').map((entry) => entry.id)).toEqual([
      'three',
    ]);
  });

  it('keeps simple and compare snapshot stores separate', () => {
    persistTranslationSnapshot(
      'simple',
      createSnapshot('simple-one', 'simple', '2026-06-23T00:00:00.000Z'),
      2,
    );
    persistTranslationSnapshot(
      'compare',
      createSnapshot('compare-one', 'compare', '2026-06-23T00:00:00.000Z'),
      2,
    );

    expect(loadTranslationSnapshots('simple')[0].id).toBe('simple-one');
    expect(loadTranslationSnapshots('compare')[0].id).toBe('compare-one');
  });

  it('returns empty values for malformed storage', () => {
    localStorage.setItem(SIMPLE_TRANSLATION_DRAFT_STORAGE_KEY, '{bad-json');
    localStorage.setItem(SIMPLE_TRANSLATION_SNAPSHOTS_STORAGE_KEY, '{bad-json');
    localStorage.setItem(COMPARE_TRANSLATION_DRAFT_STORAGE_KEY, JSON.stringify({ version: 2 }));
    localStorage.setItem(COMPARE_TRANSLATION_SNAPSHOTS_STORAGE_KEY, JSON.stringify([{ version: 2 }]));

    expect(loadTranslationDraft('simple')).toBeNull();
    expect(loadTranslationSnapshots('simple')).toEqual([]);
    expect(loadTranslationDraft('compare')).toBeNull();
    expect(loadTranslationSnapshots('compare')).toEqual([]);
  });
});
