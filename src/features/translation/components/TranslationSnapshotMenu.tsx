import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Icon } from '@/components/ui/icon';
import {
  getSnapshotSummary,
  type TranslationSnapshotCacheEntry,
} from '@/features/translation/services/translationSessionCache';

interface TranslationSnapshotMenuProps {
  snapshots: TranslationSnapshotCacheEntry[];
  onSelectSnapshot: (snapshot: TranslationSnapshotCacheEntry) => void;
  triggerClassName?: string;
}

export function TranslationSnapshotMenu({
  snapshots,
  onSelectSnapshot,
  triggerClassName,
}: TranslationSnapshotMenuProps) {
  const { t } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={triggerClassName}
          title={t('translation.cache.recentRecords')}
        >
          <Icon name="history" size={16} />
          <span className="hidden sm:inline">
            {t('translation.cache.recentRecords')}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80" align="end" sideOffset={8}>
        <DropdownMenuLabel>
          {t('translation.cache.recentRecords')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {snapshots.length === 0 ? (
          <div className="px-3 py-4 text-center text-sm text-muted-foreground">
            {t('translation.cache.empty')}
          </div>
        ) : (
          snapshots.map((snapshot) => (
            <DropdownMenuItem
              key={snapshot.id}
              className="cursor-pointer items-start gap-3 py-2"
              onSelect={() => onSelectSnapshot(snapshot)}
            >
              <Icon name="history" size={16} className="mt-0.5 text-primary" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-foreground">
                  {getSnapshotSummary(snapshot) || t('translation.cache.untitled')}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {new Date(snapshot.updatedAt).toLocaleString()}
                </div>
              </div>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
