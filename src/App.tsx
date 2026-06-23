import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import TranslationInput from './components/TranslationInput';
import { useAppSettings } from './features/settings/hooks/useAppSettings';
import { TranslationOutputPanel } from './features/translation/components/TranslationOutputPanel';
import { SingleModelSelect } from './features/translation/components/SingleModelSelect';
import { TranslationSnapshotMenu } from './features/translation/components/TranslationSnapshotMenu';
import { usePersistedTargetLanguages } from './features/translation/hooks/usePersistedTargetLanguages';
import { useTranslationRunner } from './features/translation/hooks/useTranslationRunner';
import {
  getActiveModelMeta,
  getEnabledModels,
  resolveResolvedTranslationTaskSet,
} from './features/translation/services/translationOrchestrator';
import {
  createTranslationSnapshotId,
  loadTranslationDraft,
  loadTranslationSnapshots,
  persistTranslationDraft,
  persistTranslationSnapshot,
  toSnapshotLanguageConfig,
  type CompareTranslationStructureSnapshot,
  type TranslationSnapshotCacheEntry,
} from './features/translation/services/translationSessionCache';
import { LANGUAGE_CONFIGS } from './constants';
import { AppStatus, type LanguageConfig } from './types';

const App: React.FC = () => {
  const router = useRouter();
  const [inputText, setInputText] = useState('');
  const [snapshots, setSnapshots] = useState<TranslationSnapshotCacheEntry[]>([]);
  const [targetLanguages, setTargetLanguages, hasLoadedPersistedLanguages] =
    usePersistedTargetLanguages();
  const {
    selectActiveModel,
    settings,
    settingsLoaded,
    updateLanguageModels,
  } = useAppSettings();

  const languageModels = settings.languageModels || {};
  const enabledModels = getEnabledModels(settings.providers);
  const currentModel = getActiveModelMeta(
    enabledModels,
    settings.activeModelKey,
  );
  const isReady = settingsLoaded && hasLoadedPersistedLanguages;
  const {
    status,
    taskViews,
    translations,
    translate,
    handleTargetLanguagesChange,
    restoreTranslationState,
  } = useTranslationRunner({
    targetLanguages: isReady ? targetLanguages : [],
    languageModels,
    activeModelKey: settings.activeModelKey,
    providers: settings.providers,
    enabledModels,
    executionMode: settings.executionMode,
    hasActiveModel: Boolean(currentModel),
    onMissingModel: () => router.push('/settings/providers/models'),
    onError: (message) => alert(message),
  });

  const handleLanguagesChange = (nextLanguages: string[]) => {
    const previousLanguages = targetLanguages;
    setTargetLanguages(nextLanguages);
    void handleTargetLanguagesChange(previousLanguages, nextLanguages, inputText);
  };

  useEffect(() => {
    if (!isReady) {
      return;
    }

    const draft = loadTranslationDraft('compare');
    if (draft) {
      setInputText(draft.inputText);
    }
    setSnapshots(loadTranslationSnapshots('compare'));
  }, [isReady]);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    persistTranslationDraft('compare', inputText);
  }, [inputText, isReady]);

  const handleTranslate = async () => {
    const result = await translate(inputText);

    if (!result || result.status !== AppStatus.SUCCESS) {
      return;
    }

    const now = new Date().toISOString();
    const resolvedTasks = resolveResolvedTranslationTaskSet(
      targetLanguages,
      languageModels,
      settings.activeModelKey,
      enabledModels,
    ).tasks;
    const structureSnapshot: CompareTranslationStructureSnapshot = {
      targetLanguages: targetLanguages.map((language) => {
        const config = resolveLanguageConfig(language);
        return {
          language,
          languageLabel: formatLanguageName(config),
          languageConfig: toSnapshotLanguageConfig(config),
        };
      }),
      languageModels,
      activeModelKey: settings.activeModelKey,
      tasks: resolvedTasks.map((task) => {
        const config = resolveLanguageConfig(task.lang);
        return {
          taskKey: task.taskKey,
          language: task.lang,
          languageLabel: formatLanguageName(config),
          languageConfig: toSnapshotLanguageConfig(config),
          modelKey: task.modelKey,
          modelId: task.modelId,
          modelName: task.modelName,
          providerId: task.provider.id,
          providerName: task.providerName,
        };
      }),
    };
    const nextSnapshots = persistTranslationSnapshot(
      'compare',
      {
        id: createTranslationSnapshotId('compare'),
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

  const handleSnapshotSelect = (snapshot: TranslationSnapshotCacheEntry) => {
    setInputText(snapshot.inputText);
    restoreTranslationState({
      nextTaskViews: snapshot.taskViews,
      nextTranslations: snapshot.translations,
      nextStatus: AppStatus.SUCCESS,
      submittedInputText: snapshot.inputText,
    });
    persistTranslationDraft('compare', snapshot.inputText);
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground md:overflow-hidden">
      <main className="relative mx-auto w-full max-w-[1800px] flex-1 overflow-y-auto overflow-hidden md:overflow-hidden">
        {!isReady ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            Loading...
          </div>
        ) : (
        <div className="flex flex-col md:flex-row h-auto md:h-full">
          <TranslationInput
            inputText={inputText}
            onInputChange={setInputText}
            targetLanguages={targetLanguages}
            onLanguagesChange={handleLanguagesChange}
            onTranslate={() => {
              void handleTranslate();
            }}
            status={status}
            availableModels={enabledModels}
            languageModels={languageModels}
            onLanguageModelChange={updateLanguageModels}
            defaultModelId={settings.activeModelKey}
            actionBeforeTranslate={
              <>
                <TranslationSnapshotMenu
                  snapshots={snapshots}
                  onSelectSnapshot={handleSnapshotSelect}
                  triggerClassName="h-8 gap-1.5 px-3 shadow-none"
                />
                <SingleModelSelect
                  enabledModels={enabledModels}
                  currentModel={currentModel}
                  activeModelKey={settings.activeModelKey}
                  onModelSelect={selectActiveModel}
                  triggerClassName="h-8 min-w-[150px] px-3 sm:min-w-[190px]"
                />
              </>
            }
          />

          <TranslationOutputPanel
            status={status}
            taskViews={taskViews}
            translations={translations}
            targetLanguages={targetLanguages}
            languageModels={languageModels}
            enabledModels={enabledModels}
          />
        </div>
        )}
      </main>
    </div>
  );
};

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

export default App;
