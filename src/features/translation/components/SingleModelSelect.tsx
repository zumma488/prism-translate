import React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import type { ProviderConfig } from '@/types';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Icon } from '@/components/ui/icon';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

export interface SingleModelOption {
  provider: ProviderConfig;
  modelId: string;
  modelName: string;
  uniqueId: string;
  providerName: string;
}

interface SingleModelSelectProps {
  enabledModels: SingleModelOption[];
  currentModel?: SingleModelOption;
  activeModelKey: string;
  onModelSelect: (uniqueId: string) => void;
  className?: string;
  triggerClassName?: string;
}

export function SingleModelSelect({
  enabledModels,
  currentModel,
  activeModelKey,
  onModelSelect,
  className,
  triggerClassName,
}: SingleModelSelectProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [isOpen, setIsOpen] = React.useState(false);

  const handleModelClick = (uniqueId: string) => {
    onModelSelect(uniqueId);
    setIsOpen(false);
  };

  const handleManageClick = () => {
    router.push('/settings/providers/models');
    setIsOpen(false);
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'flex h-10 min-w-0 justify-between gap-2 border-border/70 bg-card/65 px-3 text-sm font-semibold shadow-none backdrop-blur hover:border-primary/25 hover:bg-card/90 sm:min-w-[220px]',
            triggerClassName,
            className,
          )}
          title={t('header.changeModel')}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Icon name="neurology" size={18} className="text-primary" />
            <span className="truncate">
              {currentModel ? currentModel.modelName : t('header.selectModel')}
            </span>
          </span>
          <Icon
            name={isOpen ? 'expand_less' : 'expand_more'}
            size={18}
            className="text-muted-foreground transition-transform duration-200"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-72" align="end" sideOffset={8}>
        <DropdownMenuLabel className="flex items-center justify-between px-3 py-2">
          <span>{t('header.selectModel')}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ScrollArea className="h-[300px]">
          {enabledModels.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              {t('header.noModels')}
            </div>
          ) : (
            <DropdownMenuRadioGroup
              value={activeModelKey}
              onValueChange={handleModelClick}
            >
              {enabledModels.map((item) => (
                <DropdownMenuRadioItem
                  key={item.uniqueId}
                  value={item.uniqueId}
                  className="cursor-pointer py-2"
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">{item.modelName}</span>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {item.provider.displayName}
                    </span>
                  </div>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          )}
        </ScrollArea>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={handleManageClick}
          className="cursor-pointer text-primary focus:text-primary"
        >
          <Icon name="settings" size={16} className="mr-2" />
          {t('header.manageModels')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
