'use client';

import { Menu } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/stores/ui-store';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { UserNav } from '@/components/layout/user-nav';
import { ServiceStatusPill } from '@/features/health/components/service-status-pill';
import { BrandLogo } from '@/components/layout/brand-logo';
import { GlobalSearch } from '@/features/search/components/global-search';

export function TopBar() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card px-4 lg:px-6">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0 lg:hidden"
        aria-label={t('toggleSidebar')}
        onClick={toggleSidebar}
      >
        <Menu className="size-5" aria-hidden />
      </Button>

      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="lg:hidden shrink-0">
          <BrandLogo size="sm" showText={false} />
        </div>
        <p className="font-display min-w-0 truncate text-lg text-card-foreground">
          {tCommon('app.title')}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <GlobalSearch />

        <ServiceStatusPill />

        <ThemeToggle />

        <UserNav />
      </div>
    </header>
  );
}
