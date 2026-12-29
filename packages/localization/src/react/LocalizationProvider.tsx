'use client';

import { createContext, useContext, useMemo } from 'react';
import { createLocalization, type Localization } from '../createLocalization';
import type { LocalizationProviderProps } from './types';

const LocalizationContext = createContext<Localization | undefined>(undefined);

export const LocalizationProvider = ({
  children,
  locale,
  timeZone,
  numberingSystem,
}: LocalizationProviderProps) => {
  const localization = useMemo(
    () => createLocalization({ locale, timeZone, numberingSystem }),
    [locale, timeZone, numberingSystem]
  );

  return (
    <LocalizationContext value={localization}>{children}</LocalizationContext>
  );
};

export const useLocalization = () => {
  const localization = useContext(LocalizationContext);

  if (!localization) {
    throw new Error('useLocalization requires LocalizationProvider.');
  }

  return localization;
};
