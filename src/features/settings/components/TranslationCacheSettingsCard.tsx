'use client';

import { useTranslation } from 'react-i18next';
import type { AppSettings } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  MAX_TRANSLATION_CACHE_LIMIT,
  MIN_TRANSLATION_CACHE_LIMIT,
  normalizeTranslationCacheLimit,
} from '@/features/settings/services/settingsPersistence';
import { trimTranslationSnapshots } from '@/features/translation/services/translationSessionCache';

interface TranslationCacheSettingsCardProps {
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
}

export function TranslationCacheSettingsCard({
  settings,
  onUpdateSettings,
}: TranslationCacheSettingsCardProps) {
  const { t } = useTranslation();

  return (
    <Card className="overflow-hidden py-0">
      <CardContent className="space-y-5 px-6 py-6 sm:px-8">
        <div className="space-y-2">
          <div className="text-sm font-semibold text-foreground">
            {t('settings.translationCache.title')}
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            {t('settings.translationCache.description')}
          </p>
        </div>

        <div className="grid gap-2 sm:max-w-[220px]">
          <Label htmlFor="translation-cache-limit">
            {t('settings.translationCache.limitLabel')}
          </Label>
          <Input
            id="translation-cache-limit"
            type="number"
            min={MIN_TRANSLATION_CACHE_LIMIT}
            max={MAX_TRANSLATION_CACHE_LIMIT}
            value={settings.translationCacheLimit}
            onChange={(event) => {
              const nextLimit = normalizeTranslationCacheLimit(
                event.target.value,
              );
              trimTranslationSnapshots('simple', nextLimit);
              trimTranslationSnapshots('compare', nextLimit);
              onUpdateSettings({
                ...settings,
                translationCacheLimit: nextLimit,
              });
            }}
          />
          <p className="text-xs leading-5 text-muted-foreground">
            {t('settings.translationCache.limitHint', {
              min: MIN_TRANSLATION_CACHE_LIMIT,
              max: MAX_TRANSLATION_CACHE_LIMIT,
            })}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
