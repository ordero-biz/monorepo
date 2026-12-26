import {
  cn,
  SidebarNavigationDrawerTrigger,
  SidebarNavigationProvider,
  ThemeModeToggle,
  TopBar,
  Typography,
} from '@ordero/ui';
import { Sidebar } from './Sidebar';
import type { BaseLayoutProps } from './types';

const baseLayoutContentClassName = cn(
  'bg-background box-border mx-auto w-full max-w-full px-3 py-1',
  'sm:max-w-[var(--layout-container-sm)] sm:px-4',
  'md:max-w-[var(--layout-container-md)] md:px-5',
  'lg:max-w-[var(--layout-container-lg)] lg:px-6',
  'xl:max-w-[var(--layout-container-xl)] xl:px-7'
);

export const BaseLayout = ({
  children,
  isInitialSidebarCollapsed = false,
}: BaseLayoutProps) => {
  return (
    <SidebarNavigationProvider
      breakpoint="md"
      defaultCollapsed={isInitialSidebarCollapsed}
    >
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        <TopBar.Root id="platform-page-header">
          <TopBar.Left>
            <SidebarNavigationDrawerTrigger />
            <Typography variant="h6">Platform</Typography>
          </TopBar.Left>
          <TopBar.Right>
            <ThemeModeToggle />
          </TopBar.Right>
        </TopBar.Root>
        <section className={baseLayoutContentClassName}>{children}</section>
      </main>
    </SidebarNavigationProvider>
  );
};
