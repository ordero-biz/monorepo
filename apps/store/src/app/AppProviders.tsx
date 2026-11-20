'use client';

import { LocalizationProvider } from '@ordero/localization/react';
import { ToastProvider, ToastViewport } from '@ordero/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { getQueryClient } from '@/lib/query/queryClient';
import {
  DEFAULT_STORE_LOCALE,
  STORE_TIME_ZONE,
  type StoreLocale,
} from '@/lib/server/localization/config';

type AppProvidersProps = {
  children: ReactNode;
  locale?: StoreLocale;
};

export const AppProviders = ({
  children,
  locale = DEFAULT_STORE_LOCALE,
}: AppProvidersProps) => (
  <LocalizationProvider locale={locale} timeZone={STORE_TIME_ZONE}>
    <ToastProvider>
      <QueryClientProvider client={getQueryClient()}>
        {children}
      </QueryClientProvider>
      <ToastViewport />
    </ToastProvider>
  </LocalizationProvider>
);
