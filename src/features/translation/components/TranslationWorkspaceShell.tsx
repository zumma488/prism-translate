'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface TranslationWorkspaceShellProps {
  children: React.ReactNode;
}

interface WorkspaceNavItem {
  href: string;
  label: string;
  icon: string;
  match: 'exact' | 'prefix';
}

export function TranslationWorkspaceShell({
  children,
}: TranslationWorkspaceShellProps) {
  const pathname = usePathname();
  const { t } = useTranslation();

  const items = useMemo<WorkspaceNavItem[]>(
    () => [
      {
        href: '/',
        label: t('workspace.nav.translate'),
        icon: 'translate',
        match: 'exact',
      },
      {
        href: '/compare',
        label: t('workspace.nav.compare'),
        icon: 'merge',
        match: 'exact',
      },
    ],
    [t],
  );

  const isItemActive = (item: WorkspaceNavItem) =>
    item.match === 'prefix'
      ? pathname.startsWith(item.href)
      : pathname === item.href;

  const currentItem = items.find(isItemActive) ?? items[0];

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/86 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 w-full max-w-[1800px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link href="/" className="flex items-center gap-2 sm:gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Icon name="translate" size={18} />
              </span>
              <span className="hidden text-lg font-bold tracking-tight text-foreground sm:block">
                {t('header.title')}
              </span>
            </Link>
          </div>

          <nav className="hidden items-center rounded-xl border border-border/70 bg-card/55 p-1 shadow-sm backdrop-blur md:flex">
            {items.map((item) => {
              const isActive = isItemActive(item);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-background/80 hover:text-foreground',
                  )}
                >
                  <Icon name={item.icon} size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button
              variant="outline"
              size="icon"
              asChild
              className="size-9 border-border/60 bg-card/55 text-muted-foreground shadow-none backdrop-blur hover:border-primary/25 hover:bg-card/90 hover:text-foreground"
            >
              <Link href="/settings" title={t('header.settings')}>
                <Icon name="settings" size={18} />
              </Link>
            </Button>

            <LanguageSwitcher />

            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9 border-border/60 bg-card/55 text-muted-foreground shadow-none md:hidden"
                  title={currentItem.label}
                >
                  <Icon name="menu" size={18} />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-[86vw] max-w-none border-r border-border/70 p-0"
                showCloseButton={false}
              >
                <SheetTitle className="sr-only">
                  {t('workspace.nav.title')}
                </SheetTitle>
                <div className="flex h-full flex-col bg-background">
                  <div className="border-b border-border/70 px-5 py-5">
                    <div className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">
                      Prism Translate
                    </div>
                    <div className="mt-2 text-2xl font-bold text-foreground">
                      {t('workspace.nav.title')}
                    </div>
                  </div>

                  <nav className="flex-1 space-y-2 px-4 py-4">
                    {items.map((item) => {
                      const isActive = isItemActive(item);

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={cn(
                            'flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors',
                            isActive
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-card/80 text-muted-foreground hover:bg-muted hover:text-foreground',
                          )}
                        >
                          <Icon name={item.icon} size={18} />
                          {item.label}
                        </Link>
                      );
                    })}
                  </nav>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1">{children}</main>
    </div>
  );
}
