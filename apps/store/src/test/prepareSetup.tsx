import { LocalizationProvider } from '@ordero/localization/react';
import { prepareSetup } from '@ordero/test-config/react';
import { ThemeModeProvider, ToastProvider, ToastViewport } from '@ordero/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ComponentType, ReactNode } from 'react';
import {
  DEFAULT_STORE_LOCALE,
  STORE_TIME_ZONE,
  type StoreLocale,
} from '@/lib/localization/config';

type TestQueryProviderProps = {
  children: ReactNode;
};

type PrepareStoreSetupArgs<T extends object> = {
  component: ComponentType<T>;
  props?: T;
  locale?: StoreLocale;
};

export const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 60_000,
      },
    },
  });

export const createTestQueryProvider = (
  queryClient: QueryClient,
  locale: StoreLocale = DEFAULT_STORE_LOCALE
) => {
  return ({ children }: TestQueryProviderProps) => (
    <ThemeModeProvider>
      <LocalizationProvider locale={locale} timeZone={STORE_TIME_ZONE}>
        <ToastProvider>
          <QueryClientProvider client={queryClient}>
            {children}
          </QueryClientProvider>
          <ToastViewport />
        </ToastProvider>
      </LocalizationProvider>
    </ThemeModeProvider>
  );
};

export const prepareStoreSetup = <T extends object>({
  component,
  props,
  locale = DEFAULT_STORE_LOCALE,
}: PrepareStoreSetupArgs<T>) => {
  const setup = <const U extends Partial<T>>(caseProps: U = {} as U) => {
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient, locale);
    const { setup: baseSetup } = prepareSetup({
      component,
      props,
      wrapper: TestQueryProvider,
    });

    return {
      queryClient,
      ...baseSetup(caseProps),
    };
  };

  return { setup };
};
