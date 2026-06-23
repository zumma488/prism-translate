'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_CONFIGS } from '@/constants';
import { useAppSettings } from '@/features/settings/hooks/useAppSettings';
import { usePersistedTargetLanguages } from '@/features/translation/hooks/usePersistedTargetLanguages';
import { useTranslationRunner } from '@/features/translation/hooks/useTranslationRunner';
import {
  AUTO_SOURCE_LANGUAGE,
  loadSimpleSourceLanguage,
  loadSimpleTargetLanguage,
  persistSimpleSourceLanguage,
  persistSimpleTargetLanguage,
} from '@/features/translation/services/simpleTranslationPreferences';
import {
  getActiveModelMeta,
  getEnabledModels,
} from '@/features/translation/services/translationOrchestrator';
import TranslationCard from '@/features/translation/components/TranslationCard';
import { SingleModelSelect } from '@/features/translation/components/SingleModelSelect';
import { TranslationSnapshotMenu } from '@/features/translation/components/TranslationSnapshotMenu';
import { AppStatus, type LanguageConfig } from '@/types';
import {
  createTranslationSnapshotId,
  loadTranslationDraft,
  loadTranslationSnapshots,
  persistTranslationDraft,
  persistTranslationSnapshot,
  toSnapshotLanguageConfig,
  type SimpleTranslationStructureSnapshot,
  type TranslationSnapshotCacheEntry,
} from '@/features/translation/services/translationSessionCache';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

const LANGUAGE_OPTIONS = Object.values(LANGUAGE_CONFIGS);
const MAX_INPUT_LENGTH = 5000;

export function SimpleTranslationWorkspace() {
  const { t } = useTranslation();
  const router = useRouter();
  const [inputText, setInputText] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState(AUTO_SOURCE_LANGUAGE);
  const [targetLanguage, setTargetLanguage] = useState('Chinese');
  const [hasLoadedPreferences, setHasLoadedPreferences] = useState(false);
  const [snapshots, setSnapshots] = useState<TranslationSnapshotCacheEntry[]>([]);
  const [persistedTargetLanguages, , hasLoadedPersistedLanguages] =
    usePersistedTargetLanguages();
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const {
    selectActiveModel,
    settings,
    settingsLoaded,
  } = useAppSettings();

  const enabledModels = getEnabledModels(settings.providers);
  const currentModel = getActiveModelMeta(
    enabledModels,
    settings.activeModelKey,
  );
  const isReady =
    settingsLoaded && hasLoadedPersistedLanguages && hasLoadedPreferences;
  const activeModelKey = currentModel?.uniqueId || settings.activeModelKey;
  const singleLanguageModels = useMemo(
    () => (activeModelKey ? { [targetLanguage]: [activeModelKey] } : {}),
    [activeModelKey, targetLanguage],
  );
  const targetLanguages = useMemo(() => [targetLanguage], [targetLanguage]);
  const {
    status,
    taskViews,
    translations,
    translate,
    restoreTranslationState,
  } = useTranslationRunner({
    targetLanguages,
    languageModels: singleLanguageModels,
    activeModelKey,
    providers: settings.providers,
    enabledModels,
    executionMode: settings.executionMode,
    hasActiveModel: Boolean(currentModel),
    sourceLanguage,
    onMissingModel: () => router.push('/settings/providers/models'),
    onError: (message) => alert(message),
  });

  useEffect(() => {
    if (!hasLoadedPersistedLanguages) {
      return;
    }

    setSourceLanguage(loadSimpleSourceLanguage());
    setTargetLanguage(loadSimpleTargetLanguage(persistedTargetLanguages));
    const draft = loadTranslationDraft('simple');
    if (draft) {
      setInputText(draft.inputText);
    }
    setSnapshots(loadTranslationSnapshots('simple'));
    setHasLoadedPreferences(true);
  }, [hasLoadedPersistedLanguages, persistedTargetLanguages]);

  useEffect(() => {
    if (!hasLoadedPreferences) {
      return;
    }

    persistTranslationDraft('simple', inputText);
  }, [hasLoadedPreferences, inputText]);

  useEffect(() => {
    if (!hasLoadedPreferences) {
      return;
    }

    persistSimpleSourceLanguage(sourceLanguage);
  }, [hasLoadedPreferences, sourceLanguage]);

  useEffect(() => {
    if (!hasLoadedPreferences) {
      return;
    }

    persistSimpleTargetLanguage(targetLanguage);
  }, [hasLoadedPreferences, targetLanguage]);

  useEffect(() => {
    textAreaRef.current?.focus();
  }, []);

  const handleTranslate = async () => {
    const result = await translate(inputText);

    if (!result || result.status !== AppStatus.SUCCESS) {
      return;
    }

    const now = new Date().toISOString();
    const targetConfig = resolveLanguageConfig(targetLanguage);
    const structureSnapshot: SimpleTranslationStructureSnapshot = {
      sourceLanguage,
      sourceLanguageLabel:
        sourceLanguage === AUTO_SOURCE_LANGUAGE
          ? t('translation.input.autoDetect')
          : formatLanguageName(resolveLanguageConfig(sourceLanguage)),
      targetLanguage,
      targetLanguageLabel: formatLanguageName(targetConfig),
      targetLanguageConfig: toSnapshotLanguageConfig(targetConfig),
      modelKey: activeModelKey,
      modelId: currentModel?.modelId || '',
      modelName: currentModel?.modelName || '',
      providerId: currentModel?.provider.id || '',
      providerName: currentModel?.providerName || '',
    };
    const nextSnapshots = persistTranslationSnapshot(
      'simple',
      {
        id: createTranslationSnapshotId('simple'),
        createdAt: now,
        updatedAt: now,
        inputText,
        status: result.status,
        taskViews: result.taskViews,
        translations: result.translations,
        structureSnapshot,
      },
      settings.translationCacheLimit,
    );

    setSnapshots(nextSnapshots);
  };

  const handleSwapLanguages = () => {
    if (sourceLanguage === AUTO_SOURCE_LANGUAGE) {
      return;
    }

    setSourceLanguage(targetLanguage);
    setTargetLanguage(sourceLanguage);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();

      if (inputText.trim() && status !== AppStatus.LOADING) {
        handleTranslate();
      }
    }
  };

  const activeTaskView = taskViews[0];

  const handleSnapshotSelect = (snapshot: TranslationSnapshotCacheEntry) => {
    setInputText(snapshot.inputText);
    restoreTranslationState({
      nextTaskViews: snapshot.taskViews,
      nextTranslations: snapshot.translations,
      nextStatus: AppStatus.SUCCESS,
      submittedInputText: snapshot.inputText,
    });
    persistTranslationDraft('simple', snapshot.inputText);
  };

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-[1800px] flex-col px-3 py-3 sm:px-6 sm:py-5">
      {!isReady ? (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          {t('common.loading')}
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.88fr)]">
          <section className="flex min-h-[420px] flex-col rounded-2xl border border-border/70 bg-card/82 backdrop-blur">
            <div className="grid gap-3 border-b border-border/70 p-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end sm:p-4">
              <LanguageSelect
                id="source-language"
                label={t('simpleTranslation.sourceLanguage')}
                value={sourceLanguage}
                onValueChange={setSourceLanguage}
                includeAuto
              />

              <Button
                type="button"
                variant="outline"
                size="icon"
                className="hidden size-10 justify-self-center border-border/70 bg-background/65 shadow-none sm:inline-flex"
                onClick={handleSwapLanguages}
                disabled={sourceLanguage === AUTO_SOURCE_LANGUAGE || status === AppStatus.LOADING}
                title={t('simpleTranslation.swapLanguages')}
              >
                <Icon name="swap_horiz" size={18} />
              </Button>

              <LanguageSelect
                id="target-language"
                label={t('simpleTranslation.targetLanguage')}
                value={targetLanguage}
                onValueChange={setTargetLanguage}
              />
            </div>

            <div className="flex min-h-0 flex-1 flex-col">
              <Textarea
                ref={textAreaRef}
                value={inputText}
                onChange={(event) => setInputText(event.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={MAX_INPUT_LENGTH}
                placeholder={t('translation.input.placeholder')}
                className="min-h-[260px] flex-1 resize-none rounded-none border-0 bg-transparent p-4 text-base leading-relaxed shadow-none outline-none sm:p-5 md:text-lg"
              />

              <div className="flex flex-col gap-3 border-t border-border/70 bg-muted/35 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground sm:text-sm">
                  <Icon name="language" size={16} />
                  <span className="truncate">
                    {sourceLanguage === AUTO_SOURCE_LANGUAGE
                      ? t('translation.input.autoDetect')
                      : formatLanguageName(
                          resolveLanguageConfig(sourceLanguage),
                        )}
                  </span>
                  <Icon name="arrow_forward" size={16} />
                  <span className="truncate font-medium text-foreground">
                    {formatLanguageName(resolveLanguageConfig(targetLanguage))}
                  </span>
                  <span className="hidden text-border sm:inline">|</span>
                  <span className="hidden sm:inline">
                    {t('translation.input.charCount', {
                      count: inputText.length,
                    })}
                  </span>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <TranslationSnapshotMenu
                    snapshots={snapshots}
                    onSelectSnapshot={handleSnapshotSelect}
                    triggerClassName="h-10 gap-2 shadow-none"
                  />

                  <SingleModelSelect
                    enabledModels={enabledModels}
                    currentModel={currentModel}
                    activeModelKey={activeModelKey}
                    onModelSelect={selectActiveModel}
                    triggerClassName="w-full sm:w-[260px]"
                  />

                  <Button
                    onClick={handleTranslate}
                    disabled={
                      status === AppStatus.LOADING ||
                      !inputText.trim() ||
                      !currentModel
                    }
                    className="h-10 gap-2 px-5"
                    title={t('translation.input.translateHotkey')}
                  >
                    <Icon
                      name={status === AppStatus.LOADING ? 'progress_activity' : 'send'}
                      size={16}
                      className={status === AppStatus.LOADING ? 'animate-spin' : ''}
                    />
                    {status === AppStatus.LOADING
                      ? t('translation.input.translating')
                      : t('translation.input.translate')}
                  </Button>
                </div>
              </div>
            </div>
          </section>

          <section className="min-h-[320px] bg-background p-3 sm:p-4">
            {activeTaskView ? (
              <TranslationCard
                taskView={activeTaskView}
                config={resolveLanguageConfig(activeTaskView.language)}
                totalLanguages={1}
              />
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center text-muted-foreground">
                <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted">
                  <Icon name="translate" size={30} />
                </div>
                <p className="text-sm font-medium text-foreground">
                  {t('translation.output.emptyTitle')}
                </p>
                <p className="mt-1 text-xs text-muted-foreground/75">
                  {t('translation.output.emptySubtitle')}
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

interface LanguageSelectProps {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  includeAuto?: boolean;
}

function LanguageSelect({
  id,
  label,
  value,
  onValueChange,
  includeAuto = false,
}: LanguageSelectProps) {
  const { t } = useTranslation();

  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="text-xs font-semibold text-muted-foreground">
        {label}
      </Label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger id={id} className="h-10 w-full bg-background/65">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="start" className="max-h-[320px]">
          {includeAuto ? (
            <SelectItem value={AUTO_SOURCE_LANGUAGE}>
              {t('translation.input.autoDetect')}
            </SelectItem>
          ) : null}
          {LANGUAGE_OPTIONS.map((language) => (
            <SelectItem key={language.name} value={language.name}>
              {formatLanguageName(language)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function resolveLanguageConfig(languageName: string): LanguageConfig {
  return (
    LANGUAGE_CONFIGS[languageName] || {
      name: languageName,
      code: '',
      color: '#64748b',
      bgColor: '#f1f5f9',
      borderColor: '#e2e8f0',
    }
  );
}

function formatLanguageName(language: LanguageConfig) {
  return language.nativeName
    ? `${language.nativeName} / ${language.name}`
    : language.name;
}
